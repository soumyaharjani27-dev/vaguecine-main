import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, FolderSearch, Plus, Search, Trash2, X } from 'lucide-react';
import type { AppRoute, Project, SortOption, StatusFilter } from '../types/project';
import { filterAndSortProjects, formatShortDate } from '../utils/projectLogic';
import { MagneticButton } from '../components/motion/MagneticButton';
import { SpotlightCard } from '../components/motion/SpotlightCard';
import { TextDecode } from '../components/motion/TextDecode';
import { EmptyState } from '../components/ui/EmptyState';
import { ImmunityMeter } from '../components/ui/ImmunityMeter';
import { StatusLabel } from '../components/ui/StatusLabel';

interface ProjectHistoryPageProps {
  projects: Project[];
  showSampleLabels: boolean;
  onNavigate: (route: AppRoute) => void;
  onDeleteProject: (projectId: string) => void;
}

const STATUS_TABS: StatusFilter[] = [
  'All',
  'Intake Saved',
  'Pending Clarification',
  'In Review',
  'Brief Completed',
];

function SwipeableHistoryCard({
  project,
  showSampleLabels,
  onOpen,
  onDelete,
}: {
  project: Project;
  showSampleLabels: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [swipedOpen, setSwipedOpen] = useState(false);

  return (
    <motion.div
      layout
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, scale: 0.96 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden border-b border-[#E4E4DF] dark:border-[#1F1F1F] last:border-b-0"
    >
      {/* Behind-card revealed delete action on swipe left */}
      {!project.isSample && (
        <div className="absolute inset-y-0 right-0 w-24 bg-[#B91C1C] dark:bg-[#991B1B] flex items-center justify-center">
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete project ${project.name}`}
            className="w-full h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-white cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      )}

      <motion.div
        drag={!project.isSample && !prefersReducedMotion ? 'x' : false}
        dragConstraints={{ left: -96, right: 0 }}
        dragElastic={0.14}
        animate={{ x: swipedOpen && !project.isSample ? -96 : 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -48 || info.velocity.x < -300) {
            setSwipedOpen(true);
          } else {
            setSwipedOpen(false);
          }
        }}
        className="relative z-10 bg-white dark:bg-[#111111] px-4 py-4 flex flex-col gap-3"
      >
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (swipedOpen) {
                setSwipedOpen(false);
                return;
              }
              onOpen();
            }}
            className="text-left min-w-0 flex-1 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1 text-[14.5px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]">
              <span className="truncate">{project.name}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
            </span>
            <p className="mt-0.5 text-[12px] text-[#6E6E68] dark:text-[#8E8E88]">
              {project.category} ·{' '}
              <span className="font-mono tabular-nums">{formatShortDate(project.createdAt)}</span>
              {showSampleLabels && project.isSample ? ' · Sample data' : ''}
            </p>
          </button>

          {!project.isSample && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete project ${project.name}`}
              className="w-7 h-7 inline-flex items-center justify-center text-[#6E6E68] hover:text-[#B91C1C] dark:hover:text-[#F87171] shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <StatusLabel status={project.status} />
          <ImmunityMeter score={project.immunityScore} compact />
        </div>
      </motion.div>
    </motion.div>
  );
}

export function ProjectHistoryPage({
  projects,
  showSampleLabels,
  onNavigate,
  onDeleteProject,
}: ProjectHistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [sortBy, setSortBy] = useState<SortOption>('updated-desc');
  const prefersReducedMotion = useReducedMotion();

  const filteredProjects = useMemo(
    () => filterAndSortProjects(projects, { searchQuery, statusFilter, sortBy }),
    [projects, searchQuery, statusFilter, sortBy]
  );

  const hasActiveFilters = searchQuery.trim().length > 0 || statusFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setSortBy('updated-desc');
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4DF] dark:border-[#1E1E1E]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6E6E68] dark:text-[#767671] mb-2">
            Archive
          </p>
          <h1 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.03em] text-[#0B0B0B] dark:text-[#F5F5F3] leading-tight">
            <TextDecode text="Project History" durationMs={460} />
          </h1>
          <p className="mt-2 text-[14.5px] text-[#52524D] dark:text-[#A1A19C]">
            Review captured client requests, brief readiness, and clarification progress.
          </p>
        </div>

        <MagneticButton
          type="button"
          onClick={() => onNavigate({ page: 'new-project' })}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[12.5px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-88 transition-opacity cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[42px]"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>New Project</span>
        </MagneticButton>
      </header>

      <section aria-label="Search and filter projects" className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#6E6E68] dark:text-[#767671] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search projects"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, category, or message..."
              className="w-full pl-10 pr-9 py-2.5 text-[13.5px] bg-white dark:bg-[#111111] border border-[#D4D4CE] dark:border-[#242424] text-[#0B0B0B] dark:text-[#F5F5F3] placeholder:text-[#767671] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6E6E68] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label
              htmlFor="sort-projects"
              className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] whitespace-nowrap"
            >
              Sort
            </label>
            <div className="relative">
              <select
                id="sort-projects"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="appearance-none pl-3 pr-9 py-2 text-[13px] bg-white dark:bg-[#111111] border border-[#D4D4CE] dark:border-[#242424] text-[#0B0B0B] dark:text-[#F5F5F3] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors cursor-pointer"
              >
                <option value="updated-desc">Recently updated</option>
                <option value="created-desc">Newest created</option>
                <option value="score-desc">Highest immunity score</option>
                <option value="score-asc">Lowest immunity score</option>
                <option value="name-asc">Project name (A–Z)</option>
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#52524D] dark:text-[#A1A19C] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Animated layoutId segmented status filter underline tabs */}
        <div
          className="flex items-center gap-1 overflow-x-auto border-b border-[#E4E4DF] dark:border-[#1E1E1E]"
          role="tablist"
          aria-label="Filter projects by status"
        >
          {STATUS_TABS.map((status) => {
            const active = statusFilter === status;
            const count =
              status === 'All'
                ? projects.length
                : projects.filter((p) => p.status === status).length;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(status)}
                className={`relative px-3.5 py-2.5 text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#0B0B0B] dark:text-[#F5F5F3] font-semibold'
                    : 'text-[#6E6E68] dark:text-[#8E8E88] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3]'
                }`}
              >
                <span>{status}</span>
                <span className="ml-1.5 font-mono text-[11px] opacity-70 tabular-nums">
                  {count}
                </span>
                {active && (
                  <motion.span
                    layoutId="history-status-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#0B0B0B] dark:bg-[#F5F5F3]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      <SpotlightCard
        className="bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] theme-surface"
      >
        <section aria-label="Project history list">
          {filteredProjects.length === 0 ? (
            <EmptyState
              icon={FolderSearch}
              title={hasActiveFilters ? 'No matching projects' : 'No projects yet'}
              description={
                hasActiveFilters
                  ? 'Try adjusting your search wording or switching the status filter to view all workspace projects.'
                  : 'Capture your first client message to begin building an evidence-backed project history.'
              }
              actionLabel={hasActiveFilters ? 'Reset filters' : 'Create new project'}
              onAction={
                hasActiveFilters ? resetFilters : () => onNavigate({ page: 'new-project' })
              }
            />
          ) : (
            <>
              {/* Mobile Swipe-to-Delete card list */}
              <div className="md:hidden">
                <AnimatePresence initial={false}>
                  {filteredProjects.map((project) => (
                    <SwipeableHistoryCard
                      key={project.id}
                      project={project}
                      showSampleLabels={showSampleLabels}
                      onOpen={() => onNavigate({ page: 'project', projectId: project.id })}
                      onDelete={() => onDeleteProject(project.id)}
                    />
                  ))}
                </AnimatePresence>
              </div>

              {/* Desktop Table with Delete Collapse */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[740px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E4DF] dark:border-[#242424] bg-[#FAFAF8] dark:bg-[#0D0D0D]">
                      <th scope="col" className="px-6 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium">
                        Project Name
                      </th>
                      <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium">
                        Category
                      </th>
                      <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium">
                        Created Date
                      </th>
                      <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium">
                        Status
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium text-right"
                      >
                        Immunity Score
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] font-medium text-right"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F]">
                    <AnimatePresence initial={false}>
                      {filteredProjects.map((project) => (
                        <motion.tr
                          key={project.id}
                          layout={!prefersReducedMotion}
                          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.97, x: -16 }
                          }
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="group hover:bg-[#F3F3EF]/80 dark:hover:bg-[#171717] transition-colors"
                        >
                          <td className="px-6 py-4">
                            <button
                              type="button"
                              onClick={() => onNavigate({ page: 'project', projectId: project.id })}
                              className="text-left cursor-pointer group/link"
                            >
                              <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3] group-hover/link:opacity-75 transition-opacity">
                                <span>{project.name}</span>
                                <ArrowUpRight
                                  className="w-3.5 h-3.5 opacity-0 group-hover/link:opacity-100 transition-opacity shrink-0"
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
                            {formatShortDate(project.createdAt)}
                          </td>
                          <td className="px-4 py-4">
                            <StatusLabel status={project.status} />
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="inline-flex justify-end">
                              <ImmunityMeter score={project.immunityScore} compact />
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => onNavigate({ page: 'project', projectId: project.id })}
                                className="nav-link-underline text-[12.5px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3] hover:opacity-75 transition-opacity cursor-pointer px-2 py-1"
                              >
                                Open
                              </button>
                              {!project.isSample ? (
                                <button
                                  type="button"
                                  onClick={() => onDeleteProject(project.id)}
                                  aria-label={`Delete project ${project.name}`}
                                  className="w-7 h-7 inline-flex items-center justify-center text-[#6E6E68] hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              ) : (
                                <span className="w-7 h-7 inline-block shrink-0" aria-hidden="true" />
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </SpotlightCard>

      <p className="text-[12.5px] text-[#6E6E68] dark:text-[#767671]">
        Showing{' '}
        <span className="font-mono font-medium text-[#0B0B0B] dark:text-[#F5F5F3] tabular-nums">
          {filteredProjects.length}
        </span>{' '}
        of{' '}
        <span className="font-mono font-medium text-[#0B0B0B] dark:text-[#F5F5F3] tabular-nums">
          {projects.length}
        </span>{' '}
        projects stored locally in this browser.
      </p>
    </div>
  );
}
