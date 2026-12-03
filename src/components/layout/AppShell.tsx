import { ReactNode, useMemo, useRef, useState, useEffect } from 'react';
import {
  Activity,
  Bell,
  ChevronRight,
  Database,
  Gauge,
  History,
  KeyRound,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  UserCircle2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AppNotification,
  MySQLRole,
  MySQLUser,
  ServerOverview,
  SystemVariable,
} from '../../types/mysql';

export type NavSectionId =
  | 'overview'
  | 'users'
  | 'privileges'
  | 'roles'
  | 'limits'
  | 'variables'
  | 'sql'
  | 'utilities'
  | 'history'
  | 'settings';

export interface NavItem {
  id: NavSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Шолу', icon: LayoutDashboard },
  { id: 'users', label: 'Пайдаланушылар', icon: Users },
  { id: 'privileges', label: 'Артықшылықтар', icon: KeyRound },
  { id: 'roles', label: 'Рөлдер', icon: ShieldCheck },
  { id: 'limits', label: 'Ресурстарды шектеу', icon: Gauge },
  { id: 'variables', label: 'Жүйелік айнымалылар', icon: SlidersHorizontal },
  { id: 'sql', label: 'SQL редакторы', icon: Terminal },
  { id: 'utilities', label: 'MySQL утилиталары', icon: Wrench },
  { id: 'history', label: 'Әрекеттер тарихы', icon: History },
  { id: 'settings', label: 'Баптаулар', icon: Settings },
];

interface AppShellProps {
  activeSection: NavSectionId;
  onNavigate: (section: NavSectionId) => void;
  breadcrumbs: string[];
  overview: ServerOverview | null;
  users: MySQLUser[];
  roles: MySQLRole[];
  variables: SystemVariable[];
  notifications: AppNotification[];
  onMarkAllNotificationsRead: () => void;
  onSelectUserFromSearch: (userId: string) => void;
  onSelectVariableFromSearch: (varName: string) => void;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onNavigate,
  breadcrumbs,
  overview,
  users,
  roles,
  variables,
  notifications,
  onMarkAllNotificationsRead,
  onSelectUserFromSearch,
  onSelectVariableFromSearch,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      group: string;
      onSelect: () => void;
    }> = [];

    for (const nav of NAV_ITEMS) {
      if (nav.label.toLowerCase().includes(q)) {
        items.push({
          id: `nav-${nav.id}`,
          title: nav.label,
          subtitle: 'Бөлімге өту',
          group: 'Навигация',
          onSelect: () => {
            onNavigate(nav.id);
            setSearchQuery('');
            setSearchFocused(false);
          },
        });
      }
    }

    for (const u of users) {
      if (
        u.username.toLowerCase().includes(q) ||
        u.host.toLowerCase().includes(q)
      ) {
        items.push({
          id: u.id,
          title: `'${u.username}'@'${u.host}'`,
          subtitle: `Плагин: ${u.plugin}`,
          group: 'Пайдаланушы',
          onSelect: () => {
            onSelectUserFromSearch(u.id);
            setSearchQuery('');
            setSearchFocused(false);
          },
        });
      }
    }

    for (const r of roles) {
      if (r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)) {
        items.push({
          id: r.id,
          title: r.name,
          subtitle: r.description,
          group: 'Рөл',
          onSelect: () => {
            onNavigate('roles');
            setSearchQuery('');
            setSearchFocused(false);
          },
        });
      }
    }

    for (const v of variables) {
      if (v.name.toLowerCase().includes(q) || v.descriptionKk.toLowerCase().includes(q)) {
        items.push({
          id: `var-${v.name}`,
          title: v.name,
          subtitle: `${v.value} · ${v.scope}`,
          group: 'Айнымалы',
          onSelect: () => {
            onSelectVariableFromSearch(v.name);
            setSearchQuery('');
            setSearchFocused(false);
          },
        });
      }
    }

    return items.slice(0, 8);
  }, [searchQuery, users, roles, variables, onNavigate, onSelectUserFromSearch, onSelectVariableFromSearch]);

  const handleNavClick = (id: NavSectionId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#0A0D14] text-[#EEF2F7] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[260px] bg-[#0D121C] border-r border-[#1F293D] flex flex-col transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-[#1F293D] shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="w-7 h-7 rounded-md bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-[#EEF2F7] whitespace-nowrap">
              MySQL AdminPro
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden text-[#68768F] hover:text-[#EEF2F7] p-1"
            aria-label="Мәзірді жабу"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Негізгі мәзір">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[13.5px] font-medium transition-colors text-left ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/25'
                    : 'text-[#9BA7BC] hover:text-[#EEF2F7] hover:bg-[#141B29] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-emerald-400' : 'text-[#68768F]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1F293D] text-xs text-[#68768F] space-y-1 shrink-0">
          <div className="flex items-center justify-between">
            <span>Сервер нұсқасы</span>
            <span className="font-mono text-[#9BA7BC] tabular-nums">
              {overview?.version ? overview.version.split('-')[0] : '8.0.36'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Хост</span>
            <span className="font-mono text-[#9BA7BC] truncate max-w-[140px]">
              {overview?.host || '127.0.0.1'}:{overview?.port || 3306}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation */}
        <header className="h-14 bg-[#0D121C] border-b border-[#1F293D] px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 text-[#9BA7BC] hover:text-[#EEF2F7] rounded-md hover:bg-[#161D2C]"
              aria-label="Мәзірді ашу"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Жол сілтемесі" className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="text-[#68768F] hidden sm:inline whitespace-nowrap">
                MySQL AdminPro
              </span>
              {breadcrumbs.map((crumb, idx) => (
                <div key={`${crumb}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                  <ChevronRight className="w-3.5 h-3.5 text-[#4B5870] hidden sm:inline shrink-0" />
                  <span
                    className={`truncate ${
                      idx === breadcrumbs.length - 1
                        ? 'font-medium text-[#EEF2F7]'
                        : 'text-[#9BA7BC]'
                    }`}
                  >
                    {crumb}
                  </span>
                </div>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Global Search */}
            <div ref={searchRef} className="relative hidden md:block w-64 lg:w-72">
              <Search className="w-4 h-4 text-[#68768F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Жылдам іздеу (пайдаланушы, айнымалы)..."
                className="w-full h-9 pl-9 pr-3 bg-[#111622] border border-[#1F293D] focus:border-emerald-500/60 rounded-md text-xs text-[#EEF2F7] placeholder:text-[#68768F] focus:outline-none transition-colors"
              />
              {searchFocused && searchQuery.trim() && (
                <div className="absolute right-0 left-0 top-11 bg-[#111622] border border-[#26324B] rounded-lg shadow-2xl overflow-hidden z-50">
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-[#68768F]">
                      Сәйкес нәтиже табылмады
                    </div>
                  ) : (
                    <div className="divide-y divide-[#1F293D]">
                      {searchResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onSelect}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-[#161D2C] transition-colors flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#EEF2F7] truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#68768F] truncate mt-0.5">
                              {item.subtitle}
                            </div>
                          </div>
                          <span className="text-[11px] text-[#9BA7BC] shrink-0">
                            {item.group}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Server Connection Indicator */}
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              title="Сервер қосылым баптауларын ашу"
              className="inline-flex items-center gap-2 h-9 px-3 bg-[#111622] hover:bg-[#161D2C] border border-[#1F293D] rounded-md text-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Activity
                className={`w-3.5 h-3.5 shrink-0 ${
                  overview?.connected ? 'text-emerald-400' : 'text-amber-400'
                }`}
              />
              <span className="text-[#EEF2F7] font-medium">
                {overview?.connected ? 'MySQL 8.0 қосулы' : 'Жергілікті дерекқор'}
              </span>
            </button>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Хабарландырулар"
                className="relative h-9 w-9 flex items-center justify-center bg-[#111622] hover:bg-[#161D2C] border border-[#1F293D] rounded-md text-[#9BA7BC] hover:text-[#EEF2F7] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded bg-emerald-600 text-[10px] font-semibold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 w-80 bg-[#111622] border border-[#26324B] rounded-lg shadow-2xl overflow-hidden z-50">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#1F293D]">
                    <span className="text-xs font-semibold text-[#EEF2F7]">Хабарландырулар</span>
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="text-[11px] text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                      Барлығын оқылған деп белгілеу
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#1F293D]">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-5 text-xs text-center text-[#68768F]">
                        Жаңа хабарландырулар жоқ
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 text-xs ${n.read ? 'opacity-70' : 'bg-[#141B29]'}`}
                        >
                          <div className="font-medium text-[#EEF2F7]">{n.title}</div>
                          <div className="text-[#9BA7BC] mt-1 leading-relaxed">
                            {n.description}
                          </div>
                          <div className="text-[11px] text-[#68768F] mt-1 tabular-nums">
                            {n.time}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 h-9 px-2.5 bg-[#111622] hover:bg-[#161D2C] border border-[#1F293D] rounded-md text-xs transition-colors whitespace-nowrap shrink-0"
              >
                <UserCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="hidden sm:inline font-medium text-[#EEF2F7]">dba_admin</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-11 w-56 bg-[#111622] border border-[#26324B] rounded-lg shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-[#1F293D]">
                    <div className="text-xs font-semibold text-[#EEF2F7]">Бас әкімші</div>
                    <div className="text-[11px] font-mono text-[#68768F] mt-0.5">
                      dba_admin@%
                    </div>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('sql');
                        setProfileOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-[#9BA7BC] hover:text-[#EEF2F7] hover:bg-[#161D2C] rounded transition-colors"
                    >
                      SQL команда орталығы
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('history');
                        setProfileOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-[#9BA7BC] hover:text-[#EEF2F7] hover:bg-[#161D2C] rounded transition-colors"
                    >
                      Әрекеттер тарихы
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('settings');
                        setProfileOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-[#9BA7BC] hover:text-[#EEF2F7] hover:bg-[#161D2C] rounded transition-colors"
                    >
                      Сервер баптаулары
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-5 lg:p-7 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
