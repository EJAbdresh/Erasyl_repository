import { useMemo, useState } from 'react';
import { Check, Copy, Play, Terminal, Wrench } from 'lucide-react';
import type { DatabaseSchemaInfo } from '../types/mysql';

type UtilityId =
  | 'mysql'
  | 'mysqladmin'
  | 'mysqlcheck'
  | 'mysqldump'
  | 'mysqlshow'
  | 'perror';

interface UtilityMeta {
  id: UtilityId;
  name: string;
  subtitleKk: string;
  descriptionKk: string;
  examples: Array<{ title: string; cmd: string }>;
}

const UTILITIES: UtilityMeta[] = [
  {
    id: 'mysql',
    name: 'mysql',
    subtitleKk: 'Интерактивті SQL командалық жол клиенті',
    descriptionKk:
      'MySQL серверіне қосылу, интерактивті түрде SQL сұрауларын орындау, пакеттік (batch) SQL сценарийлерін іске қосу және нәтижелерді кесте немесе XML/HTML түрінде алу үшін қолданылатын негізгі клиенттік утилита.',
    examples: [
      {
        title: 'Дерекқорға интерактивті қосылу',
        cmd: 'mysql -h 127.0.0.1 -P 3306 -u dba_admin -p ecommerce_core',
      },
      {
        title: 'Бір SQL сұрауын терминалдан тікелей орындау (-e)',
        cmd: 'mysql -u dba_admin -p -e "SHOW GRANTS FOR \'app_backend\'@\'10.0.2.%\';"',
      },
      {
        title: 'Сценарий файлынан дерекқорды қалпына келтіру',
        cmd: 'mysql -u dba_admin -p ecommerce_core < backup_ecommerce.sql',
      },
    ],
  },
  {
    id: 'mysqladmin',
    name: 'mysqladmin',
    subtitleKk: 'Серверді әкімшілендіру және күйін бақылау',
    descriptionKk:
      'MySQL серверінің қолжетімділігін тексеру (ping), ағымдағы процестер тізімін көру, сервер нұсқасы мен өнімділік көрсеткіштерін алу, кэштерді тазарту (flush) және серверді қауіпсіз тоқтату үшін қолданылады.',
    examples: [
      {
        title: 'Сервердің жұмыс күйін және нұсқасын тексеру',
        cmd: 'mysqladmin -h 127.0.0.1 -u dba_admin -p status version',
      },
      {
        title: 'Белсенді қосылымдар мен процестерді қарау',
        cmd: 'mysqladmin -u dba_admin -p processlist',
      },
      {
        title: 'Артықшылық кестелерін жаңарту',
        cmd: 'mysqladmin -u root -p flush-privileges',
      },
    ],
  },
  {
    id: 'mysqlcheck',
    name: 'mysqlcheck',
    subtitleKk: 'Кестелерді тексеру, талдау, оңтайландыру және жөндеу',
    descriptionKk:
      'Сервер жұмыс істеп тұрған кезде кестелердің бүтіндігін тексеру (CHECK), индекстер статистикасын жаңарту (ANALYZE), фрагментацияны жою (OPTIMIZE) және зақымдалған кестелерді жөндеу (REPAIR) қызметін атқарады.',
    examples: [
      {
        title: 'Барлық дерекқорларды кешенді тексеру',
        cmd: 'mysqlcheck -u dba_admin -p --all-databases --check',
      },
      {
        title: 'Дерекқор кестелерін оңтайландыру',
        cmd: 'mysqlcheck -u dba_admin -p --optimize ecommerce_core',
      },
      {
        title: 'Автоматты жөндеу және талдау',
        cmd: 'mysqlcheck -u dba_admin -p --auto-repair --analyze billing_ledger',
      },
    ],
  },
  {
    id: 'mysqldump',
    name: 'mysqldump',
    subtitleKk: 'Дерекқордың резервтік көшірмесін жасау және экспорттау',
    descriptionKk:
      'Дерекқорлардың, жеке кестелердің, сақталған процедуралардың (routines) және триггерлердің логикалық SQL көшірмесін жасайды. InnoDB кестелерін бұғаттамай көшіру үшін --single-transaction жалаушасы пайдаланылады.',
    examples: [
      {
        title: 'InnoDB дерекқорының транзакциялық көшірмесі',
        cmd: 'mysqldump -u dba_admin -p --single-transaction --routines --triggers ecommerce_core > ecommerce_backup.sql',
      },
      {
        title: 'Тек кестелер құрылымын (--no-data) экспорттау',
        cmd: 'mysqldump -u dba_admin -p --no-data billing_ledger > schema_only.sql',
      },
      {
        title: 'Барлық дерекқорлардың толық резервтік көшірмесі',
        cmd: 'mysqldump -u root -p --all-databases --single-transaction > full_server_backup.sql',
      },
    ],
  },
  {
    id: 'mysqlshow',
    name: 'mysqlshow',
    subtitleKk: 'Дерекқор, кесте және баған құрылымын жылдам көрсету',
    descriptionKk:
      'Дерекқорлар тізімін, таңдалған дерекқордағы кестелерді, олардың бағандары мен индекстерін командалық жолдан SQL жазбай-ақ жылдам қарап шығуға мүмкіндік береді.',
    examples: [
      {
        title: 'Сервердегі барлық дерекқорларды көрсету',
        cmd: 'mysqlshow -u dba_admin -p',
      },
      {
        title: 'Кесте бағандары мен индекстерін қарау',
        cmd: 'mysqlshow -u dba_admin -p --keys ecommerce_core customers',
      },
      {
        title: 'Кесте күйі мен жол санын шығару (--status)',
        cmd: 'mysqlshow -u dba_admin -p --status billing_ledger',
      },
    ],
  },
  {
    id: 'perror',
    name: 'perror',
    subtitleKk: 'MySQL және жүйелік қате кодтарын түсіндіру',
    descriptionKk:
      'Операциялық жүйе, InnoDB немесе MySQL сервері қайтарған сандық қате кодының (errno) нақты себебін және сипаттамасын терминалда көрсетеді.',
    examples: [
      {
        title: 'Қолжетімділік қатесін тексеру (Errno 13)',
        cmd: 'perror 13',
      },
      {
        title: 'Диск кеңістігінің жетіспеуі (Errno 28)',
        cmd: 'perror 28',
      },
      {
        title: 'MySQL қате кодын талдау (1045, 1146)',
        cmd: 'perror 1045 1146',
      },
    ],
  },
];

const PERROR_CATALOG: Record<string, string> = {
  '13': 'OS error code  13:  Permission denied — Файлға немесе каталогқа рұқсат жоқ.',
  '28': 'OS error code  28:  No space left on device — Дискіде бос орын таусылды.',
  '1045': "MySQL error code 1045 (ER_ACCESS_DENIED_ERROR): Access denied for user '%s'@'%s' (using password: %s) — Пайдаланушы аты немесе құпиясөз қате.",
  '1049': "MySQL error code 1049 (ER_BAD_DB_ERROR): Unknown database '%s' — Көрсетілген дерекқор табылмады.",
  '1062': "MySQL error code 1062 (ER_DUP_ENTRY): Duplicate entry '%s' for key '%s' — Бірегей кілт бойынша қайталанатын мән.",
  '1064': 'MySQL error code 1064 (ER_PARSE_ERROR): SQL синтаксисінде қате бар.',
  '1141': 'MySQL error code 1141 (ER_NONEXISTING_GRANT): Пайдаланушы үшін мұндай артықшылық анықталмаған.',
  '1146': "MySQL error code 1146 (ER_NO_SUCH_TABLE): Table '%s.%s' doesn't exist — Кесте табылмады.",
  '1215': 'MySQL error code 1215 (ER_CANNOT_ADD_FOREIGN): Cannot add foreign key constraint — Сыртқы кілт шектеуін қосу мүмкін емес.',
  '2002': "MySQL error code 2002 (CR_CONNECTION_ERROR): Can't connect to local MySQL server through socket — Жергілікті сокет арқылы қосылу мүмкін емес.",
  '2003': "MySQL error code 2003 (CR_CONN_HOST_ERROR): Can't connect to MySQL server on '%s' — Сервер хостына қосылу мүмкін емес.",
};

interface UtilitiesPageProps {
  databases: DatabaseSchemaInfo[];
  host: string;
  port: number;
}

export function UtilitiesPage({ databases, host, port }: UtilitiesPageProps) {
  const [activeUtil, setActiveUtil] = useState<UtilityId>('mysql');
  const [cliHost, setCliHost] = useState(host || '127.0.0.1');
  const [cliPort, setCliPort] = useState(String(port || 3306));
  const [cliUser, setCliUser] = useState('dba_admin');
  const [cliDb, setCliDb] = useState(databases[0]?.name || 'ecommerce_core');
  const [cliTable, setCliTable] = useState('customers');

  // Utility specific options
  const [mysqlQuery, setMysqlQuery] = useState("SELECT User, Host FROM mysql.user;");
  const [adminSubCmd, setAdminSubCmd] = useState<'status' | 'ping' | 'processlist' | 'extended-status'>('status');
  const [checkMode, setCheckMode] = useState<'--check' | '--analyze' | '--optimize' | '--auto-repair'>('--check');
  const [dumpSingleTx, setDumpSingleTx] = useState(true);
  const [dumpRoutines, setDumpRoutines] = useState(true);
  const [dumpNoData, setDumpNoData] = useState(false);
  const [showKeys, setShowKeys] = useState(true);
  const [showStatus, setShowStatus] = useState(false);
  const [perrorCode, setPerrorCode] = useState('1045');

  const [customCmd, setCustomCmd] = useState<string | null>(null);
  const [terminalOutput, setTerminalOutput] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const meta = useMemo(
    () => UTILITIES.find((u) => u.id === activeUtil) || UTILITIES[0],
    [activeUtil],
  );

  const builtCommand = useMemo(() => {
    if (customCmd) return customCmd;

    switch (activeUtil) {
      case 'mysql':
        return `mysql -h ${cliHost} -P ${cliPort} -u ${cliUser} -p ${cliDb} -e "${mysqlQuery}"`;
      case 'mysqladmin':
        return `mysqladmin -h ${cliHost} -P ${cliPort} -u ${cliUser} -p ${adminSubCmd}`;
      case 'mysqlcheck':
        return `mysqlcheck -h ${cliHost} -P ${cliPort} -u ${cliUser} -p ${checkMode} ${cliDb}`;
      case 'mysqldump': {
        const flags = [
          dumpSingleTx ? '--single-transaction' : '',
          dumpRoutines ? '--routines' : '',
          dumpNoData ? '--no-data' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `mysqldump -h ${cliHost} -P ${cliPort} -u ${cliUser} -p ${flags} ${cliDb} > ${cliDb}_backup.sql`.replace(
          /\s+/g,
          ' ',
        );
      }
      case 'mysqlshow': {
        const flags = [showKeys ? '--keys' : '', showStatus ? '--status' : '']
          .filter(Boolean)
          .join(' ');
        return `mysqlshow -h ${cliHost} -P ${cliPort} -u ${cliUser} -p ${flags} ${cliDb} ${cliTable}`.replace(
          /\s+/g,
          ' ',
        );
      }
      case 'perror':
        return `perror ${perrorCode}`;
    }
  }, [
    customCmd,
    activeUtil,
    cliHost,
    cliPort,
    cliUser,
    cliDb,
    cliTable,
    mysqlQuery,
    adminSubCmd,
    checkMode,
    dumpSingleTx,
    dumpRoutines,
    dumpNoData,
    showKeys,
    showStatus,
    perrorCode,
  ]);

  const handleRunSimulation = () => {
    const cmd = builtCommand;
    if (cmd.startsWith('perror')) {
      const codes = cmd.replace(/^perror\s+/, '').trim().split(/\s+/);
      const lines = codes.map(
        (c) => PERROR_CATALOG[c] || `Illegal error code: ${c} — Белгісіз қате коды.`,
      );
      setTerminalOutput(`$ ${cmd}\n${lines.join('\n')}`);
      return;
    }

    if (cmd.startsWith('mysqladmin')) {
      if (cmd.includes('ping')) {
        setTerminalOutput(`$ ${cmd}\nEnter password: ********\nmysqld is alive`);
      } else if (cmd.includes('processlist')) {
        setTerminalOutput(
          `$ ${cmd}\nEnter password: ********\n+----+-------------+-----------------+----------------+---------+------+------------------------+------------------+\n| Id | User        | Host            | db             | Command | Time | State                  | Info             |\n+----+-------------+-----------------+----------------+---------+------+------------------------+------------------+\n| 42 | dba_admin   | 127.0.0.1:54112 | ecommerce_core | Query   | 0    | init                   | show processlist |\n| 57 | app_backend | 10.0.2.18:49210 | ecommerce_core | Sleep   | 12   |                        | NULL             |\n| 61 | analytics   | 10.0.4.9:51804  | analytics_dw   | Sleep   | 4    |                        | NULL             |\n+----+-------------+-----------------+----------------+---------+------+------------------------+------------------+`,
        );
      } else {
        setTerminalOutput(
          `$ ${cmd}\nEnter password: ********\nUptime: 1482900  Threads: 48  Questions: 18429012  Slow queries: 14  Opens: 412  Flush tables: 3  Open tables: 280  Queries per second avg: 12.427`,
        );
      }
      return;
    }

    if (cmd.startsWith('mysqlcheck')) {
      setTerminalOutput(
        `$ ${cmd}\nEnter password: ********\n${cliDb}.customers                                   OK\n${cliDb}.orders                                      OK\n${cliDb}.products                                    OK\n${cliDb}.order_items                                 OK`,
      );
      return;
    }

    if (cmd.startsWith('mysqldump')) {
      setTerminalOutput(
        `$ ${cmd}\nEnter password: ********\n-- MySQL dump 10.13  Distrib 8.0.36, for Linux (x86_64)\n-- Host: ${cliHost}    Database: ${cliDb}\n-- ------------------------------------------------------\n-- Server version\t8.0.36\n\n/* Резервтік көшірме сәтті жасалды: ${cliDb}_backup.sql (14.8 MB) */`,
      );
      return;
    }

    if (cmd.startsWith('mysqlshow')) {
      setTerminalOutput(
        `$ ${cmd}\nEnter password: ********\nDatabase: ${cliDb}  Table: ${cliTable}  Rows: 142800\n+------------+--------------+--------------------+------+-----+---------+----------------+\n| Field      | Type         | Collation          | Null | Key | Default | Extra          |\n+------------+--------------+--------------------+------+-----+---------+----------------+\n| id         | bigint       | NULL               | NO   | PRI | NULL    | auto_increment |\n| full_name  | varchar(160) | utf8mb4_0900_ai_ci | NO   |     | NULL    |                |\n| email      | varchar(190) | utf8mb4_0900_ai_ci | NO   | UNI | NULL    |                |\n| created_at | timestamp    | NULL               | NO   |     | CURRENT |                |\n+------------+--------------+--------------------+------+-----+---------+----------------+`,
      );
      return;
    }

    // default mysql client
    setTerminalOutput(
      `$ ${cmd}\nEnter password: ********\n+--------------+-------------+\n| User         | Host        |\n+--------------+-------------+\n| root         | localhost   |\n| dba_admin    | %           |\n| app_backend  | 10.0.2.%    |\n| analytics_ro | 10.0.4.%    |\n+--------------+-------------+\n4 rows in set (0.01 sec)`,
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(builtCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-[#EEF2F7]">
          MySQL клиенттік утилиталары
        </h1>
        <p className="text-xs text-[#9BA7BC] mt-1">
          MySQL 8.0 әкімшілік командалық жол құралдары: интерактивті команда құрастырушы, мысалдар және терминалдық нәтижелер.
        </p>
      </div>

      {/* Utility Selector Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-[#111622] border border-[#1F293D] rounded-lg overflow-x-auto">
        {UTILITIES.map((u) => {
          const active = activeUtil === u.id;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => {
                setActiveUtil(u.id);
                setCustomCmd(null);
                setTerminalOutput('');
              }}
              className={`px-3.5 py-2 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'text-[#9BA7BC] hover:text-[#EEF2F7] hover:bg-[#161D2C]'
              }`}
            >
              {u.name}
            </button>
          );
        })}
      </div>

      {/* Main Utility Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Explanation & Builder */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#1F293D] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-base font-semibold font-mono text-[#EEF2F7]">
                    {meta.name}
                  </h2>
                </div>
                <div className="text-xs font-medium text-emerald-400 mt-0.5">
                  {meta.subtitleKk}
                </div>
              </div>
            </div>
            <p className="text-xs text-[#9BA7BC] leading-relaxed">{meta.descriptionKk}</p>

            {/* Interactive Command Builder */}
            <div className="border-t border-[#1F293D] pt-4 space-y-3">
              <div className="text-xs font-semibold text-[#EEF2F7]">
                Интерактивті команда құрастырушы
              </div>

              {activeUtil !== 'perror' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#68768F] mb-1">Хост (-h)</label>
                    <input
                      type="text"
                      value={cliHost}
                      onChange={(e) => {
                        setCustomCmd(null);
                        setCliHost(e.target.value);
                      }}
                      className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#68768F] mb-1">Порт (-P)</label>
                    <input
                      type="text"
                      value={cliPort}
                      onChange={(e) => {
                        setCustomCmd(null);
                        setCliPort(e.target.value);
                      }}
                      className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#68768F] mb-1">
                      Пайдаланушы (-u)
                    </label>
                    <input
                      type="text"
                      value={cliUser}
                      onChange={(e) => {
                        setCustomCmd(null);
                        setCliUser(e.target.value);
                      }}
                      className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Specific controls per utility */}
              {activeUtil === 'mysql' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#68768F] mb-1">Дерекқор</label>
                    <select
                      value={cliDb}
                      onChange={(e) => {
                        setCustomCmd(null);
                        setCliDb(e.target.value);
                      }}
                      className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                    >
                      {databases.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-[#68768F] mb-1">SQL (-e)</label>
                    <input
                      type="text"
                      value={mysqlQuery}
                      onChange={(e) => {
                        setCustomCmd(null);
                        setMysqlQuery(e.target.value);
                      }}
                      className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                    />
                  </div>
                </div>
              )}

              {activeUtil === 'mysqladmin' && (
                <div>
                  <label className="block text-[11px] text-[#68768F] mb-1">Ішкі команда</label>
                  <select
                    value={adminSubCmd}
                    onChange={(e) => {
                      setCustomCmd(null);
                      setAdminSubCmd(e.target.value as typeof adminSubCmd);
                    }}
                    className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                  >
                    <option value="status">status</option>
                    <option value="ping">ping</option>
                    <option value="processlist">processlist</option>
                    <option value="extended-status">extended-status</option>
                  </select>
                </div>
              )}

              {activeUtil === 'mysqlcheck' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#68768F] mb-1">Дерекқор</label>
                    <select
                      value={cliDb}
                      onChange={(e) => {
                        setCustomCmd(null);
                        setCliDb(e.target.value);
                      }}
                      className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                    >
                      {databases.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#68768F] mb-1">Режим</label>
                    <select
                      value={checkMode}
                      onChange={(e) => {
                        setCustomCmd(null);
                        setCheckMode(e.target.value as typeof checkMode);
                      }}
                      className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                    >
                      <option value="--check">--check (Тексеру)</option>
                      <option value="--analyze">--analyze (Талдау)</option>
                      <option value="--optimize">--optimize (Оңтайландыру)</option>
                      <option value="--auto-repair">--auto-repair (Жөндеу)</option>
                    </select>
                  </div>
                </div>
              )}

              {activeUtil === 'mysqldump' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-[#68768F] mb-1">Дерекқор</label>
                    <select
                      value={cliDb}
                      onChange={(e) => {
                        setCustomCmd(null);
                        setCliDb(e.target.value);
                      }}
                      className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                    >
                      {databases.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-[#9BA7BC]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dumpSingleTx}
                        onChange={(e) => {
                          setCustomCmd(null);
                          setDumpSingleTx(e.target.checked);
                        }}
                      />
                      <span className="font-mono">--single-transaction</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dumpRoutines}
                        onChange={(e) => {
                          setCustomCmd(null);
                          setDumpRoutines(e.target.checked);
                        }}
                      />
                      <span className="font-mono">--routines</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dumpNoData}
                        onChange={(e) => {
                          setCustomCmd(null);
                          setDumpNoData(e.target.checked);
                        }}
                      />
                      <span className="font-mono">--no-data</span>
                    </label>
                  </div>
                </div>
              )}

              {activeUtil === 'mysqlshow' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#68768F] mb-1">Дерекқор</label>
                      <select
                        value={cliDb}
                        onChange={(e) => {
                          setCustomCmd(null);
                          setCliDb(e.target.value);
                        }}
                        className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                      >
                        {databases.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#68768F] mb-1">Кесте</label>
                      <input
                        type="text"
                        value={cliTable}
                        onChange={(e) => {
                          setCustomCmd(null);
                          setCliTable(e.target.value);
                        }}
                        className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                      />
                    </div>
                  </div>
                  <div className="flex gap-4 text-xs text-[#9BA7BC]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showKeys}
                        onChange={(e) => {
                          setCustomCmd(null);
                          setShowKeys(e.target.checked);
                        }}
                      />
                      <span className="font-mono">--keys</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showStatus}
                        onChange={(e) => {
                          setCustomCmd(null);
                          setShowStatus(e.target.checked);
                        }}
                      />
                      <span className="font-mono">--status</span>
                    </label>
                  </div>
                </div>
              )}

              {activeUtil === 'perror' && (
                <div>
                  <label className="block text-[11px] text-[#68768F] mb-1">
                    Қате коды (мысалы: 13, 28, 1045, 1062, 1064, 1146, 2002)
                  </label>
                  <select
                    value={perrorCode}
                    onChange={(e) => {
                      setCustomCmd(null);
                      setPerrorCode(e.target.value);
                    }}
                    className="w-full h-8 px-2.5 bg-[#0A0D14] border border-[#26324B] rounded text-xs font-mono text-[#EEF2F7]"
                  >
                    {Object.keys(PERROR_CATALOG).map((code) => (
                      <option key={code} value={code}>
                        {code} — {PERROR_CATALOG[code].slice(0, 62)}...
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Example Commands */}
          <div className="bg-[#111622] border border-[#1F293D] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1F293D] text-xs font-semibold text-[#EEF2F7]">
              Жиі қолданылатын мысал командалар
            </div>
            <div className="divide-y divide-[#1F293D]">
              {meta.examples.map((ex, i) => (
                <div
                  key={i}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#161D2C]/50"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-[#9BA7BC]">{ex.title}</div>
                    <div className="text-xs font-mono text-emerald-400 mt-1 truncate">
                      {ex.cmd}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomCmd(ex.cmd)}
                    className="px-2.5 py-1 text-[11px] font-medium text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1E273B] border border-[#26324B] rounded shrink-0"
                  >
                    Жүктеу
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Generated Command & Terminal Output */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#0C1019] border border-[#1F293D] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#1F293D] bg-[#111622] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#9BA7BC]">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>Құрастырылған команда</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] border border-[#26324B] rounded"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Көшірілді' : 'Көшіру'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRunSimulation}
                  className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded"
                >
                  <Play className="w-3 h-3" />
                  <span>Орындау үлгісі</span>
                </button>
              </div>
            </div>
            <pre className="p-4 text-xs font-mono text-emerald-300 whitespace-pre-wrap break-all leading-relaxed">
              $ {builtCommand}
            </pre>
          </div>

          <div className="bg-[#080B11] border border-[#1F293D] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#1F293D] bg-[#0D121C] text-xs font-medium text-[#9BA7BC]">
              Терминал нәтижесі
            </div>
            <pre className="p-4 text-[11px] font-mono text-[#C9D3E3] min-h-[260px] max-h-[380px] overflow-auto whitespace-pre leading-relaxed">
              {terminalOutput ||
                'Команда нәтижесін көру үшін жоғарыдағы "Орындау үлгісі" батырмасын басыңыз.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
