import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldAlert,
} from 'lucide-react';
import type { ServerOverview } from '../types/mysql';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

interface SettingsPageProps {
  overview: ServerOverview | null;
  onTestConnection: (payload: {
    host?: string;
    port?: number;
    user?: string;
    password?: string;
    database?: string;
  }) => Promise<{ connected: boolean; error?: string; version?: string }>;
  onResetConnection: () => Promise<void>;
  onResetLocalData: () => Promise<void>;
}

export function SettingsPage({
  overview,
  onTestConnection,
  onResetConnection,
  onResetLocalData,
}: SettingsPageProps) {
  const [host, setHost] = useState(overview?.host || '');
  const [port, setPort] = useState(String(overview?.port || 3306));
  const [user, setUser] = useState(overview?.user || '');
  const [password, setPassword] = useState('');
  const [database, setDatabase] = useState(overview?.database || '');
  const [testing, setTesting] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setStatusMessage(null);
    try {
      const res = await onTestConnection({
        host: host.trim() || undefined,
        port: Number(port) || 3306,
        user: user.trim() || undefined,
        password: password || undefined,
        database: database.trim() || undefined,
      });
      setPassword('');
      if (res.connected) {
        setStatusMessage({
          type: 'success',
          text: `MySQL ${res.version || '8.0'} серверіне қосылым сәтті орнатылды.`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || 'MySQL серверіне қосылу мүмкін болмады.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Қосылым қатесі.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
          Сервер және жүйе баптаулары
        </h1>
        <p className="text-xs text-[#9BA7BC] mt-1">
          MySQL 8.0 қосылым параметрлерін басқару, қосылымды тексеру және жергілікті деректерді баптау.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Connection Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#111622] border border-[#1F293D] rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#1F293D] pb-3.5">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-[#EEF2F7]">
                MySQL 8.0 серверіне қосылым
              </h2>
            </div>
            <span
              className={`text-xs font-medium ${
                overview?.connected ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {overview?.connected ? 'Тікелей қосылым белсенді' : 'Жергілікті деректер қоры'}
            </span>
          </div>

          {statusMessage && (
            <div
              className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                Хост (MYSQL_HOST)
              </label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="127.0.0.1 немесе db.example.com"
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                Порт (MYSQL_PORT)
              </label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                Пайдаланушы (MYSQL_USER)
              </label>
              <input
                type="text"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder="root"
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
                Құпиясөз (тек сервер жадына жіберіледі)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={overview?.hasPasswordConfigured ? '•••••••• (орнатылған)' : 'Құпиясөз'}
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
              Негізгі дерекқор (MYSQL_DATABASE)
            </label>
            <input
              type="text"
              value={database}
              onChange={(e) => setDatabase(e.target.value)}
              placeholder="mysql"
              className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#1F293D]">
            <button
              type="button"
              onClick={async () => {
                await onResetConnection();
                setStatusMessage({
                  type: 'success',
                  text: 'Серверлік орта айнымалыларына қайтарылды.',
                });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded-md"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Орта айнымалыларына қайту</span>
            </button>
            <button
              type="submit"
              disabled={testing}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
              <span>{testing ? 'Тексерілуде...' : 'Қосылымды тексеру және сақтау'}</span>
            </button>
          </div>
        </form>

        {/* Architecture & Security Info */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-[#EEF2F7]">
                Серверлік конфигурация талаптары
              </h2>
            </div>
            <p className="text-xs text-[#9BA7BC] leading-relaxed">
              Қауіпсіздік стандарттарына сәйкес дерекқор тіркелгі деректері тек серверлік ортада сақталады және клиенттік браузер кодына берілмейді. Тікелей MySQL 8.0 серверіне қосылу үшін серверлік ортада келесі айнымалыларды орнатыңыз:
            </p>
            <div className="bg-[#0A0D14] border border-[#1F293D] rounded-md p-3 font-mono text-[11px] text-emerald-300 space-y-1">
              <div>MYSQL_HOST=127.0.0.1</div>
              <div>MYSQL_PORT=3306</div>
              <div>MYSQL_USER=dba_admin</div>
              <div>MYSQL_PASSWORD=••••••••</div>
              <div>MYSQL_DATABASE=ecommerce_core</div>
            </div>
          </div>

          <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#EEF2F7]">
              Жергілікті деректерді басқару
            </h2>
            <p className="text-xs text-[#9BA7BC] leading-relaxed">
              Сыртқы MySQL сервері қосылмаған кезде жасалған жергілікті өзгерістерді бастапқы күйіне келтіруге болады.
            </p>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="px-3.5 py-2 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-md transition-colors"
            >
              Жергілікті деректерді бастапқы күйге келтіру
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Жергілікті деректерді қалпына келтіру"
        description="Барлық жергілікті пайдаланушылар, артықшылықтар, рөлдер және журнал жазбалары бастапқы күйіне қайтарылады. Бұл әрекетті кері қайтару мүмкін емес."
        confirmLabel="Қалпына келтіру"
        onConfirm={async () => {
          await onResetLocalData();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
