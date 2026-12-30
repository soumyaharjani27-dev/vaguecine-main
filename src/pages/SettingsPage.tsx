import { useEffect, useState, type FormEvent } from 'react';
import { Check, ChevronDown, Lock, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import type {
  AuthSessionUser,
  TeamInfo,
  ThemeMode,
  UserProfile,
  WorkspacePreferences,
} from '../types/project';
import { checkServerHealth, updateUserProfile } from '../utils/apiClient';
import { ThemeToggle } from '../components/motion/ThemeToggle';

interface SettingsPageProps {
  user: UserProfile;
  team: TeamInfo;
  isDemo: boolean;
  preferences: WorkspacePreferences;
  projectCount: number;
  theme: ThemeMode;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onUpdatePreferences: (next: WorkspacePreferences) => void;
  onResetSampleData: () => void;
  onProfileUpdated: (user: AuthSessionUser) => void;
  onLogout: () => void;
}

export function SettingsPage({
  user,
  team,
  isDemo,
  preferences,
  projectCount,
  theme,
  onToggleTheme,
  onUpdatePreferences,
  onResetSampleData,
  onProfileUpdated,
  onLogout,
}: SettingsPageProps) {
  const [resetNotice, setResetNotice] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [editName, setEditName] = useState(user.name);
  const [editWorkspace, setEditWorkspace] = useState(team.name);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    setEditName(user.name);
    setEditWorkspace(team.name);
  }, [user.name, team.name]);

  useEffect(() => {
    checkServerHealth().then((health) => setAiConfigured(health.aiConfigured));
  }, []);

  const handleReset = () => {
    onResetSampleData();
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 3500);
  };

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isDemo) return;
    setSavingProfile(true);
    setProfileNotice(null);
    setProfileError(null);
    try {
      const updated = await updateUserProfile({
        name: editName.trim(),
        workspaceName: editWorkspace.trim(),
      });
      onProfileUpdated(updated);
      setProfileNotice('Profile updated.');
      window.setTimeout(() => setProfileNotice(null), 3000);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="pb-6 border-b border-[#E4E4DF] dark:border-[#1E1E1E] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6E6E68] dark:text-[#767671] mb-2">
            Configuration
          </p>
          <h1 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-tight">
            Settings
          </h1>
          <p className="mt-2 text-[14.5px] text-[#52524D] dark:text-[#A1A19C]">
            {isDemo
              ? 'Manage appearance and sandbox preferences for your isolated demo session.'
              : 'Manage appearance, account details, and private workspace defaults.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 text-[12.5px] font-semibold uppercase tracking-[0.06em] border border-[#D4D4CE] dark:border-[#2A2A2A] bg-white dark:bg-[#111111] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isDemo ? 'Exit demo' : 'Log out'}</span>
        </button>
      </header>

      {/* Appearance */}
      <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] px-6 py-5 sm:px-7 flex flex-wrap items-center justify-between gap-4 theme-surface">
        <div>
          <h2 className="text-[15px] font-semibold">Appearance</h2>
          <p className="text-[13px] text-[#52524D] dark:text-[#A1A19C] mt-0.5">
            Active theme: <span className="font-mono capitalize">{theme}</span>. Saved across visits.
          </p>
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} showLabel />
      </section>

      {/* Profile — Read-only placeholder in Demo Mode, editable for real accounts */}
      <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] divide-y divide-[#E4E4DF] dark:divide-[#242424] theme-surface">
        <div className="px-6 py-5 sm:px-7 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold">Profile</h2>
            <p className="text-[13px] text-[#52524D] dark:text-[#A1A19C] mt-0.5">
              {isDemo
                ? 'Generic demo identity. Read-only and isolated from real accounts.'
                : 'Your authenticated account information.'}
            </p>
          </div>
          {isDemo && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#8E8E88]">
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Sandbox read-only</span>
            </span>
          )}
        </div>

        {isDemo ? (
          <dl className="px-6 py-5 sm:px-7 grid grid-cols-1 sm:grid-cols-2 gap-6 text-[13.5px]">
            <div>
              <dt className="font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671]">
                Display name
              </dt>
              <dd className="mt-1 font-medium">{user.name}</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671]">
                Placeholder email
              </dt>
              <dd className="mt-1 font-mono text-[13px]">
                {user.email}{' '}
                <span className="block text-[11px] font-sans text-[#6E6E68] dark:text-[#767671] mt-0.5">
                  Placeholder only — not a real account credential
                </span>
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671]">
                Role
              </dt>
              <dd className="mt-1">{user.role}</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671]">
                Workspace
              </dt>
              <dd className="mt-1">
                {team.name} · {team.workspaceType}
              </dd>
            </div>
          </dl>
        ) : (
          <form onSubmit={(e) => void handleSaveProfile(e)} className="px-6 py-5 sm:px-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-[13.5px]">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671] mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-[13.5px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A]"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-workspace"
                  className="block font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671] mb-1.5"
                >
                  Workspace name
                </label>
                <input
                  id="profile-workspace"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={editWorkspace}
                  onChange={(e) => setEditWorkspace(e.target.value)}
                  className="w-full px-3 py-2 text-[13.5px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A]"
                />
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671]">
                  Account email
                </dt>
                <dd className="mt-1 font-mono text-[13px]">{user.email}</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671]">
                  Role
                </dt>
                <dd className="mt-1">{user.role}</dd>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-2 text-[12.5px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-85 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save profile'}
              </button>
              {profileNotice && (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{profileNotice}</span>
                </span>
              )}
              {profileError && (
                <span className="text-[12.5px] text-[#B91C1C] dark:text-[#F87171]">
                  {profileError}
                </span>
              )}
            </div>
          </form>
        )}
      </section>

      {/* Server security summary (zero API key inputs) */}
      <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] px-6 py-5 sm:px-7 space-y-2 theme-surface">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <h2 className="text-[15px] font-semibold">Server-Side AI &amp; Safeguards</h2>
        </div>
        <p className="text-[13px] text-[#52524D] dark:text-[#A1A19C] leading-relaxed">
          {aiConfigured === null
            ? 'Checking server availability...'
            : aiConfigured
            ? 'Live Gemini requirement diagnosis is active on the server via environment secrets.'
            : 'Live Gemini analysis awaits server configuration in Settings > Secrets. No fake outputs are generated when unavailable.'}
        </p>
      </section>

      {/* Preferences */}
      <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] divide-y divide-[#E4E4DF] dark:divide-[#242424] theme-surface">
        {isDemo && (
          <div className="px-6 py-5 sm:px-7 flex items-start justify-between gap-6">
            <div>
              <label
                htmlFor="toggle-sample-labels"
                className="block text-[13.5px] font-medium cursor-pointer"
              >
                Show sample data labels
              </label>
              <p className="text-[12.5px] text-[#52524D] dark:text-[#A1A19C] mt-1">
                Clearly identify seeded demonstration projects across the demo workspace.
              </p>
            </div>
            <input
              id="toggle-sample-labels"
              type="checkbox"
              checked={preferences.showSampleLabels}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  showSampleLabels: e.target.checked,
                })
              }
              className="mt-1 w-4 h-4 accent-[#0B0B0B] dark:accent-[#F5F5F3] cursor-pointer shrink-0"
            />
          </div>
        )}

        <div className="px-6 py-5 sm:px-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <label
              htmlFor="default-export-format"
              className="block text-[13.5px] font-medium"
            >
              Default brief export format
            </label>
            <p className="text-[12.5px] text-[#52524D] dark:text-[#A1A19C] mt-1">
              Preferred format used in the Final Brief Export module.
            </p>
          </div>
          <div className="relative shrink-0">
            <select
              id="default-export-format"
              value={preferences.defaultExportFormat}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  defaultExportFormat: e.target.value as WorkspacePreferences['defaultExportFormat'],
                })
              }
              className="appearance-none pl-3 pr-9 py-2 text-[13px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A] cursor-pointer"
            >
              <option value="Markdown">Markdown</option>
              <option value="JSON Schema">JSON Schema</option>
            </select>
            <ChevronDown
              className="w-3.5 h-3.5 text-[#52524D] dark:text-[#A1A19C] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Restore Demo Data — shown ONLY inside isolated demo sandbox */}
      {isDemo && (
        <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] px-6 py-5 sm:px-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 theme-surface">
          <div>
            <h2 className="text-[15px] font-semibold">Sample Demo Data</h2>
            <p className="text-[12.5px] text-[#52524D] dark:text-[#A1A19C] mt-1">
              Currently holding{' '}
              <span className="font-mono font-medium text-[#0B0B0B] dark:text-[#F5F5F3] tabular-nums">
                {projectCount}
              </span>{' '}
              {projectCount === 1 ? 'demo project' : 'demo projects'} in this browser sandbox.
            </p>
            {resetNotice && (
              <p
                role="status"
                className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#15803D] dark:text-[#4ADE80]"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sample projects restored.</span>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold border border-[#D4D4CE] dark:border-[#2A2A2A] bg-[#FAFAF8] dark:bg-[#0B0B0B] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore sample data</span>
          </button>
        </section>
      )}
    </div>
  );
}
