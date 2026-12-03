import { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, History, Search, Terminal } from 'lucide-react';
import type { ActivityLogEntry } from '../types/mysql';

interface HistoryPageProps {
  activities: ActivityLogEntry[];
  onOpenInSqlEditor: (sql: string) => void;
}

const CATEGORY_LABELS: Record<ActivityLogEntry['category'], string> = {
  user: 'Пайдаланушы',
  privilege: 'Артықшылық',
  role: 'Рөл',
  limits: 'Лимит',
  variable: 'Айнымалы',
  sql: 'SQL',
  connection: 'Қосылым',
};

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('kk-KZ', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function HistoryPage({ activities, onOpenInSqlEditor }: HistoryPageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityLogEntry['category']>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.action.toLowerCase().includes(q) ||
        a.target.toLowerCase().includes(q) ||
        a.sql.toLowerCase().includes(q) ||
        a.actor.toLowerCase().includes(q)
      );
    });
  }, [activities, search, categoryFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
          Әрекеттер тарихы және аудит журналы
        </h1>
        <p className="text-xs text-[#9BA7BC] mt-1">
          Барлық әкімшілік операциялардың, орындалған SQL командаларының және дерек көздерінің хронологиялық журналы.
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
            placeholder="Әрекет, нысан немесе SQL бойынша іздеу..."
            className="w-full h-9 pl-9 pr-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs text-[#EEF2F7] placeholder:text-[#68768F] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0A0D14] border border-[#1F293D] rounded-md overflow-x-auto">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-[#1A2234] text-[#EEF2F7]'
                : 'text-[#68768F] hover:text-[#9BA7BC]'
            }`}
          >
            Барлығы
          </button>
          {(Object.keys(CATEGORY_LABELS) as ActivityLogEntry['category'][]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#1A2234] text-[#EEF2F7]'
                  : 'text-[#68768F] hover:text-[#9BA7BC]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline Table */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1F293D] flex items-center gap-2 text-xs font-semibold text-[#EEF2F7]">
          <History className="w-4 h-4 text-emerald-400" />
          <span>Тіркелген оқиғалар ({filtered.length})</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#68768F]">
            Іздеу шартына сәйкес журнал жазбасы табылмады.
          </div>
        ) : (
          <div className="divide-y divide-[#1F293D]">
            {filtered.map((item) => (
              <div key={item.id} className="p-4 hover:bg-[#161D2C]/40 transition-colors space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    {item.status === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    )}
                    <span className="font-medium text-[#EEF2F7]">{item.action}</span>
                    <span className="text-[#68768F]">·</span>
                    <span className="text-[#9BA7BC]">{CATEGORY_LABELS[item.category]}</span>
                    <span className="text-[#68768F]">·</span>
                    <span className="font-mono text-emerald-400">{item.target}</span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[#68768F] tabular-nums">
                    <span>{item.source === 'mysql' ? 'MySQL 8.0' : 'Жергілікті дерекқор'}</span>
                    <span>{formatDateTime(item.timestamp)}</span>
                  </div>
                </div>

                {item.sql && (
                  <div className="flex items-center justify-between gap-3 bg-[#0A0D14] border border-[#1F293D] rounded px-3 py-2">
                    <code className="text-[11px] font-mono text-[#C9D3E3] break-all">
                      {item.sql}
                    </code>
                    <button
                      type="button"
                      onClick={() => onOpenInSqlEditor(item.sql)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded shrink-0"
                    >
                      <Terminal className="w-3 h-3" />
                      <span>Ашу</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
