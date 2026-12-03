import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eraser,
  Play,
  Terminal,
} from 'lucide-react';
import type { SqlExecutionResult, SqlHistoryEntry } from '../types/mysql';

interface SqlEditorPageProps {
  initialQuery: string;
  history: SqlHistoryEntry[];
  onExecute: (query: string) => Promise<SqlExecutionResult>;
}

const SQL_EXAMPLES: Array<{ label: string; category: string; sql: string }> = [
  {
    label: 'CREATE USER',
    category: 'Тіркелгі',
    sql: "CREATE USER 'reporting_svc'@'10.0.8.%' IDENTIFIED WITH caching_sha2_password BY 'SecurePass#2026';",
  },
  {
    label: 'ALTER USER',
    category: 'Тіркелгі',
    sql: "ALTER USER 'app_backend'@'10.0.2.%' WITH MAX_QUERIES_PER_HOUR 150000 MAX_USER_CONNECTIONS 80;",
  },
  {
    label: 'DROP USER',
    category: 'Тіркелгі',
    sql: "DROP USER IF EXISTS 'temp_contractor'@'172.16.0.%';",
  },
  {
    label: 'GRANT',
    category: 'Артықшылық',
    sql: "GRANT SELECT, INSERT, UPDATE ON `ecommerce_core`.* TO 'app_backend'@'10.0.2.%';",
  },
  {
    label: 'REVOKE',
    category: 'Артықшылық',
    sql: "REVOKE INSERT ON `ecommerce_core`.* FROM 'app_backend'@'10.0.2.%';",
  },
  {
    label: 'CREATE ROLE',
    category: 'Рөлдер',
    sql: "CREATE ROLE 'bi_analytics_ro';",
  },
  {
    label: 'SET DEFAULT ROLE',
    category: 'Рөлдер',
    sql: "SET DEFAULT ROLE 'developer_rw' TO 'app_backend'@'10.0.2.%';",
  },
  {
    label: 'SHOW VARIABLES',
    category: 'Сервер',
    sql: "SHOW VARIABLES LIKE '%timeout%';",
  },
  {
    label: 'SHOW GRANTS',
    category: 'Артықшылық',
    sql: "SHOW GRANTS FOR 'app_backend'@'10.0.2.%';",
  },
  {
    label: 'SELECT mysql.user',
    category: 'Сұрау',
    sql: 'SELECT User, Host, plugin, account_locked FROM mysql.user;',
  },
];

const SQL_KEYWORDS = new Set([
  'SELECT',
  'FROM',
  'WHERE',
  'LIKE',
  'SHOW',
  'VARIABLES',
  'GRANTS',
  'FOR',
  'DATABASES',
  'TABLES',
  'CREATE',
  'ALTER',
  'DROP',
  'USER',
  'ROLE',
  'IF',
  'NOT',
  'EXISTS',
  'IDENTIFIED',
  'WITH',
  'BY',
  'GRANT',
  'REVOKE',
  'ON',
  'TO',
  'SET',
  'DEFAULT',
  'GLOBAL',
  'SESSION',
  'ACCOUNT',
  'LOCK',
  'UNLOCK',
  'PASSWORD',
  'EXPIRE',
  'OPTION',
  'MAX_QUERIES_PER_HOUR',
  'MAX_UPDATES_PER_HOUR',
  'MAX_CONNECTIONS_PER_HOUR',
  'MAX_USER_CONNECTIONS',
  'ALL',
  'PRIVILEGES',
  'NONE',
]);

function renderHighlightedSql(code: string) {
  const tokenRegex = /('[^']*'|`[^`]*`|\b\d+\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  const parts: Array<{ text: string; type: 'keyword' | 'string' | 'ident' | 'number' | 'plain' }> = [];
  let lastIndex = 0;

  for (const match of code.matchAll(tokenRegex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      parts.push({ text: code.slice(lastIndex, idx), type: 'plain' });
    }
    const token = match[0];
    if (token.startsWith("'")) {
      parts.push({ text: token, type: 'string' });
    } else if (token.startsWith('`')) {
      parts.push({ text: token, type: 'ident' });
    } else if (/^\d+$/.test(token)) {
      parts.push({ text: token, type: 'number' });
    } else if (SQL_KEYWORDS.has(token.toUpperCase())) {
      parts.push({ text: token, type: 'keyword' });
    } else {
      parts.push({ text: token, type: 'plain' });
    }
    lastIndex = idx + token.length;
  }

  if (lastIndex < code.length) {
    parts.push({ text: code.slice(lastIndex), type: 'plain' });
  }

  return parts.map((p, i) => {
    if (p.type === 'keyword') {
      return (
        <span key={i} className="text-emerald-400 font-semibold">
          {p.text}
        </span>
      );
    }
    if (p.type === 'string') {
      return (
        <span key={i} className="text-amber-300">
          {p.text}
        </span>
      );
    }
    if (p.type === 'ident') {
      return (
        <span key={i} className="text-sky-300">
          {p.text}
        </span>
      );
    }
    if (p.type === 'number') {
      return (
        <span key={i} className="text-purple-300">
          {p.text}
        </span>
      );
    }
    return (
      <span key={i} className="text-[#EEF2F7]">
        {p.text}
      </span>
    );
  });
}

export function SqlEditorPage({ initialQuery, history, onExecute }: SqlEditorPageProps) {
  const [query, setQuery] = useState(
    initialQuery || "SHOW GRANTS FOR 'app_backend'@'10.0.2.%';",
  );
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SqlExecutionResult | null>(null);
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const highlightedNodes = useMemo(() => renderHighlightedSql(query), [query]);

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await onExecute(query);
      setResult(res);
    } finally {
      setRunning(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(query);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
            SQL команда орталығы
          </h1>
          <p className="text-xs text-[#9BA7BC] mt-1">
            SQL командаларын жазу, синтаксистік тексеру және нәтижелерді кесте түрінде талдау.
          </p>
        </div>
      </div>

      {/* Examples Strip */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#9BA7BC] mb-3">
          <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
          <span>Дайын SQL команда үлгілері</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SQL_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => setQuery(ex.sql)}
              className="px-2.5 py-1.5 text-xs font-mono bg-[#0A0D14] hover:bg-[#161D2C] text-[#EEF2F7] border border-[#26324B] hover:border-emerald-500/40 rounded transition-colors"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Editor & Output */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#1F293D] bg-[#0D121C]">
              <div className="flex items-center gap-2 text-xs font-medium text-[#9BA7BC]">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>SQL редакторы</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Көшірілді' : 'Көшіру'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResult(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded transition-colors"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Тазалау</span>
                </button>
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded transition-colors disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{running ? 'Орындалуда...' : 'Орындау'}</span>
                </button>
              </div>
            </div>

            {/* Layered Syntax Highlighted Editor */}
            <div className="relative h-52 bg-[#080B11] font-mono text-[13px] leading-6">
              <pre
                ref={preRef}
                aria-hidden="true"
                className="absolute inset-0 p-4 m-0 overflow-auto whitespace-pre-wrap break-words pointer-events-none font-mono text-[13px] leading-6"
              >
                {highlightedNodes}
                {query.endsWith('\n') ? ' ' : ''}
              </pre>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onScroll={(e) => {
                  if (preRef.current) {
                    preRef.current.scrollTop = e.currentTarget.scrollTop;
                    preRef.current.scrollLeft = e.currentTarget.scrollLeft;
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleRun();
                  }
                }}
                spellCheck={false}
                placeholder="SQL командасын енгізіңіз... (Ctrl+Enter — орындау)"
                className="relative w-full h-full p-4 bg-transparent text-transparent caret-emerald-400 resize-none focus:outline-none font-mono text-[13px] leading-6 selection:bg-emerald-500/25"
              />
            </div>
          </div>

          {/* Execution Status & Results */}
          {result && (
            <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1F293D] flex flex-wrap items-center justify-between gap-2 bg-[#0D121C]">
                <div className="flex items-center gap-2 text-xs">
                  {result.status === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span
                    className={
                      result.status === 'success'
                        ? 'text-emerald-300 font-medium'
                        : 'text-rose-300 font-medium'
                    }
                  >
                    {result.message}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[#68768F] font-mono tabular-nums">
                  <span>{result.source === 'mysql' ? 'MySQL 8.0' : 'Жергілікті'}</span>
                  <span>·</span>
                  <span>{result.durationMs} мс</span>
                </div>
              </div>

              {result.status === 'success' && result.columns.length > 0 && (
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0A0D14] text-[#9BA7BC] border-b border-[#1F293D] sticky top-0">
                      <tr>
                        {result.columns.map((col) => (
                          <th key={col} className="py-2.5 px-4 font-mono font-medium whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1F293D]">
                      {result.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-[#161D2C]/50">
                          {result.columns.map((col) => (
                            <td
                              key={col}
                              className="py-2.5 px-4 font-mono text-[#EEF2F7] whitespace-nowrap tabular-nums"
                            >
                              {row[col] === null || row[col] === undefined
                                ? 'NULL'
                                : String(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Command History Panel */}
        <div className="lg:col-span-4 bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden flex flex-col max-h-[540px]">
          <div className="px-4 py-3 border-b border-[#1F293D] flex items-center gap-2 text-xs font-semibold text-[#EEF2F7] bg-[#0D121C]">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Командалар тарихы ({history.length})</span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[#1F293D]">
            {history.length === 0 ? (
              <div className="p-6 text-xs text-center text-[#68768F]">
                Орындалған сұраулар осында сақталады.
              </div>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setQuery(item.query)}
                  className="w-full text-left px-4 py-3 hover:bg-[#161D2C]/70 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                    <span
                      className={
                        item.status === 'success' ? 'text-emerald-400' : 'text-rose-400'
                      }
                    >
                      {item.status === 'success' ? 'Сәтті' : 'Қате'}
                    </span>
                    <span className="font-mono text-[#68768F] tabular-nums">
                      {item.durationMs} мс · {item.rowCount} жол
                    </span>
                  </div>
                  <div className="font-mono text-xs text-[#EEF2F7] line-clamp-2 break-all">
                    {item.query}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
