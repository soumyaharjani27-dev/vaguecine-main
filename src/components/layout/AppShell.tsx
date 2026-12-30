import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronRight,
  FolderClock,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { AppRoute, TeamInfo, ThemeMode, UserProfile } from '../../types/project';
import { buildRoute } from '../../utils/projectLogic';
import { VaguecineLogo } from '../brand/VaguecineLogo';
import { AmbientOrbitalCanvas } from '../motion/AmbientOrbitalCanvas';
import { AvatarFanOut } from '../motion/AvatarFanOut';
import { ThemeToggle } from '../motion/ThemeToggle';

export interface BreadcrumbItem {
  label: string;
  route?: AppRoute;
}

interface AppShellProps {
  route: AppRoute;
  breadcrumbs: BreadcrumbItem[];
  topAction?: ReactNode;
  user: UserProfile;
  team: TeamInfo;
  isDemo: boolean;
  theme: ThemeMode;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
  children: ReactNode;
}

interface NavItem {
  id: 'dashboard' | 'new-project' | 'history' | 'modules' | 'settings';
  label: string;
  route: AppRoute;
  Icon: typeof LayoutDashboard;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', route: { page: 'dashboard' }, Icon: LayoutDashboard },
  { id: 'new-project', label: 'New Project', route: { page: 'new-project' }, Icon: Plus },
  { id: 'history', label: 'Project History', route: { page: 'history' }, Icon: FolderClock },
  {
    id: 'modules',
    label: 'Modules',
    route: { page: 'modules', moduleSlug: 'ai-diagnosis' },
    Icon: Layers,
  },
  { id: 'settings', label: 'Settings', route: { page: 'settings' }, Icon: Settings },
];

function isNavActive(item: NavItem, route: AppRoute): boolean {
  if (item.id === 'dashboard') return route.page === 'dashboard';
  if (item.id === 'new-project') return route.page === 'new-project';
  if (item.id === 'history') return route.page === 'history' || route.page === 'project';
  if (item.id === 'modules') return route.page === 'modules';
  if (item.id === 'settings') return route.page === 'settings';
  return false;
}

export function AppShell({
  route,
  breadcrumbs,
  topAction,
  user,
  team,
  isDemo,
  theme,
  onToggleTheme,
  onNavigate,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (event: React.MouseEvent, target: AppRoute) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(target);
  };

  const renderSidebarContent = (isDrawer = false) => (
    <div className="flex flex-col h-full bg-[#FFFFFF] dark:bg-[#0D0D0D] text-[#0B0B0B] dark:text-[#F5F5F3] border-r border-[#E4E4DF] dark:border-[#1E1E1E] theme-surface">
      {/* Brand Header */}
      <div className="px-6 pt-6 pb-6 border-b border-[#E4E4DF] dark:border-[#1E1E1E]">
        <a
          href="/"
          onClick={(e) => handleNavClick(e, { page: 'dashboard' })}
          className="block"
          aria-label="Vaguecine home"
        >
          <VaguecineLogo showTagline />
        </a>
      </div>

      {/* Primary Navigation with animated layoutId active indicator */}
      <nav aria-label="Main navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {PRIMARY_NAV.map((item) => {
          const active = isNavActive(item, route);
          const Icon = item.Icon;
          return (
            <a
              key={item.id}
              href={buildRoute(item.route)}
              onClick={(e) => handleNavClick(e, item.route)}
              aria-current={active ? 'page' : undefined}
              className={`group relative flex items-center gap-3 px-3 py-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                active
                  ? 'text-[#0B0B0B] dark:text-[#F5F5F3]'
                  : 'text-[#52524D] dark:text-[#8E8E88] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isDrawer ? 'nav-active-bg-drawer' : 'nav-active-bg'}
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#F3F3EF] dark:bg-[#181818] border border-[#E4E4DF] dark:border-[#262626]"
                />
              )}
              {active && (
                <motion.span
                  layoutId={isDrawer ? 'nav-active-bar-drawer' : 'nav-active-bar'}
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[2px] bg-[#0B0B0B] dark:bg-[#F5F5F3] z-10"
                />
              )}
              <Icon
                className={`relative z-10 w-4 h-4 shrink-0 transition-colors ${
                  active
                    ? 'text-[#0B0B0B] dark:text-[#F5F5F3]'
                    : 'text-[#6E6E68] dark:text-[#767671] group-hover:text-[#0B0B0B] dark:group-hover:text-[#F5F5F3]'
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="relative z-10 truncate">{item.label}</span>
            </a>
          );
        })}
      </nav>

      {/* Bottom account & team metadata */}
      <div className="border-t border-[#E4E4DF] dark:border-[#1E1E1E] px-4 py-5 space-y-4">
        <div className="flex items-start gap-2.5 text-[12px] text-[#52524D] dark:text-[#8E8E88]">
          <Users className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium text-[#0B0B0B] dark:text-[#F5F5F3] truncate">{team.name}</p>
            <p className="text-[11.5px] text-[#6E6E68] dark:text-[#767671] truncate">
              {team.workspaceType} · {team.memberCount} member
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <AvatarFanOut primaryInitials={user.initials} secondaryInitials={['VC']} />
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-[#0B0B0B] dark:text-[#F5F5F3] truncate leading-tight">
              {user.name}
            </p>
            <p className="text-[10.5px] font-mono text-[#6E6E68] dark:text-[#767671] leading-tight mt-0.5 break-all">
              {user.email}
            </p>
            {isDemo && (
              <p className="text-[10px] font-mono uppercase tracking-[0.06em] text-[#8E8E88] mt-0.5">
                Demo placeholder
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <a
            href="/settings"
            onClick={(e) => handleNavClick(e, { page: 'settings' })}
            className="nav-link-underline inline-flex items-center gap-1.5 text-[12px] font-medium text-[#52524D] dark:text-[#A1A19C] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] transition-colors whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Account settings</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onLogout();
            }}
            className="nav-link-underline inline-flex items-center gap-1.5 text-[12px] font-medium text-[#52524D] dark:text-[#A1A19C] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isDemo ? 'Exit demo' : 'Log out'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen flex bg-[#FAFAF8] dark:bg-[#080808] text-[#0B0B0B] dark:text-[#F5F5F3] theme-surface overflow-x-clip">
      {/* Vexel-inspired monochrome orbital backdrop behind workspace */}
      <AmbientOrbitalCanvas
        theme={theme}
        className="fixed inset-0 lg:left-[256px] w-full lg:w-[calc(100%-256px)] h-screen z-0 opacity-90"
      />

      {/* Desktop left sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 fixed inset-y-0 left-0 z-30">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 36 }}
              className="relative w-[272px] max-w-[85vw] h-full shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-4 z-10 w-9 h-9 flex items-center justify-center text-[#52524D] dark:text-[#A1A19C] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              {renderSidebarContent(true)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main workspace column */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 lg:pl-[256px]">
        <header className="sticky top-0 z-20 h-[58px] bg-[#FAFAF8]/85 dark:bg-[#080808]/85 backdrop-blur-md border-b border-[#E4E4DF] dark:border-[#1E1E1E] px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 theme-surface">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden -ml-1.5 w-10 h-10 flex items-center justify-center text-[#0B0B0B] dark:text-[#F5F5F3] hover:bg-[#F3F3EF] dark:hover:bg-[#171717] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <span
                    key={`${crumb.label}-${index}`}
                    className="inline-flex items-center gap-1.5 min-w-0"
                  >
                    {index > 0 && (
                      <ChevronRight
                        className="w-3.5 h-3.5 text-[#8E8E88] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {isLast || !crumb.route ? (
                      <span
                        className={`truncate ${
                          isLast
                            ? 'font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]'
                            : 'text-[#6E6E68] dark:text-[#767671]'
                        }`}
                        aria-current={isLast ? 'page' : undefined}
                      >
                        {crumb.label}
                      </span>
                    ) : (
                      <a
                        href={buildRoute(crumb.route)}
                        onClick={(e) => handleNavClick(e, crumb.route!)}
                        className="nav-link-underline text-[#6E6E68] dark:text-[#8E8E88] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] transition-colors whitespace-nowrap shrink-0"
                      >
                        {crumb.label}
                      </a>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {topAction}
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-10">
          {children}
        </main>

        <footer className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 py-5 border-t border-[#E4E4DF]/60 dark:border-[#1E1E1E]/70">
          <p className="text-[10.5px] tracking-[0.02em] text-[#85857E] dark:text-[#666661] text-center">
            Crafted with clarity by Soumya Harjani &amp; Prashasti Kataria
          </p>
        </footer>
      </div>
    </div>
  );
}
