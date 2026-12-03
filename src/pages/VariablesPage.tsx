import { useEffect, useMemo, useState } from 'react';
import { Edit3, Lock, Search, SlidersHorizontal, X } from 'lucide-react';
import type { SystemVariable } from '../types/mysql';
import { SqlCommandBox } from '../components/ui/SqlCommandBox';

interface VariablesPageProps {
  variables: SystemVariable[];
  initialSearch?: string;
  onUpdateVariable: (payload: {
    name: string;
    value: string;
    scope: 'GLOBAL' | 'SESSION';
  }) => Promise<string>;
  onOpenInSqlEditor: (sql: string) => void;
}

export function VariablesPage({
  variables,
  initialSearch = '',
  onUpdateVariable,
  onOpenInSqlEditor,
}: VariablesPageProps) {
  const [search, setSearch] = useState(initialSearch);
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'GLOBAL' | 'SESSION' | 'BOTH'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [editingVar, setEditingVar] = useState<SystemVariable | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editScope, setEditScope] = useState<'GLOBAL' | 'SESSION'>('GLOBAL');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSql, setLastSql] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  const categories = useMemo(
    () => Array.from(new Set(variables.map((v) => v.category))),
    [variables],
  );

  const filteredVariables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return variables.filter((v) => {
      if (scopeFilter !== 'ALL' && v.scope !== scopeFilter) return false;
      if (categoryFilter !== 'ALL' && v.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.value.toLowerCase().includes(q) ||
        v.descriptionKk.toLowerCase().includes(q)
      );
    });
  }, [variables, search, scopeFilter, categoryFilter]);

  const openEdit = (v: SystemVariable) => {
    setEditingVar(v);
    setEditValue(v.value);
    setEditScope(v.scope === 'SESSION' ? 'SESSION' : 'GLOBAL');
    setErrorMsg(null);
  };

  const previewEditSql = useMemo(() => {
    if (!editingVar) return '';
    const isNum = editingVar.dataType === 'number' && /^\d+$/.test(editValue.trim());
    const formatted = isNum ? editValue.trim() : `'${editValue.trim()}'`;
    return `SET ${editScope} ${editingVar.name} = ${formatted};`;
  }, [editingVar, editValue, editScope]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVar) return;
    setErrorMsg(null);
    setSaving(true);
    try {
      const sql = await onUpdateVariable({
        name: editingVar.name,
        value: editValue.trim(),
        scope: editScope,
      });
      setLastSql(sql);
      setEditingVar(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Айнымалыны жаңарту сәтсіз.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
          Жүйелік айнымалылар
        </h1>
        <p className="text-xs text-[#9BA7BC] mt-1">
          MySQL серверінің GLOBAL және SESSION деңгейіндегі конфигурациялық айнымалыларын қарау және басқару.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#68768F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Айнымалы атауы немесе сипаттамасы бойынша іздеу..."
            className="w-full h-9 pl-9 pr-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] placeholder:text-[#68768F] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#0A0D14] border border-[#1F293D] rounded-md">
            {(['ALL', 'GLOBAL', 'SESSION', 'BOTH'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScopeFilter(sc)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  scopeFilter === sc
                    ? 'bg-[#1A2234] text-[#EEF2F7]'
                    : 'text-[#68768F] hover:text-[#9BA7BC]'
                }`}
              >
                {sc === 'ALL' ? 'Барлығы' : sc === 'BOTH' ? 'GLOBAL + SESSION' : sc}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs text-[#9BA7BC] focus:outline-none"
          >
            <option value="ALL">Барлық санаттар</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Variables Table */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D121C] text-[#68768F] border-b border-[#1F293D]">
              <tr>
                <th className="py-3 px-4 font-medium">Айнымалы атауы</th>
                <th className="py-3 px-4 font-medium">Ағымдағы мәні</th>
                <th className="py-3 px-4 font-medium">Қолданылу аясы</th>
                <th className="py-3 px-4 font-medium">Сипаттамасы</th>
                <th className="py-3 px-4 font-medium text-right">Өзгерту</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F293D]">
              {filteredVariables.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#68768F]">
                    Іздеу шартына сәйкес айнымалы табылмады.
                  </td>
                </tr>
              ) : (
                filteredVariables.map((v) => (
                  <tr key={v.name} className="hover:bg-[#161D2C]/60 transition-colors">
                    <td className="py-3 px-4 align-top">
                      <div className="font-mono font-medium text-[#EEF2F7]">{v.name}</div>
                      <div className="text-[11px] text-[#68768F] mt-0.5">{v.category}</div>
                    </td>
                    <td className="py-3 px-4 align-top max-w-[260px]">
                      <div className="font-mono text-emerald-400 break-all tabular-nums">
                        {v.value}
                      </div>
                      <div className="text-[11px] text-[#68768F] font-mono mt-0.5">
                        Әдепкі: {v.defaultValue}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top font-mono text-[#9BA7BC] whitespace-nowrap">
                      {v.scope === 'BOTH' ? 'GLOBAL / SESSION' : v.scope}
                    </td>
                    <td className="py-3 px-4 align-top text-[#9BA7BC] leading-relaxed max-w-md">
                      {v.descriptionKk}
                    </td>
                    <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                      {v.readOnly ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#68768F]">
                          <Lock className="w-3 h-3" />
                          <span>Тек оқу</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEdit(v)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1E273B] border border-[#26324B] rounded transition-colors"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Өңдеу</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {lastSql && (
        <SqlCommandBox
          title="Орындалған SET командасы"
          sql={lastSql}
          onOpenInEditor={onOpenInSqlEditor}
        />
      )}

      {/* Edit Variable Modal */}
      {editingVar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg bg-[#111622] border border-[#26324B] rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1F293D]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold font-mono text-[#EEF2F7]">
                  {editingVar.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingVar(null)}
                className="text-[#68768F] hover:text-[#EEF2F7] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <p className="text-xs text-[#9BA7BC] leading-relaxed">
                {editingVar.descriptionKk}
              </p>

              {errorMsg && (
                <div className="p-3 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-md">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                  Деңгей (Scope)
                </label>
                <select
                  value={editScope}
                  onChange={(e) => setEditScope(e.target.value as 'GLOBAL' | 'SESSION')}
                  disabled={editingVar.scope !== 'BOTH'}
                  className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none disabled:opacity-60"
                >
                  {(editingVar.scope === 'BOTH' || editingVar.scope === 'GLOBAL') && (
                    <option value="GLOBAL">GLOBAL</option>
                  )}
                  {(editingVar.scope === 'BOTH' || editingVar.scope === 'SESSION') && (
                    <option value="SESSION">SESSION</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                  Жаңа мәні
                </label>
                {editingVar.dataType === 'enum' && editingVar.options ? (
                  <select
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                  >
                    {editingVar.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={editingVar.dataType === 'number' ? 'number' : 'text'}
                    required
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
                  />
                )}
              </div>

              <div className="bg-[#0A0D14] border border-[#1F293D] rounded-md p-3">
                <div className="text-[11px] text-[#68768F] mb-1">Орындалатын SQL командасы</div>
                <pre className="text-xs font-mono text-emerald-300 break-all whitespace-pre-wrap">
                  {previewEditSql}
                </pre>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#1F293D]">
                <button
                  type="button"
                  onClick={() => setEditingVar(null)}
                  className="px-4 py-2 text-xs font-medium text-[#9BA7BC] bg-[#161D2C] border border-[#26324B] rounded-md"
                >
                  Болдырмау
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md disabled:opacity-50"
                >
                  {saving ? 'Сақталуда...' : 'Қолдану'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
