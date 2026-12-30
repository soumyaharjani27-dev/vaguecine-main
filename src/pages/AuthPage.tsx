import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Sparkles, UserCheck } from 'lucide-react';
import type { AuthMode, AuthSessionUser, ThemeMode } from '../types/project';
import { loginAccount, registerAccount, startDemoSession } from '../utils/apiClient';
import { VaguecineLogo } from '../components/brand/VaguecineLogo';
import { AmbientOrbitalCanvas } from '../components/motion/AmbientOrbitalCanvas';
import { MagneticButton } from '../components/motion/MagneticButton';
import { SpotlightCard } from '../components/motion/SpotlightCard';
import { TextDecode } from '../components/motion/TextDecode';
import { ThemeToggle } from '../components/motion/ThemeToggle';

interface AuthPageProps {
  theme: ThemeMode;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onAuthenticated: (mode: AuthMode, user: AuthSessionUser) => void;
}

type AuthTab = 'signin' | 'register';

export function AuthPage({ theme, onToggleTheme, onAuthenticated }: AuthPageProps) {
  const [tab, setTab] = useState<AuthTab>('signin');
  const [name, setName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleTabChange = (next: AuthTab) => {
  setTab(next);
  setError(null);
  setSuccess(null);
};

  
const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  setError(null);
  setSuccess(null);

  if (tab === 'register') {
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (workspaceName.trim().length < 2) {
      setError('Please enter a workspace name.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
  }

  setBusy(true);

  try {
    if (tab === 'signin') {
      const result = await loginAccount({
        email: email.trim(),
        password,
      });

      onAuthenticated(result.mode, result.user);
    } else {
      const result = await registerAccount({
        name: name.trim(),
        workspaceName: workspaceName.trim(),
        email: email.trim(),
        password,
      });

      if (result.mode === 'verification-required') {

        setSuccess(result.message);
        return;
      }

      onAuthenticated(result.mode, result.user);
    }
  } catch (err: unknown) {
    setError(
      err instanceof Error
        ? err.message
        : 'Unable to authenticate right now.'
    );
  } finally {
    setBusy(false);
  }
};


  const handleExploreDemo = async () => {
    setError(null);
    setDemoBusy(true);
    try {
      const result = await startDemoSession();
      onAuthenticated(result.mode, result.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to open demo workspace right now.');
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#FAFAF8] dark:bg-[#080808] text-[#0B0B0B] dark:text-[#F5F5F3] theme-surface overflow-x-clip">
      <AmbientOrbitalCanvas
        theme={theme}
        className="fixed inset-0 w-full h-screen z-0 opacity-90"
      />

      {/* Minimal monochrome top header */}
      <header className="relative z-20 h-[64px] px-5 sm:px-8 lg:px-12 flex items-center justify-between border-b border-[#E4E4DF] dark:border-[#1E1E1E] bg-[#FAFAF8]/80 dark:bg-[#080808]/80 backdrop-blur-md theme-surface">
        <VaguecineLogo showTagline={false} />
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.12em] text-[#6E6E68] dark:text-[#767671]">
            Workspace Access
          </span>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>

      {/* Main Centered Split Entry */}
      <main className="relative z-10 flex-1 w-full max-w-[1120px] mx-auto px-5 sm:px-8 lg:px-12 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left Editorial Column */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 space-y-6"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6E6E68] dark:text-[#767671]">
            Requirement Clarity Platform
          </p>
          <h1 className="text-[36px] sm:text-[48px] font-semibold tracking-[-0.04em] leading-[1.04] text-balance">
            <TextDecode text="Stop guessing." durationMs={480} />
            <br />
            <span className="text-[#52524D] dark:text-[#9A9A94]">
              <TextDecode text="Start agreeing." durationMs={560} delayMs={120} />
            </span>
          </h1>
          <p className="text-[15.5px] leading-[1.68] text-[#52524D] dark:text-[#A1A19C] max-w-lg">
            Transform vague client requests into structured, evidence-backed project briefs before
            you quote a price or promise a delivery date.
          </p>

          {/* Dedicated 3rd entry option: Explore Demo */}
          <div className="pt-2">
            <SpotlightCard
              aurora
              borderTrace
              className="bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] p-5 sm:p-6 theme-surface"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#6E6E68] dark:text-[#8E8E88]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Public Sandbox</span>
                  </div>
                  <p className="text-[15px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]">
                    Explore Demo
                  </p>
                  <p className="text-[12.5px] leading-relaxed text-[#52524D] dark:text-[#8E8E88] max-w-xs">
                    Opens an isolated workspace as <span className="font-medium text-[#0B0B0B] dark:text-[#F5F5F3]">User</span> in{' '}
                    <span className="font-medium text-[#0B0B0B] dark:text-[#F5F5F3]">Demo Workspace</span> using sample records only.
                  </p>
                </div>

                <MagneticButton
                  type="button"
                  onClick={() => void handleExploreDemo()}
                  disabled={demoBusy || busy}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] border border-[#0B0B0B] dark:border-[#F5F5F3] bg-transparent text-[#0B0B0B] dark:text-[#F5F5F3] hover:bg-[#0B0B0B] hover:text-[#FAFAF8] dark:hover:bg-[#F5F5F3] dark:hover:text-[#080808] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 min-h-[42px]"
                >
                  <span>{demoBusy ? 'Opening...' : 'Explore Demo'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </MagneticButton>
              </div>
            </SpotlightCard>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-[#6E6E68] dark:text-[#767671] pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Private accounts strictly isolated</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>No personal info in demo</span>
            </span>
          </div>
        </motion.section>

        {/* Right Authentication Card — Sign in & Create an account */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.52, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 w-full max-w-[460px] lg:ml-auto mx-auto"
        >
          <SpotlightCard
            borderTrace
            className="bg-white/96 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] theme-surface"
          >
            {/* Segmented Mode Tabs */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 border-b border-[#E4E4DF] dark:border-[#242424] bg-[#FAFAF8] dark:bg-[#0D0D0D]"
            >
              {(
                [
                  ['signin', 'Sign in'],
                  ['register', 'Create an account'],
                ] as const
              ).map(([key, label]) => {
                const active = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(key)}
                    className={`relative py-3.5 text-[12.5px] font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                      active
                        ? 'text-[#0B0B0B] dark:text-[#F5F5F3]'
                        : 'text-[#6E6E68] dark:text-[#767671] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3]'
                    }`}
                  >
                    <span>{label}</span>
                    {active && (
                      <motion.span
                        layoutId="auth-mode-active"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#0B0B0B] dark:bg-[#F5F5F3]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
                  {tab === 'signin' ? 'Sign in to your workspace' : 'Create your workspace'}
                </h2>
                <p className="mt-1 text-[13px] text-[#52524D] dark:text-[#8E8E88]">
                  {tab === 'signin'
                    ? 'Enter your credentials to access your private projects and briefs.'
                    : 'Set up an isolated account for your client intakes and briefs.'}
                </p>
              </div>

              {error && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border border-[#B91C1C] dark:border-[#F87171] bg-[#FEF2F2]/70 dark:bg-[#2A1212]/60 px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#B91C1C] dark:text-[#F87171]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </motion.div>
              )}


{success && (
  <motion.div
    role="status"
    initial={{ opacity: 0, y: -4 }}
    animate={{ opacity: 1, y: 0 }}
    className="border border-[#15803D] dark:border-[#4ADE80] bg-[#F0FDF4]/70 dark:bg-[#10251A]/60 px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#15803D] dark:text-[#4ADE80]"
  >
    <UserCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
    <span>{success}</span>
  </motion.div>
)}


              <AnimatePresence mode="wait">
                <motion.form
                  key={tab}
                  onSubmit={(e) => void handleSubmit(e)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4"
                >
                  {tab === 'register' && (
                    <>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-name"
                          className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#8E8E88]"
                        >
                          Full name
                        </label>
                        <input
                          id="auth-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Alex Morgan"
                          className="w-full px-3.5 py-2.5 text-[14px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-[#F5F5F3] placeholder:text-[#8E8E88] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-workspace"
                          className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#8E8E88]"
                        >
                          Workspace name
                        </label>
                        <input
                          id="auth-workspace"
                          type="text"
                          required
                          autoComplete="organization"
                          value={workspaceName}
                          onChange={(e) => setWorkspaceName(e.target.value)}
                          placeholder="Morgan Design Lab"
                          className="w-full px-3.5 py-2.5 text-[14px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-[#F5F5F3] placeholder:text-[#8E8E88] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors"
                        />
                      </div>
                    </>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-email"
                      className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#8E8E88]"
                    >
                      Email address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@studio.com"
                      className="w-full px-3.5 py-2.5 text-[14px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-[#F5F5F3] placeholder:text-[#8E8E88] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-password"
                      className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#8E8E88]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={tab === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                        className="w-full pl-3.5 pr-10 py-2.5 text-[14px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-[#F5F5F3] placeholder:text-[#8E8E88] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6E6E68] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <MagneticButton
                    type="submit"
                    disabled={busy || demoBusy}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-[12.5px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-88 transition-opacity disabled:opacity-50 cursor-pointer min-h-[44px]"
                  >
                    <span>
                      {busy
                        ? tab === 'signin'
                          ? 'Signing in...'
                          : 'Creating account...'
                        : tab === 'signin'
                        ? 'Sign in'
                        : 'Create account'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </MagneticButton>
                </motion.form>
              </AnimatePresence>

              <div className="pt-4 border-t border-[#E4E4DF] dark:border-[#242424] flex items-center justify-between text-[12px] text-[#6E6E68] dark:text-[#8E8E88]">
                <span>
                  {tab === 'signin' ? 'Need an account?' : 'Already have an account?'}
                </span>
                <button
                  type="button"
                  onClick={() => handleTabChange(tab === 'signin' ? 'register' : 'signin')}
                  className="nav-link-underline font-semibold text-[#0B0B0B] dark:text-[#F5F5F3] cursor-pointer"
                >
                  {tab === 'signin' ? 'Create an account' : 'Sign in'}
                </button>
              </div>
            </div>
          </SpotlightCard>
        </motion.section>
      </main>
    </div>
  );
}
