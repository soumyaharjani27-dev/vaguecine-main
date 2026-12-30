import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Shield } from 'lucide-react';
import type { ThemeMode } from '../types/project';
import {
  fetchPublicQuestionnaire,
  submitPublicQuestionnaire,
  type PublicQuestionnairePayload,
} from '../utils/apiClient';
import { formatShortDate } from '../utils/projectLogic';
import { VaguecineLogo } from '../components/brand/VaguecineLogo';
import { AmbientOrbitalCanvas } from '../components/motion/AmbientOrbitalCanvas';
import { SkeletonShimmer } from '../components/motion/SkeletonShimmer';
import { ThemeToggle } from '../components/motion/ThemeToggle';

interface ClientQuestionnairePageProps {
  token: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function ClientQuestionnairePage({
  token,
  theme,
  onToggleTheme,
}: ClientQuestionnairePageProps) {
  const [data, setData] = useState<PublicQuestionnairePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [scopeConfirmations, setScopeConfirmations] = useState<
    Record<string, 'agree' | 'adjust' | 'unsure'>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchPublicQuestionnaire(token)
      .then((payload) => {
        if (!active) return;
        setData(payload);
        if (payload.alreadySubmitted) {
          setSubmittedAt('Previously submitted');
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load questionnaire.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setError('Please enter your name before submitting.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await submitPublicQuestionnaire(token, {
        clientName: clientName.trim(),
        answers,
        scopeConfirmations,
      });
      setSubmittedAt(res.submittedAt);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#FAFAF8] dark:bg-[#080808] text-[#0B0B0B] dark:text-[#F5F5F3] theme-surface">
      <AmbientOrbitalCanvas theme={theme} className="fixed inset-0 w-full h-screen z-0 opacity-75" />

      <div className="relative z-10 max-w-3xl mx-auto px-5 py-8 sm:py-12">
        <header className="flex items-center justify-between pb-6 border-b border-[#E4E4DF] dark:border-[#1E1E1E] mb-8">
          <VaguecineLogo />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </header>

        {loading ? (
          <div className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] p-8">
            <SkeletonShimmer lines={5} />
          </div>
        ) : error && !data ? (
          <div className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] p-8 text-center space-y-3">
            <AlertCircle className="w-6 h-6 mx-auto text-[#B91C1C] dark:text-[#F87171]" />
            <h1 className="text-[20px] font-semibold">Link unavailable</h1>
            <p className="text-[14px] text-[#52524D] dark:text-[#A1A19C]">{error}</p>
          </div>
        ) : submittedAt ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] p-10 text-center space-y-4"
          >
            <CheckCircle2 className="w-7 h-7 mx-auto text-[#15803D] dark:text-[#4ADE80]" />
            <h1 className="text-[24px] font-semibold tracking-[-0.02em]">
              Responses received
            </h1>
            <p className="text-[14.5px] text-[#52524D] dark:text-[#A1A19C] max-w-md mx-auto">
              Thank you for confirming these project details. Your studio can now compare your
              answers inside Two-Side Match and finalize the agreement.
            </p>
          </motion.div>
        ) : (
          data && (
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6E6E68] dark:text-[#767671]">
                  Client Alignment Questionnaire · {data.category}
                </p>
                <h1 className="text-[30px] font-semibold tracking-[-0.03em]">
                  {data.projectName}
                </h1>
                <p className="text-[14px] text-[#52524D] dark:text-[#A1A19C]">
                  Please answer these short clarification questions before {formatShortDate(data.expiresAt)}.
                  Builder-internal notes are never shared on this page.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="bg-white dark:bg-[#111111] border border-[#B91C1C] dark:border-[#F87171] px-4 py-3 text-[13px] text-[#B91C1C] dark:text-[#F87171]"
                >
                  {error}
                </div>
              )}

              <section className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] p-6 space-y-3">
                <label
                  htmlFor="client-name"
                  className="block text-[12px] font-semibold uppercase tracking-[0.06em]"
                >
                  Your Name
                </label>
                <input
                  id="client-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 text-[14px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A]"
                />
              </section>

              <section className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] divide-y divide-[#E4E4DF] dark:divide-[#242424]">
                {data.questions.map((q, idx) => (
                  <div key={q.id} className="p-6 space-y-3">
                    <p className="font-mono text-[11px] text-[#6E6E68] dark:text-[#767671]">
                      Question {String(idx + 1).padStart(2, '0')}
                    </p>
                    <p className="text-[15px] font-semibold">{q.prompt}</p>
                    {q.context && (
                      <p className="text-[12.5px] text-[#52524D] dark:text-[#A1A19C]">{q.context}</p>
                    )}

                    {q.type === 'choice' && q.options && q.options.length > 0 ? (
                      <div className="space-y-2 pt-1">
                        {q.options.map((opt) => {
                          const selected = answers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                              className={`w-full text-left px-4 py-2.5 border text-[13.5px] transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#0B0B0B] text-[#FAFAF8] border-[#0B0B0B] dark:bg-[#F5F5F3] dark:text-[#080808] dark:border-[#F5F5F3] font-medium'
                                  : 'bg-[#FAFAF8] dark:bg-[#0B0B0B] border-[#D4D4CE] dark:border-[#262626] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <textarea
                        rows={3}
                        value={answers[q.id] ?? ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Write your answer..."
                        className="w-full px-3.5 py-2.5 text-[14px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A]"
                      />
                    )}
                  </div>
                ))}
              </section>

              {data.scopePreview.length > 0 && (
                <section className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] divide-y divide-[#E4E4DF] dark:divide-[#242424]">
                  <div className="px-6 py-4 bg-[#FAFAF8] dark:bg-[#0D0D0D]">
                    <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em]">
                      Confirm Proposed Scope Items
                    </h2>
                  </div>
                  {data.scopePreview.map((item) => {
                    const current = scopeConfirmations[item.id];
                    return (
                      <div
                        key={item.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-[14px] font-medium">{item.title}</p>
                          <p className="text-[12px] text-[#6E6E68] dark:text-[#767671]">
                            {item.category}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {(['agree', 'adjust', 'unsure'] as const).map((choice) => (
                            <button
                              key={choice}
                              type="button"
                              onClick={() =>
                                setScopeConfirmations((prev) => ({ ...prev, [item.id]: choice }))
                              }
                              className={`px-3 py-1.5 text-[12px] font-medium border capitalize transition-colors cursor-pointer ${
                                current === choice
                                  ? 'bg-[#0B0B0B] text-[#FAFAF8] border-[#0B0B0B] dark:bg-[#F5F5F3] dark:text-[#080808] dark:border-[#F5F5F3]'
                                  : 'border-[#D4D4CE] dark:border-[#262626] text-[#52524D] dark:text-[#A1A19C]'
                              }`}
                            >
                              {choice}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </section>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="inline-flex items-center gap-1.5 text-[12px] text-[#6E6E68] dark:text-[#767671]">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Protected expiring link</span>
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 text-[13px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-85 transition-opacity disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Responses'}
                </button>
              </div>
            </form>
          )
        )}
      </div>
    </div>
  );
}
