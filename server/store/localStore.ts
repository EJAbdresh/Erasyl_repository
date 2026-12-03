import fs from 'fs';
import path from 'path';
import type {
  ActivityLogEntry,
  AccountStatus,
  AuthPlugin,
  DatabaseSchemaInfo,
  MySQLRole,
  MySQLUser,
  PrivilegeGrant,
  PrivilegeScope,
  ResourceLimits,
  ResourceMetricPoint,
  SqlExecutionResult,
  SqlHistoryEntry,
  SystemVariable,
  TableSchemaInfo,
} from '../../src/types/mysql.ts';

export interface LocalStoreState {
  users: MySQLUser[];
  privileges: PrivilegeGrant[];
  roles: MySQLRole[];
  variables: SystemVariable[];
  activities: ActivityLogEntry[];
  sqlHistory: SqlHistoryEntry[];
  databases: DatabaseSchemaInfo[];
  tablesByDb: Record<string, TableSchemaInfo[]>;
  resourceSeries: ResourceMetricPoint[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STATE_FILE = path.join(DATA_DIR, 'adminpro-state.json');

export function createInitialState(): LocalStoreState {
  return {
    users: [
      {
        id: 'u-root',
        username: 'root',
        host: 'localhost',
        plugin: 'caching_sha2_password',
        status: 'active',
        passwordLastChanged: '2026-09-12T08:15:00Z',
        createdAt: '2026-01-10T09:00:00Z',
        updatedAt: '2026-11-18T14:22:00Z',
        defaultRoles: [],
        assignedRoles: [],
        limits: {
          maxQueriesPerHour: 0,
          maxUpdatesPerHour: 0,
          maxConnectionsPerHour: 0,
          maxUserConnections: 0,
        },
        notes: 'Жүйелік суперадмин тіркелгісі',
      },
      {
        id: 'u-dba',
        username: 'dba_admin',
        host: '%',
        plugin: 'caching_sha2_password',
        status: 'active',
        passwordLastChanged: '2026-10-04T11:30:00Z',
        createdAt: '2026-02-14T10:15:00Z',
        updatedAt: '2026-11-29T09:40:00Z',
        defaultRoles: ['app_dba_admin'],
        assignedRoles: ['app_dba_admin', 'schema_architect'],
        limits: {
          maxQueriesPerHour: 50000,
          maxUpdatesPerHour: 15000,
          maxConnectionsPerHour: 1200,
          maxUserConnections: 25,
        },
        notes: 'Дерекқор әкімшілік тобы',
      },
      {
        id: 'u-backend',
        username: 'app_backend',
        host: '10.0.2.%',
        plugin: 'caching_sha2_password',
        status: 'active',
        passwordLastChanged: '2026-11-01T07:00:00Z',
        createdAt: '2026-03-01T12:00:00Z',
        updatedAt: '2026-12-01T16:10:00Z',
        defaultRoles: ['developer_rw'],
        assignedRoles: ['developer_rw'],
        limits: {
          maxQueriesPerHour: 120000,
          maxUpdatesPerHour: 45000,
          maxConnectionsPerHour: 5000,
          maxUserConnections: 60,
        },
        notes: 'Негізгі API микросервистер пулы',
      },
      {
        id: 'u-analytics',
        username: 'analytics_ro',
        host: '10.0.4.%',
        plugin: 'caching_sha2_password',
        status: 'active',
        passwordLastChanged: '2026-10-20T15:45:00Z',
        createdAt: '2026-04-08T13:20:00Z',
        updatedAt: '2026-11-25T10:05:00Z',
        defaultRoles: ['app_read_only', 'reporting_analyst'],
        assignedRoles: ['app_read_only', 'reporting_analyst'],
        limits: {
          maxQueriesPerHour: 35000,
          maxUpdatesPerHour: 0,
          maxConnectionsPerHour: 400,
          maxUserConnections: 12,
        },
        notes: 'BI және аналитикалық есеп беру жүйесі',
      },
      {
        id: 'u-backup',
        username: 'backup_agent',
        host: '127.0.0.1',
        plugin: 'caching_sha2_password',
        status: 'active',
        passwordLastChanged: '2026-08-19T03:00:00Z',
        createdAt: '2026-02-20T06:30:00Z',
        updatedAt: '2026-11-10T03:15:00Z',
        defaultRoles: ['app_read_only'],
        assignedRoles: ['app_read_only'],
        limits: {
          maxQueriesPerHour: 20000,
          maxUpdatesPerHour: 0,
          maxConnectionsPerHour: 60,
          maxUserConnections: 4,
        },
        notes: 'Автоматты mysqldump резервтік көшіру агенті',
      },
      {
        id: 'u-billing',
        username: 'billing_svc',
        host: '192.168.10.%',
        plugin: 'caching_sha2_password',
        status: 'active',
        passwordLastChanged: '2026-11-14T10:12:00Z',
        createdAt: '2026-05-11T09:45:00Z',
        updatedAt: '2026-11-30T18:00:00Z',
        defaultRoles: ['developer_rw'],
        assignedRoles: ['developer_rw'],
        limits: {
          maxQueriesPerHour: 80000,
          maxUpdatesPerHour: 30000,
          maxConnectionsPerHour: 2400,
          maxUserConnections: 30,
        },
        notes: 'Төлем және транзакция модулі',
      },
      {
        id: 'u-etl',
        username: 'legacy_etl',
        host: '10.0.5.%',
        plugin: 'mysql_native_password',
        status: 'expired',
        passwordLastChanged: '2026-06-01T08:00:00Z',
        createdAt: '2026-03-19T11:10:00Z',
        updatedAt: '2026-11-05T14:50:00Z',
        defaultRoles: [],
        assignedRoles: ['reporting_analyst'],
        limits: {
          maxQueriesPerHour: 15000,
          maxUpdatesPerHour: 5000,
          maxConnectionsPerHour: 120,
          maxUserConnections: 5,
        },
        notes: 'Құпиясөз мерзімі аяқталған деректер импорты',
      },
      {
        id: 'u-temp',
        username: 'temp_contractor',
        host: '172.16.0.%',
        plugin: 'sha256_password',
        status: 'locked',
        passwordLastChanged: '2026-07-22T12:00:00Z',
        createdAt: '2026-07-22T12:00:00Z',
        updatedAt: '2026-10-30T17:45:00Z',
        defaultRoles: ['audit_reader'],
        assignedRoles: ['audit_reader'],
        limits: {
          maxQueriesPerHour: 5000,
          maxUpdatesPerHour: 0,
          maxConnectionsPerHour: 50,
          maxUserConnections: 2,
        },
        notes: 'Уақытша аудит тексеруінен кейін бұғатталған',
      },
    ],
    privileges: [
      {
        id: 'p-1',
        grantee: "'root'@'localhost'",
        granteeType: 'USER',
        scope: 'GLOBAL',
        database: '*',
        table: '*',
        privileges: ['ALL PRIVILEGES'],
        withGrantOption: true,
        grantedAt: '2026-01-10T09:00:00Z',
      },
      {
        id: 'p-2',
        grantee: "'app_backend'@'10.0.2.%'",
        granteeType: 'USER',
        scope: 'DATABASE',
        database: 'ecommerce_core',
        table: '*',
        privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'EXECUTE'],
        withGrantOption: false,
        grantedAt: '2026-03-01T12:05:00Z',
      },
      {
        id: 'p-3',
        grantee: "'analytics_ro'@'10.0.4.%'",
        granteeType: 'USER',
        scope: 'DATABASE',
        database: 'analytics_dw',
        table: '*',
        privileges: ['SELECT'],
        withGrantOption: false,
        grantedAt: '2026-04-08T13:25:00Z',
      },
      {
        id: 'p-4',
        grantee: "'billing_svc'@'192.168.10.%'",
        granteeType: 'USER',
        scope: 'TABLE',
        database: 'billing_ledger',
        table: 'transactions',
        privileges: ['SELECT', 'INSERT', 'UPDATE'],
        withGrantOption: false,
        grantedAt: '2026-05-11T09:50:00Z',
      },
      {
        id: 'p-5',
        grantee: "'analytics_ro'@'10.0.4.%'",
        granteeType: 'USER',
        scope: 'COLUMN',
        database: 'ecommerce_core',
        table: 'customers',
        column: 'email',
        privileges: ['SELECT'],
        withGrantOption: false,
        grantedAt: '2026-06-15T11:20:00Z',
      },
      {
        id: 'p-6',
        grantee: "'backup_agent'@'127.0.0.1'",
        granteeType: 'USER',
        scope: 'GLOBAL',
        database: '*',
        table: '*',
        privileges: ['SELECT'],
        withGrantOption: false,
        grantedAt: '2026-02-20T06:35:00Z',
      },
      {
        id: 'p-7',
        grantee: "'dba_admin'@'%'",
        granteeType: 'USER',
        scope: 'DATABASE',
        database: 'ecommerce_core',
        table: '*',
        privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER', 'INDEX'],
        withGrantOption: true,
        grantedAt: '2026-02-14T10:20:00Z',
      },
      {
        id: 'p-8',
        grantee: "'billing_svc'@'192.168.10.%'",
        granteeType: 'USER',
        scope: 'COLUMN',
        database: 'billing_ledger',
        table: 'invoices',
        column: 'status',
        privileges: ['SELECT', 'UPDATE'],
        withGrantOption: false,
        grantedAt: '2026-08-03T15:10:00Z',
      },
    ],
    roles: [
      {
        id: 'r-admin',
        name: 'app_dba_admin',
        host: '%',
        description: 'Толық әкімшілік басқару, схема өзгерістері және пайдаланушы артықшылықтары.',
        isPredefined: true,
        category: 'admin',
        inheritedFrom: ['schema_architect'],
        permissions: [
          {
            scope: 'GLOBAL',
            target: '*.*',
            privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER', 'INDEX', 'EXECUTE'],
          },
        ],
        createdAt: '2026-01-12T09:00:00Z',
      },
      {
        id: 'r-readonly',
        name: 'app_read_only',
        host: '%',
        description: 'Барлық негізгі дерекқорлар бойынша тек оқу (SELECT) рөлі.',
        isPredefined: true,
        category: 'readonly',
        inheritedFrom: [],
        permissions: [
          {
            scope: 'GLOBAL',
            target: '*.*',
            privileges: ['SELECT'],
          },
        ],
        createdAt: '2026-01-12T09:05:00Z',
      },
      {
        id: 'r-schema',
        name: 'schema_architect',
        host: '%',
        description: 'Кестелер мен индекстер құрылымын жобалау және өзгерту (DDL) рөлі.',
        isPredefined: true,
        category: 'admin',
        inheritedFrom: [],
        permissions: [
          {
            scope: 'DATABASE',
            target: 'ecommerce_core.*',
            privileges: ['CREATE', 'ALTER', 'DROP', 'INDEX'],
          },
        ],
        createdAt: '2026-01-20T10:30:00Z',
      },
      {
        id: 'r-audit',
        name: 'audit_reader',
        host: '%',
        description: 'Қауіпсіздік және аудит журналдарын оқуға арналған шектеулі рөл.',
        isPredefined: true,
        category: 'readonly',
        inheritedFrom: ['app_read_only'],
        permissions: [
          {
            scope: 'DATABASE',
            target: 'audit_archive.*',
            privileges: ['SELECT'],
          },
        ],
        createdAt: '2026-02-02T14:00:00Z',
      },
      {
        id: 'r-dev',
        name: 'developer_rw',
        host: '%',
        description: 'Қолданбалы деректерді оқу, жазу және сақталған процедураларды орындау.',
        isPredefined: false,
        category: 'custom',
        inheritedFrom: ['app_read_only'],
        permissions: [
          {
            scope: 'DATABASE',
            target: 'ecommerce_core.*',
            privileges: ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'EXECUTE'],
          },
          {
            scope: 'DATABASE',
            target: 'billing_ledger.*',
            privileges: ['SELECT', 'INSERT', 'UPDATE'],
          },
        ],
        createdAt: '2026-03-01T11:50:00Z',
      },
      {
        id: 'r-analyst',
        name: 'reporting_analyst',
        host: '%',
        description: 'Аналитикалық қоймадан деректерді жинақтау және есептер құрастыру.',
        isPredefined: false,
        category: 'custom',
        inheritedFrom: ['app_read_only'],
        permissions: [
          {
            scope: 'DATABASE',
            target: 'analytics_dw.*',
            privileges: ['SELECT', 'EXECUTE'],
          },
        ],
        createdAt: '2026-04-08T13:10:00Z',
      },
    ],
    variables: [
      {
        name: 'max_connections',
        value: '250',
        defaultValue: '151',
        scope: 'GLOBAL',
        readOnly: false,
        category: 'Қосылымдар',
        descriptionKk: 'Бір уақытта рұқсат етілетін клиенттік қосылымдардың ең жоғарғы саны.',
        dataType: 'number',
      },
      {
        name: 'port',
        value: '3306',
        defaultValue: '3306',
        scope: 'GLOBAL',
        readOnly: true,
        category: 'Желі',
        descriptionKk: 'MySQL сервері TCP/IP қосылымдарын тыңдайтын порт нөмірі.',
        dataType: 'number',
      },
      {
        name: 'version',
        value: '8.0.36-0ubuntu0.24.04.1',
        defaultValue: '8.0.36',
        scope: 'GLOBAL',
        readOnly: true,
        category: 'Жалпы',
        descriptionKk: 'Ағымдағы MySQL серверінің нұсқасы және құрастыру идентификаторы.',
        dataType: 'string',
      },
      {
        name: 'sql_mode',
        value: 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION',
        defaultValue: 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES',
        scope: 'BOTH',
        readOnly: false,
        category: 'SQL синтаксисі',
        descriptionKk: 'SQL сұрауларын тексеру қатаңдығын және деректерді түрлендіру ережелерін анықтайды.',
        dataType: 'string',
      },
      {
        name: 'wait_timeout',
        value: '28800',
        defaultValue: '28800',
        scope: 'BOTH',
        readOnly: false,
        category: 'Уақыт шектеулері',
        descriptionKk: 'Интерактивті емес қосылым жабылғанға дейінгі бос тұру уақыты (секунд).',
        dataType: 'number',
      },
      {
        name: 'interactive_timeout',
        value: '28800',
        defaultValue: '28800',
        scope: 'BOTH',
        readOnly: false,
        category: 'Уақыт шектеулері',
        descriptionKk: 'Интерактивті клиент қосылымы жабылғанға дейінгі күту уақыты (секунд).',
        dataType: 'number',
      },
      {
        name: 'innodb_buffer_pool_size',
        value: '4294967296',
        defaultValue: '134217728',
        scope: 'GLOBAL',
        readOnly: false,
        category: 'InnoDB жады',
        descriptionKk: 'InnoDB кестелері мен индекстерін кэштеуге бөлінетін жедел жад көлемі (байт).',
        dataType: 'number',
      },
      {
        name: 'character_set_server',
        value: 'utf8mb4',
        defaultValue: 'utf8mb4',
        scope: 'BOTH',
        readOnly: false,
        category: 'Кодтау',
        descriptionKk: 'Сервер деңгейіндегі әдепкі таңбалар жиыны (Қазақ және Unicode таңбалары үшін).',
        dataType: 'enum',
        options: ['utf8mb4', 'utf8mb3', 'latin1'],
      },
      {
        name: 'collation_server',
        value: 'utf8mb4_0900_ai_ci',
        defaultValue: 'utf8mb4_0900_ai_ci',
        scope: 'BOTH',
        readOnly: false,
        category: 'Кодтау',
        descriptionKk: 'Мәтіндерді сұрыптау және салыстыру ережесі (collation).',
        dataType: 'enum',
        options: ['utf8mb4_0900_ai_ci', 'utf8mb4_unicode_ci', 'utf8mb4_general_ci'],
      },
      {
        name: 'max_allowed_packet',
        value: '67108864',
        defaultValue: '67108864',
        scope: 'BOTH',
        readOnly: false,
        category: 'Желі',
        descriptionKk: 'Бір пакеттің немесе генерацияланған жолдың ең үлкен рұқсат етілген көлемі (байт).',
        dataType: 'number',
      },
      {
        name: 'slow_query_log',
        value: 'ON',
        defaultValue: 'OFF',
        scope: 'GLOBAL',
        readOnly: false,
        category: 'Журналдау',
        descriptionKk: 'Баяу орындалатын SQL сұрауларын журналға тіркеуді қосу немесе өшіру.',
        dataType: 'enum',
        options: ['ON', 'OFF'],
      },
      {
        name: 'long_query_time',
        value: '1.500000',
        defaultValue: '10.000000',
        scope: 'BOTH',
        readOnly: false,
        category: 'Журналдау',
        descriptionKk: 'Сұрауды баяу деп тану үшін шекті орындалу уақыты (секунд).',
        dataType: 'string',
      },
      {
        name: 'activate_all_roles_on_login',
        value: 'ON',
        defaultValue: 'OFF',
        scope: 'GLOBAL',
        readOnly: false,
        category: 'Қауіпсіздік',
        descriptionKk: 'Пайдаланушы жүйеге кірген кезде оған тағайындалған барлық рөлдерді автоматты белсендіру.',
        dataType: 'enum',
        options: ['ON', 'OFF'],
      },
      {
        name: 'require_secure_transport',
        value: 'ON',
        defaultValue: 'OFF',
        scope: 'GLOBAL',
        readOnly: false,
        category: 'Қауіпсіздік',
        descriptionKk: 'Клиенттерден тек шифрланған TLS/SSL немесе Unix socket қосылымдарын талап ету.',
        dataType: 'enum',
        options: ['ON', 'OFF'],
      },
      {
        name: 'read_only',
        value: 'OFF',
        defaultValue: 'OFF',
        scope: 'GLOBAL',
        readOnly: false,
        category: 'Репликация',
        descriptionKk: 'Қосылған кезде әкімшілік артықшылығы жоқ пайдаланушыларға деректерді өзгертуге тыйым салады.',
        dataType: 'enum',
        options: ['ON', 'OFF'],
      },
      {
        name: 'default_authentication_plugin',
        value: 'caching_sha2_password',
        defaultValue: 'caching_sha2_password',
        scope: 'GLOBAL',
        readOnly: true,
        category: 'Қауіпсіздік',
        descriptionKk: 'Жаңа пайдаланушыларды құру кезінде қолданылатын әдепкі аутентификация плагині.',
        dataType: 'string',
      },
      {
        name: 'max_user_connections',
        value: '0',
        defaultValue: '0',
        scope: 'BOTH',
        readOnly: false,
        category: 'Қосылымдар',
        descriptionKk: 'Бір MySQL тіркелгісіне рұқсат етілген бір мезгілдегі қосылымдар саны (0 — шексіз).',
        dataType: 'number',
      },
      {
        name: 'connect_timeout',
        value: '10',
        defaultValue: '10',
        scope: 'GLOBAL',
        readOnly: false,
        category: 'Желі',
        descriptionKk: 'Сервер қосылым орнату пакетін күтетін максималды секунд саны.',
        dataType: 'number',
      },
      {
        name: 'tmp_table_size',
        value: '33554432',
        defaultValue: '16777216',
        scope: 'BOTH',
        readOnly: false,
        category: 'InnoDB жады',
        descriptionKk: 'Жадта сақталатын уақытша кестелердің ең үлкен көлемі (байт).',
        dataType: 'number',
      },
      {
        name: 'time_zone',
        value: '+05:00',
        defaultValue: 'SYSTEM',
        scope: 'BOTH',
        readOnly: false,
        category: 'Жалпы',
        descriptionKk: 'Сервер мен сеанстың уақыт белдеуі (Астана/Алматы +05:00).',
        dataType: 'string',
      },
    ],
    activities: [
      {
        id: 'act-1',
        timestamp: '2026-12-03T06:25:00Z',
        actor: 'dba_admin@%',
        action: 'Пайдаланушы артықшылығы жаңартылды',
        category: 'privilege',
        target: "'app_backend'@'10.0.2.%'",
        sql: "GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON `ecommerce_core`.* TO 'app_backend'@'10.0.2.%';",
        source: 'local',
        status: 'success',
        details: 'ecommerce_core дерекқорына оқу/жазу құқықтары расталды',
      },
      {
        id: 'act-2',
        timestamp: '2026-12-03T06:10:00Z',
        actor: 'root@localhost',
        action: 'Жүйелік айнымалы өзгертілді',
        category: 'variable',
        target: 'max_connections',
        sql: 'SET GLOBAL max_connections = 250;',
        source: 'local',
        status: 'success',
        details: 'Ең жоғарғы қосылым шегі 200-ден 250-ге көтерілді',
      },
      {
        id: 'act-3',
        timestamp: '2026-12-03T05:45:00Z',
        actor: 'dba_admin@%',
        action: 'Ресурс шектеулері орнатылды',
        category: 'limits',
        target: "'analytics_ro'@'10.0.4.%'",
        sql: "ALTER USER 'analytics_ro'@'10.0.4.%' WITH MAX_QUERIES_PER_HOUR 35000 MAX_UPDATES_PER_HOUR 0 MAX_CONNECTIONS_PER_HOUR 400 MAX_USER_CONNECTIONS 12;",
        source: 'local',
        status: 'success',
      },
      {
        id: 'act-4',
        timestamp: '2026-12-03T05:12:00Z',
        actor: 'root@localhost',
        action: 'Әдепкі рөл тағайындалды',
        category: 'role',
        target: "'billing_svc'@'192.168.10.%'",
        sql: "SET DEFAULT ROLE 'developer_rw' TO 'billing_svc'@'192.168.10.%';",
        source: 'local',
        status: 'success',
      },
      {
        id: 'act-5',
        timestamp: '2026-12-02T22:40:00Z',
        actor: 'dba_admin@%',
        action: 'Тіркелгі бұғатталды',
        category: 'user',
        target: "'temp_contractor'@'172.16.0.%'",
        sql: "ALTER USER 'temp_contractor'@'172.16.0.%' ACCOUNT LOCK;",
        source: 'local',
        status: 'success',
      },
    ],
    sqlHistory: [
      {
        id: 'sqlh-1',
        query: "SHOW GRANTS FOR 'app_backend'@'10.0.2.%';",
        executedAt: '2026-12-03T06:20:00Z',
        durationMs: 4,
        status: 'success',
        rowCount: 2,
        source: 'local',
      },
      {
        id: 'sqlh-2',
        query: "SHOW VARIABLES LIKE 'max_connections';",
        executedAt: '2026-12-03T06:08:00Z',
        durationMs: 2,
        status: 'success',
        rowCount: 1,
        source: 'local',
      },
      {
        id: 'sqlh-3',
        query: 'SELECT User, Host, plugin, account_locked FROM mysql.user;',
        executedAt: '2026-12-03T05:50:00Z',
        durationMs: 6,
        status: 'success',
        rowCount: 8,
        source: 'local',
      },
    ],
    databases: [
      { name: 'ecommerce_core', tablesCount: 14, sizeMb: 1240.5, charset: 'utf8mb4', collation: 'utf8mb4_0900_ai_ci' },
      { name: 'analytics_dw', tablesCount: 9, sizeMb: 3820.2, charset: 'utf8mb4', collation: 'utf8mb4_0900_ai_ci' },
      { name: 'billing_ledger', tablesCount: 6, sizeMb: 642.8, charset: 'utf8mb4', collation: 'utf8mb4_0900_ai_ci' },
      { name: 'identity_auth', tablesCount: 5, sizeMb: 185.0, charset: 'utf8mb4', collation: 'utf8mb4_0900_ai_ci' },
      { name: 'audit_archive', tablesCount: 4, sizeMb: 910.4, charset: 'utf8mb4', collation: 'utf8mb4_0900_ai_ci' },
    ],
    tablesByDb: {
      ecommerce_core: [
        { name: 'customers', columns: ['id', 'full_name', 'email', 'phone', 'created_at'], rowsCount: 142800, engine: 'InnoDB' },
        { name: 'orders', columns: ['id', 'customer_id', 'total_kzt', 'status', 'ordered_at'], rowsCount: 486200, engine: 'InnoDB' },
        { name: 'products', columns: ['id', 'sku', 'title', 'price_kzt', 'stock_qty'], rowsCount: 18450, engine: 'InnoDB' },
        { name: 'order_items', columns: ['id', 'order_id', 'product_id', 'qty', 'unit_price'], rowsCount: 912300, engine: 'InnoDB' },
      ],
      analytics_dw: [
        { name: 'daily_revenue', columns: ['report_date', 'region', 'orders_count', 'gross_total'], rowsCount: 1825, engine: 'InnoDB' },
        { name: 'session_events', columns: ['event_id', 'user_hash', 'event_type', 'created_at'], rowsCount: 2410000, engine: 'InnoDB' },
        { name: 'retention_cohorts', columns: ['cohort_month', 'month_offset', 'active_pct'], rowsCount: 420, engine: 'InnoDB' },
      ],
      billing_ledger: [
        { name: 'transactions', columns: ['tx_id', 'account_id', 'amount', 'currency', 'created_at'], rowsCount: 620400, engine: 'InnoDB' },
        { name: 'invoices', columns: ['invoice_id', 'customer_id', 'due_date', 'status', 'total'], rowsCount: 98200, engine: 'InnoDB' },
        { name: 'payouts', columns: ['payout_id', 'merchant_id', 'net_amount', 'settled_at'], rowsCount: 34100, engine: 'InnoDB' },
      ],
      identity_auth: [
        { name: 'accounts', columns: ['account_id', 'email', 'mfa_enabled', 'last_login'], rowsCount: 142800, engine: 'InnoDB' },
        { name: 'sessions', columns: ['session_id', 'account_id', 'ip_address', 'expires_at'], rowsCount: 31400, engine: 'InnoDB' },
      ],
      audit_archive: [
        { name: 'security_events', columns: ['event_id', 'actor', 'action', 'ip_address', 'logged_at'], rowsCount: 845120, engine: 'InnoDB' },
        { name: 'schema_migrations', columns: ['version', 'script_name', 'applied_at', 'checksum'], rowsCount: 148, engine: 'InnoDB' },
      ],
    },
    resourceSeries: [
      { time: '00:00', queriesPerSec: 1120, connections: 42, bufferPoolPct: 74, slowQueries: 1 },
      { time: '01:00', queriesPerSec: 940, connections: 36, bufferPoolPct: 73, slowQueries: 0 },
      { time: '02:00', queriesPerSec: 860, connections: 31, bufferPoolPct: 72, slowQueries: 0 },
      { time: '03:00', queriesPerSec: 1480, connections: 49, bufferPoolPct: 78, slowQueries: 3 },
      { time: '04:00', queriesPerSec: 1320, connections: 44, bufferPoolPct: 77, slowQueries: 1 },
      { time: '05:00', queriesPerSec: 1890, connections: 64, bufferPoolPct: 81, slowQueries: 2 },
      { time: '06:00', queriesPerSec: 2640, connections: 88, bufferPoolPct: 84, slowQueries: 4 },
      { time: '07:00', queriesPerSec: 3180, connections: 104, bufferPoolPct: 86, slowQueries: 5 },
      { time: '08:00', queriesPerSec: 3740, connections: 128, bufferPoolPct: 89, slowQueries: 6 },
      { time: '09:00', queriesPerSec: 4120, connections: 142, bufferPoolPct: 91, slowQueries: 4 },
      { time: '10:00', queriesPerSec: 3960, connections: 136, bufferPoolPct: 90, slowQueries: 3 },
      { time: '11:00', queriesPerSec: 4310, connections: 148, bufferPoolPct: 92, slowQueries: 5 },
    ],
  };
}

let cachedState: LocalStoreState | null = null;

export function loadLocalState(): LocalStoreState {
  if (cachedState) {
    return cachedState;
  }

  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as LocalStoreState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.variables)) {
        cachedState = parsed;
        return cachedState;
      }
    }
  } catch {
    // Fallback to fresh initial state if file is unreadable
  }

  cachedState = createInitialState();
  saveLocalState(cachedState);
  return cachedState;
}

export function saveLocalState(state: LocalStoreState): void {
  cachedState = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Ignore disk persistence errors in restricted environments
  }
}

export function resetLocalState(): LocalStoreState {
  const fresh = createInitialState();
  saveLocalState(fresh);
  return fresh;
}

export function appendActivity(
  state: LocalStoreState,
  entry: Omit<ActivityLogEntry, 'id' | 'timestamp'>,
): ActivityLogEntry {
  const item: ActivityLogEntry = {
    ...entry,
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  state.activities = [item, ...state.activities].slice(0, 150);
  saveLocalState(state);
  return item;
}

export function appendSqlHistory(
  state: LocalStoreState,
  entry: Omit<SqlHistoryEntry, 'id' | 'executedAt'>,
): SqlHistoryEntry {
  const item: SqlHistoryEntry = {
    ...entry,
    id: `sqlh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    executedAt: new Date().toISOString(),
  };
  state.sqlHistory = [item, ...state.sqlHistory].slice(0, 100);
  saveLocalState(state);
  return item;
}

export function executeLocalSql(rawQuery: string): SqlExecutionResult {
  const started = Date.now();
  const state = loadLocalState();
  const trimmed = rawQuery.trim().replace(/;+\s*$/, '');

  if (!trimmed) {
    return {
      status: 'error',
      source: 'local',
      columns: [],
      rows: [],
      durationMs: 1,
      errorCode: '1065',
      message: 'ERROR 1065 (42000): Бос SQL сұрауы жіберілді.',
    };
  }

  const upper = trimmed.toUpperCase();

  // SHOW VARIABLES
  if (/^SHOW\s+(GLOBAL\s+|SESSION\s+)?VARIABLES/i.test(trimmed)) {
    const likeMatch = trimmed.match(/LIKE\s+['"]([^'"]+)['"]/i);
    let vars = state.variables;
    if (likeMatch) {
      const pattern = likeMatch[1].replace(/%/g, '.*').replace(/_/g, '.');
      const regex = new RegExp(`^${pattern}$`, 'i');
      vars = vars.filter((v) => regex.test(v.name));
    }
    return {
      status: 'success',
      source: 'local',
      columns: ['Variable_name', 'Value', 'Scope'],
      rows: vars.map((v) => ({
        Variable_name: v.name,
        Value: v.value,
        Scope: v.scope,
      })),
      durationMs: Math.max(1, Date.now() - started),
      message: `${vars.length} жүйелік айнымалы табылды.`,
    };
  }

  // SHOW DATABASES
  if (/^SHOW\s+DATABASES/i.test(trimmed)) {
    return {
      status: 'success',
      source: 'local',
      columns: ['Database', 'Charset', 'Collation', 'Tables', 'Size_MB'],
      rows: state.databases.map((d) => ({
        Database: d.name,
        Charset: d.charset,
        Collation: d.collation,
        Tables: d.tablesCount,
        Size_MB: d.sizeMb,
      })),
      durationMs: Math.max(1, Date.now() - started),
      message: `${state.databases.length} дерекқор қайтарылды.`,
    };
  }

  // SHOW GRANTS FOR 'user'@'host'
  if (/^SHOW\s+GRANTS/i.test(trimmed)) {
    const forMatch = trimmed.match(/FOR\s+['"]?([a-zA-Z0-9_$-]+)['"]?(?:@['"]?([^'"\s;]+)['"]?)?/i);
    if (!forMatch) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1064',
        message: "ERROR 1064 (42000): SHOW GRANTS синтаксисі қате. Мысалы: SHOW GRANTS FOR 'app_backend'@'10.0.2.%';",
      };
    }
    const targetUser = forMatch[1];
    const targetHost = forMatch[2] || '%';
    const userObj = state.users.find((u) => u.username === targetUser && (forMatch[2] ? u.host === targetHost : true));
    const roleObj = state.roles.find((r) => r.name === targetUser);

    if (!userObj && !roleObj) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1141',
        message: `ERROR 1141 (42000): '${targetUser}'@'${targetHost}' үшін артықшылықтар анықталмады.`,
      };
    }

    const granteeStr = userObj ? `'${userObj.username}'@'${userObj.host}'` : `'${roleObj!.name}'@'${roleObj!.host}'`;
    const grants = state.privileges.filter((p) => p.grantee === granteeStr);
    const rows: Record<string, unknown>[] = grants.map((g) => {
      const target =
        g.scope === 'GLOBAL'
          ? '*.*'
          : g.scope === 'DATABASE'
            ? `\`${g.database}\`.*`
            : `\`${g.database}\`.\`${g.table}\``;
      const privList =
        g.scope === 'COLUMN' && g.column
          ? g.privileges.map((pr) => `${pr} (${g.column})`).join(', ')
          : g.privileges.join(', ');
      return {
        [`Grants for ${granteeStr}`]: `GRANT ${privList} ON ${target} TO ${granteeStr}${g.withGrantOption ? ' WITH GRANT OPTION' : ''}`,
      };
    });

    if (userObj && userObj.assignedRoles.length > 0) {
      rows.push({
        [`Grants for ${granteeStr}`]: `GRANT ${userObj.assignedRoles.map((r) => `'${r}'@'%'`).join(', ')} TO ${granteeStr}`,
      });
    }
    if (rows.length === 0) {
      rows.push({
        [`Grants for ${granteeStr}`]: `GRANT USAGE ON *.* TO ${granteeStr}`,
      });
    }

    return {
      status: 'success',
      source: 'local',
      columns: [`Grants for ${granteeStr}`],
      rows,
      durationMs: Math.max(1, Date.now() - started),
      message: `${rows.length} артықшылық жолы көрсетілді.`,
    };
  }

  // SELECT ... FROM mysql.user
  if (/^SELECT\s+.*FROM\s+mysql\.user/i.test(trimmed)) {
    return {
      status: 'success',
      source: 'local',
      columns: ['User', 'Host', 'plugin', 'account_locked', 'password_expired', 'max_questions', 'max_updates', 'max_connections', 'max_user_connections'],
      rows: state.users.map((u) => ({
        User: u.username,
        Host: u.host,
        plugin: u.plugin,
        account_locked: u.status === 'locked' ? 'Y' : 'N',
        password_expired: u.status === 'expired' ? 'Y' : 'N',
        max_questions: u.limits.maxQueriesPerHour,
        max_updates: u.limits.maxUpdatesPerHour,
        max_connections: u.limits.maxConnectionsPerHour,
        max_user_connections: u.limits.maxUserConnections,
      })),
      durationMs: Math.max(1, Date.now() - started),
      message: `${state.users.length} пайдаланушы жазбасы алынды.`,
    };
  }

  // SELECT VERSION() / SELECT USER() / SELECT CURRENT_USER()
  if (/^SELECT\s+VERSION\(\)/i.test(trimmed)) {
    const ver = state.variables.find((v) => v.name === 'version')?.value || '8.0.36';
    return {
      status: 'success',
      source: 'local',
      columns: ['VERSION()'],
      rows: [{ 'VERSION()': ver }],
      durationMs: 1,
      message: '1 жол қайтарылды.',
    };
  }

  if (/^SELECT\s+(CURRENT_)?USER\(\)/i.test(trimmed)) {
    return {
      status: 'success',
      source: 'local',
      columns: ['USER()'],
      rows: [{ 'USER()': 'dba_admin@%' }],
      durationMs: 1,
      message: '1 жол қайтарылды.',
    };
  }

  // CREATE USER 'name'@'host'
  if (/^CREATE\s+USER/i.test(trimmed)) {
    const match = trimmed.match(/CREATE\s+USER\s+(?:IF\s+NOT\s+EXISTS\s+)?['"]?([a-zA-Z0-9_$-]+)['"]?@['"]?([^'"\s]+)['"]?/i);
    if (!match) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1064',
        message: "ERROR 1064 (42000): CREATE USER синтаксисінде қате бар. Мысалы: CREATE USER 'new_user'@'localhost' IDENTIFIED BY 'StrongPass123!';",
      };
    }
    const username = match[1];
    const host = match[2];
    const ifNotExists = /IF\s+NOT\s+EXISTS/i.test(trimmed);
    const exists = state.users.some((u) => u.username === username && u.host === host);
    if (exists) {
      if (ifNotExists) {
        return {
          status: 'success',
          source: 'local',
          columns: [],
          rows: [],
          affectedRows: 0,
          durationMs: 2,
          message: `Ескерту: '${username}'@'${host}' пайдаланушысы бұрыннан бар.`,
        };
      }
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1396',
        message: `ERROR 1396 (HY000): CREATE USER '${username}'@'${host}' орындалмады — тіркелгі бұрыннан бар.`,
      };
    }
    const pluginMatch = trimmed.match(/IDENTIFIED\s+WITH\s+([a-zA-Z0-9_]+)/i);
    const plugin = (pluginMatch ? pluginMatch[1] : 'caching_sha2_password') as AuthPlugin;
    const locked = /ACCOUNT\s+LOCK/i.test(trimmed);
    const now = new Date().toISOString();
    state.users.push({
      id: `u-${Date.now()}`,
      username,
      host,
      plugin,
      status: locked ? 'locked' : 'active',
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
      notes: 'SQL редакторы арқылы құрылды',
    });
    saveLocalState(state);
    return {
      status: 'success',
      source: 'local',
      columns: [],
      rows: [],
      affectedRows: 0,
      durationMs: Math.max(2, Date.now() - started),
      message: `Сұрау сәтті орындалды: '${username}'@'${host}' пайдаланушысы құрылды.`,
    };
  }

  // ALTER USER
  if (/^ALTER\s+USER/i.test(trimmed)) {
    const match = trimmed.match(/ALTER\s+USER\s+(?:IF\s+EXISTS\s+)?['"]?([a-zA-Z0-9_$-]+)['"]?@['"]?([^'"\s]+)['"]?/i);
    if (!match) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1064',
        message: 'ERROR 1064 (42000): ALTER USER синтаксисі қате.',
      };
    }
    const [, username, host] = match;
    const user = state.users.find((u) => u.username === username && u.host === host);
    if (!user) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1396',
        message: `ERROR 1396 (HY000): ALTER USER '${username}'@'${host}' сәтсіз — пайдаланушы табылмады.`,
      };
    }
    if (/ACCOUNT\s+LOCK/i.test(trimmed)) user.status = 'locked';
    if (/ACCOUNT\s+UNLOCK/i.test(trimmed)) user.status = 'active';
    if (/PASSWORD\s+EXPIRE/i.test(trimmed)) user.status = 'expired';
    const qMatch = trimmed.match(/MAX_QUERIES_PER_HOUR\s+(\d+)/i);
    const uMatch = trimmed.match(/MAX_UPDATES_PER_HOUR\s+(\d+)/i);
    const cMatch = trimmed.match(/MAX_CONNECTIONS_PER_HOUR\s+(\d+)/i);
    const ucMatch = trimmed.match(/MAX_USER_CONNECTIONS\s+(\d+)/i);
    if (qMatch) user.limits.maxQueriesPerHour = Number(qMatch[1]);
    if (uMatch) user.limits.maxUpdatesPerHour = Number(uMatch[1]);
    if (cMatch) user.limits.maxConnectionsPerHour = Number(cMatch[1]);
    if (ucMatch) user.limits.maxUserConnections = Number(ucMatch[1]);
    user.updatedAt = new Date().toISOString();
    saveLocalState(state);
    return {
      status: 'success',
      source: 'local',
      columns: [],
      rows: [],
      affectedRows: 1,
      durationMs: Math.max(2, Date.now() - started),
      message: `'${username}'@'${host}' тіркелгісі сәтті жаңартылды.`,
    };
  }

  // DROP USER
  if (/^DROP\s+USER/i.test(trimmed)) {
    const match = trimmed.match(/DROP\s+USER\s+(?:IF\s+EXISTS\s+)?['"]?([a-zA-Z0-9_$-]+)['"]?@['"]?([^'"\s]+)['"]?/i);
    if (!match) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1064',
        message: 'ERROR 1064 (42000): DROP USER синтаксисі қате.',
      };
    }
    const [, username, host] = match;
    const idx = state.users.findIndex((u) => u.username === username && u.host === host);
    if (idx === -1) {
      if (/IF\s+EXISTS/i.test(trimmed)) {
        return {
          status: 'success',
          source: 'local',
          columns: [],
          rows: [],
          affectedRows: 0,
          durationMs: 2,
          message: `Ескерту: '${username}'@'${host}' жоқ, DROP USER IF EXISTS өткізілді.`,
        };
      }
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1396',
        message: `ERROR 1396 (HY000): '${username}'@'${host}' пайдаланушысын жою мүмкін емес.`,
      };
    }
    state.users.splice(idx, 1);
    state.privileges = state.privileges.filter((p) => p.grantee !== `'${username}'@'${host}'`);
    saveLocalState(state);
    return {
      status: 'success',
      source: 'local',
      columns: [],
      rows: [],
      affectedRows: 1,
      durationMs: Math.max(2, Date.now() - started),
      message: `'${username}'@'${host}' пайдаланушысы жойылды.`,
    };
  }

  // CREATE ROLE
  if (/^CREATE\s+ROLE/i.test(trimmed)) {
    const match = trimmed.match(/CREATE\s+ROLE\s+(?:IF\s+NOT\s+EXISTS\s+)?['"]?([a-zA-Z0-9_$-]+)['"]?/i);
    if (!match) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1064',
        message: 'ERROR 1064 (42000): CREATE ROLE синтаксисі қате.',
      };
    }
    const roleName = match[1];
    if (state.roles.some((r) => r.name === roleName)) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1396',
        message: `ERROR 1396 (HY000): '${roleName}' рөлі бұрыннан бар.`,
      };
    }
    state.roles.push({
      id: `r-${Date.now()}`,
      name: roleName,
      host: '%',
      description: 'SQL редакторы арқылы құрылған рөл',
      isPredefined: false,
      category: 'custom',
      inheritedFrom: [],
      permissions: [],
      createdAt: new Date().toISOString(),
    });
    saveLocalState(state);
    return {
      status: 'success',
      source: 'local',
      columns: [],
      rows: [],
      affectedRows: 1,
      durationMs: 2,
      message: `'${roleName}' рөлі сәтті құрылды.`,
    };
  }

  // SET DEFAULT ROLE
  if (/^SET\s+DEFAULT\s+ROLE/i.test(trimmed)) {
    const match = trimmed.match(/SET\s+DEFAULT\s+ROLE\s+(.+?)\s+TO\s+['"]?([a-zA-Z0-9_$-]+)['"]?@['"]?([^'"\s]+)['"]?/i);
    if (!match) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1064',
        message: "ERROR 1064 (42000): SET DEFAULT ROLE синтаксисі қате. Мысалы: SET DEFAULT ROLE 'developer_rw' TO 'app_backend'@'10.0.2.%';",
      };
    }
    const [, roleExpr, username, host] = match;
    const user = state.users.find((u) => u.username === username && u.host === host);
    if (!user) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '3530',
        message: `ERROR 3530 (HY000): '${username}'@'${host}' тіркелгісі табылмады.`,
      };
    }
    if (/^NONE$/i.test(roleExpr.trim())) {
      user.defaultRoles = [];
    } else if (/^ALL$/i.test(roleExpr.trim())) {
      user.defaultRoles = [...user.assignedRoles];
    } else {
      const roles = roleExpr
        .split(',')
        .map((r) => r.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
      user.defaultRoles = roles;
      for (const r of roles) {
        if (!user.assignedRoles.includes(r)) {
          user.assignedRoles.push(r);
        }
      }
    }
    user.updatedAt = new Date().toISOString();
    saveLocalState(state);
    return {
      status: 'success',
      source: 'local',
      columns: [],
      rows: [],
      affectedRows: 1,
      durationMs: 2,
      message: `'${username}'@'${host}' үшін әдепкі рөлдер жаңартылды.`,
    };
  }

  // GRANT ... ON ... TO ...
  if (/^GRANT\s+/i.test(trimmed)) {
    const grantOnMatch = trimmed.match(
      /^GRANT\s+(.+?)\s+ON\s+([^\s]+)\s+TO\s+['"]?([a-zA-Z0-9_$-]+)['"]?(?:@['"]?([^'"\s]+)['"]?)?/i,
    );
    if (grantOnMatch) {
      const [, privRaw, targetRaw, targetUser, targetHostRaw] = grantOnMatch;
      const targetHost = targetHostRaw || '%';
      const privs = privRaw
        .split(',')
        .map((p) => p.trim().toUpperCase())
        .filter(Boolean);
      const [dbRaw, tblRaw = '*'] = targetRaw.replace(/`/g, '').split('.');
      const scope: PrivilegeScope =
        dbRaw === '*' ? 'GLOBAL' : tblRaw === '*' ? 'DATABASE' : 'TABLE';
      const grantee = `'${targetUser}'@'${targetHost}'`;

      state.privileges.push({
        id: `p-${Date.now()}`,
        grantee,
        granteeType: state.roles.some((r) => r.name === targetUser) ? 'ROLE' : 'USER',
        scope,
        database: dbRaw,
        table: tblRaw,
        privileges: privs,
        withGrantOption: /WITH\s+GRANT\s+OPTION/i.test(trimmed),
        grantedAt: new Date().toISOString(),
      });
      saveLocalState(state);
      return {
        status: 'success',
        source: 'local',
        columns: [],
        rows: [],
        affectedRows: 1,
        durationMs: 2,
        message: `${grantee} тіркелгісіне ${privs.join(', ')} артықшылықтары берілді.`,
      };
    }

    // Role grant: GRANT 'role' TO 'user'@'host'
    const roleGrantMatch = trimmed.match(
      /^GRANT\s+['"]?([a-zA-Z0-9_$-]+)['"]?\s+TO\s+['"]?([a-zA-Z0-9_$-]+)['"]?@['"]?([^'"\s]+)['"]?/i,
    );
    if (roleGrantMatch) {
      const [, roleName, username, host] = roleGrantMatch;
      const user = state.users.find((u) => u.username === username && u.host === host);
      if (!user) {
        return {
          status: 'error',
          source: 'local',
          columns: [],
          rows: [],
          durationMs: 2,
          errorCode: '3530',
          message: `ERROR 3530 (HY000): '${username}'@'${host}' пайдаланушысы табылмады.`,
        };
      }
      if (!user.assignedRoles.includes(roleName)) {
        user.assignedRoles.push(roleName);
        user.updatedAt = new Date().toISOString();
      }
      saveLocalState(state);
      return {
        status: 'success',
        source: 'local',
        columns: [],
        rows: [],
        affectedRows: 1,
        durationMs: 2,
        message: `'${roleName}' рөлі '${username}'@'${host}' пайдаланушысына тағайындалды.`,
      };
    }
  }

  // REVOKE
  if (/^REVOKE\s+/i.test(trimmed)) {
    const revokeMatch = trimmed.match(
      /^REVOKE\s+(.+?)\s+ON\s+([^\s]+)\s+FROM\s+['"]?([a-zA-Z0-9_$-]+)['"]?(?:@['"]?([^'"\s]+)['"]?)?/i,
    );
    if (revokeMatch) {
      const [, privRaw, targetRaw, targetUser, targetHostRaw] = revokeMatch;
      const grantee = `'${targetUser}'@'${targetHostRaw || '%'}'`;
      const [dbRaw, tblRaw = '*'] = targetRaw.replace(/`/g, '').split('.');
      const toRevoke = privRaw.split(',').map((p) => p.trim().toUpperCase());

      let changed = 0;
      state.privileges = state.privileges
        .map((p) => {
          if (p.grantee === grantee && p.database === dbRaw && p.table === tblRaw) {
            const next = p.privileges.filter(
              (existing) => !toRevoke.includes(existing) && !toRevoke.includes('ALL PRIVILEGES'),
            );
            if (next.length !== p.privileges.length) changed++;
            return { ...p, privileges: next };
          }
          return p;
        })
        .filter((p) => p.privileges.length > 0);
      saveLocalState(state);
      return {
        status: 'success',
        source: 'local',
        columns: [],
        rows: [],
        affectedRows: changed,
        durationMs: 2,
        message: `${grantee} тіркелгісінен көрсетілген артықшылықтар қайтарып алынды.`,
      };
    }
  }

  // SET GLOBAL / SET SESSION variable = value
  if (/^SET\s+(GLOBAL|SESSION)\s+/i.test(trimmed)) {
    const varMatch = trimmed.match(/^SET\s+(GLOBAL|SESSION)\s+([a-zA-Z0-9_]+)\s*=\s*(.+)$/i);
    if (!varMatch) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1064',
        message: 'ERROR 1064 (42000): SET командасының синтаксисі қате.',
      };
    }
    const [, scope, varName, rawVal] = varMatch;
    const variable = state.variables.find((v) => v.name.toLowerCase() === varName.toLowerCase());
    if (!variable) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1193',
        message: `ERROR 1193 (HY000): Белгісіз жүйелік айнымалы '${varName}'.`,
      };
    }
    if (variable.readOnly) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1238',
        message: `ERROR 1238 (HY000): '${variable.name}' айнымалысы тек оқуға арналған (read-only).`,
      };
    }
    variable.value = rawVal.trim().replace(/^['"]|['"]$/g, '');
    saveLocalState(state);
    return {
      status: 'success',
      source: 'local',
      columns: [],
      rows: [],
      affectedRows: 1,
      durationMs: 2,
      message: `${scope.toUpperCase()} ${variable.name} = ${variable.value} мәніне орнатылды.`,
    };
  }

  // SHOW TABLES
  if (/^SHOW\s+TABLES/i.test(trimmed)) {
    const dbMatch = trimmed.match(/FROM\s+`?([a-zA-Z0-9_$-]+)`?/i);
    const dbName = dbMatch ? dbMatch[1] : 'ecommerce_core';
    const tables = state.tablesByDb[dbName];
    if (!tables) {
      return {
        status: 'error',
        source: 'local',
        columns: [],
        rows: [],
        durationMs: 2,
        errorCode: '1049',
        message: `ERROR 1049 (42000): Белгісіз дерекқор '${dbName}'.`,
      };
    }
    return {
      status: 'success',
      source: 'local',
      columns: [`Tables_in_${dbName}`, 'Engine', 'Rows'],
      rows: tables.map((t) => ({
        [`Tables_in_${dbName}`]: t.name,
        Engine: t.engine,
        Rows: t.rowsCount,
      })),
      durationMs: 2,
      message: `${tables.length} кесте табылды.`,
    };
  }

  // Generic unsupported or syntax check
  if (
    !upper.startsWith('SELECT') &&
    !upper.startsWith('SHOW') &&
    !upper.startsWith('CREATE') &&
    !upper.startsWith('ALTER') &&
    !upper.startsWith('DROP') &&
    !upper.startsWith('GRANT') &&
    !upper.startsWith('REVOKE') &&
    !upper.startsWith('SET')
  ) {
    return {
      status: 'error',
      source: 'local',
      columns: [],
      rows: [],
      durationMs: 2,
      errorCode: '1064',
      message: `ERROR 1064 (42000): SQL синтаксисінде қате бар: "${trimmed.slice(0, 40)}..." жарамды команда емес.`,
    };
  }

  return {
    status: 'success',
    source: 'local',
    columns: ['Result'],
    rows: [{ Result: 'Сұрау жергілікті орындау ортасында сәтті тексерілді.' }],
    durationMs: 2,
    message: 'SQL командасы сәтті өңделді.',
  };
}
