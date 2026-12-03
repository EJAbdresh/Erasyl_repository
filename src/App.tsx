import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell, NAV_ITEMS, type NavSectionId } from './components/layout/AppShell';
import { ToastContainer, type ToastMessage } from './components/ui/Toast';
import { DashboardPage } from './pages/DashboardPage';
import { UsersPage } from './pages/UsersPage';
import { PrivilegesPage } from './pages/PrivilegesPage';
import { RolesPage } from './pages/RolesPage';
import { ResourceLimitsPage } from './pages/ResourceLimitsPage';
import { VariablesPage } from './pages/VariablesPage';
import { SqlEditorPage } from './pages/SqlEditorPage';
import { UtilitiesPage } from './pages/UtilitiesPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { api } from './services/api';
import type {
  AccountStatus,
  ActivityLogEntry,
  AppNotification,
  AuthPlugin,
  MySQLRole,
  MySQLUser,
  PrivilegeGrant,
  PrivilegeScope,
  ResourceLimits,
  ServerOverview,
  SqlHistoryEntry,
  SystemVariable,
} from './types/mysql';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [overview, setOverview] = useState<ServerOverview | null>(null);
  const [users, setUsers] = useState<MySQLUser[]>([]);
  const [privileges, setPrivileges] = useState<PrivilegeGrant[]>([]);
  const [roles, setRoles] = useState<MySQLRole[]>([]);
  const [variables, setVariables] = useState<SystemVariable[]>([]);
  const [activities, setActivities] = useState<ActivityLogEntry[]>([]);
  const [sqlHistory, setSqlHistory] = useState<SqlHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [createUserModalOpen, setCreateUserModalOpen] = useState(false);
  const [sqlEditorSeed, setSqlEditorSeed] = useState('');
  const [varSearchSeed, setVarSearchSeed] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-1',
      title: 'MySQL AdminPro жүйесі іске қосылды',
      description: 'Барлық әкімшілік модульдер мен SQL команда орталығы жұмысқа дайын.',
      time: 'Қазір',
      read: false,
      type: 'info',
    },
    {
      id: 'notif-2',
      title: 'Құпиясөз мерзімі туралы ескерту',
      description: "'legacy_etl'@'10.0.5.%' тіркелгісінің құпиясөз мерзімі өткен.",
      time: 'Бүгін',
      read: false,
      type: 'warning',
    },
  ]);

  const addToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const pushNotification = useCallback(
    (title: string, description: string, type: AppNotification['type'] = 'success') => {
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          title,
          description,
          time: new Date().toLocaleTimeString('kk-KZ', { hour: '2-digit', minute: '2-digit' }),
          read: false,
          type,
        },
        ...prev,
      ]);
    },
    [],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, uRes, pRes, rRes, vRes, aRes, sRes] = await Promise.all([
        api.getOverview(),
        api.listUsers(),
        api.listPrivileges(),
        api.listRoles(),
        api.listVariables(),
        api.listActivities(),
        api.listSqlHistory(),
      ]);
      setOverview(ov);
      setUsers(uRes.users);
      setPrivileges(pRes.privileges);
      setRoles(rRes.roles);
      setVariables(vRes.variables);
      setActivities(aRes.activities);
      setSqlHistory(sRes.history);
    } catch (err) {
      addToast(
        'error',
        'Деректерді жүктеу қатесі',
        err instanceof Error ? err.message : 'Сервермен байланыс орнатылмады.',
      );
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleNavigate = (section: NavSectionId) => {
    setActiveSection(section);
    if (section !== 'users') {
      setSelectedUserId(null);
    }
  };

  const openInSqlEditor = (sql: string) => {
    setSqlEditorSeed(sql);
    setActiveSection('sql');
  };

  const breadcrumbs = useMemo(() => {
    const navLabel = NAV_ITEMS.find((n) => n.id === activeSection)?.label || 'Шолу';
    if (activeSection === 'users' && selectedUserId) {
      const u = users.find((usr) => usr.id === selectedUserId);
      if (u) {
        return [navLabel, `'${u.username}'@'${u.host}'`];
      }
    }
    return [navLabel];
  }, [activeSection, selectedUserId, users]);

  // Action Handlers
  const handleCreateUser = async (payload: {
    username: string;
    host: string;
    password: string;
    plugin: AuthPlugin;
    status: AccountStatus;
    notes?: string;
  }) => {
    const res = await api.createUser(payload);
    await loadAll();
    const srcLabel = res.source === 'mysql' ? 'MySQL 8.0 серверіне' : 'жергілікті дерекқорға';
    addToast('success', 'Пайдаланушы құрылды', `'${payload.username}'@'${payload.host}' ${srcLabel} сақталды.`);
    pushNotification('Жаңа пайдаланушы', `'${payload.username}'@'${payload.host}' тіркелгісі қосылды.`);
    return res.sql;
  };

  const handleUpdateUser = async (
    id: string,
    payload: {
      plugin?: AuthPlugin;
      status?: AccountStatus;
      password?: string;
      notes?: string;
    },
  ) => {
    const res = await api.updateUser(id, payload);
    await loadAll();
    addToast('success', 'Пайдаланушы жаңартылды', `'${res.user.username}'@'${res.user.host}' сақталды.`);
    return res.sql;
  };

  const handleDeleteUser = async (id: string) => {
    const res = await api.deleteUser(id);
    await loadAll();
    addToast('info', 'Пайдаланушы жойылды', 'Тіркелгі және оның артықшылықтары жойылды.');
    return res.sql;
  };

  const handleGrantPrivileges = async (payload: {
    grantee: string;
    granteeType: 'USER' | 'ROLE';
    scope: PrivilegeScope;
    database: string;
    table: string;
    column?: string;
    privileges: string[];
    withGrantOption?: boolean;
  }) => {
    const res = await api.grantPrivileges(payload);
    await loadAll();
    addToast('success', 'Артықшылық берілді', `${payload.grantee} үшін GRANT орындалды.`);
    return res.sql;
  };

  const handleRevokePrivilege = async (id: string) => {
    const res = await api.revokePrivilege(id);
    await loadAll();
    addToast('info', 'Артықшылық қайтарылды', 'REVOKE командасы сәтті орындалды.');
    return res.sql;
  };

  const handleCreateRole = async (payload: {
    name: string;
    description: string;
    category: 'admin' | 'readonly' | 'custom';
    inheritedFrom: string[];
    permissions: Array<{ scope: PrivilegeScope; target: string; privileges: string[] }>;
  }) => {
    const res = await api.createRole(payload);
    await loadAll();
    addToast('success', 'Рөл құрылды', `'${payload.name}' рөлі сақталды.`);
    return res.sql;
  };

  const handleDeleteRole = async (id: string) => {
    const res = await api.deleteRole(id);
    await loadAll();
    addToast('info', 'Рөл жойылды', 'DROP ROLE командасы орындалды.');
    return res.sql;
  };

  const handleAssignRole = async (payload: {
    userId: string;
    roleName: string;
    setAsDefault?: boolean;
  }) => {
    const res = await api.assignRole(payload);
    await loadAll();
    addToast('success', 'Рөл тағайындалды', `'${payload.roleName}' рөлі пайдаланушыға берілді.`);
    return res.sql;
  };

  const handleRevokeRole = async (payload: { userId: string; roleName: string }) => {
    const res = await api.revokeRole(payload);
    await loadAll();
    addToast('info', 'Рөл қайтарылды', `'${payload.roleName}' рөлі алынып тасталды.`);
    return res.sql;
  };

  const handleSaveLimits = async (userId: string, limits: ResourceLimits) => {
    const res = await api.updateUserLimits(userId, limits);
    await loadAll();
    addToast('success', 'Ресурс шектеулері сақталды', `'${res.user.username}'@'${res.user.host}' жаңартылды.`);
    return res.sql;
  };

  const handleUpdateVariable = async (payload: {
    name: string;
    value: string;
    scope: 'GLOBAL' | 'SESSION';
  }) => {
    const res = await api.updateVariable(payload);
    await loadAll();
    addToast('success', 'Айнымалы жаңартылды', `${payload.scope} ${payload.name} = ${payload.value}`);
    return res.sql;
  };

  const handleExecuteSql = async (query: string) => {
    const res = await api.executeSql(query);
    await loadAll();
    if (res.status === 'success') {
      addToast('success', 'SQL командасы орындалды', res.message);
    } else {
      addToast('error', 'SQL орындау қатесі', res.message);
    }
    return res;
  };

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onNavigate={handleNavigate}
        breadcrumbs={breadcrumbs}
        overview={overview}
        users={users}
        roles={roles}
        variables={variables}
        notifications={notifications}
        onMarkAllNotificationsRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onSelectUserFromSearch={(userId) => {
          setSelectedUserId(userId);
          setActiveSection('users');
        }}
        onSelectVariableFromSearch={(varName) => {
          setVarSearchSeed(varName);
          setActiveSection('variables');
        }}
      >
        {activeSection === 'overview' && (
          <DashboardPage
            overview={overview}
            activities={activities}
            loading={loading}
            onRefresh={loadAll}
            onNavigate={handleNavigate}
            onQuickCreateUser={() => {
              setSelectedUserId(null);
              setCreateUserModalOpen(true);
              setActiveSection('users');
            }}
          />
        )}

        {activeSection === 'users' && (
          <UsersPage
            users={users}
            privileges={privileges}
            selectedUserId={selectedUserId}
            onSelectUser={setSelectedUserId}
            createModalOpen={createUserModalOpen}
            onSetCreateModalOpen={setCreateUserModalOpen}
            onCreateUser={handleCreateUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            onOpenInSqlEditor={openInSqlEditor}
            onJumpToPrivileges={() => handleNavigate('privileges')}
            onJumpToLimits={() => handleNavigate('limits')}
          />
        )}

        {activeSection === 'privileges' && (
          <PrivilegesPage
            users={users}
            roles={roles}
            privileges={privileges}
            databases={overview?.databases || []}
            tablesByDb={overview?.tablesByDb || {}}
            onGrant={handleGrantPrivileges}
            onRevoke={handleRevokePrivilege}
            onOpenInSqlEditor={openInSqlEditor}
          />
        )}

        {activeSection === 'roles' && (
          <RolesPage
            roles={roles}
            users={users}
            onCreateRole={handleCreateRole}
            onDeleteRole={handleDeleteRole}
            onAssignRole={handleAssignRole}
            onRevokeRole={handleRevokeRole}
            onOpenInSqlEditor={openInSqlEditor}
          />
        )}

        {activeSection === 'limits' && (
          <ResourceLimitsPage
            users={users}
            onSaveLimits={handleSaveLimits}
            onOpenInSqlEditor={openInSqlEditor}
          />
        )}

        {activeSection === 'variables' && (
          <VariablesPage
            variables={variables}
            initialSearch={varSearchSeed}
            onUpdateVariable={handleUpdateVariable}
            onOpenInSqlEditor={openInSqlEditor}
          />
        )}

        {activeSection === 'sql' && (
          <SqlEditorPage
            initialQuery={sqlEditorSeed}
            history={sqlHistory}
            onExecute={handleExecuteSql}
          />
        )}

        {activeSection === 'utilities' && (
          <UtilitiesPage
            databases={overview?.databases || []}
            host={overview?.host || '127.0.0.1'}
            port={overview?.port || 3306}
          />
        )}

        {activeSection === 'history' && (
          <HistoryPage activities={activities} onOpenInSqlEditor={openInSqlEditor} />
        )}

        {activeSection === 'settings' && (
          <SettingsPage
            overview={overview}
            onTestConnection={async (payload) => {
              const res = await api.testConnection(payload);
              await loadAll();
              return res;
            }}
            onResetConnection={async () => {
              await api.resetConnectionOverride();
              await loadAll();
            }}
            onResetLocalData={async () => {
              await api.resetLocalData();
              await loadAll();
              addToast('info', 'Жергілікті деректер қалпына келтірілді', 'Бастапқы күй жүктелді.');
            }}
          />
        )}
      </AppShell>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
