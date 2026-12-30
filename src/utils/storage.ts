import { DEFAULT_PREFERENCES, SAMPLE_PROJECTS } from '../data/seedProjects';
import type { Project, ThemeMode, WorkspacePreferences } from '../types/project';

const DEMO_PROJECTS_KEY = 'vaguecine.demo.projects.v1';
const DEMO_PREFERENCES_KEY = 'vaguecine.demo.preferences.v1';
const USER_PREFERENCES_PREFIX = 'vaguecine.user.preferences.v1.';
const DEMO_ACTIVE_SESSION_KEY = 'vaguecine.demo.active';
const THEME_KEY = 'vaguecine.theme';

export function isDemoFlagActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(DEMO_ACTIVE_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setDemoFlagActive(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      window.sessionStorage.setItem(DEMO_ACTIVE_SESSION_KEY, '1');
    } else {
      window.sessionStorage.removeItem(DEMO_ACTIVE_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function loadDemoProjects(): Project[] {
  if (typeof window === 'undefined') return SAMPLE_PROJECTS;
  try {
    const raw = window.localStorage.getItem(DEMO_PROJECTS_KEY);
    if (!raw) return SAMPLE_PROJECTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SAMPLE_PROJECTS;
    return parsed as Project[];
  } catch {
    return SAMPLE_PROJECTS;
  }
}

export function saveDemoProjects(projects: Project[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function resetDemoProjectsToSample(): Project[] {
  saveDemoProjects(SAMPLE_PROJECTS);
  return SAMPLE_PROJECTS;
}

export function loadPreferences(scopeKey: 'demo' | string = 'demo'): WorkspacePreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  const key = scopeKey === 'demo' ? DEMO_PREFERENCES_KEY : `${USER_PREFERENCES_PREFIX}${scopeKey}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<WorkspacePreferences>;
    return {
      requireCategorySelection:
        typeof parsed.requireCategorySelection === 'boolean'
          ? parsed.requireCategorySelection
          : DEFAULT_PREFERENCES.requireCategorySelection,
      showSampleLabels:
        typeof parsed.showSampleLabels === 'boolean'
          ? parsed.showSampleLabels
          : DEFAULT_PREFERENCES.showSampleLabels,
      defaultExportFormat:
        parsed.defaultExportFormat === 'JSON Schema' ? 'JSON Schema' : 'Markdown',
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(
  preferences: WorkspacePreferences,
  scopeKey: 'demo' | string = 'demo'
): void {
  if (typeof window === 'undefined') return;
  const key = scopeKey === 'demo' ? DEMO_PREFERENCES_KEY : `${USER_PREFERENCES_PREFIX}${scopeKey}`;
  try {
    window.localStorage.setItem(key, JSON.stringify(preferences));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function loadInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.documentElement.style.colorScheme = theme;
  } catch {
    // Ignore storage errors gracefully.
  }
}
