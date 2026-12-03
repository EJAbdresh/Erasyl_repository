import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AccountStatus,
  AuthPlugin,
  MySQLUser,
  PrivilegeGrant,
} from '../types/mysql';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SqlCommandBox } from '../components/ui/SqlCommandBox';

interface UsersPageProps {
  users: MySQLUser[];
  privileges: PrivilegeGrant[];
  selectedUserId: string | null;
  onSelectUser: (id: string | null) => void;
  createModalOpen: boolean;
  onSetCreateModalOpen: (open: boolean) => void;
  onCreateUser: (payload: {
    username: string;
    host: string;
    password: string;
    plugin: AuthPlugin;
    status: AccountStatus;
    notes?: string;
  }) => Promise<string>;
  onUpdateUser: (
    id: string,
    payload: {
      plugin?: AuthPlugin;
      status?: AccountStatus;
      password?: string;
      notes?: string;
    },
  ) => Promise<string>;
  onDeleteUser: (id: string) => Promise<string>;
  onOpenInSqlEditor: (sql: string) => void;
  onJumpToPrivileges: () => void;
  onJumpToLimits: () => void;
}

const STATUS_LABELS: Record<AccountStatus, { label: string; colorClass: string }> = {
  active: { label: 'Белсенді', colorClass: 'text-emerald-400' },
  locked: { label: 'Бұғатталған', colorClass: 'text-rose-400' },
  expired: { label: 'Мерзімі өткен', colorClass: 'text-amber-400' },
};

const PLUGINS: AuthPlugin[] = [
  'caching_sha2_password',
  'mysql_native_password',
  'sha256_password',
  'auth_socket',
];

function formatDateFull(iso: string): string {
  try {
    return new Intl.DateTimeFormat('kk-KZ', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function UsersPage({
  users,
  privileges,
  selectedUserId,
  onSelectUser,
  createModalOpen,
  onSetCreateModalOpen,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onOpenInSqlEditor,
  onJumpToPrivileges,
  onJumpToLimits,
}: UsersPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [pluginFilter, setPluginFilter] = useState<'all' | AuthPlugin>('all');
  const [lastSql, setLastSql] = useState<string | null>(null);

  // Create form state
  const [newUsername, setNewUsername] = useState('');
  const [newHost, setNewHost] = useState('%');
  const [newPassword, setNewPassword] = useState('');
  const [newPlugin, setNewPlugin] = useState<AuthPlugin>('caching_sha2_password');
  const [newStatus, setNewStatus] = useState<AccountStatus>('active');
  const [newNotes, setNewNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Edit modal state
  const [editingUser, setEditingUser] = useState<MySQLUser | null>(null);
  const [editPlugin, setEditPlugin] = useState<AuthPlugin>('caching_sha2_password');
  const [editStatus, setEditStatus] = useState<AccountStatus>('active');
  const [editPassword, setEditPassword] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Delete confirm state
  const [deletingUser, setDeletingUser] = useState<MySQLUser | null>(null);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (pluginFilter !== 'all' && u.plugin !== pluginFilter) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.host.toLowerCase().includes(q) ||
        u.plugin.toLowerCase().includes(q) ||
        (u.notes && u.notes.toLowerCase().includes(q))
      );
    });
  }, [users, search, statusFilter, pluginFilter]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId],
  );

  const openEditModal = (user: MySQLUser) => {
    setEditingUser(user);
    setEditPlugin(user.plugin);
    setEditStatus(user.status);
    setEditPassword('');
    setEditNotes(user.notes || '');
    setFormError(null);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!/^[a-zA-Z0-9_$-]{1,32}$/.test(newUsername.trim())) {
      setFormError('Пайдаланушы аты 1-32 латын әріптері, сандар немесе _ $ - болуы тиіс.');
      return;
    }
    if (newPassword.length < 6) {
      setFormError('Құпиясөз кемінде 6 таңбадан тұруы тиіс.');
      return;
    }
    setSubmitting(true);
    try {
      const sql = await onCreateUser({
        username: newUsername.trim(),
        host: newHost.trim() || '%',
        password: newPassword,
        plugin: newPlugin,
        status: newStatus,
        notes: newNotes.trim(),
      });
      setLastSql(sql);
      onSetCreateModalOpen(false);
      setNewUsername('');
      setNewHost('%');
      setNewPassword('');
      setNewNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Қате орын алды.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setFormError(null);
    if (editPassword && editPassword.length < 6) {
      setFormError('Жаңа құпиясөз кемінде 6 таңбадан тұруы тиіс.');
      return;
    }
    setSubmitting(true);
    try {
      const sql = await onUpdateUser(editingUser.id, {
        plugin: editPlugin,
        status: editStatus,
        password: editPassword || undefined,
        notes: editNotes,
      });
      setLastSql(sql);
      setEditingUser(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Жаңарту сәтсіз.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    setSubmitting(true);
    try {
      const sql = await onDeleteUser(deletingUser.id);
      setLastSql(sql);
      if (selectedUserId === deletingUser.id) {
        onSelectUser(null);
      }
      setDeletingUser(null);
    } finally {
      setSubmitting(false);
    }
  };

  // Detailed User Profile View
  if (selectedUser) {
    const granteeKey = `'${selectedUser.username}'@'${selectedUser.host}'`;
    const userGrants = privileges.filter((p) => p.grantee === granteeKey);
    const statusInfo = STATUS_LABELS[selectedUser.status];

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectUser(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#111622] hover:bg-[#161D2C] border border-[#1F293D] rounded-md transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Тізімге қайту</span>
            </button>
            <div>
              <h1 className="text-xl font-semibold font-mono text-[#EEF2F7]">
                {granteeKey}
              </h1>
              <div className="flex items-center gap-2 text-xs text-[#9BA7BC] mt-0.5">
                <span className={statusInfo.colorClass}>{statusInfo.label}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{selectedUser.plugin}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openEditModal(selectedUser)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1E273B] border border-[#26324B] rounded-md transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Өңдеу</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const nextStatus = selectedUser.status === 'locked' ? 'active' : 'locked';
                const sql = await onUpdateUser(selectedUser.id, { status: nextStatus });
                setLastSql(sql);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 rounded-md transition-colors"
            >
              {selectedUser.status === 'locked' ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Бұғаттан шығару</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Бұғаттау</span>
                </>
              )}
            </button>
            {!(selectedUser.username === 'root' && selectedUser.host === 'localhost') && (
              <button
                type="button"
                onClick={() => setDeletingUser(selectedUser)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-md transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Жою</span>
              </button>
            )}
          </div>
        </div>

        {/* Metadata Summary Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
            <div className="text-xs text-[#68768F]">Құрылған уақыты</div>
            <div className="mt-1.5 text-sm font-medium text-[#EEF2F7] tabular-nums">
              {formatDateFull(selectedUser.createdAt)}
            </div>
          </div>
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
            <div className="text-xs text-[#68768F]">Соңғы өзгертілуі</div>
            <div className="mt-1.5 text-sm font-medium text-[#EEF2F7] tabular-nums">
              {formatDateFull(selectedUser.updatedAt)}
            </div>
          </div>
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
            <div className="text-xs text-[#68768F]">Құпиясөз жаңартылды</div>
            <div className="mt-1.5 text-sm font-medium text-[#EEF2F7] tabular-nums">
              {formatDateFull(selectedUser.passwordLastChanged)}
            </div>
          </div>
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
            <div className="text-xs text-[#68768F]">Тағайындалған рөлдер</div>
            <div className="mt-1.5 text-sm font-mono text-emerald-400">
              {selectedUser.assignedRoles.length > 0
                ? selectedUser.assignedRoles.join(', ')
                : 'Рөл тағайындалмаған'}
            </div>
          </div>
        </div>

        {/* Details Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Grants */}
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#1F293D] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-semibold text-[#EEF2F7]">Тікелей артықшылықтар</h2>
              </div>
              <button
                type="button"
                onClick={onJumpToPrivileges}
                className="text-xs text-emerald-400 hover:text-emerald-300"
              >
                Артықшылық қосу
              </button>
            </div>
            {userGrants.length === 0 ? (
              <div className="px-5 py-6 text-xs text-[#68768F]">
                Бұл пайдаланушыға тікелей берілген артықшылықтар жоқ (құқықтар рөлдер арқылы берілуі мүмкін).
              </div>
            ) : (
              <div className="divide-y divide-[#1F293D]">
                {userGrants.map((g) => (
                  <div key={g.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#EEF2F7]">
                        {g.database}.{g.table}
                        {g.column ? ` (${g.column})` : ''}
                      </span>
                      <span className="text-[#68768F]">{g.scope}</span>
                    </div>
                    <div className="text-xs font-mono text-emerald-400 mt-1">
                      {g.privileges.join(', ')}
                      {g.withGrantOption ? ' · WITH GRANT OPTION' : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Resource Limits Summary */}
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#1F293D] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#EEF2F7]">Ресурс шектеулері</h2>
              <button
                type="button"
                onClick={onJumpToLimits}
                className="text-xs text-emerald-400 hover:text-emerald-300"
              >
                Лимиттерді баптау
              </button>
            </div>
            <div className="divide-y divide-[#1F293D] text-xs">
              <div className="px-5 py-3 flex items-center justify-between">
                <span className="font-mono text-[#9BA7BC]">MAX_QUERIES_PER_HOUR</span>
                <span className="font-mono text-[#EEF2F7] tabular-nums">
                  {selectedUser.limits.maxQueriesPerHour === 0
                    ? 'Шектеусіз (0)'
                    : selectedUser.limits.maxQueriesPerHour.toLocaleString()}
                </span>
              </div>
              <div className="px-5 py-3 flex items-center justify-between">
                <span className="font-mono text-[#9BA7BC]">MAX_UPDATES_PER_HOUR</span>
                <span className="font-mono text-[#EEF2F7] tabular-nums">
                  {selectedUser.limits.maxUpdatesPerHour === 0
                    ? 'Шектеусіз (0)'
                    : selectedUser.limits.maxUpdatesPerHour.toLocaleString()}
                </span>
              </div>
              <div className="px-5 py-3 flex items-center justify-between">
                <span className="font-mono text-[#9BA7BC]">MAX_CONNECTIONS_PER_HOUR</span>
                <span className="font-mono text-[#EEF2F7] tabular-nums">
                  {selectedUser.limits.maxConnectionsPerHour === 0
                    ? 'Шектеусіз (0)'
                    : selectedUser.limits.maxConnectionsPerHour.toLocaleString()}
                </span>
              </div>
              <div className="px-5 py-3 flex items-center justify-between">
                <span className="font-mono text-[#9BA7BC]">MAX_USER_CONNECTIONS</span>
                <span className="font-mono text-[#EEF2F7] tabular-nums">
                  {selectedUser.limits.maxUserConnections === 0
                    ? 'Шектеусіз (0)'
                    : selectedUser.limits.maxUserConnections.toLocaleString()}
                </span>
              </div>
            </div>
            {selectedUser.notes && (
              <div className="px-5 py-3 border-t border-[#1F293D] bg-[#0D121C] text-xs text-[#9BA7BC]">
                Ескертпе: {selectedUser.notes}
              </div>
            )}
          </div>
        </div>

        <SqlCommandBox
          title="Пайдаланушыны тексеру SQL сұрауы"
          sql={`SHOW GRANTS FOR ${granteeKey};`}
          onOpenInEditor={onOpenInSqlEditor}
        />

        {lastSql && (
          <SqlCommandBox
            title="Соңғы орындалған SQL командасы"
            sql={lastSql}
            onOpenInEditor={onOpenInSqlEditor}
          />
        )}

        {/* Reuse Edit & Delete modals */}
        {renderModals()}
      </div>
    );
  }

  function renderModals() {
    return (
      <>
        {/* Create User Modal */}
        {createModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-lg bg-[#111622] border border-[#26324B] rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#1F293D]">
                <h3 className="text-base font-semibold text-[#EEF2F7]">Жаңа MySQL пайдаланушысын құру</h3>
                <button
                  type="button"
                  onClick={() => {
                    onSetCreateModalOpen(false);
                    setFormError(null);
                  }}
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
                      Пайдаланушы аты
                    </label>
                    <input
                      type="text"
                      required
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      placeholder="мысалы: api_reader"
                      className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                      Хост (Host)
                    </label>
                    <input
                      type="text"
                      required
                      value={newHost}
                      onChange={(e) => setNewHost(e.target.value)}
                      placeholder="%, localhost, 10.0.2.%"
                      className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                    Құпиясөз
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Кемінде 6 таңба"
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                      Аутентификация плагині
                    </label>
                    <select
                      value={newPlugin}
                      onChange={(e) => setNewPlugin(e.target.value as AuthPlugin)}
                      className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                    >
                      {PLUGINS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                      Бастапқы күйі
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as AccountStatus)}
                      className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] focus:outline-none"
                    >
                      <option value="active">Белсенді (UNLOCK)</option>
                      <option value="locked">Бұғатталған (LOCK)</option>
                      <option value="expired">Құпиясөз мерзімі өткен</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                    Сипаттама (міндетті емес)
                  </label>
                  <input
                    type="text"
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="Қызметтік мақсаты..."
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#1F293D]">
                  <button
                    type="button"
                    onClick={() => onSetCreateModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded-md"
                  >
                    Болдырмау
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md disabled:opacity-50"
                  >
                    {submitting ? 'Құрылуда...' : 'Тіркелгіні құру'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit User Modal */}
        {editingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-lg bg-[#111622] border border-[#26324B] rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#1F293D]">
                <h3 className="text-base font-semibold text-[#EEF2F7]">
                  Пайдаланушыны өңдеу: <span className="font-mono text-emerald-400">'{editingUser.username}'@'{editingUser.host}'</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="text-[#68768F] hover:text-[#EEF2F7] p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
                {formError && (
                  <div className="p-3 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-md">
                    {formError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                      Аутентификация плагині
                    </label>
                    <select
                      value={editPlugin}
                      onChange={(e) => setEditPlugin(e.target.value as AuthPlugin)}
                      className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                    >
                      {PLUGINS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                      Тіркелгі күйі
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                      className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] focus:outline-none"
                    >
                      <option value="active">Белсенді</option>
                      <option value="locked">Бұғатталған</option>
                      <option value="expired">Мерзімі өткен</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                    Жаңа құпиясөз (өзгертпеу үшін бос қалдырыңыз)
                  </label>
                  <input
                    type="password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Жаңа құпиясөз..."
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                    Ескертпе
                  </label>
                  <input
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#1F293D]">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded-md"
                  >
                    Болдырмау
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md disabled:opacity-50"
                  >
                    {submitting ? 'Сақталуда...' : 'Өзгерістерді сақтау'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deletingUser)}
          title="Пайдаланушы тіркелгісін жою"
          description={
            deletingUser
              ? `'${deletingUser.username}'@'${deletingUser.host}' тіркелгісін және оған тиесілі барлық артықшылықтарды жоюға сенімдісіз бе?`
              : ''
          }
          sqlPreview={
            deletingUser
              ? `DROP USER IF EXISTS '${deletingUser.username}'@'${deletingUser.host}';`
              : undefined
          }
          confirmLabel="Жою"
          loading={submitting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingUser(null)}
        />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
            Пайдаланушы тіркелгілері
          </h1>
          <p className="text-xs text-[#9BA7BC] mt-1">
            MySQL серверіне қол жеткізу тіркелгілерін, аутентификация плагиндерін және күйлерін басқару.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            onSetCreateModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Жаңа пайдаланушы</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#68768F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Аты, хост немесе плагин бойынша іздеу..."
            className="w-full h-9 pl-9 pr-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] placeholder:text-[#68768F] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#0A0D14] border border-[#1F293D] rounded-md">
            {(
              [
                { id: 'all', label: 'Барлығы' },
                { id: 'active', label: 'Белсенді' },
                { id: 'locked', label: 'Бұғатталған' },
                { id: 'expired', label: 'Мерзімі өткен' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-[#1A2234] text-[#EEF2F7]'
                    : 'text-[#68768F] hover:text-[#9BA7BC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={pluginFilter}
            onChange={(e) => setPluginFilter(e.target.value as 'all' | AuthPlugin)}
            className="h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs font-mono text-[#9BA7BC] focus:outline-none"
          >
            <option value="all">Барлық плагиндер</option>
            {PLUGINS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D121C] text-[#68768F] border-b border-[#1F293D]">
              <tr>
                <th className="py-3 px-4 font-medium">Пайдаланушы</th>
                <th className="py-3 px-4 font-medium">Хост</th>
                <th className="py-3 px-4 font-medium">Плагин</th>
                <th className="py-3 px-4 font-medium">Күйі</th>
                <th className="py-3 px-4 font-medium">Рөлдер</th>
                <th className="py-3 px-4 font-medium">Құрылған уақыты</th>
                <th className="py-3 px-4 font-medium text-right">Әрекеттер</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F293D]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#68768F]">
                    Сүзгі шарттарына сәйкес пайдаланушы табылмады.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const st = STATUS_LABELS[u.status];
                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-[#161D2C]/60 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectUser(u.id)}
                          className="font-mono font-medium text-[#EEF2F7] hover:text-emerald-400 transition-colors text-left"
                        >
                          {u.username}
                        </button>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#9BA7BC]">{u.host}</td>
                      <td className="py-3 px-4 font-mono text-[#9BA7BC]">{u.plugin}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1.5 font-medium ${st.colorClass}`}>
                          {u.status === 'active' && <UserCheck className="w-3.5 h-3.5" />}
                          {u.status === 'locked' && <Lock className="w-3.5 h-3.5" />}
                          {u.status === 'expired' && <ShieldAlert className="w-3.5 h-3.5" />}
                          <span>{st.label}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#9BA7BC]">
                        {u.assignedRoles.length > 0 ? u.assignedRoles.join(', ') : '—'}
                      </td>
                      <td className="py-3 px-4 text-[#9BA7BC] tabular-nums whitespace-nowrap">
                        {formatDateFull(u.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectUser(u.id)}
                            className="px-2.5 py-1 text-[11px] font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded transition-colors"
                          >
                            Профиль
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            title="Өңдеу"
                            className="p-1.5 text-[#9BA7BC] hover:text-[#EEF2F7] hover:bg-[#1A2234] rounded transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {!(u.username === 'root' && u.host === 'localhost') && (
                            <button
                              type="button"
                              onClick={() => setDeletingUser(u)}
                              title="Жою"
                              className="p-1.5 text-[#9BA7BC] hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {lastSql && (
        <SqlCommandBox
          title="Соңғы орындалған SQL командасы"
          sql={lastSql}
          onOpenInEditor={onOpenInSqlEditor}
        />
      )}

      {renderModals()}
    </div>
  );
}
