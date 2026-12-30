import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Info, Plus } from 'lucide-react';
import { FUTURE_MODULES, WORKFLOW_STAGES } from '../data/seedProjects';
import type { AppRoute, DashboardStats, Project } from '../types/project';
import { formatShortDate } from '../utils/projectLogic';
import { MagneticButton } from '../components/motion/MagneticButton';
import { NumberOdometer } from '../components/motion/NumberOdometer';
import { SpotlightCard } from '../components/motion/SpotlightCard';
import { TextDecode } from '../components/motion/TextDecode';
import { ImmunityMeter } from '../components/ui/ImmunityMeter';
import { StatusLabel } from '../components/ui/StatusLabel';

interface DashboardPageProps {
  firstName: string;
  isDemo: boolean;
  projects: Project[];
  stats: DashboardStats;
  showSampleLabels: boolean;
  onNavigate: (route: AppRoute) => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const scrollRevealProps = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.14 },
  transition: { duration: 0.48, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
};

export function DashboardPage({
  firstName,
  isDemo,
  projects,
  stats,
  showSampleLabels,
  onNavigate,
}: DashboardPageProps) {
  const recentProjects = [...projects]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 5);

  const hasSampleProjects = projects.some((p) => p.isSample);

  const statItems = [
    {
      label: 'Total Projects',
      numericValue: stats.totalProjects,
      helper: hasSampleProjects ? 'Includes sample records' : 'Workspace intakes',
    },
    {
      label: 'Briefs Completed',
      numericValue: stats.briefsCompleted,
      helper: 'Ready for client agreement',
    },
    {
      label: 'Pending Clarifications',
      numericValue: stats.pendingClarifications,
      helper: 'Open questions to resolve',
    },
    {
      label: 'Average Immunity Score',
      numericValue: stats.averageImmunityScore,
      suffix: stats.averageImmunityScore === null ? undefined : '/ 100',
      helper:
        stats.scoredProjectCount > 0
          ? `Across ${stats.scoredProjectCount} diagnosed ${stats.scoredProjectCount === 1 ? 'brief' : 'briefs'}`
          : 'No diagnosed briefs yet',
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-10"
    >
      {/* Editorial Hero Header — Vexel-inspired high-contrast monochrome restraint */}
      <motion.section
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-9 border-b border-[#E4E4DF] dark:border-[#1E1E1E]"
      >
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6E6E68] dark:text-[#767671] mb-3">
            Requirement Clarity Workspace
          </p>
          <h1 className="text-[32px] sm:text-[42px] font-semibold tracking-[-0.035em] text-[#0B0B0B] dark:text-[#F5F5F3] leading-[1.08] text-balance">
            <TextDecode
              text={isDemo ? 'Welcome, User.' : `Welcome, ${firstName}.`}
              durationMs={520}
            />
          </h1>
          <p className="mt-3 text-[15px] text-[#52524D] dark:text-[#A1A19C] max-w-xl leading-relaxed">
            Let&apos;s turn unclear requests into clear agreements.
          </p>
        </div>

        <MagneticButton
          type="button"
          onClick={() => onNavigate({ page: 'new-project' })}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-[13px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-88 transition-opacity cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[44px]"
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>New Project</span>
        </MagneticButton>
      </motion.section>

      {/* Four Rolling Odometer Statistics with Spotlight & Border Trace */}
      <motion.section variants={itemVariants} aria-label="Workspace overview statistics">
        <SpotlightCard
          borderTrace
          className="bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] theme-surface"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
            {statItems.map((item, idx) => (
              <div
                key={item.label}
                className={`px-6 py-6 flex flex-col justify-between gap-4 transition-colors hover:bg-[#FAFAF8]/65 dark:hover:bg-[#151515]/55 ${
                  idx > 0 ? 'border-t border-[#E4E4DF] dark:border-[#242424]' : ''
                } ${idx === 1 ? 'sm:border-t-0 sm:border-l' : ''} ${
                  idx === 2 ? 'sm:border-t xl:border-t-0 xl:border-l' : ''
                } ${idx === 3 ? 'sm:border-t sm:border-l xl:border-t-0' : ''}`}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6E6E68] dark:text-[#767671]">
                  {item.label}
                </p>
                <div>
                  <p className="font-mono text-[32px] font-semibold tracking-[-0.03em] text-[#0B0B0B] dark:text-[#F5F5F3] leading-none">
                    <NumberOdometer value={item.numericValue} suffix={item.suffix} />
                  </p>
                  <p className="mt-2.5 text-[12px] text-[#52524D] dark:text-[#8E8E88]">
                    {item.helper}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SpotlightCard>
      </motion.section>

      {/* Recent Projects */}
      <motion.section
        variants={itemVariants}
        aria-labelledby="recent-projects-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="recent-projects-heading"
              className="text-[19px] font-semibold tracking-[-0.02em] text-[#0B0B0B] dark:text-[#F5F5F3]"
            >
              Recent Projects
            </h2>
            {showSampleLabels && hasSampleProjects && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] text-[#52524D] dark:text-[#8E8E88]">
                <Info className="w-3.5 h-3.5 shrink-0 float-subtle" aria-hidden="true" />
                <span>
                  Demo entries marked Sample data include illustrative diagnoses and Immunity Scores.
                </span>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'history' })}
            className="nav-link-underline inline-flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#0B0B0B] dark:text-[#F5F5F3] hover:opacity-70 transition-opacity cursor-pointer whitespace-nowrap shrink-0 pb-0.5"
          >
            <span>View all history</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <SpotlightCard className="bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] theme-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E4DF] dark:border-[#242424] bg-[#FAFAF8] dark:bg-[#0D0D0D]">
                  <th scope="col" className="px-6 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium">
                    Project
                  </th>
                  <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium">
                    Last Updated
                  </th>
                  <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium">
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium text-right"
                  >
                    Immunity Score
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F]">
                {recentProjects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-[13.5px] text-[#52524D] dark:text-[#8E8E88]">
                      No projects in your workspace yet.{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'new-project' })}
                        className="font-semibold text-[#0B0B0B] dark:text-[#F5F5F3] underline underline-offset-4 cursor-pointer"
                      >
                        Create your first project
                      </button>{' '}
                      to start clarifying client requirements.
                    </td>
                  </tr>
                ) : (
                  recentProjects.map((project) => (
                    <tr
                      key={project.id}
                      className="group hover:bg-[#F3F3EF]/80 dark:hover:bg-[#171717] transition-colors"
                    >
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'project', projectId: project.id })}
                          className="text-left cursor-pointer group/btn"
                        >
                          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3] group-hover/btn:opacity-75 transition-opacity">
                            <span>{project.name}</span>
                            <ArrowUpRight
                              className="w-3.5 h-3.5 opacity-0 group-hover/btn:opacity-100 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-all shrink-0"
                              aria-hidden="true"
                            />
                          </span>
                          {showSampleLabels && project.isSample && (
                            <span className="block font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] mt-0.5">
                              Sample data
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-4 text-[13.5px] text-[#52524D] dark:text-[#A1A19C] whitespace-nowrap">
                        {project.category}
                      </td>
                      <td className="px-4 py-4 font-mono text-[12.5px] text-[#52524D] dark:text-[#A1A19C] whitespace-nowrap tabular-nums">
                        {formatShortDate(project.updatedAt)}
                      </td>
                      <td className="px-4 py-4">
                        <StatusLabel status={project.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex justify-end">
                          <ImmunityMeter score={project.immunityScore} compact />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </motion.section>

      {/* Your Workflow */}
      <motion.section
        {...scrollRevealProps}
        aria-labelledby="workflow-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="workflow-heading"
            className="text-[19px] font-semibold tracking-[-0.02em] text-[#0B0B0B] dark:text-[#F5F5F3]"
          >
            Your Workflow
          </h2>
          <p className="text-[13px] text-[#52524D] dark:text-[#8E8E88]">
            Four deliberate stages from raw inquiry to signed-off scope.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] theme-surface">
          {WORKFLOW_STAGES.map((stage, idx) => (
            <motion.li
              key={stage.id}
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className={`${
                idx > 0 ? 'border-t border-[#E4E4DF] dark:border-[#242424]' : ''
              } ${idx === 1 ? 'sm:border-t-0 sm:border-l' : ''} ${
                idx === 2 ? 'sm:border-t lg:border-t-0 lg:border-l' : ''
              } ${idx === 3 ? 'sm:border-t sm:border-l lg:border-t-0' : ''}`}
            >
              <SpotlightCard className="h-full px-6 py-6 flex flex-col gap-3 transition-shadow hover:shadow-[0_12px_28px_-18px_rgba(0,0,0,0.28)] dark:hover:shadow-[0_12px_28px_-18px_rgba(255,255,255,0.08)]">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11.5px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]">
                    {stage.order}
                  </span>
                  <span className="h-[1px] flex-1 bg-[#E4E4DF] dark:bg-[#262626]" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-[15px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]">
                    {stage.title}
                  </h3>
                  <p className="mt-1 text-[13.5px] font-medium text-[#0B0B0B]/85 dark:text-[#F5F5F3]/90">
                    {stage.summary}
                  </p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-[#52524D] dark:text-[#8E8E88]">
                    {stage.outcome}
                  </p>
                </div>
              </SpotlightCard>
            </motion.li>
          ))}
        </ol>
      </motion.section>

      {/* Why Vaguecine? + Live Modules Directory */}
      <motion.section
        {...scrollRevealProps}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        <SpotlightCard
          aurora
          borderTrace
          tilt
          className="lg:col-span-5 bg-[#0B0B0B] dark:bg-[#141414] text-[#F5F5F3] border border-[#0B0B0B] dark:border-[#262626] theme-surface transition-shadow hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.45)]"
        >
          <article className="h-full p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#8E8E88] mb-3">
                Manifesto
              </p>
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#F5F5F3]">
                Why Vaguecine?
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.68] text-[#D4D4CE]">
                Unclear project scope causes misunderstandings, unexpected extra work, and delayed
                delivery. Most disagreements begin inside an underspecified message before design or
                code ever starts.
              </p>
              <p className="mt-3 text-[14px] leading-[1.68] text-[#9A9A94]">
                Vaguecine isolates ambiguous language, links requirements to verbatim evidence, and
                confirms scope alignment before you quote a price or promise a date.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between text-[12.5px]">
              <span className="text-[#8E8E88]">Stop guessing. Start agreeing.</span>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'new-project' })}
                className="nav-link-underline font-semibold text-[#F5F5F3] hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap pb-0.5"
              >
                Start intake →
              </button>
            </div>
          </article>
        </SpotlightCard>

        <SpotlightCard
          shimmer
          borderTrace
          className="lg:col-span-7 bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] theme-surface"
        >
          <div className="p-7 sm:p-8 flex flex-col h-full">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E4E4DF] dark:border-[#242424]">
              <h2 className="text-[16px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]">
                Platform Modules
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671]">
                8 interactive modules
              </span>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 mt-2">
              {FUTURE_MODULES.map((mod) => (
                <li
                  key={mod.slug}
                  className="border-b border-[#E4E4DF] dark:border-[#1F1F1F] last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'modules', moduleSlug: mod.slug })}
                    className="w-full py-3.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    <span className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-mono text-[11px] text-[#6E6E68] dark:text-[#767671] shrink-0">
                        {mod.order}
                      </span>
                      <span className="text-[13.5px] font-medium text-[#0B0B0B] dark:text-[#F5F5F3] group-hover:opacity-65 transition-opacity truncate">
                        {mod.title}
                      </span>
                    </span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[#8E8E88] group-hover:text-[#0B0B0B] dark:group-hover:text-[#F5F5F3] group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </SpotlightCard>
      </motion.section>
    </motion.div>
  );
}
