import mysql, { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export interface MySQLConnectionSettings {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export interface ConnectionStatusInfo {
  connected: boolean;
  host: string;
  port: number;
  user: string;
  database: string;
  hasPasswordConfigured: boolean;
  version?: string;
  uptimeSeconds?: number;
  activeConnections?: number;
  error?: string;
}

let activePool: Pool | null = null;
let runtimeOverride: Partial<MySQLConnectionSettings> | null = null;

export function getResolvedSettings(): MySQLConnectionSettings {
  const envHost = process.env.MYSQL_HOST?.trim() || '';
  const envPort = Number(process.env.MYSQL_PORT || 3306);
  const envUser = process.env.MYSQL_USER?.trim() || '';
  const envPassword = process.env.MYSQL_PASSWORD ?? '';
  const envDatabase = process.env.MYSQL_DATABASE?.trim() || '';

  return {
    host: runtimeOverride?.host ?? envHost,
    port: runtimeOverride?.port ?? (Number.isFinite(envPort) && envPort > 0 ? envPort : 3306),
    user: runtimeOverride?.user ?? envUser,
    password: runtimeOverride?.password ?? envPassword,
    database: runtimeOverride?.database ?? envDatabase,
  };
}

export function getPublicConnectionMeta() {
  const s = getResolvedSettings();
  return {
    host: s.host || '127.0.0.1',
    port: s.port,
    user: s.user || 'root',
    database: s.database || 'mysql',
    hasPasswordConfigured: Boolean(s.password),
    envConfigured: Boolean(s.host && s.user),
  };
}

export async function resetPool(): Promise<void> {
  if (activePool) {
    try {
      await activePool.end();
    } catch {
      // ignore close errors
    }
    activePool = null;
  }
}

export async function updateRuntimeConnection(
  settings: Partial<MySQLConnectionSettings>,
): Promise<ConnectionStatusInfo> {
  runtimeOverride = {
    ...(runtimeOverride || {}),
    ...settings,
  };
  await resetPool();
  return testMySQLConnection();
}

export async function clearRuntimeOverride(): Promise<ConnectionStatusInfo> {
  runtimeOverride = null;
  await resetPool();
  return testMySQLConnection();
}

export function isMySQLConfigured(): boolean {
  const s = getResolvedSettings();
  return Boolean(s.host && s.user);
}

export async function getPool(): Promise<Pool | null> {
  const s = getResolvedSettings();
  if (!s.host || !s.user) {
    return null;
  }

  if (!activePool) {
    activePool = mysql.createPool({
      host: s.host,
      port: s.port,
      user: s.user,
      password: s.password,
      database: s.database || undefined,
      waitForConnections: true,
      connectionLimit: 5,
      connectTimeout: 3500,
      enableKeepAlive: true,
    });
  }

  return activePool;
}

export async function testMySQLConnection(): Promise<ConnectionStatusInfo> {
  const meta = getPublicConnectionMeta();
  if (!isMySQLConfigured()) {
    return {
      connected: false,
      ...meta,
      error: 'MYSQL_HOST және MYSQL_USER орта айнымалылары конфигурацияланбаған.',
    };
  }

  const pool = await getPool();
  if (!pool) {
    return {
      connected: false,
      ...meta,
      error: 'MySQL қосылым пулы инициализацияланбады.',
    };
  }

  try {
    const [verRows] = await pool.query<RowDataPacket[]>('SELECT VERSION() AS version');
    const [statusRows] = await pool.query<RowDataPacket[]>(
      "SHOW GLOBAL STATUS WHERE Variable_name IN ('Uptime', 'Threads_connected')",
    );
    const statusMap: Record<string, number> = {};
    for (const row of statusRows) {
      statusMap[String(row.Variable_name)] = Number(row.Value || 0);
    }

    return {
      connected: true,
      ...meta,
      version: String(verRows[0]?.version || '8.0.36'),
      uptimeSeconds: statusMap['Uptime'] || 0,
      activeConnections: statusMap['Threads_connected'] || 1,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'MySQL серверіне қосылу сәтсіз аяқталды.';
    await resetPool();
    return {
      connected: false,
      ...meta,
      error: message,
    };
  }
}

export async function queryMySQL<T extends RowDataPacket[]>(
  sql: string,
  params: Array<string | number | boolean | null> = [],
): Promise<T> {
  const pool = await getPool();
  if (!pool) {
    throw new Error('MySQL қосылымы қолжетімді емес.');
  }
  const [rows] = await pool.query<T>(sql, params);
  return rows;
}

export async function executeMySQL(
  sql: string,
  params: Array<string | number | boolean | null> = [],
): Promise<ResultSetHeader> {
  const pool = await getPool();
  if (!pool) {
    throw new Error('MySQL қосылымы қолжетімді емес.');
  }
  const [result] = await pool.query<ResultSetHeader>(sql, params);
  return result;
}

const SAFE_IDENT_REGEX = /^[a-zA-Z0-9_$-]{1,64}$/;
const SAFE_HOST_REGEX = /^[a-zA-Z0-9._%:-]{1,255}$/;

export function assertSafeIdentifier(value: string, label = 'идентификатор'): string {
  const trimmed = value.trim();
  if (!SAFE_IDENT_REGEX.test(trimmed)) {
    throw new Error(`Жарамсыз ${label}: тек латын әріптері, сандар және _ $ - таңбалары рұқсат етіледі.`);
  }
  return trimmed;
}

export function assertSafeHost(value: string): string {
  const trimmed = value.trim();
  if (!SAFE_HOST_REGEX.test(trimmed)) {
    throw new Error('Жарамсыз хост форматы.');
  }
  return trimmed;
}

export function escapeIdentifier(ident: string): string {
  return mysql.escapeId(ident);
}

export function escapeValue(val: string | number | boolean | null): string {
  return mysql.escape(val);
}
