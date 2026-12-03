import { useMemo, useState } from 'react';
import { KeyRound, Plus, Search, Trash2 } from 'lucide-react';
import type {
  DatabaseSchemaInfo,
  MySQLRole,
  MySQLUser,
  PrivilegeGrant,
  PrivilegeScope,
  TableSchemaInfo,
} from '../types/mysql';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SqlCommandBox } from '../components/ui/SqlCommandBox';

interface PrivilegesPageProps {
  users: MySQLUser[];
  roles: MySQLRole[];
  privileges: PrivilegeGrant[];
  databases: DatabaseSchemaInfo[];
  tablesByDb: Record<string, TableSchemaInfo[]>;
  onGrant: (payload: {
    grantee: string;
    granteeType: 'USER' | 'ROLE';
    scope: PrivilegeScope;
    database: string;
    table: string;
    column?: string;
    privileges: string[];
    withGrantOption?: boolean;
  }) => Promise<string>;
  onRevoke: (id: string) => Promise<string>;
  onOpenInSqlEditor: (sql: string) => void;
}

const COMMON_PRIVILEGES = [
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'CREATE',
  'DROP',
  'ALTER',
  'INDEX',
  'EXECUTE',
  'ALL PRIVILEGES',
];

const SCOPE_LABELS: Record<PrivilegeScope, string> = {
  GLOBAL: 'Ғаламдық (*.*)',
  DATABASE: 'Дерекқор (db.*)',
  TABLE: 'Кесте (db.table)',
  COLUMN: 'Баған (db.table.col)',
};

export function PrivilegesPage({
  users,
  roles,
  privileges,
  databases,
  tablesByDb,
  onGrant,
  onRevoke,
  onOpenInSqlEditor,
}: PrivilegesPageProps) {
  const granteeOptions = useMemo(() => {
    const list: Array<{ label: string; value: string; type: 'USER' | 'ROLE' }> = [];
    for (const u of users) {
      const val = `'${u.username}'@'${u.host}'`;
      list.push({ label: `${val} (Пайдаланушы)`, value: val, type: 'USER' });
    }
    for (const r of roles) {
      const val = `'${r.name}'@'${r.host}'`;
      list.push({ label: `${val} (Рөл)`, value: val, type: 'ROLE' });
    }
    return list;
  }, [users, roles]);

  const [selectedGrantee, setSelectedGrantee] = useState(
    granteeOptions[2]?.value || granteeOptions[0]?.value || "'root'@'localhost'",
  );
  const [scope, setScope] = useState<PrivilegeScope>('DATABASE');
  const [selectedDb, setSelectedDb] = useState(databases[0]?.name || 'ecommerce_core');
  const dbTables = tablesByDb[selectedDb] || [];
  const [selectedTable, setSelectedTable] = useState(dbTables[0]?.name || 'customers');
  const tableColumns = useMemo(() => {
    const t = dbTables.find((tb) => tb.name === selectedTable);
    return t?.columns || ['id', 'email', 'status'];
  }, [dbTables, selectedTable]);
  const [selectedColumn, setSelectedColumn] = useState(tableColumns[0] || 'email');
  const [selectedPrivs, setSelectedPrivs] = useState<string[]>(['SELECT', 'INSERT']);
  const [withGrantOption, setWithGrantOption] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastSql, setLastSql] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'ALL' | PrivilegeScope>('ALL');
  const [revokingGrant, setRevokingGrant] = useState<PrivilegeGrant | null>(null);

  const togglePriv = (priv: string) => {
    if (priv === 'ALL PRIVILEGES') {
      setSelectedPrivs((prev) =>
        prev.includes('ALL PRIVILEGES') ? ['SELECT'] : ['ALL PRIVILEGES'],
      );
      return;
    }
    setSelectedPrivs((prev) => {
      const cleaned = prev.filter((p) => p !== 'ALL PRIVILEGES');
      return cleaned.includes(priv)
        ? cleaned.filter((p) => p !== priv)
        : [...cleaned, priv];
    });
  };

  const handleDbChange = (db: string) => {
    setSelectedDb(db);
    const firstTbl = tablesByDb[db]?.[0];
    if (firstTbl) {
      setSelectedTable(firstTbl.name);
      setSelectedColumn(firstTbl.columns[0] || 'id');
    }
  };

  const handleTableChange = (tbl: string) => {
    setSelectedTable(tbl);
    const tblObj = (tablesByDb[selectedDb] || []).find((t) => t.name === tbl);
    if (tblObj?.columns[0]) {
      setSelectedColumn(tblObj.columns[0]);
    }
  };

  const liveSqlPreview = useMemo(() => {
    const privList = selectedPrivs.length > 0 ? selectedPrivs : ['SELECT'];
    const target =
      scope === 'GLOBAL'
        ? '*.*'
        : scope === 'DATABASE'
          ? `\`${selectedDb}\`.*`
          : `\`${selectedDb}\`.\`${selectedTable}\``;
    const privExpr =
      scope === 'COLUMN'
        ? privList.map((p) => `${p} (\`${selectedColumn}\`)`).join(', ')
        : privList.join(', ');
    return `GRANT ${privExpr} ON ${target} TO ${selectedGrantee}${withGrantOption ? ' WITH GRANT OPTION' : ''};`;
  }, [selectedPrivs, scope, selectedDb, selectedTable, selectedColumn, selectedGrantee, withGrantOption]);

  const handleGrantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPrivs.length === 0) return;
    setSubmitting(true);
    try {
      const matchedOpt = granteeOptions.find((g) => g.value === selectedGrantee);
      const sql = await onGrant({
        grantee: selectedGrantee,
        granteeType: matchedOpt?.type || 'USER',
        scope,
        database: scope === 'GLOBAL' ? '*' : selectedDb,
        table: scope === 'GLOBAL' || scope === 'DATABASE' ? '*' : selectedTable,
        column: scope === 'COLUMN' ? selectedColumn : undefined,
        privileges: selectedPrivs,
        withGrantOption,
      });
      setLastSql(sql);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredGrants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return privileges.filter((g) => {
      if (scopeFilter !== 'ALL' && g.scope !== scopeFilter) return false;
      if (!q) return true;
      return (
        g.grantee.toLowerCase().includes(q) ||
        g.database.toLowerCase().includes(q) ||
        g.table.toLowerCase().includes(q) ||
        g.privileges.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [privileges, search, scopeFilter]);

  const buildRevokeSql = (g: PrivilegeGrant) => {
    const target =
      g.scope === 'GLOBAL'
        ? '*.*'
        : g.scope === 'DATABASE'
          ? `\`${g.database}\`.*`
          : `\`${g.database}\`.\`${g.table}\``;
    const privExpr =
      g.scope === 'COLUMN' && g.column
        ? g.privileges.map((p) => `${p} (\`${g.column}\`)`).join(', ')
        : g.privileges.join(', ');
    return `REVOKE ${privExpr} ON ${target} FROM ${g.grantee};`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
          Артықшылықтарды басқару
        </h1>
        <p className="text-xs text-[#9BA7BC] mt-1">
          Ғаламдық, дерекқор, кесте және баған деңгейлерінде MySQL артықшылықтарын (GRANT / REVOKE) тағайындау.
        </p>
      </div>

      {/* Grant Builder Form */}
      <form
        onSubmit={handleGrantSubmit}
        className="bg-[#111622] border border-[#1F293D] rounded-lg p-5 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#1F293D] pb-3.5">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-[#EEF2F7]">Жаңа артықшылық тағайындау</h2>
          </div>
          <span className="text-xs text-[#68768F]">GRANT операторы</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
              Алушы (Пайдаланушы / Рөл)
            </label>
            <select
              value={selectedGrantee}
              onChange={(e) => setSelectedGrantee(e.target.value)}
              className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
            >
              {granteeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
              Қамту деңгейі (Scope)
            </label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as PrivilegeScope)}
              className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] focus:outline-none"
            >
              {(Object.keys(SCOPE_LABELS) as PrivilegeScope[]).map((sc) => (
                <option key={sc} value={sc}>
                  {SCOPE_LABELS[sc]}
                </option>
              ))}
            </select>
          </div>

          {scope !== 'GLOBAL' && (
            <div>
              <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                Дерекқор
              </label>
              <select
                value={selectedDb}
                onChange={(e) => handleDbChange(e.target.value)}
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
              >
                {databases.map((db) => (
                  <option key={db.name} value={db.name}>
                    {db.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(scope === 'TABLE' || scope === 'COLUMN') && (
            <div>
              <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                Кесте
              </label>
              <select
                value={selectedTable}
                onChange={(e) => handleTableChange(e.target.value)}
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
              >
                {dbTables.map((tb) => (
                  <option key={tb.name} value={tb.name}>
                    {tb.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {scope === 'COLUMN' && (
            <div>
              <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                Баған (Column)
              </label>
              <select
                value={selectedColumn}
                onChange={(e) => setSelectedColumn(e.target.value)}
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
              >
                {tableColumns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Privilege Checkboxes */}
        <div>
          <label className="block text-xs font-medium text-[#9BA7BC] mb-2">
            Тағайындалатын артықшылықтар
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {COMMON_PRIVILEGES.map((priv) => {
              const checked = selectedPrivs.includes(priv);
              return (
                <button
                  key={priv}
                  type="button"
                  onClick={() => togglePriv(priv)}
                  className={`px-3 py-2 text-xs font-mono rounded-md border text-left transition-colors ${
                    checked
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#0A0D14] border-[#1F293D] text-[#9BA7BC] hover:text-[#EEF2F7]'
                  }`}
                >
                  {priv}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#1F293D]">
          <label className="inline-flex items-center gap-2 text-xs text-[#9BA7BC] cursor-pointer">
            <input
              type="checkbox"
              checked={withGrantOption}
              onChange={(e) => setWithGrantOption(e.target.checked)}
              className="rounded border-[#26324B] bg-[#0A0D14] text-emerald-500 focus:ring-emerald-500"
            />
            <span>WITH GRANT OPTION (басқаларға беру құқығы)</span>
          </label>

          <button
            type="submit"
            disabled={submitting || selectedPrivs.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{submitting ? 'Тағайындалуда...' : 'Артықшылықты беру'}</span>
          </button>
        </div>

        <SqlCommandBox
          title="Генерацияланатын SQL командасы"
          sql={liveSqlPreview}
          onOpenInEditor={onOpenInSqlEditor}
        />
      </form>

      {/* Active Grants Table */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[#1F293D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#68768F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Алушы, дерекқор немесе құқық бойынша іздеу..."
              className="w-full h-9 pl-9 pr-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] placeholder:text-[#68768F] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0A0D14] border border-[#1F293D] rounded-md overflow-x-auto">
            {(
              [
                { id: 'ALL', label: 'Барлығы' },
                { id: 'GLOBAL', label: 'Ғаламдық' },
                { id: 'DATABASE', label: 'Дерекқор' },
                { id: 'TABLE', label: 'Кесте' },
                { id: 'COLUMN', label: 'Баған' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  scopeFilter === tab.id
                    ? 'bg-[#1A2234] text-[#EEF2F7]'
                    : 'text-[#68768F] hover:text-[#9BA7BC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D121C] text-[#68768F] border-b border-[#1F293D]">
              <tr>
                <th className="py-3 px-4 font-medium">Алушы</th>
                <th className="py-3 px-4 font-medium">Деңгей</th>
                <th className="py-3 px-4 font-medium">Нысан (Target)</th>
                <th className="py-3 px-4 font-medium">Артықшылықтар</th>
                <th className="py-3 px-4 font-medium text-right">Қайтарып алу</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F293D]">
              {filteredGrants.map((g) => (
                <tr key={g.id} className="hover:bg-[#161D2C]/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-[#EEF2F7]">{g.grantee}</td>
                  <td className="py-3 px-4 text-[#9BA7BC]">{SCOPE_LABELS[g.scope]}</td>
                  <td className="py-3 px-4 font-mono text-[#9BA7BC]">
                    {g.database}.{g.table}
                    {g.column ? ` (${g.column})` : ''}
                  </td>
                  <td className="py-3 px-4 font-mono text-emerald-400">
                    {g.privileges.join(', ')}
                    {g.withGrantOption ? ' · GRANT OPTION' : ''}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setRevokingGrant(g)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>REVOKE</span>
                    </button>
                  </td>
                </tr>
              ))}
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

      <ConfirmDialog
        open={Boolean(revokingGrant)}
        title="Артықшылықты қайтарып алу (REVOKE)"
        description={
          revokingGrant
            ? `${revokingGrant.grantee} тіркелгісінен ${revokingGrant.database}.${revokingGrant.table} нысанына берілген артықшылықтарды қайтарып алуды растайсыз ба?`
            : ''
        }
        sqlPreview={revokingGrant ? buildRevokeSql(revokingGrant) : undefined}
        confirmLabel="Қайтарып алу"
        onConfirm={async () => {
          if (!revokingGrant) return;
          const sql = await onRevoke(revokingGrant.id);
          setLastSql(sql);
          setRevokingGrant(null);
        }}
        onCancel={() => setRevokingGrant(null)}
      />
    </div>
  );
}
