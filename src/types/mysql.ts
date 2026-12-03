export type DataSourceMode = 'mysql' | 'local';

export type AccountStatus = 'active' | 'locked' | 'expired';

export type AuthPlugin =
  | 'caching_sha2_password'
  | 'mysql_native_password'
  | 'sha256_password'
  | 'auth_socket';

export interface ResourceLimits {
  maxQueriesPerHour: number;
  maxUpdatesPerHour: number;
  maxConnectionsPerHour: number;
  maxUserConnections: number;
}

export interface MySQLUser {
  id: string;
  username: string;
  host: string;
  plugin: AuthPlugin;
  status: AccountStatus;
  passwordLastChanged: string;
  createdAt: string;
  updatedAt: string;
  defaultRoles: string[];
  assignedRoles: string[];
  limits: ResourceLimits;
  notes?: string;
}

export type PrivilegeScope = 'GLOBAL' | 'DATABASE' | 'TABLE' | 'COLUMN';

export interface PrivilegeGrant {
  id: string;
  grantee: string;
  granteeType: 'USER' | 'ROLE';
  scope: PrivilegeScope;
  database: string;
  table: string;
  column?: string;
  privileges: string[];
  withGrantOption: boolean;
  grantedAt: string;
}

export interface RolePermissionEntry {
  scope: PrivilegeScope;
  target: string;
  privileges: string[];
}

export interface MySQLRole {
  id: string;
  name: string;
  host: string;
  description: string;
  isPredefined: boolean;
  category: 'admin' | 'readonly' | 'custom';
  inheritedFrom: string[];
  permissions: RolePermissionEntry[];
  createdAt: string;
}

export interface SystemVariable {
  name: string;
  value: string;
  defaultValue: string;
  scope: 'GLOBAL' | 'SESSION' | 'BOTH';
  readOnly: boolean;
  category: string;
  descriptionKk: string;
  dataType: 'number' | 'string' | 'boolean' | 'enum';
  options?: string[];
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  category: 'user' | 'privilege' | 'role' | 'limits' | 'variable' | 'sql' | 'connection';
  target: string;
  sql: string;
  source: DataSourceMode;
  status: 'success' | 'error';
  details?: string;
}

export interface SqlHistoryEntry {
  id: string;
  query: string;
  executedAt: string;
  durationMs: number;
  status: 'success' | 'error';
  rowCount: number;
  source: DataSourceMode;
  errorMessage?: string;
}

export interface SqlExecutionResult {
  status: 'success' | 'error';
  source: DataSourceMode;
  columns: string[];
  rows: Record<string, unknown>[];
  affectedRows?: number;
  durationMs: number;
  message: string;
  errorCode?: string;
}

export interface DatabaseSchemaInfo {
  name: string;
  tablesCount: number;
  sizeMb: number;
  charset: string;
  collation: string;
}

export interface TableSchemaInfo {
  name: string;
  columns: string[];
  rowsCount: number;
  engine: string;
}

export interface ResourceMetricPoint {
  time: string;
  queriesPerSec: number;
  connections: number;
  bufferPoolPct: number;
  slowQueries: number;
}

export interface ServerOverview {
  connected: boolean;
  source: DataSourceMode;
  host: string;
  port: number;
  database: string;
  user: string;
  hasPasswordConfigured: boolean;
  version: string;
  uptimeSeconds: number;
  activeConnections: number;
  maxConnections: number;
  totalUsers: number;
  totalDatabases: number;
  totalRoles: number;
  totalPrivileges: number;
  databases: DatabaseSchemaInfo[];
  tablesByDb: Record<string, TableSchemaInfo[]>;
  resourceSeries: ResourceMetricPoint[];
  connectionError?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  type: 'info' | 'warning' | 'success';
}
