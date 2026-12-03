import { useEffect, useMemo, useState } from 'react';
import { Gauge, RotateCcw, Save } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MySQLUser, ResourceLimits } from '../types/mysql';
import { SqlCommandBox } from '../components/ui/SqlCommandBox';

interface ResourceLimitsPageProps {
  users: MySQLUser[];
  onSaveLimits: (userId: string, limits: ResourceLimits) => Promise<string>;
  onOpenInSqlEditor: (sql: string) => void;
}

export function ResourceLimitsPage({
  users,
  onSaveLimits,
  onOpenInSqlEditor,
}: ResourceLimitsPageProps) {
  const [selectedUserId, setSelectedUserId] = useState(users[1]?.id || users[0]?.id || '');
  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || users[0],
    [users, selectedUserId],
  );

  const [limits, setLimits] = useState<ResourceLimits>(
    selectedUser?.limits || {
      maxQueriesPerHour: 0,
      maxUpdatesPerHour: 0,
      maxConnectionsPerHour: 0,
      maxUserConnections: 0,
    },
  );
  const [saving, setSaving] = useState(false);
  const [lastSql, setLastSql] = useState<string | null>(null);

  useEffect(() => {
    if (selectedUser) {
      setLimits({ ...selectedUser.limits });
    }
  }, [selectedUser]);

  const liveSql = useMemo(() => {
    if (!selectedUser) return '';
    return `ALTER USER '${selectedUser.username}'@'${selectedUser.host}' WITH MAX_QUERIES_PER_HOUR ${limits.maxQueriesPerHour} MAX_UPDATES_PER_HOUR ${limits.maxUpdatesPerHour} MAX_CONNECTIONS_PER_HOUR ${limits.maxConnectionsPerHour} MAX_USER_CONNECTIONS ${limits.maxUserConnections};`;
  }, [selectedUser, limits]);

  const chartData = useMemo(
    () =>
      users
        .filter((u) => u.username !== 'root')
        .map((u) => ({
          name: u.username,
          queriesK: Math.round(u.limits.maxQueriesPerHour / 1000),
          updatesK: Math.round(u.limits.maxUpdatesPerHour / 1000),
          conns: u.limits.maxUserConnections,
        })),
    [users],
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSaving(true);
    try {
      const sql = await onSaveLimits(selectedUser.id, limits);
      setLastSql(sql);
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset: 'unlimited' | 'standard' | 'strict') => {
    if (preset === 'unlimited') {
      setLimits({
        maxQueriesPerHour: 0,
        maxUpdatesPerHour: 0,
        maxConnectionsPerHour: 0,
        maxUserConnections: 0,
      });
    } else if (preset === 'standard') {
      setLimits({
        maxQueriesPerHour: 60000,
        maxUpdatesPerHour: 20000,
        maxConnectionsPerHour: 1500,
        maxUserConnections: 25,
      });
    } else {
      setLimits({
        maxQueriesPerHour: 10000,
        maxUpdatesPerHour: 1000,
        maxConnectionsPerHour: 120,
        maxUserConnections: 5,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
          Ресурстарды шектеу
        </h1>
        <p className="text-xs text-[#9BA7BC] mt-1">
          Әрбір MySQL пайдаланушысы үшін сағаттық сұраулар, жаңартулар және параллель қосылым шектеулерін орнату (0 — шектеусіз).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Editor */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-6 bg-[#111622] border border-[#1F293D] rounded-lg p-5 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#1F293D] pb-3.5">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-[#EEF2F7]">Пайдаланушы лимиттері</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('strict')}
                className="px-2 py-1 text-[11px] bg-[#161D2C] hover:bg-[#1E273B] text-[#9BA7BC] rounded border border-[#26324B]"
              >
                Қатаң
              </button>
              <button
                type="button"
                onClick={() => applyPreset('standard')}
                className="px-2 py-1 text-[11px] bg-[#161D2C] hover:bg-[#1E273B] text-[#9BA7BC] rounded border border-[#26324B]"
              >
                Стандартты
              </button>
              <button
                type="button"
                onClick={() => applyPreset('unlimited')}
                className="px-2 py-1 text-[11px] bg-[#161D2C] hover:bg-[#1E273B] text-[#9BA7BC] rounded border border-[#26324B]"
              >
                Шектеусіз
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9BA7BC] mb-1.5">
              Пайдаланушы тіркелгісі
            </label>
            <select
              value={selectedUser?.id || ''}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] focus:outline-none"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  '{u.username}'@'{u.host}'
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-[#EEF2F7] mb-1">
                MAX_QUERIES_PER_HOUR
              </label>
              <p className="text-[11px] text-[#68768F] mb-1.5">Сағаттық сұраулар шегі</p>
              <input
                type="number"
                min={0}
                value={limits.maxQueriesPerHour}
                onChange={(e) =>
                  setLimits((p) => ({ ...p, maxQueriesPerHour: Number(e.target.value) || 0 }))
                }
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-[#EEF2F7] mb-1">
                MAX_UPDATES_PER_HOUR
              </label>
              <p className="text-[11px] text-[#68768F] mb-1.5">Сағаттық жаңартулар шегі</p>
              <input
                type="number"
                min={0}
                value={limits.maxUpdatesPerHour}
                onChange={(e) =>
                  setLimits((p) => ({ ...p, maxUpdatesPerHour: Number(e.target.value) || 0 }))
                }
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-[#EEF2F7] mb-1">
                MAX_CONNECTIONS_PER_HOUR
              </label>
              <p className="text-[11px] text-[#68768F] mb-1.5">Сағаттық қосылымдар саны</p>
              <input
                type="number"
                min={0}
                value={limits.maxConnectionsPerHour}
                onChange={(e) =>
                  setLimits((p) => ({ ...p, maxConnectionsPerHour: Number(e.target.value) || 0 }))
                }
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-[#EEF2F7] mb-1">
                MAX_USER_CONNECTIONS
              </label>
              <p className="text-[11px] text-[#68768F] mb-1.5">Бір мезгілдегі қосылымдар</p>
              <input
                type="number"
                min={0}
                value={limits.maxUserConnections}
                onChange={(e) =>
                  setLimits((p) => ({ ...p, maxUserConnections: Number(e.target.value) || 0 }))
                }
                className="w-full h-9 px-3 bg-[#0A0D14] border border-[#26324B] focus:border-emerald-500 rounded-md text-xs font-mono text-[#EEF2F7] tabular-nums focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#1F293D]">
            <button
              type="button"
              onClick={() => selectedUser && setLimits({ ...selectedUser.limits })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded-md"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Қалпына келтіру</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Сақталуда...' : 'Лимиттерді сақтау'}</span>
            </button>
          </div>
        </form>

        {/* Visual Comparison Chart */}
        <div className="lg:col-span-6 bg-[#111622] border border-[#1F293D] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#EEF2F7]">
              Тіркелгілер бойынша сағаттық квоталар (мың сұрау)
            </h2>
            <p className="text-xs text-[#68768F] mt-0.5">
              MAX_QUERIES_PER_HOUR және MAX_UPDATES_PER_HOUR салыстырмалы диаграммасы
            </p>
          </div>

          <div className="h-64 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F293D" vertical={false} />
                <XAxis dataKey="name" stroke="#68768F" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#68768F" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D121C',
                    borderColor: '#26324B',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#EEF2F7',
                  }}
                  formatter={(val, name) => [
                    `${val ?? 0}K`,
                    name === 'queriesK' ? 'Сұрау/сағ' : 'Жаңарту/сағ',
                  ]}
                />
                <Bar dataKey="queriesK" fill="#10B981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="updatesK" fill="#3B82F6" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Overview Table of All Users' Resource Limits */}
      <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1F293D] text-sm font-semibold text-[#EEF2F7]">
          Барлық тіркелгілердің ресурс шектеулері
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D121C] text-[#68768F] border-b border-[#1F293D]">
              <tr>
                <th className="py-3 px-4 font-medium">Тіркелгі</th>
                <th className="py-3 px-4 font-medium text-right">MAX_QUERIES_PER_HOUR</th>
                <th className="py-3 px-4 font-medium text-right">MAX_UPDATES_PER_HOUR</th>
                <th className="py-3 px-4 font-medium text-right">MAX_CONNECTIONS_PER_HOUR</th>
                <th className="py-3 px-4 font-medium text-right">MAX_USER_CONNECTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F293D]">
              {users.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => setSelectedUserId(u.id)}
                  className={`cursor-pointer transition-colors ${
                    u.id === selectedUser?.id ? 'bg-[#161D2C]' : 'hover:bg-[#161D2C]/60'
                  }`}
                >
                  <td className="py-3 px-4 font-mono text-[#EEF2F7]">
                    '{u.username}'@'{u.host}'
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#9BA7BC]">
                    {u.limits.maxQueriesPerHour === 0
                      ? 'Шектеусіз'
                      : u.limits.maxQueriesPerHour.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#9BA7BC]">
                    {u.limits.maxUpdatesPerHour === 0
                      ? 'Шектеусіз'
                      : u.limits.maxUpdatesPerHour.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#9BA7BC]">
                    {u.limits.maxConnectionsPerHour === 0
                      ? 'Шектеусіз'
                      : u.limits.maxConnectionsPerHour.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-400">
                    {u.limits.maxUserConnections === 0
                      ? 'Шектеусіз'
                      : u.limits.maxUserConnections.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {liveSql && (
        <SqlCommandBox
          title={lastSql ? 'Орындалған SQL командасы' : 'Генерацияланған SQL командасы'}
          sql={lastSql || liveSql}
          onOpenInEditor={onOpenInSqlEditor}
        />
      )}
    </div>
  );
}
