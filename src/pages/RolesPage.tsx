import { useMemo, useState } from 'react';
import { GitBranch, Plus, ShieldCheck, Trash2, UserMinus, UserPlus, X } from 'lucide-react';
import type { MySQLRole, MySQLUser, PrivilegeScope } from '../types/mysql';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SqlCommandBox } from '../components/ui/SqlCommandBox';

interface RolesPageProps {
  roles: MySQLRole[];
  users: MySQLUser[];
  onCreateRole: (payload: {
    name: string;
    description: string;
    category: 'admin' | 'readonly' | 'custom';
    inheritedFrom: string[];
    permissions: Array<{ scope: PrivilegeScope; target: string; privileges: string[] }>;
  }) => Promise<string>;
  onDeleteRole: (id: string) => Promise<string>;
  onAssignRole: (payload: {
    userId: string;
    roleName: string;
    setAsDefault?: boolean;
  }) => Promise<string>;
  onRevokeRole: (payload: { userId: string; roleName: string }) => Promise<string>;
  onOpenInSqlEditor: (sql: string) => void;
}

const ROLE_CATEGORY_LABELS: Record<'admin' | 'readonly' | 'custom', string> = {
  admin: 'Әкімшілік (Алдын ала орнатылған)',
  readonly: 'Тек оқу (Алдын ала орнатылған)',
  custom: 'Теңшелетін рөл',
};

export function RolesPage({
  roles,
  users,
  onCreateRole,
  onDeleteRole,
  onAssignRole,
  onRevokeRole,
  onOpenInSqlEditor,
}: RolesPageProps) {
  const [selectedRoleId, setSelectedRoleId] = useState<string>(roles[0]?.id || '');
  const [createOpen, setCreateOpen] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [roleCategory, setRoleCategory] = useState<'admin' | 'readonly' | 'custom'>('custom');
  const [parentRoles, setParentRoles] = useState<string[]>([]);
  const [initialTarget, setInitialTarget] = useState('ecommerce_core.*');
  const [initialPrivs, setInitialPrivs] = useState<string[]>(['SELECT']);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [assignUserId, setAssignUserId] = useState(users[2]?.id || users[0]?.id || '');
  const [assignDefault, setAssignDefault] = useState(true);
  const [lastSql, setLastSql] = useState<string | null>(null);
  const [deletingRole, setDeletingRole] = useState<MySQLRole | null>(null);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || roles[0] || null,
    [roles, selectedRoleId],
  );

  const usersWithSelectedRole = useMemo(() => {
    if (!selectedRole) return [];
    return users.filter((u) => u.assignedRoles.includes(selectedRole.name));
  }, [users, selectedRole]);

  const inheritedPermissionTree = useMemo(() => {
    if (!selectedRole) return [];
    const collected: Array<{ fromRole: string; target: string; privileges: string[] }> = [];
    for (const parentName of selectedRole.inheritedFrom) {
      const parentObj = roles.find((r) => r.name === parentName);
      if (parentObj) {
        for (const p of parentObj.permissions) {
          collected.push({
            fromRole: parentObj.name,
            target: p.target,
            privileges: p.privileges,
          });
        }
      }
    }
    return collected;
  }, [roles, selectedRole]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!/^[a-zA-Z0-9_$-]{2,48}$/.test(roleName.trim())) {
      setFormError('Рөл атауы 2-48 латын әріптері, сандар немесе _ болуы тиіс.');
      return;
    }
    setSubmitting(true);
    try {
      const sql = await onCreateRole({
        name: roleName.trim(),
        description: roleDesc.trim(),
        category: roleCategory,
        inheritedFrom: parentRoles,
        permissions:
          initialPrivs.length > 0
            ? [
                {
                  scope: initialTarget === '*.*' ? 'GLOBAL' : 'DATABASE',
                  target: initialTarget,
                  privileges: initialPrivs,
                },
              ]
            : [],
      });
      setLastSql(sql);
      setCreateOpen(false);
      setRoleName('');
      setRoleDesc('');
      setParentRoles([]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Рөл құру сәтсіз аяқталды.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
            Рөлдерді басқару (RBAC)
          </h1>
          <p className="text-xs text-[#9BA7BC] mt-1">
            MySQL 8.0 рөлдерін құру, рөл мұрагерлігін көру және пайдаланушыларға тағайындау.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Жаңа рөл құру</span>
        </button>
      </div>

      {/* Split Layout: Roles List + Role Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left List */}
        <div className="lg:col-span-5 bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1F293D] text-xs font-semibold text-[#9BA7BC]">
            Қолжетімді рөлдер ({roles.length})
          </div>
          <div className="divide-y divide-[#1F293D]">
            {roles.map((r) => {
              const active = selectedRole?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRoleId(r.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors ${
                    active ? 'bg-[#161D2C]' : 'hover:bg-[#141A27]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#EEF2F7]">
                      {r.name}
                    </span>
                    <span className="text-[11px] text-[#68768F]">
                      {r.category === 'admin'
                        ? 'Әкімші'
                        : r.category === 'readonly'
                          ? 'Тек оқу'
                          : 'Теңшелетін'}
                    </span>
                  </div>
                  <p className="text-xs text-[#9BA7BC] mt-1 line-clamp-2 leading-relaxed">
                    {r.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Details */}
        {selectedRole && (
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-5 space-y-4">
              <div className="flex items-start justify-between gap-4 border-b border-[#1F293D] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <h2 className="text-base font-semibold font-mono text-[#EEF2F7]">
                      '{selectedRole.name}'@'{selectedRole.host}'
                    </h2>
                  </div>
                  <div className="text-xs text-[#9BA7BC] mt-1">
                    {ROLE_CATEGORY_LABELS[selectedRole.category]}
                  </div>
                  <p className="text-xs text-[#9BA7BC] mt-2 leading-relaxed">
                    {selectedRole.description}
                  </p>
                </div>

                {!selectedRole.isPredefined && (
                  <button
                    type="button"
                    onClick={() => setDeletingRole(selectedRole)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-md transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Рөлді жою</span>
                  </button>
                )}
              </div>

              {/* Inheritance */}
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#EEF2F7] mb-2">
                  <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Рөл мұрагерлігі (Inheritance)</span>
                </div>
                {selectedRole.inheritedFrom.length === 0 ? (
                  <div className="text-xs text-[#68768F]">
                    Бұл рөл басқа рөлдерден артықшылық мұраланбайды.
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-emerald-400">
                      Мұраланатын рөлдер: {selectedRole.inheritedFrom.join(' → ')}
                    </div>
                    {inheritedPermissionTree.map((item, idx) => (
                      <div
                        key={`${item.fromRole}-${idx}`}
                        className="text-xs bg-[#0A0D14] border border-[#1F293D] rounded px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="font-mono text-[#9BA7BC]">
                          {item.fromRole} ({item.target})
                        </span>
                        <span className="font-mono text-emerald-400">
                          {item.privileges.join(', ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Direct Permissions */}
              <div>
                <div className="text-xs font-medium text-[#EEF2F7] mb-2">
                  Рөлдің тікелей артықшылықтары
                </div>
                {selectedRole.permissions.length === 0 ? (
                  <div className="text-xs text-[#68768F]">Тікелей артықшылықтар тағайындалмаған.</div>
                ) : (
                  <div className="space-y-2">
                    {selectedRole.permissions.map((perm, idx) => (
                      <div
                        key={idx}
                        className="text-xs bg-[#0A0D14] border border-[#1F293D] rounded px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <span className="font-mono text-[#EEF2F7]">{perm.target}</span>
                        <span className="font-mono text-emerald-400">
                          {perm.privileges.join(', ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Assign Role to User */}
            <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-5 space-y-4">
              <h3 className="text-sm font-semibold text-[#EEF2F7]">
                Пайдаланушыға рөл тағайындау және қайтарып алу
              </h3>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <select
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  className="flex-1 h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      '{u.username}'@'{u.host}'
                    </option>
                  ))}
                </select>

                <label className="inline-flex items-center gap-2 text-xs text-[#9BA7BC] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={assignDefault}
                    onChange={(e) => setAssignDefault(e.target.checked)}
                    className="rounded border-[#26324B] bg-[#0A0D14] text-emerald-500"
                  />
                  <span>SET DEFAULT ROLE</span>
                </label>

                <button
                  type="button"
                  onClick={async () => {
                    if (!assignUserId || !selectedRole) return;
                    const sql = await onAssignRole({
                      userId: assignUserId,
                      roleName: selectedRole.name,
                      setAsDefault: assignDefault,
                    });
                    setLastSql(sql);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Тағайындау</span>
                </button>
              </div>

              {/* Users currently holding this role */}
              <div className="border-t border-[#1F293D] pt-3">
                <div className="text-xs text-[#68768F] mb-2">
                  Осы рөл берілген пайдаланушылар ({usersWithSelectedRole.length})
                </div>
                {usersWithSelectedRole.length === 0 ? (
                  <div className="text-xs text-[#68768F]">Бұл рөл әлі ешкімге берілмеген.</div>
                ) : (
                  <div className="divide-y divide-[#1F293D] border border-[#1F293D] rounded-md">
                    {usersWithSelectedRole.map((u) => (
                      <div
                        key={u.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="font-mono text-[#EEF2F7]">
                          '{u.username}'@'{u.host}'
                          {u.defaultRoles.includes(selectedRole.name) && (
                            <span className="ml-2 text-[11px] font-sans text-emerald-400">
                              · Әдепкі рөл
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const sql = await onRevokeRole({
                              userId: u.id,
                              roleName: selectedRole.name,
                            });
                            setLastSql(sql);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/15 rounded transition-colors"
                        >
                          <UserMinus className="w-3 h-3" />
                          <span>Қайтарып алу</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {lastSql && (
              <SqlCommandBox
                title="Орындалған рөлдік SQL командасы"
                sql={lastSql}
                onOpenInEditor={onOpenInSqlEditor}
              />
            )}
          </div>
        )}
      </div>

      {/* Create Role Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg bg-[#111622] border border-[#26324B] rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1F293D]">
              <h3 className="text-base font-semibold text-[#EEF2F7]">Жаңа MySQL рөлін құру</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-[#68768F] hover:text-[#EEF2F7] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-md">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                    Рөл атауы
                  </label>
                  <input
                    type="text"
                    required
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    placeholder="мысалы: finance_analyst"
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                    Санат
                  </label>
                  <select
                    value={roleCategory}
                    onChange={(e) =>
                      setRoleCategory(e.target.value as 'admin' | 'readonly' | 'custom')
                    }
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs text-[#EEF2F7] focus:outline-none"
                  >
                    <option value="custom">Теңшелетін</option>
                    <option value="readonly">Тек оқу</option>
                    <option value="admin">Әкімшілік</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                  Сипаттама
                </label>
                <input
                  type="text"
                  value={roleDesc}
                  onChange={(e) => setRoleDesc(e.target.value)}
                  placeholder="Рөлдің қызметтік міндеті..."
                  className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs text-[#EEF2F7] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                  Мұрагерлік (Ата-аналық рөлдер)
                </label>
                <div className="flex flex-wrap gap-2">
                  {roles.map((r) => {
                    const active = parentRoles.includes(r.name);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() =>
                          setParentRoles((prev) =>
                            active ? prev.filter((x) => x !== r.name) : [...prev, r.name],
                          )
                        }
                        className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-[#0A0D14] border-[#1F293D] text-[#9BA7BC]'
                        }`}
                      >
                        {r.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                    Бастапқы нысан (Target)
                  </label>
                  <input
                    type="text"
                    value={initialTarget}
                    onChange={(e) => setInitialTarget(e.target.value)}
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                    Бастапқы құқықтар
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'EXECUTE'].map((pr) => {
                      const active = initialPrivs.includes(pr);
                      return (
                        <button
                          key={pr}
                          type="button"
                          onClick={() =>
                            setInitialPrivs((prev) =>
                              active ? prev.filter((x) => x !== pr) : [...prev, pr],
                            )
                          }
                          className={`px-2 py-1 text-[11px] font-mono rounded border ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-[#0A0D14] border-[#1F293D] text-[#9BA7BC]'
                          }`}
                        >
                          {pr}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#1F293D]">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#9BA7BC] bg-[#161D2C] border border-[#26324B] rounded-md"
                >
                  Болдырмау
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md disabled:opacity-50"
                >
                  {submitting ? 'Құрылуда...' : 'Рөлді құру'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingRole)}
        title="Рөлді жою"
        description={
          deletingRole
            ? `'${deletingRole.name}' рөлін жоюға сенімдісіз бе? Ол барлық пайдаланушылардан алынып тасталады.`
            : ''
        }
        sqlPreview={
          deletingRole ? `DROP ROLE IF EXISTS '${deletingRole.name}'@'${deletingRole.host}';` : undefined
        }
        confirmLabel="Жою"
        onConfirm={async () => {
          if (!deletingRole) return;
          const sql = await onDeleteRole(deletingRole.id);
          setLastSql(sql);
          setDeletingRole(null);
        }}
        onCancel={() => setDeletingRole(null)}
      />
    </div>
  );
}
