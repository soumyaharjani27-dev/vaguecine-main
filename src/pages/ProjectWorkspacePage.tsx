import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, Reorder, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GripVertical,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { FUTURE_MODULES } from '../data/seedProjects';
import type {
  AppRoute,
  DiagnosisResult,
  EditableBrief,
  FutureModuleSlug,
  Project,
  QuestionnaireLinkRecord,
  RequirementLabel,
} from '../types/project';
import {
  createQuestionnaireLink,
  listQuestionnaireLinks,
  revokeQuestionnaireLink,
  runAiDiagnosis,
} from '../utils/apiClient';
import {
  applyClientResponse,
  countWords,
  formatBriefAsMarkdown,
  formatShortDate,
} from '../utils/projectLogic';
import { CheckmarkDraw } from '../components/motion/CheckmarkDraw';
import { CircularImmunityGauge } from '../components/motion/CircularImmunityGauge';
import { HighlightedClientMessage } from '../components/motion/HighlightedClientMessage';
import { MagneticButton } from '../components/motion/MagneticButton';
import { NumberOdometer } from '../components/motion/NumberOdometer';
import { SkeletonShimmer } from '../components/motion/SkeletonShimmer';
import { SpotlightCard } from '../components/motion/SpotlightCard';
import { TextDecode } from '../components/motion/TextDecode';
import { useToast } from '../components/motion/ToastProvider';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusLabel } from '../components/ui/StatusLabel';

// Lazy-load the heavy interactive SVG dependency map for fast initial paint.
const RippleMapCanvas = lazy(() => import('../components/modules/RippleMapCanvas'));

interface ProjectWorkspacePageProps {
  project: Project | undefined;
  activeModuleSlug?: FutureModuleSlug;
  justCreated?: boolean;
  onNavigate: (route: AppRoute) => void;
  onUpdateProject: (updated: Project) => void;
}

const REQUIREMENT_STYLE: Record<RequirementLabel, string> = {
  Confirmed: 'text-[#15803D] dark:text-[#4ADE80]',
  Unclear: 'text-[#A16207] dark:text-[#FBBF24]',
  Missing: 'text-[#B91C1C] dark:text-[#F87171]',
};

interface KeyedBriefItem {
  id: string;
  text: string;
}

/**
 * Drag-lift reorderable brief list with stable keys (safe even for duplicate strings)
 * and smooth Delete Collapse transitions.
 */
function ReorderableBriefList({
  items,
  itemLabel,
  onChange,
}: {
  items: string[];
  itemLabel: string;
  onChange: (next: string[]) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const seqRef = useRef(0);
  const [keyed, setKeyed] = useState<KeyedBriefItem[]>(() =>
    items.map((text) => {
      seqRef.current += 1;
      return { id: `b-${seqRef.current}`, text };
    })
  );

  // Sync external additions/deletions (e.g. switching projects or adding an item)
  useEffect(() => {
    setKeyed((prev) => {
      if (
        prev.length === items.length &&
        prev.every((entry, idx) => entry.text === items[idx])
      ) {
        return prev;
      }
      const remaining = [...prev];
      return items.map((text) => {
        const matchIdx = remaining.findIndex((r) => r.text === text);
        if (matchIdx !== -1) {
          const [reused] = remaining.splice(matchIdx, 1);
          return reused;
        }
        seqRef.current += 1;
        return { id: `b-${seqRef.current}`, text };
      });
    });
  }, [items]);

  const handleReorder = (nextKeyed: KeyedBriefItem[]) => {
    setKeyed(nextKeyed);
    onChange(nextKeyed.map((entry) => entry.text));
  };

  const handleRemove = (id: string) => {
    const nextKeyed = keyed.filter((entry) => entry.id !== id);
    setKeyed(nextKeyed);
    onChange(nextKeyed.map((entry) => entry.text));
  };

  return (
    <Reorder.Group
      axis="y"
      values={keyed}
      onReorder={handleReorder}
      className="divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F] border border-[#E4E4DF] dark:border-[#242424]"
    >
      <AnimatePresence initial={false}>
        {keyed.map((entry) => (
          <Reorder.Item
            key={entry.id}
            value={entry}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, height: 0, scale: 0.97, x: -14 }
            }
            whileDrag={
              prefersReducedMotion
                ? undefined
                : {
                    scale: 1.018,
                    boxShadow: '0 12px 28px rgba(0,0,0,0.18)',
                    zIndex: 20,
                  }
            }
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="px-4 py-2.5 flex items-center justify-between gap-3 text-[13.5px] bg-white dark:bg-[#111111] select-none cursor-grab active:cursor-grabbing"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <GripVertical
                className="w-3.5 h-3.5 text-[#8E8E88] shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{entry.text}</span>
            </div>
            <button
              type="button"
              aria-label={`Remove ${itemLabel} ${entry.text}`}
              onClick={(e) => {
                e.stopPropagation();
                handleRemove(entry.id);
              }}
              className="text-[#6E6E68] hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors cursor-pointer shrink-0 p-0.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </Reorder.Item>
        ))}
      </AnimatePresence>
    </Reorder.Group>
  );
}

export function ProjectWorkspacePage({
  project,
  activeModuleSlug,
  justCreated = false,
  onNavigate,
  onUpdateProject,
}: ProjectWorkspacePageProps) {
  const { notify } = useToast();
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnoseError, setDiagnoseError] = useState<string | null>(null);
  const [reqFilter, setReqFilter] = useState<'All' | RequirementLabel>('All');
  const [matchSide, setMatchSide] = useState<'side-by-side' | 'studio' | 'client'>('side-by-side');
  const [showAssumptions, setShowAssumptions] = useState(true);

  // Client questionnaire link manager (owner-only API routes)
  const [links, setLinks] = useState<QuestionnaireLinkRecord[]>([]);
  const [latestSharePath, setLatestSharePath] = useState<string | null>(null);
  const [ttlDays, setTtlDays] = useState<number>(7);
  const [linkBusy, setLinkBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadedType, setDownloadedType] = useState<'md' | 'json' | null>(null);

  // Editable brief state synced to current project
  const [newScopeItem, setNewScopeItem] = useState('');
  const [newExclusionItem, setNewExclusionItem] = useState('');

  const loadLinks = useCallback(async (projectId: string) => {
    try {
      const items = await listQuestionnaireLinks(projectId);
      setLinks(items);
    } catch {
      // Quiet fallback when offline
    }
  }, []);

  useEffect(() => {
    if (!project) return;
    if (activeModuleSlug === 'client-questionnaire' || activeModuleSlug === 'two-side-match') {
      void loadLinks(project.id);
    }
  }, [activeModuleSlug, loadLinks, project]);

  if (!project) {
    return (
      <div className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424]">
        <EmptyState
          icon={FileText}
          title="Project not found"
          description="This project record may have been deleted or the URL does not match a saved intake."
          actionLabel="Back to Project History"
          onAction={() => onNavigate({ page: 'history' })}
        />
      </div>
    );
  }

  const activeTab: FutureModuleSlug | 'overview' = activeModuleSlug ?? 'overview';
  const diagnosis: DiagnosisResult | null = project.diagnosis;
  const words = countWords(project.originalMessage);

  const handleRunDiagnosis = async () => {
    setDiagnosing(true);
    setDiagnoseError(null);
    try {
      const result = await runAiDiagnosis({
        projectName: project.name,
        category: project.category,
        originalMessage: project.originalMessage,
      });

      const updated: Project = {
        ...project,
        diagnosis: result.diagnosis,
        diagnosisSource: result.source,
        analysedAt: result.analysedAt,
        updatedAt: result.analysedAt,
        immunityScore: result.diagnosis.immunity.overall,
        openQuestions: result.diagnosis.questions.length,
        appliedResponseAt: undefined,
        status:
          result.diagnosis.questions.length > 0
            ? 'Pending Clarification'
            : 'In Review',
      };
      onUpdateProject(updated);
      notify({
        tone: 'success',
        title: 'AI diagnosis completed',
        description: `Immunity Score: ${result.diagnosis.immunity.overall} / 100 across ${result.diagnosis.requirements.length} requirements.`,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete AI diagnosis right now.';
      setDiagnoseError(message);
      notify({
        tone: 'error',
        title: 'Diagnosis unavailable',
        description: message,
      });
    } finally {
      setDiagnosing(false);
    }
  };

  const handleUpdateBrief = (patch: Partial<EditableBrief>) => {
    if (!diagnosis) return;
    const nextBrief: EditableBrief = { ...diagnosis.brief, ...patch };
    onUpdateProject({
      ...project,
      updatedAt: new Date().toISOString(),
      diagnosis: { ...diagnosis, brief: nextBrief },
    });
  };

  const handleCreateQuestionnaire = async () => {
    if (!diagnosis) return;
    setLinkBusy(true);
    try {
      const created = await createQuestionnaireLink({
        projectId: project.id,
        projectName: project.name,
        category: project.category,
        ttlDays,
        questions: diagnosis.questions,
        scopePreview: diagnosis.requirements.map((r) => ({
          id: r.id,
          title: r.title,
          category: r.category,
        })),
      });
      setLatestSharePath(created.sharePath ?? null);
      setLinks((prev) => [created, ...prev]);
      notify({
        tone: 'success',
        title: 'Client link generated',
        description: `Expires in ${ttlDays} ${ttlDays === 1 ? 'day' : 'days'}. Private assumptions excluded.`,
      });
    } catch (err: unknown) {
      notify({
        tone: 'error',
        title: 'Could not create link',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLinkBusy(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await revokeQuestionnaireLink(id);
      setLinks((prev) =>
        prev.map((l) => (l.id === id ? { ...l, revokedAt: new Date().toISOString() } : l))
      );
      if (latestSharePath) setLatestSharePath(null);
      notify({
        tone: 'info',
        title: 'Questionnaire link revoked',
        description: 'Clients can no longer access or submit responses via that link.',
      });
    } catch (err: unknown) {
      notify({
        tone: 'error',
        title: 'Could not revoke link',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const copyText = async (text: string, id: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
      notify({ tone: 'success', title: `${label} copied` });
    } catch {
      notify({ tone: 'error', title: 'Clipboard unavailable' });
    }
  };

  const downloadFile = (content: string, filename: string, mime: string, kind: 'md' | 'json') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setDownloadedType(kind);
    window.setTimeout(() => setDownloadedType((prev) => (prev === kind ? null : prev)), 2000);
    notify({ tone: 'success', title: `Downloaded ${filename}` });
  };

  const latestClientResponse = links.find((l) => l.response !== null)?.response ?? null;

  const filteredRequirements = diagnosis
    ? diagnosis.requirements.filter((r) => reqFilter === 'All' || r.label === reqFilter)
    : [];

  const needsDiagnosisBanner = !diagnosis && activeTab !== 'overview' && activeTab !== 'ai-diagnosis';

  return (
    <div className="space-y-8">
      {/* Intake saved banner */}
      {justCreated && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-[#111111] border border-[#0B0B0B] dark:border-[#F5F5F3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
            <div className="text-[13.5px]">
              <p className="font-semibold">Project intake saved</p>
              <p className="text-[#52524D] dark:text-[#A1A19C] mt-0.5">
                Ready to run server-side AI Diagnosis on the verbatim client message below.
              </p>
            </div>
          </div>
          <MagneticButton
            type="button"
            onClick={() => void handleRunDiagnosis()}
            disabled={diagnosing}
            className="inline-flex items-center gap-2 px-4 py-2 text-[12.5px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-85 transition-opacity disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{diagnosing ? 'Analysing...' : 'Run AI Diagnosis'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </MagneticButton>
        </motion.div>
      )}

      {/* Header */}
      <header className="pb-6 border-b border-[#E4E4DF] dark:border-[#1E1E1E] space-y-4">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'history' })}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#52524D] dark:text-[#8E8E88] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>All projects</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-[#52524D] dark:text-[#8E8E88]">
              <span>{project.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Updated {formatShortDate(project.updatedAt)}
              </span>
              {project.diagnosisSource === 'sample-data' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.05em]">
                    Sample analysis
                  </span>
                </>
              )}
              {project.diagnosisSource === 'live-gemini' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#15803D] dark:text-[#4ADE80]">
                    Live Gemini diagnosis
                  </span>
                </>
              )}
            </div>
            <h1 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-tight">
              <TextDecode
                text={project.name}
                durationMs={460}
                triggerKey={project.analysedAt ?? project.id}
              />
            </h1>
            <div className="pt-1">
              <StatusLabel status={project.status} />
            </div>
          </div>

          <SpotlightCard
            borderTrace
            className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] px-6 py-4 self-start md:self-auto"
          >
            <div className="flex items-center gap-5">
              <CircularImmunityGauge score={project.immunityScore} size={84} strokeWidth={5} showLabel={false} />
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#767671]">
                  Immunity Score
                </p>
                <p className="text-[13.5px] font-medium mt-1">
                  {project.immunityScore === null ? 'Awaiting diagnosis' : `${project.immunityScore} / 100 readiness`}
                </p>
                <button
                  type="button"
                  onClick={() => void handleRunDiagnosis()}
                  disabled={diagnosing}
                  className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold underline underline-offset-4 hover:opacity-70 transition-opacity disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${diagnosing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{diagnosis ? 'Re-run AI diagnosis' : 'Run AI diagnosis'}</span>
                </button>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </header>

      {diagnoseError && (
        <div
          role="alert"
          className="bg-white dark:bg-[#111111] border border-[#B91C1C] dark:border-[#F87171] px-5 py-4 flex items-start gap-3 text-[13.5px]"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#B91C1C] dark:text-[#F87171]" />
          <div>
            <p className="font-semibold text-[#B91C1C] dark:text-[#F87171]">
              AI Diagnosis did not complete
            </p>
            <p className="mt-0.5 text-[#52524D] dark:text-[#A1A19C]">{diagnoseError}</p>
          </div>
        </div>
      )}

      {/* Workspace Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Navigation Rail */}
        <aside
          className="lg:col-span-3 bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] theme-surface"
          aria-label="Project modules"
        >
          <div className="px-4 py-3 border-b border-[#E4E4DF] dark:border-[#242424] bg-[#FAFAF8] dark:bg-[#0D0D0D]">
            <h2 className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#767671]">
              Workspace Modules
            </h2>
          </div>
          <nav className="divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F]">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'project', projectId: project.id })}
              className={`relative w-full px-4 py-3 flex items-center justify-between text-left text-[13px] transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'text-[#FAFAF8] dark:text-[#080808] font-semibold'
                  : 'text-[#52524D] dark:text-[#A1A19C] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] hover:bg-[#FAFAF8] dark:hover:bg-[#171717]'
              }`}
            >
              {activeTab === 'overview' && (
                <motion.span
                  layoutId="workspace-module-active"
                  transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                  className="absolute inset-0 bg-[#0B0B0B] dark:bg-[#F5F5F3]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">Overview</span>
              <span className="relative z-10 font-mono text-[10px] opacity-70">00</span>
            </button>
            {FUTURE_MODULES.map((mod) => {
              const selected = activeTab === mod.slug;
              return (
                <button
                  key={mod.slug}
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'project', projectId: project.id, moduleSlug: mod.slug })
                  }
                  className={`relative w-full px-4 py-3 flex items-center justify-between gap-2 text-left text-[13px] transition-colors cursor-pointer ${
                    selected
                      ? 'text-[#FAFAF8] dark:text-[#080808] font-semibold'
                      : 'text-[#52524D] dark:text-[#A1A19C] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] hover:bg-[#FAFAF8] dark:hover:bg-[#171717]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="workspace-module-active"
                      transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                      className="absolute inset-0 bg-[#0B0B0B] dark:bg-[#F5F5F3]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 truncate">{mod.shortLabel}</span>
                  <span className="relative z-10 font-mono text-[10px] opacity-70 shrink-0">{mod.order}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Module Content */}
        <div className="lg:col-span-9 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${diagnosing ? 'loading' : 'ready'}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {diagnosing && (
                <section className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] p-8 space-y-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#6E6E68] dark:text-[#767671]">
                    Running server-side Gemini diagnosis...
                  </p>
                  <SkeletonShimmer lines={4} />
                  <SkeletonShimmer lines={3} />
                </section>
              )}

              {!diagnosing && needsDiagnosisBanner && (
                <div className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424]">
                  <EmptyState
                    icon={RefreshCw}
                    title="No diagnosis generated yet"
                    description="Run live server-side AI Diagnosis on this project's client message to populate requirements, evidence quotes, Ripple Map, Immunity Score, and exportable brief."
                    actionLabel="Run AI Diagnosis"
                    onAction={() => void handleRunDiagnosis()}
                  />
                </div>
              )}

              {/* OVERVIEW / AI DIAGNOSIS */}
              {!diagnosing && (activeTab === 'overview' || activeTab === 'ai-diagnosis') && (
                <>
                  <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] theme-surface">
                    <div className="px-6 py-4 border-b border-[#E4E4DF] dark:border-[#242424] flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em]">
                        {diagnosis ? 'Annotated Client Message' : 'Original Client Message'}
                      </h2>
                      <span className="font-mono text-[11.5px] text-[#6E6E68] dark:text-[#767671] tabular-nums">
                        {words} {words === 1 ? 'word' : 'words'}
                        {diagnosis ? ` · ${diagnosis.vagueTerms.length} vague terms flagged` : ''}
                      </span>
                    </div>
                    <div className="px-6 py-6">
                      {diagnosis ? (
                        <HighlightedClientMessage
                          message={project.originalMessage}
                          vagueTerms={diagnosis.vagueTerms}
                        />
                      ) : (
                        <blockquote className="text-[15.5px] leading-[1.8] whitespace-pre-line">
                          {project.originalMessage}
                        </blockquote>
                      )}
                    </div>
                    <div className="px-6 py-4 border-t border-[#E4E4DF] dark:border-[#242424] bg-[#FAFAF8] dark:bg-[#0D0D0D] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[12.5px]">
                      <div>
                        <span className="block font-mono text-[10.5px] uppercase text-[#6E6E68] dark:text-[#767671]">
                          Created
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatShortDate(project.createdAt)}
                        </span>
                      </div>
                      <div>
                        <span className="block font-mono text-[10.5px] uppercase text-[#6E6E68] dark:text-[#767671]">
                          Open Questions
                        </span>
                        <span className="font-mono tabular-nums">
                          {project.openQuestions === null ? 'Pending' : project.openQuestions}
                        </span>
                      </div>
                      <div>
                        <span className="block font-mono text-[10.5px] uppercase text-[#6E6E68] dark:text-[#767671]">
                          Source
                        </span>
                        <span>
                          {project.isSample ? 'Sample data' : 'Captured intake'}
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Private Builder Assumptions — Accordion */}
                  {diagnosis && (
                    <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] theme-surface">
                      <button
                        type="button"
                        onClick={() => setShowAssumptions((prev) => !prev)}
                        aria-expanded={showAssumptions}
                        className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FAFAF8] dark:hover:bg-[#151515] transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Lock className="w-3.5 h-3.5 text-[#6E6E68] dark:text-[#767671]" aria-hidden="true" />
                          <span className="text-[13px] font-semibold uppercase tracking-[0.06em]">
                            Private Builder Assumptions
                          </span>
                          <span className="text-[11.5px] text-[#6E6E68] dark:text-[#767671]">
                            · Never shared with clients
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-[#6E6E68] dark:text-[#767671]">
                          {showAssumptions ? 'Hide' : `Show (${diagnosis.privateAssumptions.length})`}
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {showAssumptions && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 28, mass: 0.8 }}
                            className="overflow-hidden border-t border-[#E4E4DF] dark:border-[#242424]"
                          >
                            <ul className="divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F]">
                              {diagnosis.privateAssumptions.map((asm) => (
                                <li key={asm.id} className="px-6 py-4 space-y-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-[14px] font-medium">{asm.statement}</p>
                                    <span
                                      className={`font-mono text-[11px] uppercase ${
                                        asm.riskLevel === 'high'
                                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                                          : asm.riskLevel === 'medium'
                                          ? 'text-[#A16207] dark:text-[#FBBF24]'
                                          : 'text-[#15803D] dark:text-[#4ADE80]'
                                      }`}
                                    >
                                      {asm.riskLevel} risk
                                    </span>
                                  </div>
                                  <p className="text-[12.5px] text-[#52524D] dark:text-[#A1A19C]">
                                    {asm.impactNote}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </section>
                  )}
                </>
              )}

              {/* EVIDENCE-BACKED REQUIREMENTS */}
              {!diagnosing && activeTab === 'evidence-requirements' && diagnosis && (
                <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] theme-surface">
                  <div className="px-6 py-4 border-b border-[#E4E4DF] dark:border-[#242424] flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em]">
                      Evidence-Backed Requirements
                    </h2>
                    <div className="flex items-center gap-1">
                      {(['All', 'Confirmed', 'Unclear', 'Missing'] as const).map((label) => {
                        const isActive = reqFilter === label;
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => setReqFilter(label)}
                            className={`relative px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                              isActive
                                ? 'text-[#FAFAF8] dark:text-[#080808]'
                                : 'text-[#52524D] dark:text-[#8E8E88] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3]'
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="req-filter-active"
                                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                className="absolute inset-0 bg-[#0B0B0B] dark:bg-[#F5F5F3]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F]">
                    <AnimatePresence initial={false} mode="popLayout">
                      {filteredRequirements.map((req) => (
                        <motion.article
                          key={req.id}
                          layout
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="px-6 py-5 space-y-2"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-[15px] font-semibold">{req.title}</h3>
                            <span
                              className={`inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold uppercase ${REQUIREMENT_STYLE[req.label]}`}
                            >
                              {req.label === 'Confirmed' && (
                                <CheckmarkDraw className="w-3.5 h-3.5" />
                              )}
                              <span>{req.label}</span>
                            </span>
                          </div>
                          <p className="text-[12px] text-[#6E6E68] dark:text-[#767671]">
                            {req.category}
                          </p>
                          <p className="text-[13.5px] leading-relaxed text-[#52524D] dark:text-[#A1A19C]">
                            {req.rationale}
                          </p>
                          {req.evidenceQuote ? (
                            <p className="relative overflow-hidden sweep-once text-[12.5px] italic text-[#0B0B0B] dark:text-[#F5F5F3] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#E4E4DF] dark:border-[#242424] px-3.5 py-2">
                              &ldquo;{req.evidenceQuote}&rdquo;
                            </p>
                          ) : (
                            <p className="text-[12px] text-[#B91C1C] dark:text-[#F87171]">
                              No verbatim evidence found in the original client message.
                            </p>
                          )}
                        </motion.article>
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              )}

              {/* EDITABLE PROJECT BRIEF */}
              {!diagnosing && activeTab === 'editable-brief' && diagnosis && (
                <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] p-6 sm:p-8 space-y-7 theme-surface">
                  <div className="pb-4 border-b border-[#E4E4DF] dark:border-[#242424] flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[16px] font-semibold">Editable Project Brief</h2>
                    <span className="font-mono text-[11px] uppercase text-[#6E6E68] dark:text-[#767671]">
                      Auto-saved locally
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="brief-summary"
                      className="block font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] mb-2"
                    >
                      Executive Summary
                    </label>
                    <textarea
                      id="brief-summary"
                      rows={3}
                      value={diagnosis.brief.summary}
                      onChange={(e) => handleUpdateBrief({ summary: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-[14px] leading-relaxed bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A]"
                    />
                  </div>

                  {/* Included Scope — Drag Lift Reorder + Delete Collapse */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671]">
                        Included Scope
                      </h3>
                      <span className="font-mono text-[10.5px] text-[#8E8E88]">
                        Drag to reorder
                      </span>
                    </div>
                    <ReorderableBriefList
                      items={diagnosis.brief.includedScope}
                      itemLabel="scope item"
                      onChange={(next) => handleUpdateBrief({ includedScope: next })}
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newScopeItem}
                        onChange={(e) => setNewScopeItem(e.target.value)}
                        placeholder="Add included deliverable..."
                        className="flex-1 px-3 py-2 text-[13px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newScopeItem.trim()) return;
                          handleUpdateBrief({
                            includedScope: [...diagnosis.brief.includedScope, newScopeItem.trim()],
                          });
                          setNewScopeItem('');
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-2 text-[12.5px] font-semibold bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Exclusions — Drag Lift Reorder + Delete Collapse */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671]">
                        Explicit Exclusions
                      </h3>
                      <span className="font-mono text-[10.5px] text-[#8E8E88]">
                        Drag to reorder
                      </span>
                    </div>
                    <ReorderableBriefList
                      items={diagnosis.brief.exclusions}
                      itemLabel="exclusion"
                      onChange={(next) => handleUpdateBrief({ exclusions: next })}
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newExclusionItem}
                        onChange={(e) => setNewExclusionItem(e.target.value)}
                        placeholder="Add explicit exclusion..."
                        className="flex-1 px-3 py-2 text-[13px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newExclusionItem.trim()) return;
                          handleUpdateBrief({
                            exclusions: [...diagnosis.brief.exclusions, newExclusionItem.trim()],
                          });
                          setNewExclusionItem('');
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-2 text-[12.5px] font-semibold bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* TWO-SIDE MATCH */}
              {!diagnosing && activeTab === 'two-side-match' && diagnosis && (
                <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] theme-surface">
                  <div className="px-6 py-4 border-b border-[#E4E4DF] dark:border-[#242424] flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em]">
                      Two-Side Match
                    </h2>
                    <div className="flex items-center gap-1">
                      {([
                        ['side-by-side', 'Compare'],
                        ['studio', 'Studio draft'],
                        ['client', 'Client view'],
                      ] as const).map(([key, label]) => {
                        const isActive = matchSide === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setMatchSide(key)}
                            className={`relative px-3 py-1 text-[12px] font-medium cursor-pointer transition-colors ${
                              isActive
                                ? 'text-[#FAFAF8] dark:text-[#080808]'
                                : 'text-[#52524D] dark:text-[#8E8E88] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3]'
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="match-tab-active"
                                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                className="absolute inset-0 bg-[#0B0B0B] dark:bg-[#F5F5F3]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <motion.div
                    layout
                    transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                    className={`grid grid-cols-1 ${
                      matchSide === 'side-by-side' ? 'md:grid-cols-2 md:divide-x' : ''
                    } divide-y md:divide-y-0 divide-[#E4E4DF] dark:divide-[#242424]`}
                  >
                    {(matchSide === 'side-by-side' || matchSide === 'studio') && (
                      <motion.div
                        layout
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="p-6 space-y-4"
                      >
                        <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#767671]">
                          Studio Interpretation
                        </p>
                        <ul className="space-y-3">
                          {diagnosis.requirements.map((r) => (
                            <li key={r.id} className="pb-3 border-b border-[#E4E4DF] dark:border-[#1F1F1F] last:border-b-0">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-[13.5px] font-medium">{r.title}</span>
                                <span className={`font-mono text-[10.5px] uppercase ${REQUIREMENT_STYLE[r.label]}`}>
                                  {r.label}
                                </span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}

                    {(matchSide === 'side-by-side' || matchSide === 'client') && (
                      <motion.div
                        layout
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="p-6 space-y-4 bg-[#FAFAF8]/60 dark:bg-[#0C0C0C]"
                      >
                        <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#767671]">
                          Client Confirmation
                        </p>
                        {latestClientResponse ? (
                          <ul className="space-y-3">
                            {diagnosis.requirements.map((r) => {
                              const decision = latestClientResponse.scopeConfirmations[r.id];
                              return (
                                <li key={r.id} className="pb-3 border-b border-[#E4E4DF] dark:border-[#1F1F1F] last:border-b-0">
                                  <div className="flex items-baseline justify-between gap-2">
                                    <span className="text-[13.5px]">{r.title}</span>
                                    <span className="font-mono text-[10.5px] uppercase font-medium">
                                      {decision ?? 'Awaiting'}
                                    </span>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <div className="py-6 space-y-3">
                            <p className="text-[13.5px] text-[#52524D] dark:text-[#A1A19C]">
                              No client questionnaire response has been submitted yet. Generate a
                              secure expiring link to collect client confirmation.
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  page: 'project',
                                  projectId: project.id,
                                  moduleSlug: 'client-questionnaire',
                                })
                              }
                              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold underline underline-offset-4 cursor-pointer"
                            >
                              <span>Open Client Questionnaire</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </motion.div>
                </section>
              )}

              {/* CLIENT QUESTIONNAIRE (Secure Expiring & Revocable Links) */}
              {!diagnosing && activeTab === 'client-questionnaire' && diagnosis && (
                <div className="space-y-6">
                  <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] p-6 space-y-5 theme-surface">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="text-[16px] font-semibold">
                          Secure Client Questionnaire Link
                        </h2>
                        <p className="mt-1 text-[13.5px] text-[#52524D] dark:text-[#A1A19C] max-w-xl">
                          Generates a random token stored as a SHA-256 hash on the server with
                          automatic expiration and instant revocation. Private builder assumptions
                          are never included.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label="Link expiry duration"
                          value={ttlDays}
                          onChange={(e) => setTtlDays(Number(e.target.value))}
                          className="px-3 py-2 text-[13px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#D4D4CE] dark:border-[#2A2A2A]"
                        >
                          <option value={1}>Expires in 1 day</option>
                          <option value={3}>Expires in 3 days</option>
                          <option value={7}>Expires in 7 days</option>
                          <option value={30}>Expires in 30 days</option>
                        </select>
                        <MagneticButton
                          type="button"
                          onClick={() => void handleCreateQuestionnaire()}
                          disabled={linkBusy}
                          className="px-4 py-2 text-[12.5px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-85 transition-opacity disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          {linkBusy ? 'Creating...' : 'Generate Link'}
                        </MagneticButton>
                      </div>
                    </div>

                    {latestSharePath && (
                      <div className="bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#0B0B0B]/25 dark:border-white/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <code className="font-mono text-[12px] break-all">
                          {`${window.location.origin}${latestSharePath}`}
                        </code>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void copyText(
                                `${window.location.origin}${latestSharePath}`,
                                'latest',
                                'Share link'
                              )
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium border border-[#D4D4CE] dark:border-[#2A2A2A] cursor-pointer"
                          >
                            {copiedId === 'latest' ? <CheckmarkDraw className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === 'latest' ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({
                                page: 'client-questionnaire',
                                token: latestSharePath.replace('/q/', ''),
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </section>

                  {latestClientResponse && (
                    <section className="bg-white dark:bg-[#111111] border-2 border-[#0B0B0B] dark:border-[#F5F5F3] p-6 space-y-4">
                      <h3 className="text-[16px] font-semibold">
                        {latestClientResponse.clientName} replied
                      </h3>
                      <dl className="space-y-3">
                        {diagnosis.questions.map((q) => (
                          <div key={q.id}>
                            <dt className="text-[13px] text-[#52524D] dark:text-[#A1A19C]">{q.prompt}</dt>
                            <dd className="text-[14px] font-medium whitespace-pre-wrap break-words">
                              {latestClientResponse.answers[q.id] || 'Not answered'}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <button
                        type="button"
                        disabled={project.appliedResponseAt === latestClientResponse.submittedAt}
                        onClick={() => {
                          onUpdateProject(applyClientResponse(project, latestClientResponse));
                          notify({ tone: 'success', title: 'Added to brief' });
                        }}
                        className="px-4 py-2 text-[13px] font-semibold bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] disabled:opacity-50 cursor-pointer disabled:cursor-default"
                      >
                        {project.appliedResponseAt === latestClientResponse.submittedAt
                          ? 'Added to brief'
                          : 'Add to brief'}
                      </button>
                    </section>
                  )}

                  {links.length > 0 && (
                    <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F] theme-surface">
                      <div className="px-6 py-3 bg-[#FAFAF8] dark:bg-[#0D0D0D]">
                        <h3 className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#767671]">
                          Active &amp; Historical Links
                        </h3>
                      </div>
                      {links.map((link) => {
                        const expired = Date.parse(link.expiresAt) <= Date.now();
                        const statusText = link.revokedAt
                          ? 'Revoked'
                          : expired
                          ? 'Expired'
                          : link.response
                          ? 'Submitted'
                          : 'Active';
                        return (
                          <div key={link.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-[13px]">
                            <div>
                              <p className="font-mono text-[12px]">ID: {link.id}</p>
                              <p className="text-[12px] text-[#6E6E68] dark:text-[#767671] mt-0.5">
                                Expires {formatShortDate(link.expiresAt)} · {statusText}
                              </p>
                            </div>
                            {!link.revokedAt && !expired && (
                              <button
                                type="button"
                                onClick={() => void handleRevoke(link.id)}
                                className="text-[12px] font-medium text-[#B91C1C] dark:text-[#F87171] hover:underline cursor-pointer"
                              >
                                Revoke link
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </section>
                  )}

                  <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F] theme-surface">
                    <div className="px-6 py-3.5 bg-[#FAFAF8] dark:bg-[#0D0D0D]">
                      <h3 className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#767671]">
                        Questions Preview ({diagnosis.questions.length})
                      </h3>
                    </div>
                    {diagnosis.questions.map((q, idx) => (
                      <div key={q.id} className="px-6 py-4 space-y-1">
                        <p className="text-[14px] font-medium">
                          {idx + 1}. {q.prompt}
                        </p>
                        <p className="text-[12.5px] text-[#52524D] dark:text-[#8E8E88]">
                          {q.context}
                        </p>
                      </div>
                    ))}
                  </section>
                </div>
              )}

              {/* RIPPLE MAP (Lazy-loaded!) */}
              {!diagnosing && activeTab === 'ripple-map' && diagnosis && (
                <section className="space-y-4">
                  <div>
                    <h2 className="text-[16px] font-semibold">Ripple Map</h2>
                    <p className="text-[13.5px] text-[#52524D] dark:text-[#A1A19C] mt-1">
                      Click any requirement or trigger node to trace downstream impact across
                      design, engineering, integrations, and timeline.
                    </p>
                  </div>
                  <Suspense
                    fallback={
                      <div className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] p-8">
                        <SkeletonShimmer lines={6} />
                      </div>
                    }
                  >
                    <RippleMapCanvas
                      nodes={diagnosis.rippleNodes}
                      edges={diagnosis.rippleEdges}
                    />
                  </Suspense>
                </section>
              )}

              {/* IMMUNITY SCORE */}
              {!diagnosing && activeTab === 'immunity-score' && diagnosis && (
                <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] p-6 sm:p-8 theme-surface">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                    <div className="md:col-span-5 flex flex-col items-center text-center">
                      <CircularImmunityGauge
                        score={diagnosis.immunity.overall}
                        size={172}
                        strokeWidth={8}
                      />
                      <p className="mt-3 text-[13px] text-[#52524D] dark:text-[#A1A19C] max-w-xs">
                        Readiness before quoting a fixed price or committing to a launch deadline.
                      </p>
                    </div>

                    <div className="md:col-span-7 space-y-5">
                      {[
                        { label: 'Specificity', value: diagnosis.immunity.specificity },
                        { label: 'Technical Clarity', value: diagnosis.immunity.technicalClarity },
                        { label: 'Content Readiness', value: diagnosis.immunity.contentReadiness },
                        { label: 'Decision Ownership', value: diagnosis.immunity.decisionOwnership },
                      ].map((metric) => (
                        <div key={metric.label} className="space-y-2">
                          <div className="flex items-baseline justify-between text-[13px]">
                            <span className="font-medium">{metric.label}</span>
                            <NumberOdometer
                              value={metric.value}
                              suffix="/ 100"
                              className="font-mono text-[13px]"
                              suffixClassName="ml-1 text-[12px] text-[#6E6E68] dark:text-[#767671]"
                            />
                          </div>
                          <div className="h-[4px] bg-[#E4E4DF] dark:bg-[#242424] overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: Math.max(0, Math.min(1, metric.value / 100)) }}
                              transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                              className="h-full w-full origin-left bg-[#0B0B0B] dark:bg-[#F5F5F3]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* FINAL BRIEF EXPORT */}
              {!diagnosing && activeTab === 'final-export' && diagnosis && (
                <section className="bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] p-6 sm:p-8 space-y-6 theme-surface">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E4DF] dark:border-[#242424] pb-5">
                    <div>
                      <h2 className="text-[16px] font-semibold">Final Brief Export</h2>
                      <p className="mt-1 text-[13.5px] text-[#52524D] dark:text-[#A1A19C]">
                        Client-ready export strictly omits private builder assumptions.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <MagneticButton
                        type="button"
                        onClick={() =>
                          downloadFile(
                            formatBriefAsMarkdown(project, diagnosis.brief),
                            `${project.id}-brief.md`,
                            'text/markdown;charset=utf-8',
                            'md'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] cursor-pointer"
                      >
                        {downloadedType === 'md' ? (
                          <CheckmarkDraw className="w-3.5 h-3.5" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{downloadedType === 'md' ? 'Downloaded' : 'Download .md'}</span>
                      </MagneticButton>
                      <button
                        type="button"
                        onClick={() => {
                          const clientSafeJson = {
                            project: project.name,
                            category: project.category,
                            immunityScore: project.immunityScore,
                            brief: diagnosis.brief,
                            requirements: diagnosis.requirements,
                          };
                          downloadFile(
                            JSON.stringify(clientSafeJson, null, 2),
                            `${project.id}-brief.json`,
                            'application/json',
                            'json'
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-medium border border-[#D4D4CE] dark:border-[#2A2A2A] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] cursor-pointer transition-colors"
                      >
                        {downloadedType === 'json' ? (
                          <CheckmarkDraw className="w-3.5 h-3.5" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{downloadedType === 'json' ? 'Downloaded' : 'Download .json'}</span>
                      </button>
                    </div>
                  </div>

                  <motion.pre
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    className="relative overflow-hidden sweep-once bg-[#FAFAF8] dark:bg-[#0B0B0B] border border-[#E4E4DF] dark:border-[#242424] p-5 text-[12.5px] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap"
                  >
                    {formatBriefAsMarkdown(project, diagnosis.brief)}
                  </motion.pre>
                </section>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
