import {
  Activity,
  ArrowUpRight,
  Database,
  KeyRound,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActivityLogEntry, ServerOverview } from '../types/mysql';
import type { NavSectionId } from '../components/layout/AppShell';

interface DashboardPageProps {
  overview: ServerOverview | null;
  activities: ActivityLogEntry[];
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (section: NavSectionId) => void;
  onQuickCreateUser: () => void;
}

function formatUptimeKk(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days} күн ${hours} сағ`;
  if (hours > 0) return `${hours} сағ ${mins} мин`;
  return `${mins} мин`;
}

function formatDateKk(iso: string): string {
  try {
    return new Intl.DateTimeFormat('kk-KZ', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function DashboardPage({
  overview,
  activities,
  loading,
  onRefresh,
  onNavigate,
  onQuickCreateUser,
}: DashboardPageProps) {
  if (!overview) {
    return (
      <div className="space-y-6">
        <div className="h-24 bg-[#111622] border border-[#1F293D] rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#111622] border border-[#1F293D] rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const connectionUsagePct = Math.min(
    100,
    Math.round((overview.activeConnections / Math.max(1, overview.maxConnections)) * 100),
  );

  return (
    <div className="space-y-6">
      {/* Page Header & Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
            Сервер күйі және шолу
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9BA7BC] mt-1.5">
            <span className={overview.connected ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
              {overview.connected ? 'Тікелей MySQL 8.0 сервері' : 'Жергілікті деректер қоры'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{overview.host}:{overview.port}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">v{overview.version.split('-')[0]}</span>
            <span aria-hidden="true">·</span>
            <span>Жұмыс уақыты: {formatUptimeKk(overview.uptimeSeconds)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#111622] hover:bg-[#161D2C] border border-[#1F293D] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Жаңарту</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sql')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1E273B] border border-[#26324B] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>SQL редакторы</span>
          </button>
          <button
            type="button"
            onClick={onQuickCreateUser}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Пайдаланушы қосу</span>
          </button>
        </div>
      </div>

      {/* Connection Diagnostic Notice when running on local state */}
      {!overview.connected && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-[#111622] border border-[#26324B] rounded-lg">
          <div className="text-xs text-[#9BA7BC] leading-relaxed">
            <span className="font-medium text-amber-300">Сыртқы MySQL серверіне қосылым жоқ:</span>{' '}
            {overview.connectionError || 'MYSQL_HOST және MYSQL_USER бапталмаған.'} Барлық операциялар
            жергілікті дерекқор күйінде сақталады.
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap shrink-0 inline-flex items-center gap-1"
          >
            <span>Қосылымды баптау</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#9BA7BC]">
            <span>Сервер күйі</span>
            <Server className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-lg font-semibold text-[#EEF2F7]">
            {overview.connected ? 'Қосулы' : 'Жергілікті'}
          </div>
          <div className="mt-1 text-xs text-[#68768F] font-mono tabular-nums">
            {formatUptimeKk(overview.uptimeSeconds)}
          </div>
        </div>

        <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#9BA7BC]">
            <span>Белсенді қосылымдар</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-lg font-semibold text-[#EEF2F7] font-mono tabular-nums">
            {overview.activeConnections} / {overview.maxConnections}
          </div>
          <div className="mt-1 text-xs text-[#68768F] tabular-nums">
            Жүктеме: {connectionUsagePct}%
          </div>
        </div>

        <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#9BA7BC]">
            <span>Пайдаланушылар</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-lg font-semibold text-[#EEF2F7] font-mono tabular-nums">
            {overview.totalUsers}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('users')}
            className="mt-1 text-xs text-emerald-400 hover:text-emerald-300"
          >
            Тізімді ашу
          </button>
        </div>

        <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#9BA7BC]">
            <span>Дерекқорлар</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-lg font-semibold text-[#EEF2F7] font-mono tabular-nums">
            {overview.totalDatabases}
          </div>
          <div className="mt-1 text-xs text-[#68768F]">utf8mb4 схемалары</div>
        </div>

        <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#9BA7BC]">
            <span>Рөлдер саны</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-lg font-semibold text-[#EEF2F7] font-mono tabular-nums">
            {overview.totalRoles}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('roles')}
            className="mt-1 text-xs text-emerald-400 hover:text-emerald-300"
          >
            Рөлдерді басқару
          </button>
        </div>

        <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#9BA7BC]">
            <span>Артықшылықтар</span>
            <KeyRound className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-lg font-semibold text-[#EEF2F7] font-mono tabular-nums">
            {overview.totalPrivileges}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('privileges')}
            className="mt-1 text-xs text-emerald-400 hover:text-emerald-300"
          >
            Құқықтарды баптау
          </button>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Queries Per Second Area Chart */}
        <div className="lg:col-span-2 bg-[#111622] border border-[#1F293D] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#EEF2F7]">
                Сұраулар қарқындылығы (QPS) және қосылымдар
              </h2>
              <p className="text-xs text-[#68768F] mt-0.5">
                Соңғы 12 сағаттағы сервер жүктемесінің серпіні
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              {overview.resourceSeries[overview.resourceSeries.length - 1]?.queriesPerSec || 0} сұр/сек
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview.resourceSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="qpsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F293D" vertical={false} />
                <XAxis dataKey="time" stroke="#68768F" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#68768F" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D121C',
                    borderColor: '#26324B',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#EEF2F7',
                  }}
                  formatter={(value, name) => [
                    value ?? 0,
                    name === 'queriesPerSec' ? 'Сұрау/сек' : 'Қосылымдар',
                  ]}
                  labelFormatter={(label) => `Уақыт: ${label}`}
                />
                <Area
                  type="monotone"
                  dataKey="queriesPerSec"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#qpsFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Buffer Pool & Connections Bar Chart */}
        <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#EEF2F7]">
              InnoDB Buffer Pool жүктемесі (%)
            </h2>
            <p className="text-xs text-[#68768F] mt-0.5">
              Жад кэшін пайдалану тиімділігі
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.resourceSeries.slice(-6)} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F293D" vertical={false} />
                <XAxis dataKey="time" stroke="#68768F" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} stroke="#68768F" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D121C',
                    borderColor: '#26324B',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#EEF2F7',
                  }}
                  formatter={(value) => [`${value ?? 0}%`, 'Buffer Pool']}
                />
                <Bar dataKey="bufferPoolPct" fill="#10B981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Split: Databases & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Databases Table */}
        <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1F293D] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#EEF2F7]">Дерекқор схемалары</h2>
            <button
              type="button"
              onClick={() => onNavigate('utilities')}
              className="text-xs text-emerald-400 hover:text-emerald-300"
            >
              Резервтік көшірме (mysqldump)
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0D121C] text-[#68768F] border-b border-[#1F293D]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Дерекқор</th>
                  <th className="py-2.5 px-4 font-medium">Кодтау</th>
                  <th className="py-2.5 px-4 font-medium text-right">Кестелер</th>
                  <th className="py-2.5 px-4 font-medium text-right">Көлемі (MB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F293D]">
                {overview.databases.map((db) => (
                  <tr key={db.name} className="hover:bg-[#161D2C]/60 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#EEF2F7]">{db.name}</td>
                    <td className="py-2.5 px-4 text-[#9BA7BC] font-mono">{db.charset}</td>
                    <td className="py-2.5 px-4 text-right text-[#9BA7BC] font-mono tabular-nums">
                      {db.tablesCount}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#EEF2F7] font-mono tabular-nums">
                      {db.sizeMb > 0 ? db.sizeMb.toFixed(1) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1F293D] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#EEF2F7]">Соңғы әкімшілік әрекеттер</h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs text-emerald-400 hover:text-emerald-300"
            >
              Толық тарих
            </button>
          </div>
          <div className="divide-y divide-[#1F293D]">
            {activities.slice(0, 5).map((act) => (
              <div key={act.id} className="px-5 py-3 hover:bg-[#161D2C]/40 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#EEF2F7]">{act.action}</span>
                  <span className="text-[11px] text-[#68768F] tabular-nums shrink-0">
                    {formatDateKk(act.timestamp)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[#9BA7BC] mt-1">
                  <span className="font-mono text-emerald-400/90 truncate">{act.target}</span>
                  <span aria-hidden="true">·</span>
                  <span>{act.source === 'mysql' ? 'MySQL 8.0' : 'Жергілікті'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[#9BA7BC]">
          Жылдам өту: жүйелік айнымалыларды тексеру немесе ресурс шектеулерін баптау
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('privileges')}
            className="px-3 py-1.5 text-xs font-medium text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1E273B] border border-[#26324B] rounded-md transition-colors whitespace-nowrap"
          >
            Артықшылық тағайындау
          </button>
          <button
            type="button"
            onClick={() => onNavigate('limits')}
            className="px-3 py-1.5 text-xs font-medium text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1E273B] border border-[#26324B] rounded-md transition-colors whitespace-nowrap"
          >
            Ресурстарды шектеу
          </button>
          <button
            type="button"
            onClick={() => onNavigate('variables')}
            className="px-3 py-1.5 text-xs font-medium text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1E273B] border border-[#26324B] rounded-md transition-colors whitespace-nowrap"
          >
            Жүйелік айнымалылар
          </button>
        </div>
      </div>
    </div>
  );
}
