/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { Plus } from 'lucide-react';
import { AppShell, type BreadcrumbItem } from './components/layout/AppShell';
import { GeometricPreloader } from './components/motion/GeometricPreloader';
import { ToastProvider, useToast } from './components/motion/ToastProvider';
import { DEMO_TEAM, DEMO_USER, FUTURE_MODULES } from './data/seedProjects';
import { AuthPage } from './pages/AuthPage';
import { ClientQuestionnairePage } from './pages/ClientQuestionnairePage';
import { DashboardPage } from './pages/DashboardPage';
import { ModulesDirectoryPage } from './pages/ModulesDirectoryPage';
import { NewProjectPage } from './pages/NewProjectPage';
import { ProjectHistoryPage } from './pages/ProjectHistoryPage';
import { ProjectWorkspacePage } from './pages/ProjectWorkspacePage';
import { SettingsPage } from './pages/SettingsPage';
import type {
  AppRoute,
  AuthMode,
  AuthSessionUser,
  NewProjectInput,
  Project,
  TeamInfo,
  ThemeMode,
  UserProfile,
  WorkspacePreferences,
} from './types/project';
import {
  deleteUserProject,
  fetchUserProjects,
  getAuthMe,
  logoutSession,
  saveUserProject,
  startDemoSession,
} from './utils/apiClient';
import { cancelSave, flushSaves, scheduleSave } from './utils/debouncedSave';
import {
  buildRoute,
  calculateDashboardStats,
  createProjectRecord,
  parseRoute,
} from './utils/projectLogic';
import {
  isDemoFlagActive,
  loadDemoProjects,
  loadInitialTheme,
  loadPreferences,
  resetDemoProjectsToSample,
  saveDemoProjects,
  savePreferences,
  saveTheme,
  setDemoFlagActive,
} from './utils/storage';

interface AuthState {
  status: 'checking' | 'unauthenticated' | 'ready';
  mode: AuthMode | null;
  user: AuthSessionUser | null;
}

function VaguecineApp() {
  const { notify } = useToast();
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseRoute(window.location.pathname) : { page: 'login' }
  );
  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [auth, setAuth] = useState<AuthState>({
    status: 'checking',
    mode: null,
    user: null,
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [preferences, setPreferences] = useState<WorkspacePreferences>(() =>
    loadPreferences('demo')
  );
  const [justCreatedProjectId, setJustCreatedProjectId] = useState<string | null>(null);
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  // Hydrate authentication state without ever auto-creating a real session or
  // exposing personal identity in public demo mode.
  useEffect(() => {
    let cancelled = false;

    const redirectToLogin = () => {
      const current = parseRoute(window.location.pathname);
      if (current.page === 'client-questionnaire') {
        setRoute(current);
        return;
      }
      if (window.location.pathname !== '/login') {
        window.history.replaceState({}, '', '/login');
      }
      setRoute({ page: 'login' });
    };

    const hydrateAuth = async () => {
      const currentRoute = parseRoute(window.location.pathname);

      // Keep standalone shared client questionnaire accessible without login.
      if (currentRoute.page === 'client-questionnaire') {
        if (!cancelled) {
          setAuth({ status: 'unauthenticated', mode: null, user: null });
          setProjects([]);
          setRoute(currentRoute);
        }
        return;
      }

      try {
        const me = await getAuthMe();
        if (cancelled) return;

        if (me.authenticated && me.user && me.mode === 'authenticated') {
          setDemoFlagActive(false);
          const userProjects = await fetchUserProjects();
          if (cancelled) return;
          setPreferences(loadPreferences(me.user.id));
          setProjects(userProjects);
          setAuth({ status: 'ready', mode: 'authenticated', user: me.user });
          if (currentRoute.page === 'login') {
            window.history.replaceState({}, '', '/');
            setRoute({ page: 'dashboard' });
          } else {
            setRoute(currentRoute);
          }
          return;
        }

        if (me.mode === 'demo' && me.user) {
          setDemoFlagActive(true);
          setPreferences(loadPreferences('demo'));
          setProjects(loadDemoProjects());
          setAuth({ status: 'ready', mode: 'demo', user: me.user });
          if (currentRoute.page === 'login') {
            window.history.replaceState({}, '', '/');
            setRoute({ page: 'dashboard' });
          } else {
            setRoute(currentRoute);
          }
          return;
        }

        if (isDemoFlagActive()) {
          const demo = await startDemoSession();
          if (cancelled) return;
          setDemoFlagActive(true);
          setPreferences(loadPreferences('demo'));
          setProjects(loadDemoProjects());
          setAuth({ status: 'ready', mode: 'demo', user: demo.user });
          if (currentRoute.page === 'login') {
            window.history.replaceState({}, '', '/');
            setRoute({ page: 'dashboard' });
          } else {
            setRoute(currentRoute);
          }
          return;
        }

        setProjects([]);
        setAuth({ status: 'unauthenticated', mode: null, user: null });
        redirectToLogin();
      } catch {
        if (cancelled) return;
        setDemoFlagActive(false);
        setProjects([]);
        setAuth({ status: 'unauthenticated', mode: null, user: null });
        redirectToLogin();
      }
    };

    void hydrateAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  // Initial-load readiness: wait for webfonts and first paint, plus a calm
  // minimum window so the signature morph choreography is actually visible on load/refresh.
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minDisplayMs = prefersReduced ? 220 : 3200;
    const startTime = performance.now();

    const finish = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startTime;
      const remaining = Math.max(0, minDisplayMs - elapsed);
      const timer = window.setTimeout(() => {
        rafId = window.requestAnimationFrame(() => {
          if (!cancelled) setAppReady(true);
        });
      }, remaining);
      return timer;
    };

    let finishTimer: number | undefined;
    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      // Never block forever if external font CDNs are slow or offline
      const safetyTimer = window.setTimeout(() => {
        finishTimer = finish();
      }, 4500);
      fontsReady
        .then(() => {
          window.clearTimeout(safetyTimer);
          finishTimer = finish();
        })
        .catch(() => {
          window.clearTimeout(safetyTimer);
          finishTimer = finish();
        });
      return () => {
        cancelled = true;
        window.clearTimeout(safetyTimer);
        if (finishTimer) window.clearTimeout(finishTimer);
        window.cancelAnimationFrame(rafId);
      };
    }

    finishTimer = finish();
    return () => {
      cancelled = true;
      if (finishTimer) window.clearTimeout(finishTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const next = parseRoute(window.location.pathname);
      if (next.page === 'client-questionnaire') {
        setRoute(next);
        setJustCreatedProjectId(null);
        return;
      }
      if (auth.status === 'unauthenticated' && next.page !== 'login') {
        window.history.replaceState({}, '', '/login');
        setRoute({ page: 'login' });
        setJustCreatedProjectId(null);
        return;
      }
      if (auth.status === 'ready' && next.page === 'login') {
        window.history.replaceState({}, '', '/');
        setRoute({ page: 'dashboard' });
        setJustCreatedProjectId(null);
        return;
      }
      setRoute(next);
      setJustCreatedProjectId(null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [auth.status]);

  const toggleTheme = useCallback((origin?: { x: number; y: number }) => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!prefersReduced && docWithVT.startViewTransition) {
      const x = origin?.x ?? window.innerWidth - 36;
      const y = origin?.y ?? 29;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = docWithVT.startViewTransition(() => {
        saveTheme(next);
        setTheme(next);
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 520,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Safe silent fallback if view transition is interrupted
        });
      return;
    }

    setTheme(next);
  }, [theme]);

  const navigate = useCallback((nextRoute: AppRoute, options?: { keepCreatedNotice?: boolean }) => {
    const nextPath = buildRoute(nextRoute);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
    if (!options?.keepCreatedNotice) {
      setJustCreatedProjectId(null);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleAuthenticated = useCallback(
    (mode: AuthMode, user: AuthSessionUser) => {
      if (mode === 'demo') {
        setDemoFlagActive(true);
        setPreferences(loadPreferences('demo'));
        setProjects(loadDemoProjects());
        setAuth({ status: 'ready', mode: 'demo', user });
        navigate({ page: 'dashboard' });
        return;
      }

      setDemoFlagActive(false);
      setPreferences(loadPreferences(user.id));
      setProjects([]);
      void fetchUserProjects().then((userProjects) => {
        setProjects(userProjects);
        setAuth({ status: 'ready', mode: 'authenticated', user });
        navigate({ page: 'dashboard' });
      });
    },
    [navigate]
  );

  useEffect(() => {
    window.addEventListener('pagehide', flushSaves);
    return () => window.removeEventListener('pagehide', flushSaves);
  }, []);

  const handleLogout = useCallback(() => {
    flushSaves();
    void logoutSession();
    setDemoFlagActive(false);
    setProjects([]);
    setJustCreatedProjectId(null);
    setAuth({ status: 'unauthenticated', mode: null, user: null });
    if (window.location.pathname !== '/login') {
      window.history.replaceState({}, '', '/login');
    }
    setRoute({ page: 'login' });
  }, []);

  const handleProfileUpdated = useCallback((updatedUser: AuthSessionUser) => {
    setAuth((prev) =>
      prev.mode === 'authenticated' ? { ...prev, user: updatedUser } : prev
    );
  }, []);

  const stats = useMemo(() => calculateDashboardStats(projects), [projects]);

  const handleCreateProject = useCallback(
    (input: NewProjectInput) => {
      const created = createProjectRecord(
        input,
        projects.map((p) => p.id)
      );
      const nextProjects = [created, ...projects];
      setProjects(nextProjects);

      if (auth.mode === 'demo') {
        saveDemoProjects(nextProjects);
      } else if (auth.mode === 'authenticated') {
        void saveUserProject(created).catch((err: unknown) => {
          notify({
            tone: 'error',
            title: 'Could not save project',
            description: err instanceof Error ? err.message : 'Please try again.',
          });
        });
      }

      setJustCreatedProjectId(created.id);
      navigate({ page: 'project', projectId: created.id }, { keepCreatedNotice: true });
    },
    [auth.mode, navigate, notify, projects]
  );

  const handleUpdateProject = useCallback(
    (updated: Project) => {
      setProjects((prev) => {
        const next = prev.map((p) => (p.id === updated.id ? updated : p));
        if (auth.mode === 'demo') {
          saveDemoProjects(next);
        }
        return next;
      });

      if (auth.mode === 'authenticated') {
        scheduleSave(updated.id, () => {
          void saveUserProject(updated).catch((err: unknown) => {
            notify({
              tone: 'error',
              title: 'Changes not saved',
              description: err instanceof Error ? err.message : 'Please try again.',
            });
          });
        });
      }
    },
    [auth.mode, notify]
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== projectId);
        if (auth.mode === 'demo') {
          saveDemoProjects(next);
        }
        return next;
      });

      if (auth.mode === 'authenticated') {
        cancelSave(projectId);
        void deleteUserProject(projectId).catch((err: unknown) => {
          notify({
            tone: 'error',
            title: 'Could not delete project',
            description: err instanceof Error ? err.message : 'Please try again.',
          });
        });
      }

      if (route.page === 'project' && route.projectId === projectId) {
        navigate({ page: 'history' });
      }
    },
    [auth.mode, navigate, notify, route]
  );

  const handleUpdatePreferences = useCallback(
    (next: WorkspacePreferences) => {
      setPreferences(next);
      const scope =
        auth.mode === 'authenticated' && auth.user ? auth.user.id : 'demo';
      savePreferences(next, scope);
    },
    [auth.mode, auth.user]
  );

  const handleResetSampleData = useCallback(() => {
    if (auth.mode !== 'demo') return;
    const restored = resetDemoProjectsToSample();
    setProjects(restored);
  }, [auth.mode]);

  const isDemo = auth.mode !== 'authenticated';

  const activeUser: UserProfile = useMemo(() => {
    if (auth.mode === 'authenticated' && auth.user) {
      return {
        name: auth.user.name,
        firstName: auth.user.firstName,
        email: auth.user.email,
        role: auth.user.role,
        initials: auth.user.initials,
      };
    }
    return DEMO_USER;
  }, [auth.mode, auth.user]);

  const activeTeam: TeamInfo = useMemo(() => {
    if (auth.mode === 'authenticated' && auth.user) {
      return {
        name: auth.user.workspaceName,
        workspaceType: auth.user.workspaceType,
        memberCount: 1,
      };
    }
    return DEMO_TEAM;
  }, [auth.mode, auth.user]);

  const activeProject =
    route.page === 'project' ? projects.find((p) => p.id === route.projectId) : undefined;

  const breadcrumbs: BreadcrumbItem[] = useMemo(() => {
    switch (route.page) {
      case 'login':
      case 'client-questionnaire':
        return [];
      case 'dashboard':
        return [{ label: 'Workspace', route: { page: 'dashboard' } }, { label: 'Dashboard' }];
      case 'new-project':
        return [{ label: 'Workspace', route: { page: 'dashboard' } }, { label: 'New Project' }];
      case 'history':
        return [{ label: 'Workspace', route: { page: 'dashboard' } }, { label: 'Project History' }];
      case 'settings':
        return [{ label: 'Workspace', route: { page: 'dashboard' } }, { label: 'Settings' }];
      case 'modules': {
        const mod = FUTURE_MODULES.find((m) => m.slug === route.moduleSlug);
        return [
          { label: 'Workspace', route: { page: 'dashboard' } },
          { label: 'Modules', route: { page: 'modules', moduleSlug: 'ai-diagnosis' } },
          { label: mod?.shortLabel ?? 'Overview' },
        ];
      }
      case 'project': {
        const items: BreadcrumbItem[] = [
          { label: 'Project History', route: { page: 'history' } },
          {
            label: activeProject?.name ?? 'Project',
            route: activeProject ? { page: 'project', projectId: activeProject.id } : undefined,
          },
        ];
        if (route.moduleSlug) {
          const mod = FUTURE_MODULES.find((m) => m.slug === route.moduleSlug);
          if (mod) items.push({ label: mod.shortLabel });
        }
        return items;
      }
    }
  }, [activeProject, route]);

  const showPreloader = !appReady || auth.status === 'checking';

  // Public standalone route for shared client questionnaires (/q/:token)
  if (route.page === 'client-questionnaire') {
    return (
      <>
        <AnimatePresence>
          {showPreloader && <GeometricPreloader />}
        </AnimatePresence>
        <ClientQuestionnairePage
          token={route.token}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </>
    );
  }

  // Dedicated authentication / entry page for unauthenticated visitors
  if (auth.status !== 'ready' || route.page === 'login') {
    return (
      <>
        <AnimatePresence>
          {showPreloader && <GeometricPreloader />}
        </AnimatePresence>
        {auth.status !== 'checking' && (
          <AuthPage
            theme={theme}
            onToggleTheme={toggleTheme}
            onAuthenticated={handleAuthenticated}
          />
        )}
      </>
    );
  }

  const showTopNewProjectButton =
    route.page === 'modules' || route.page === 'settings' || route.page === 'project';

  const pageKey =
    route.page === 'project'
      ? `project-${route.projectId}`
      : route.page === 'modules'
      ? `modules-${route.moduleSlug}`
      : route.page;

  return (
    <>
      <AnimatePresence>
        {showPreloader && <GeometricPreloader />}
      </AnimatePresence>
      <AppShell
        route={route}
        breadcrumbs={breadcrumbs}
        user={activeUser}
        team={activeTeam}
        isDemo={isDemo}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
        onLogout={handleLogout}
        topAction={
          showTopNewProjectButton ? (
            <button
              type="button"
              onClick={() => navigate({ page: 'new-project' })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Project</span>
            </button>
          ) : undefined
        }
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={pageKey}
            initial={{ opacity: 0, y: 10, scale: 0.992 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.996 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {route.page === 'dashboard' && (
              <DashboardPage
                firstName={activeUser.firstName}
                isDemo={isDemo}
                projects={projects}
                stats={stats}
                showSampleLabels={preferences.showSampleLabels}
                onNavigate={navigate}
              />
            )}

            {route.page === 'new-project' && (
              <NewProjectPage
                onCreateProject={handleCreateProject}
                onCancel={() => navigate({ page: 'dashboard' })}
              />
            )}

            {route.page === 'history' && (
              <ProjectHistoryPage
                projects={projects}
                showSampleLabels={preferences.showSampleLabels}
                onNavigate={navigate}
                onDeleteProject={handleDeleteProject}
              />
            )}

            {route.page === 'project' && (
              <ProjectWorkspacePage
                project={activeProject}
                activeModuleSlug={route.moduleSlug}
                justCreated={activeProject ? justCreatedProjectId === activeProject.id : false}
                onNavigate={navigate}
                onUpdateProject={handleUpdateProject}
              />
            )}

            {route.page === 'modules' && (
              <ModulesDirectoryPage activeSlug={route.moduleSlug} onNavigate={navigate} />
            )}

            {route.page === 'settings' && (
              <SettingsPage
                user={activeUser}
                team={activeTeam}
                isDemo={isDemo}
                preferences={preferences}
                projectCount={projects.length}
                theme={theme}
                onToggleTheme={toggleTheme}
                onUpdatePreferences={handleUpdatePreferences}
                onResetSampleData={handleResetSampleData}
                onProfileUpdated={handleProfileUpdated}
                onLogout={handleLogout}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <VaguecineApp />
      </ToastProvider>
    </MotionConfig>
  );
}
