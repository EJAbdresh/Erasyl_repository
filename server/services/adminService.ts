import type { RowDataPacket } from 'mysql2/promise';
import {
  assertSafeHost,
  assertSafeIdentifier,
  escapeValue,
  getPool,
  getPublicConnectionMeta,
  queryMySQL,
  testMySQLConnection,
} from '../db/mysqlClient.ts';
import {
  appendActivity,
  appendSqlHistory,
  executeLocalSql,
  loadLocalState,
  resetLocalState,
  saveLocalState,
} from '../store/localStore.ts';
import type {
  AccountStatus,
  ActivityLogEntry,
  AuthPlugin,
  DataSourceMode,
  MySQLRole,
  MySQLUser,
  PrivilegeGrant,
  PrivilegeScope,
  ResourceLimits,
  ServerOverview,
  SqlExecutionResult,
  SqlHistoryEntry,
  SystemVariable,
} from '../../src/types/mysql.ts';

const ALLOWED_PRIVILEGES = new Set([
  'ALL PRIVILEGES',
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'CREATE',
  'DROP',
  'ALTER',
  'INDEX',
  'EXECUTE',
  'REFERENCES',
  'SHOW VIEW',
  'CREATE VIEW',
  'TRIGGER',
]);

const ALLOWED_PLUGINS = new Set<AuthPlugin>([
  'caching_sha2_password',
  'mysql_native_password',
  'sha256_password',
  'auth_socket',
]);

function normalizePrivileges(list: string[]): string[] {
  const cleaned = list
    .map((p) => p.trim().toUpperCase())
    .filter((p) => ALLOWED_PRIVILEGES.has(p));
  if (cleaned.length === 0) {
    throw new Error('Кемінде бір жарамды MySQL артықшылығын таңдаңыз.');
  }
  return Array.from(new Set(cleaned));
}

async function isLiveMySQLAvailable(): Promise<boolean> {
  const pool = await getPool();
  if (!pool) return false;
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export async function getServerOverview(): Promise<ServerOverview> {
  const state = loadLocalState();
  const conn = await testMySQLConnection();
  const meta = getPublicConnectionMeta();

  if (conn.connected) {
    try {
      const dbRows = await queryMySQL<RowDataPacket[]>('SHOW DATABASES');
      const userRows = await queryMySQL<RowDataPacket[]>(
        'SELECT COUNT(*) AS cnt FROM mysql.user',
      ).catch(() => [{ cnt: state.users.length }] as RowDataPacket[]);
      const maxConnRows = await queryMySQL<RowDataPacket[]>(
        "SHOW GLOBAL VARIABLES LIKE 'max_connections'",
      );
      const maxConn = Number(maxConnRows[0]?.Value || 151);
      const dbs = dbRows.map((r) => ({
        name: String(r.Database),
        tablesCount: state.tablesByDb[String(r.Database)]?.length || 0,
        sizeMb: 0,
        charset: 'utf8mb4',
        collation: 'utf8mb4_0900_ai_ci',
      }));

      return {
        connected: true,
        source: 'mysql',
        host: meta.host,
        port: meta.port,
        database: meta.database,
        user: meta.user,
        hasPasswordConfigured: meta.hasPasswordConfigured,
        version: conn.version || '8.0.36',
        uptimeSeconds: conn.uptimeSeconds || 0,
        activeConnections: conn.activeConnections || 1,
        maxConnections: maxConn,
        totalUsers: Number(userRows[0]?.cnt || state.users.length),
        totalDatabases: dbs.length,
        totalRoles: state.roles.length,
        totalPrivileges: state.privileges.length,
        databases: dbs,
        tablesByDb: state.tablesByDb,
        resourceSeries: state.resourceSeries,
      };
    } catch {
      // Fallback safely if live introspection query fails due to limited permissions
    }
  }

  const maxConnVar = state.variables.find((v) => v.name === 'max_connections');
  const verVar = state.variables.find((v) => v.name === 'version');

  return {
    connected: false,
    source: 'local',
    host: meta.host,
    port: meta.port,
    database: meta.database,
    user: meta.user,
    hasPasswordConfigured: meta.hasPasswordConfigured,
    version: verVar?.value || '8.0.36',
    uptimeSeconds: 1482900,
    activeConnections: 48,
    maxConnections: Number(maxConnVar?.value || 250),
    totalUsers: state.users.length,
    totalDatabases: state.databases.length,
    totalRoles: state.roles.length,
    totalPrivileges: state.privileges.length,
    databases: state.databases,
    tablesByDb: state.tablesByDb,
    resourceSeries: state.resourceSeries,
    connectionError: conn.error,
  };
}

export async function listUsers(): Promise<{ source: DataSourceMode; users: MySQLUser[] }> {
  const state = loadLocalState();
  if (await isLiveMySQLAvailable()) {
    try {
      const rows = await queryMySQL<RowDataPacket[]>(
        `SELECT User, Host, plugin, account_locked, password_expired, password_last_changed,
                max_questions, max_updates, max_connections, max_user_connections
         FROM mysql.user
         WHERE User NOT LIKE 'mysql.%'`,
      );
      const liveUsers: MySQLUser[] = rows.map((r, idx) => {
        const username = String(r.User);
        const host = String(r.Host);
        const localMatch = state.users.find((u) => u.username === username && u.host === host);
        const status: AccountStatus =
          String(r.account_locked) === 'Y'
            ? 'locked'
            : String(r.password_expired) === 'Y'
              ? 'expired'
              : 'active';
        return {
          id: localMatch?.id || `live-${idx}-${username}`,
          username,
          host,
          plugin: (ALLOWED_PLUGINS.has(String(r.plugin) as AuthPlugin)
            ? String(r.plugin)
            : 'caching_sha2_password') as AuthPlugin,
          status,
          passwordLastChanged: r.password_last_changed
            ? new Date(r.password_last_changed).toISOString()
            : new Date().toISOString(),
          createdAt: localMatch?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          defaultRoles: localMatch?.defaultRoles || [],
          assignedRoles: localMatch?.assignedRoles || [],
          limits: {
            maxQueriesPerHour: Number(r.max_questions || 0),
            maxUpdatesPerHour: Number(r.max_updates || 0),
            maxConnectionsPerHour: Number(r.max_connections || 0),
            maxUserConnections: Number(r.max_user_connections || 0),
          },
          notes: localMatch?.notes,
        };
      });
      return { source: 'mysql', users: liveUsers };
    } catch {
      // Fall back if user lacks SELECT on mysql.user
    }
  }
  return { source: 'local', users: state.users };
}

export async function createUser(input: {
  username: string;
  host: string;
  password: string;
  plugin: AuthPlugin;
  status: AccountStatus;
  notes?: string;
}): Promise<{ source: DataSourceMode; user: MySQLUser; sql: string }> {
  const username = assertSafeIdentifier(input.username, 'пайдаланушы аты');
  const host = assertSafeHost(input.host || '%');
  const plugin: AuthPlugin = ALLOWED_PLUGINS.has(input.plugin) ? input.plugin : 'caching_sha2_password';
  if (!input.password || input.password.length < 6) {
    throw new Error('Құпиясөз кемінде 6 таңбадан тұруы тиіс.');
  }

  const lockClause = input.status === 'locked' ? ' ACCOUNT LOCK' : ' ACCOUNT UNLOCK';
  const expireClause = input.status === 'expired' ? ' PASSWORD EXPIRE' : '';
  const sql = `CREATE USER ${escapeValue(username)}@${escapeValue(host)} IDENTIFIED WITH ${plugin} BY ${escapeValue(input.password)}${lockClause}${expireClause};`;
  const maskedSql = `CREATE USER '${username}'@'${host}' IDENTIFIED WITH ${plugin} BY '********'${lockClause}${expireClause};`;

  const state = loadLocalState();
  const live = await isLiveMySQLAvailable();
  let source: DataSourceMode = 'local';

  if (live) {
    await queryMySQL(sql);
    source = 'mysql';
  } else {
    if (state.users.some((u) => u.username === username && u.host === host)) {
      throw new Error(`'${username}'@'${host}' пайдаланушысы бұрыннан бар.`);
    }
  }

  const now = new Date().toISOString();
  const created: MySQLUser = {
    id: `u-${Date.now()}`,
    username,
    host,
    plugin,
    status: input.status || 'active',
    passwordLastChanged: now,
    createdAt: now,
    updatedAt: now,
    defaultRoles: [],
    assignedRoles: [],
    limits: {
      maxQueriesPerHour: 0,
      maxUpdatesPerHour: 0,
      maxConnectionsPerHour: 0,
      maxUserConnections: 0,
    },
    notes: input.notes?.trim() || undefined,
  };

  state.users = [created, ...state.users.filter((u) => !(u.username === username && u.host === host))];
  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Жаңа пайдаланушы құрылды',
    category: 'user',
    target: `'${username}'@'${host}'`,
    sql: maskedSql,
    source,
    status: 'success',
  });

  return { source, user: created, sql: maskedSql };
}

export async function updateUser(
  id: string,
  input: {
    plugin?: AuthPlugin;
    status?: AccountStatus;
    password?: string;
    notes?: string;
  },
): Promise<{ source: DataSourceMode; user: MySQLUser; sql: string }> {
  const state = loadLocalState();
  const user = state.users.find((u) => u.id === id);
  if (!user) {
    throw new Error('Пайдаланушы табылмады.');
  }

  const plugin = input.plugin && ALLOWED_PLUGINS.has(input.plugin) ? input.plugin : user.plugin;
  const status = input.status || user.status;

  const clauses: string[] = [];
  const maskedClauses: string[] = [];

  if (input.password && input.password.trim().length > 0) {
    if (input.password.length < 6) {
      throw new Error('Құпиясөз кемінде 6 таңбадан тұруы тиіс.');
    }
    clauses.push(`IDENTIFIED WITH ${plugin} BY ${escapeValue(input.password)}`);
    maskedClauses.push(`IDENTIFIED WITH ${plugin} BY '********'`);
    user.passwordLastChanged = new Date().toISOString();
  } else if (input.plugin && input.plugin !== user.plugin) {
    clauses.push(`IDENTIFIED WITH ${plugin}`);
    maskedClauses.push(`IDENTIFIED WITH ${plugin}`);
  }

  if (status === 'locked') {
    clauses.push('ACCOUNT LOCK');
    maskedClauses.push('ACCOUNT LOCK');
  } else {
    clauses.push('ACCOUNT UNLOCK');
    maskedClauses.push('ACCOUNT UNLOCK');
  }

  if (status === 'expired') {
    clauses.push('PASSWORD EXPIRE');
    maskedClauses.push('PASSWORD EXPIRE');
  }

  const sql = `ALTER USER ${escapeValue(user.username)}@${escapeValue(user.host)} ${clauses.join(' ')};`;
  const maskedSql = `ALTER USER '${user.username}'@'${user.host}' ${maskedClauses.join(' ')};`;

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    await queryMySQL(sql);
    source = 'mysql';
  }

  user.plugin = plugin;
  user.status = status;
  if (input.notes !== undefined) user.notes = input.notes.trim() || undefined;
  user.updatedAt = new Date().toISOString();

  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Пайдаланушы деректері жаңартылды',
    category: 'user',
    target: `'${user.username}'@'${user.host}'`,
    sql: maskedSql,
    source,
    status: 'success',
  });

  return { source, user, sql: maskedSql };
}

export async function deleteUser(id: string): Promise<{ source: DataSourceMode; sql: string }> {
  const state = loadLocalState();
  const idx = state.users.findIndex((u) => u.id === id);
  if (idx === -1) {
    throw new Error('Пайдаланушы табылмады.');
  }
  const user = state.users[idx];
  if (user.username === 'root' && user.host === 'localhost') {
    throw new Error("Негізгі 'root'@'localhost' тіркелгісін жоюға тыйым салынған.");
  }

  const sql = `DROP USER IF EXISTS ${escapeValue(user.username)}@${escapeValue(user.host)};`;
  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    await queryMySQL(sql);
    source = 'mysql';
  }

  const grantee = `'${user.username}'@'${user.host}'`;
  state.users.splice(idx, 1);
  state.privileges = state.privileges.filter((p) => p.grantee !== grantee);

  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Пайдаланушы тіркелгісі жойылды',
    category: 'user',
    target: grantee,
    sql,
    source,
    status: 'success',
  });

  return { source, sql };
}

export async function listPrivileges(): Promise<{ source: DataSourceMode; privileges: PrivilegeGrant[] }> {
  const state = loadLocalState();
  const live = await isLiveMySQLAvailable();
  return { source: live ? 'mysql' : 'local', privileges: state.privileges };
}

export async function grantPrivileges(input: {
  grantee: string;
  granteeType: 'USER' | 'ROLE';
  scope: PrivilegeScope;
  database: string;
  table: string;
  column?: string;
  privileges: string[];
  withGrantOption?: boolean;
}): Promise<{ source: DataSourceMode; grant: PrivilegeGrant; sql: string }> {
  const privs = normalizePrivileges(input.privileges);
  const scope = input.scope;
  const db = scope === 'GLOBAL' ? '*' : assertSafeIdentifier(input.database, 'дерекқор аты');
  const tbl =
    scope === 'GLOBAL' || scope === 'DATABASE'
      ? '*'
      : assertSafeIdentifier(input.table, 'кесте аты');
  const col = scope === 'COLUMN' ? assertSafeIdentifier(input.column || '', 'баған аты') : undefined;

  const targetSql =
    scope === 'GLOBAL'
      ? '*.*'
      : scope === 'DATABASE'
        ? `\`${db}\`.*`
        : `\`${db}\`.\`${tbl}\``;

  const privSql =
    scope === 'COLUMN' && col
      ? privs.map((p) => `${p} (\`${col}\`)`).join(', ')
      : privs.join(', ');

  const grantOptSql = input.withGrantOption ? ' WITH GRANT OPTION' : '';
  const sql = `GRANT ${privSql} ON ${targetSql} TO ${input.grantee}${grantOptSql};`;

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    await queryMySQL(sql);
    source = 'mysql';
  }

  const state = loadLocalState();
  const grant: PrivilegeGrant = {
    id: `p-${Date.now()}`,
    grantee: input.grantee,
    granteeType: input.granteeType,
    scope,
    database: db,
    table: tbl,
    column: col,
    privileges: privs,
    withGrantOption: Boolean(input.withGrantOption),
    grantedAt: new Date().toISOString(),
  };

  state.privileges = [grant, ...state.privileges];
  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Артықшылықтар тағайындалды',
    category: 'privilege',
    target: input.grantee,
    sql,
    source,
    status: 'success',
  });

  return { source, grant, sql };
}

export async function revokePrivilege(
  id: string,
  privilegesToRevoke?: string[],
): Promise<{ source: DataSourceMode; sql: string }> {
  const state = loadLocalState();
  const idx = state.privileges.findIndex((p) => p.id === id);
  if (idx === -1) {
    throw new Error('Артықшылық жазбасы табылмады.');
  }
  const grant = state.privileges[idx];
  const revList =
    privilegesToRevoke && privilegesToRevoke.length > 0
      ? normalizePrivileges(privilegesToRevoke)
      : grant.privileges;

  const targetSql =
    grant.scope === 'GLOBAL'
      ? '*.*'
      : grant.scope === 'DATABASE'
        ? `\`${grant.database}\`.*`
        : `\`${grant.database}\`.\`${grant.table}\``;

  const privSql =
    grant.scope === 'COLUMN' && grant.column
      ? revList.map((p) => `${p} (\`${grant.column}\`)`).join(', ')
      : revList.join(', ');

  const sql = `REVOKE ${privSql} ON ${targetSql} FROM ${grant.grantee};`;

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    await queryMySQL(sql);
    source = 'mysql';
  }

  const remaining = grant.privileges.filter((p) => !revList.includes(p));
  if (remaining.length === 0 || revList.includes('ALL PRIVILEGES')) {
    state.privileges.splice(idx, 1);
  } else {
    grant.privileges = remaining;
  }

  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Артықшылықтар қайтарып алынды',
    category: 'privilege',
    target: grant.grantee,
    sql,
    source,
    status: 'success',
  });

  return { source, sql };
}

export async function listRoles(): Promise<{ source: DataSourceMode; roles: MySQLRole[] }> {
  const state = loadLocalState();
  const live = await isLiveMySQLAvailable();
  return { source: live ? 'mysql' : 'local', roles: state.roles };
}

export async function createRole(input: {
  name: string;
  description: string;
  category: 'admin' | 'readonly' | 'custom';
  inheritedFrom: string[];
  permissions: Array<{ scope: PrivilegeScope; target: string; privileges: string[] }>;
}): Promise<{ source: DataSourceMode; role: MySQLRole; sql: string }> {
  const name = assertSafeIdentifier(input.name, 'рөл аты');
  const state = loadLocalState();
  if (state.roles.some((r) => r.name === name)) {
    throw new Error(`'${name}' рөлі бұрыннан бар.`);
  }

  const sqlLines: string[] = [`CREATE ROLE '${name}'@'%';`];
  for (const parent of input.inheritedFrom) {
    const safeParent = assertSafeIdentifier(parent, 'ата-аналық рөл');
    sqlLines.push(`GRANT '${safeParent}'@'%' TO '${name}'@'%';`);
  }
  for (const perm of input.permissions) {
    const privs = normalizePrivileges(perm.privileges);
    sqlLines.push(`GRANT ${privs.join(', ')} ON ${perm.target} TO '${name}'@'%';`);
  }
  const sql = sqlLines.join('\n');

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    for (const stmt of sqlLines) {
      await queryMySQL(stmt);
    }
    source = 'mysql';
  }

  const role: MySQLRole = {
    id: `r-${Date.now()}`,
    name,
    host: '%',
    description: input.description.trim() || 'Теңшелетін MySQL рөлі',
    isPredefined: false,
    category: input.category || 'custom',
    inheritedFrom: input.inheritedFrom,
    permissions: input.permissions,
    createdAt: new Date().toISOString(),
  };

  state.roles.push(role);
  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Жаңа рөл құрылды',
    category: 'role',
    target: `'${name}'@'%'`,
    sql,
    source,
    status: 'success',
  });

  return { source, role, sql };
}

export async function deleteRole(id: string): Promise<{ source: DataSourceMode; sql: string }> {
  const state = loadLocalState();
  const idx = state.roles.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error('Рөл табылмады.');
  }
  const role = state.roles[idx];
  const sql = `DROP ROLE IF EXISTS '${role.name}'@'${role.host}';`;

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    await queryMySQL(sql);
    source = 'mysql';
  }

  state.roles.splice(idx, 1);
  for (const u of state.users) {
    u.assignedRoles = u.assignedRoles.filter((r) => r !== role.name);
    u.defaultRoles = u.defaultRoles.filter((r) => r !== role.name);
  }
  for (const r of state.roles) {
    r.inheritedFrom = r.inheritedFrom.filter((parent) => parent !== role.name);
  }

  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Рөл жойылды',
    category: 'role',
    target: `'${role.name}'@'${role.host}'`,
    sql,
    source,
    status: 'success',
  });

  return { source, sql };
}

export async function assignRoleToUser(input: {
  userId: string;
  roleName: string;
  setAsDefault?: boolean;
}): Promise<{ source: DataSourceMode; sql: string }> {
  const state = loadLocalState();
  const user = state.users.find((u) => u.id === input.userId);
  const role = state.roles.find((r) => r.name === input.roleName);
  if (!user || !role) {
    throw new Error('Пайдаланушы немесе рөл табылмады.');
  }

  const stmts = [`GRANT '${role.name}'@'${role.host}' TO '${user.username}'@'${user.host}';`];
  if (input.setAsDefault) {
    const nextDefaults = Array.from(new Set([...user.defaultRoles, role.name]));
    stmts.push(
      `SET DEFAULT ROLE ${nextDefaults.map((r) => `'${r}'`).join(', ')} TO '${user.username}'@'${user.host}';`,
    );
  }
  const sql = stmts.join('\n');

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    for (const s of stmts) {
      await queryMySQL(s);
    }
    source = 'mysql';
  }

  if (!user.assignedRoles.includes(role.name)) {
    user.assignedRoles.push(role.name);
  }
  if (input.setAsDefault && !user.defaultRoles.includes(role.name)) {
    user.defaultRoles.push(role.name);
  }
  user.updatedAt = new Date().toISOString();

  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Пайдаланушыға рөл тағайындалды',
    category: 'role',
    target: `'${user.username}'@'${user.host}'`,
    sql,
    source,
    status: 'success',
  });

  return { source, sql };
}

export async function revokeRoleFromUser(input: {
  userId: string;
  roleName: string;
}): Promise<{ source: DataSourceMode; sql: string }> {
  const state = loadLocalState();
  const user = state.users.find((u) => u.id === input.userId);
  if (!user) {
    throw new Error('Пайдаланушы табылмады.');
  }

  const roleName = assertSafeIdentifier(input.roleName, 'рөл аты');
  const sql = `REVOKE '${roleName}'@'%' FROM '${user.username}'@'${user.host}';`;

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    await queryMySQL(sql);
    source = 'mysql';
  }

  user.assignedRoles = user.assignedRoles.filter((r) => r !== roleName);
  user.defaultRoles = user.defaultRoles.filter((r) => r !== roleName);
  user.updatedAt = new Date().toISOString();

  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Пайдаланушыдан рөл қайтарып алынды',
    category: 'role',
    target: `'${user.username}'@'${user.host}'`,
    sql,
    source,
    status: 'success',
  });

  return { source, sql };
}

export async function updateResourceLimits(
  userId: string,
  limits: ResourceLimits,
): Promise<{ source: DataSourceMode; user: MySQLUser; sql: string }> {
  const state = loadLocalState();
  const user = state.users.find((u) => u.id === userId);
  if (!user) {
    throw new Error('Пайдаланушы табылмады.');
  }

  const sanitized: ResourceLimits = {
    maxQueriesPerHour: Math.max(0, Math.floor(Number(limits.maxQueriesPerHour) || 0)),
    maxUpdatesPerHour: Math.max(0, Math.floor(Number(limits.maxUpdatesPerHour) || 0)),
    maxConnectionsPerHour: Math.max(0, Math.floor(Number(limits.maxConnectionsPerHour) || 0)),
    maxUserConnections: Math.max(0, Math.floor(Number(limits.maxUserConnections) || 0)),
  };

  const sql = `ALTER USER '${user.username}'@'${user.host}' WITH MAX_QUERIES_PER_HOUR ${sanitized.maxQueriesPerHour} MAX_UPDATES_PER_HOUR ${sanitized.maxUpdatesPerHour} MAX_CONNECTIONS_PER_HOUR ${sanitized.maxConnectionsPerHour} MAX_USER_CONNECTIONS ${sanitized.maxUserConnections};`;

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    await queryMySQL(sql);
    source = 'mysql';
  }

  user.limits = sanitized;
  user.updatedAt = new Date().toISOString();

  appendActivity(state, {
    actor: 'dba_admin@%',
    action: 'Ресурс шектеулері жаңартылды',
    category: 'limits',
    target: `'${user.username}'@'${user.host}'`,
    sql,
    source,
    status: 'success',
  });

  return { source, user, sql };
}

export async function listVariables(): Promise<{ source: DataSourceMode; variables: SystemVariable[] }> {
  const state = loadLocalState();
  if (await isLiveMySQLAvailable()) {
    try {
      const rows = await queryMySQL<RowDataPacket[]>('SHOW GLOBAL VARIABLES');
      const liveMap = new Map<string, string>();
      for (const r of rows) {
        liveMap.set(String(r.Variable_name), String(r.Value));
      }
      const merged = state.variables.map((v) => ({
        ...v,
        value: liveMap.has(v.name) ? liveMap.get(v.name)! : v.value,
      }));
      return { source: 'mysql', variables: merged };
    } catch {
      // ignore fallback
    }
  }
  return { source: 'local', variables: state.variables };
}

export async function updateVariable(input: {
  name: string;
  value: string;
  scope: 'GLOBAL' | 'SESSION';
}): Promise<{ source: DataSourceMode; variable: SystemVariable; sql: string }> {
  const state = loadLocalState();
  const varName = assertSafeIdentifier(input.name, 'айнымалы аты');
  const variable = state.variables.find((v) => v.name === varName);
  if (!variable) {
    throw new Error('Жүйелік айнымалы табылмады.');
  }
  if (variable.readOnly) {
    throw new Error(`'${variable.name}' айнымалысы тек оқуға арналған (read-only).`);
  }
  if (variable.scope !== 'BOTH' && variable.scope !== input.scope) {
    throw new Error(`'${variable.name}' айнымалысы тек ${variable.scope} деңгейінде өзгертіледі.`);
  }

  const trimmedVal = String(input.value).trim();
  if (!trimmedVal) {
    throw new Error('Айнымалы мәні бос болмауы тиіс.');
  }

  const isNumeric = variable.dataType === 'number' && /^\d+$/.test(trimmedVal);
  const formattedVal = isNumeric ? trimmedVal : escapeValue(trimmedVal);
  const sql = `SET ${input.scope} ${variable.name} = ${formattedVal};`;

  let source: DataSourceMode = 'local';
  if (await isLiveMySQLAvailable()) {
    await queryMySQL(sql);
    source = 'mysql';
  }

  variable.value = trimmedVal;
  saveLocalState(state);
  appendActivity(state, {
    actor: 'dba_admin@%',
    action: `${input.scope} айнымалысы өзгертілді`,
    category: 'variable',
    target: variable.name,
    sql,
    source,
    status: 'success',
  });

  return { source, variable, sql };
}

export async function executeSqlCommand(query: string): Promise<SqlExecutionResult> {
  const state = loadLocalState();
  const started = Date.now();

  if (await isLiveMySQLAvailable()) {
    try {
      const [rows, fields] = await (await getPool())!.query(query);
      const durationMs = Math.max(1, Date.now() - started);
      if (Array.isArray(rows)) {
        const columns =
          fields && Array.isArray(fields)
            ? fields.map((f) => f.name)
            : rows.length > 0
              ? Object.keys(rows[0] as Record<string, unknown>)
              : [];
        const recordRows = rows as Record<string, unknown>[];
        appendSqlHistory(state, {
          query,
          durationMs,
          status: 'success',
          rowCount: recordRows.length,
          source: 'mysql',
        });
        appendActivity(state, {
          actor: 'dba_admin@%',
          action: 'SQL командасы орындалды',
          category: 'sql',
          target: 'MySQL 8.0 Server',
          sql: query.trim(),
          source: 'mysql',
          status: 'success',
        });
        return {
          status: 'success',
          source: 'mysql',
          columns,
          rows: recordRows,
          durationMs,
          message: `${recordRows.length} жол сәтті қайтарылды (MySQL 8.0).`,
        };
      } else {
        const header = rows as { affectedRows?: number };
        appendSqlHistory(state, {
          query,
          durationMs,
          status: 'success',
          rowCount: header.affectedRows || 0,
          source: 'mysql',
        });
        appendActivity(state, {
          actor: 'dba_admin@%',
          action: 'SQL командасы орындалды',
          category: 'sql',
          target: 'MySQL 8.0 Server',
          sql: query.trim(),
          source: 'mysql',
          status: 'success',
        });
        return {
          status: 'success',
          source: 'mysql',
          columns: [],
          rows: [],
          affectedRows: header.affectedRows || 0,
          durationMs,
          message: `Команда сәтті орындалды. Әсер еткен жолдар: ${header.affectedRows || 0}.`,
        };
      }
    } catch (err) {
      const durationMs = Math.max(1, Date.now() - started);
      const msg = err instanceof Error ? err.message : 'SQL орындау қатесі.';
      appendSqlHistory(state, {
        query,
        durationMs,
        status: 'error',
        rowCount: 0,
        source: 'mysql',
        errorMessage: msg,
      });
      return {
        status: 'error',
        source: 'mysql',
        columns: [],
        rows: [],
        durationMs,
        message: msg,
      };
    }
  }

  const localRes = executeLocalSql(query);
  appendSqlHistory(state, {
    query,
    durationMs: localRes.durationMs,
    status: localRes.status,
    rowCount: localRes.rows.length,
    source: 'local',
    errorMessage: localRes.status === 'error' ? localRes.message : undefined,
  });
  appendActivity(state, {
    actor: 'dba_admin@%',
    action: localRes.status === 'success' ? 'SQL командасы орындалды' : 'SQL командасында қате',
    category: 'sql',
    target: 'Жергілікті дерекқор',
    sql: query.trim(),
    source: 'local',
    status: localRes.status,
    details: localRes.message,
  });
  return localRes;
}

export function listSqlHistory(): SqlHistoryEntry[] {
  return loadLocalState().sqlHistory;
}

export function listActivities(): ActivityLogEntry[] {
  return loadLocalState().activities;
}

export function resetApplicationData(): void {
  resetLocalState();
}
