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
} from '../types/mysql';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Сұраныс қатесі (${res.status})`);
  }
  return data as T;
}

export const api = {
  getOverview: () => request<ServerOverview>('/api/overview'),

  getConnectionStatus: () =>
    request<{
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
    }>('/api/connection/status'),

  testConnection: (payload: {
    host?: string;
    port?: number;
    user?: string;
    password?: string;
    database?: string;
  }) =>
    request<{
      connected: boolean;
      host: string;
      port: number;
      user: string;
      database: string;
      version?: string;
      error?: string;
    }>('/api/connection/test', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetConnectionOverride: () =>
    request<{ connected: boolean; error?: string }>('/api/connection/reset', {
      method: 'POST',
    }),

  // Users
  listUsers: () => request<{ source: DataSourceMode; users: MySQLUser[] }>('/api/users'),

  createUser: (payload: {
    username: string;
    host: string;
    password: string;
    plugin: AuthPlugin;
    status: AccountStatus;
    notes?: string;
  }) =>
    request<{ source: DataSourceMode; user: MySQLUser; sql: string }>('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (
    id: string,
    payload: {
      plugin?: AuthPlugin;
      status?: AccountStatus;
      password?: string;
      notes?: string;
    },
  ) =>
    request<{ source: DataSourceMode; user: MySQLUser; sql: string }>(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteUser: (id: string) =>
    request<{ source: DataSourceMode; sql: string }>(`/api/users/${id}`, {
      method: 'DELETE',
    }),

  updateUserLimits: (id: string, limits: ResourceLimits) =>
    request<{ source: DataSourceMode; user: MySQLUser; sql: string }>(`/api/users/${id}/limits`, {
      method: 'PUT',
      body: JSON.stringify(limits),
    }),

  // Privileges
  listPrivileges: () =>
    request<{ source: DataSourceMode; privileges: PrivilegeGrant[] }>('/api/privileges'),

  grantPrivileges: (payload: {
    grantee: string;
    granteeType: 'USER' | 'ROLE';
    scope: PrivilegeScope;
    database: string;
    table: string;
    column?: string;
    privileges: string[];
    withGrantOption?: boolean;
  }) =>
    request<{ source: DataSourceMode; grant: PrivilegeGrant; sql: string }>(
      '/api/privileges/grant',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  revokePrivilege: (id: string, privileges?: string[]) =>
    request<{ source: DataSourceMode; sql: string }>(`/api/privileges/${id}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ privileges }),
    }),

  // Roles
  listRoles: () => request<{ source: DataSourceMode; roles: MySQLRole[] }>('/api/roles'),

  createRole: (payload: {
    name: string;
    description: string;
    category: 'admin' | 'readonly' | 'custom';
    inheritedFrom: string[];
    permissions: Array<{ scope: PrivilegeScope; target: string; privileges: string[] }>;
  }) =>
    request<{ source: DataSourceMode; role: MySQLRole; sql: string }>('/api/roles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteRole: (id: string) =>
    request<{ source: DataSourceMode; sql: string }>(`/api/roles/${id}`, {
      method: 'DELETE',
    }),

  assignRole: (payload: { userId: string; roleName: string; setAsDefault?: boolean }) =>
    request<{ source: DataSourceMode; sql: string }>('/api/roles/assign', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  revokeRole: (payload: { userId: string; roleName: string }) =>
    request<{ source: DataSourceMode; sql: string }>('/api/roles/revoke', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Variables
  listVariables: () =>
    request<{ source: DataSourceMode; variables: SystemVariable[] }>('/api/variables'),

  updateVariable: (payload: { name: string; value: string; scope: 'GLOBAL' | 'SESSION' }) =>
    request<{ source: DataSourceMode; variable: SystemVariable; sql: string }>('/api/variables', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // SQL Editor
  executeSql: (query: string) =>
    request<SqlExecutionResult>('/api/sql/execute', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  listSqlHistory: () => request<{ history: SqlHistoryEntry[] }>('/api/sql/history'),

  // Activities & Reset
  listActivities: () => request<{ activities: ActivityLogEntry[] }>('/api/activities'),

  resetLocalData: () =>
    request<{ ok: boolean }>('/api/local/reset', {
      method: 'POST',
    }),
};
