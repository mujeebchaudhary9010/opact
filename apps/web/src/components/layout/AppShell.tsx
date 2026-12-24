import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  Building2,
  CalendarCheck,
  Compass,
  FileCheck2,
  Handshake,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { api } from '../../lib/api';
import { useInvalidateSession, useSession } from '../../lib/auth';
import { cx, Monogram } from '../ui';
import { CommandPalette } from './CommandPalette';

const PRIMARY_NAV = [
  {
    to: '/app',
    label: 'Overview',
    icon: LayoutDashboard,
    end: true,
    color: '#0F5132',
  },
  { to: '/app/ai', label: 'AI Assistant', icon: Sparkles, color: '#4F46E5' },
  { to: '/app/career', label: 'My Career', icon: User, color: '#059669' },
  {
    to: '/app/opportunities',
    label: 'Opportunities',
    icon: Briefcase,
    color: '#2563EB',
  },
  {
    to: '/app/companies',
    label: 'Companies',
    icon: Building2,
    color: '#0D9488',
  },
  { to: '/app/network', label: 'Network', icon: Network, color: '#D97706' },
  {
    to: '/app/relationships',
    label: 'Relationships',
    icon: Handshake,
    color: '#E11D48',
  },
  {
    to: '/app/applications',
    label: 'Applications',
    icon: FileCheck2,
    color: '#7C3AED',
  },
  { to: '/app/inbox', label: 'Inbox', icon: Mail, color: '#0284C7' },
  {
    to: '/app/development',
    label: 'Career Development',
    icon: TrendingUp,
    color: '#10B981',
  },
  {
    to: '/app/interviews',
    label: 'Interviews',
    icon: CalendarCheck,
    color: '#6366F1',
  },
];

export function AppShell() {
  const { data: session } = useSession();
  const invalidateSession = useInvalidateSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const { data: notifData } = useQuery<{ unreadCount: number }>({
    queryKey: ['notifications', 'count'],
    queryFn: () => api('/notifications?unread=1'),
    refetchInterval: 45_000,
  });

  useEffect(() => {
    void location.pathname;
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = async () => {
    await api('/auth/logout', { method: 'POST' });
    await invalidateSession();
    navigate('/login');
  };

  const unreadCount = notifData?.unreadCount ?? 0;
  const displayName =
    session?.profile?.fullName || session?.user?.email || 'Member';

  const sidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-3 py-4">
          <Link to="/app" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--forest)] text-white">
              <Compass className="h-4 w-4" />
            </div>
            {!collapsed || isMobile ? (
              <div>
                <span className="font-display text-base font-bold tracking-tight text-[var(--ink-primary)]">
                  OPACT
                </span>
                <span className="ml-1.5 rounded bg-[var(--sage-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--forest)]">
                  OS
                </span>
              </div>
            ) : null}
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)] lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        <nav className="mt-1 space-y-0.5 px-2" aria-label="Primary navigation">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-all',
                    isActive
                      ? 'bg-gradient-to-r from-[var(--forest)] to-[var(--teal)] text-white shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]',
                    collapsed && !isMobile ? 'justify-center px-2' : '',
                  )
                }
                title={collapsed && !isMobile ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className="h-4 w-4 shrink-0"
                      style={{ color: isActive ? '#FFFFFF' : item.color }}
                    />
                    {!collapsed || isMobile ? (
                      <span className="truncate">{item.label}</span>
                    ) : null}
                  </>
                )}
              </NavLink>
            );
          })}
          {session?.user?.role === 'admin' ? (
            <NavLink
              to="/app/admin"
              className={({ isActive }) =>
                cx(
                  'mt-2 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-semibold transition-all border border-[var(--indigo)]/25',
                  isActive
                    ? 'bg-[var(--indigo)] text-white shadow-sm'
                    : 'bg-[var(--indigo-soft)] text-[var(--indigo)] hover:bg-[var(--indigo)]/15',
                  collapsed && !isMobile ? 'justify-center px-2' : '',
                )
              }
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              {!collapsed || isMobile ? (
                <span className="truncate">Admin Console</span>
              ) : null}
            </NavLink>
          ) : null}
        </nav>
      </div>

      <div className="space-y-1 border-t border-[var(--border)] px-2 py-3">
        <NavLink
          to="/app/notifications"
          className={({ isActive }) =>
            cx(
              'flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
              isActive
                ? 'bg-[var(--forest)] text-white'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]',
            )
          }
        >
          <span className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 shrink-0" />
            {!collapsed || isMobile ? <span>Notifications</span> : null}
          </span>
          {unreadCount > 0 ? (
            <span className="rounded-full bg-[var(--amber)] px-1.5 py-0.5 text-[10px] font-bold text-[#18221E] tabular-nums">
              {unreadCount}
            </span>
          ) : null}
        </NavLink>

        <NavLink
          to="/app/settings"
          className={({ isActive }) =>
            cx(
              'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
              isActive
                ? 'bg-[var(--forest)] text-white'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]',
            )
          }
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!collapsed || isMobile ? <span>Settings</span> : null}
        </NavLink>

        <NavLink
          to="/app/help"
          className={({ isActive }) =>
            cx(
              'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
              isActive
                ? 'bg-[var(--forest)] text-white'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]',
            )
          }
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          {!collapsed || isMobile ? <span>Help &amp; Guides</span> : null}
        </NavLink>

        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-2">
          <Link
            to="/app/career/profile"
            className="flex min-w-0 items-center gap-2"
          >
            <Monogram name={displayName} size="sm" />
            {!collapsed || isMobile ? (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-[var(--ink-muted)]">
                  {session?.subscription?.name || 'Free'} plan
                </p>
              </div>
            ) : null}
          </Link>
          {!collapsed || isMobile ? (
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-cream)] hover:text-[var(--ink-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Desktop persistent sidebar */}
      <aside
        className={cx(
          'hidden shrink-0 border-r border-[var(--border)] bg-[var(--bg-cream)] lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto transition-all duration-200',
          collapsed ? 'w-[68px]' : 'w-[244px]',
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 border-r border-[var(--border)] bg-[var(--bg-cream)] overflow-y-auto">
            {sidebarContent(true)}
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            className="flex-1 bg-black/35"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg-canvas)]/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-1.5 text-[var(--ink-primary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] sm:w-72"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="flex-1 text-left">Search OPACT...</span>
              <kbd className="hidden rounded border border-[var(--border)] bg-[var(--bg-cream)] px-1.5 py-0.5 text-[10px] font-medium sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/app/offers"
              className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-cream)] sm:inline-block"
            >
              Offers
            </Link>
            <Link
              to="/app/notifications"
              aria-label="Notifications"
              className="relative rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 ? (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[var(--amber)] ring-2 ring-[var(--bg-canvas)]" />
              ) : null}
            </Link>
          </div>
        </header>

        {session?.impersonating ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--indigo)]/30 bg-[var(--indigo-soft)] px-4 py-2 text-xs font-medium text-[var(--indigo)] sm:px-6">
            <span>
              Admin Workspace Access active — viewing{' '}
              <strong>{displayName}</strong> ({session.user?.email})
            </span>
            <button
              type="button"
              onClick={async () => {
                await api('/admin/stop-impersonate', { method: 'POST' });
                await invalidateSession();
                navigate('/app/admin');
              }}
              className="rounded-md bg-[var(--indigo)] px-2.5 py-1 text-white hover:opacity-90 cursor-pointer"
            >
              Return to Admin Console
            </button>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="animate-enter">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}
