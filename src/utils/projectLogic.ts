import type {
  AppRoute,
  DashboardStats,
  EditableBrief,
  FutureModuleSlug,
  NewProjectInput,
  Project,
  ProjectCategory,
  SortOption,
  StatusFilter,
  ValidationErrors,
  ClientResponseSummary,
} from '../types/project';

const MODULE_SLUGS: FutureModuleSlug[] = [
  'ai-diagnosis',
  'evidence-requirements',
  'editable-brief',
  'two-side-match',
  'client-questionnaire',
  'ripple-map',
  'immunity-score',
  'final-export',
];

export function isFutureModuleSlug(value: string | undefined): value is FutureModuleSlug {
  return Boolean(value && MODULE_SLUGS.includes(value as FutureModuleSlug));
}

export function calculateDashboardStats(projects: Project[]): DashboardStats {
  const totalProjects = projects.length;
  const briefsCompleted = projects.filter((p) => p.status === 'Brief Completed').length;
  const pendingClarifications = projects.reduce((sum, project) => {
    if (project.openQuestions !== null) {
      return sum + project.openQuestions;
    }
    return project.status === 'Pending Clarification' || project.status === 'Intake Saved'
      ? sum + 1
      : sum;
  }, 0);

  const scoredProjects = projects.filter(
    (p): p is Project & { immunityScore: number } => typeof p.immunityScore === 'number'
  );

  const averageImmunityScore =
    scoredProjects.length > 0
      ? Math.round(
          scoredProjects.reduce((sum, project) => sum + project.immunityScore, 0) /
            scoredProjects.length
        )
      : null;

  return {
    totalProjects,
    briefsCompleted,
    pendingClarifications,
    averageImmunityScore,
    scoredProjectCount: scoredProjects.length,
  };
}

export function validateNewProjectInput(input: NewProjectInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const trimmedName = input.name.trim();
  const trimmedMessage = input.originalMessage.trim();

  if (!trimmedName) {
    errors.name = 'Enter a project name so you can identify this brief later.';
  } else if (trimmedName.length < 3) {
    errors.name = 'Project name should be at least 3 characters.';
  } else if (trimmedName.length > 80) {
    errors.name = 'Keep the project name under 80 characters.';
  }

  if (!input.category) {
    errors.category = 'Choose the category that best matches this request.';
  }

  if (!trimmedMessage) {
    errors.originalMessage = 'Paste or write the original client message to begin intake.';
  } else if (trimmedMessage.length < 20) {
    errors.originalMessage =
      'Include at least 20 characters of the client request so there is enough context to review.';
  }

  return errors;
}

export function hasValidationErrors(errors: ValidationErrors): boolean {
  return Boolean(errors.name || errors.category || errors.originalMessage);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function createProjectRecord(
  input: NewProjectInput,
  existingIds: string[],
  nowIso: string = new Date().toISOString()
): Project {
  const baseSlug =
    input.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'project';

  let id = baseSlug;
  let counter = 2;
  const idSet = new Set(existingIds);
  while (idSet.has(id)) {
    id = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return {
    id,
    name: input.name.trim(),
    category: input.category as ProjectCategory,
    status: 'Intake Saved',
    originalMessage: input.originalMessage.trim(),
    createdAt: nowIso,
    updatedAt: nowIso,
    immunityScore: null,
    openQuestions: null,
    isSample: false,
    diagnosis: null,
    diagnosisSource: null,
    analysedAt: null,
  };
}

export interface FilterSortOptions {
  searchQuery: string;
  statusFilter: StatusFilter;
  sortBy: SortOption;
}

export function filterAndSortProjects(
  projects: Project[],
  options: FilterSortOptions
): Project[] {
  const query = options.searchQuery.trim().toLowerCase();

  const filtered = projects.filter((project) => {
    const matchesStatus =
      options.statusFilter === 'All' || project.status === options.statusFilter;

    if (!matchesStatus) return false;
    if (!query) return true;

    return (
      project.name.toLowerCase().includes(query) ||
      project.category.toLowerCase().includes(query) ||
      project.status.toLowerCase().includes(query) ||
      project.originalMessage.toLowerCase().includes(query)
    );
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (options.sortBy) {
      case 'created-desc':
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      case 'score-desc':
        return (b.immunityScore ?? -1) - (a.immunityScore ?? -1);
      case 'score-asc':
        return (a.immunityScore ?? 101) - (b.immunityScore ?? 101);
      case 'name-asc':
        return a.name.localeCompare(b.name);
      case 'updated-desc':
      default:
        return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    }
  });

  return sorted;
}

export type ImmunityBand = 'strong' | 'moderate' | 'low' | 'pending';

export interface ImmunityDescriptor {
  band: ImmunityBand;
  label: string;
  strokeVar: string;
  textClass: string;
  barClass: string;
}

export function getImmunityDescriptor(score: number | null): ImmunityDescriptor {
  if (score === null) {
    return {
      band: 'pending',
      label: 'Awaiting diagnosis',
      strokeVar: 'var(--border-strong)',
      textClass: 'text-[#6E6E68] dark:text-[#767671]',
      barClass: 'bg-[#C9C9C2] dark:bg-[#363636]',
    };
  }
  if (score >= 80) {
    return {
      band: 'strong',
      label: 'Strong clarity',
      strokeVar: 'var(--status-confirmed)',
      textClass: 'text-[#15803D] dark:text-[#4ADE80]',
      barClass: 'bg-[#15803D] dark:bg-[#4ADE80]',
    };
  }
  if (score >= 60) {
    return {
      band: 'moderate',
      label: 'Moderate gaps',
      strokeVar: 'var(--status-unclear)',
      textClass: 'text-[#A16207] dark:text-[#FBBF24]',
      barClass: 'bg-[#A16207] dark:bg-[#FBBF24]',
    };
  }
  return {
    band: 'low',
    label: 'High ambiguity',
    strokeVar: 'var(--status-missing)',
    textClass: 'text-[#B91C1C] dark:text-[#F87171]',
    barClass: 'bg-[#B91C1C] dark:bg-[#F87171]',
  };
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatBriefAsMarkdown(project: Project, brief: EditableBrief): string {
  const lines: string[] = [
    `# ${project.name}`,
    '',
    `**Category:** ${project.category}  `,
    `**Status:** ${project.status}  `,
    `**Immunity Score:** ${project.immunityScore !== null ? `${project.immunityScore} / 100` : 'Pending diagnosis'}`,
    '',
    '## Summary',
    brief.summary,
    '',
    ...(brief.clientAnswers?.length
      ? ['## Client Answers', ...brief.clientAnswers.map((item) => `- ${item}`), '']
      : []),
    '## Included Scope',
    ...brief.includedScope.map((item) => `- ${item}`),
    '',
    '## Explicit Exclusions',
    ...brief.exclusions.map((item) => `- ${item}`),
    '',
    '## Milestones',
    ...brief.milestones.map((item) => `- ${item}`),
    '',
    '## Acceptance Criteria',
    ...brief.acceptanceCriteria.map((item) => `- ${item}`),
    '',
    '---',
    'Generated with Vaguecine (builder private assumptions omitted).',
  ];
  return lines.join('\n');
}

export function parseRoute(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (cleaned === '/login' || cleaned === '/auth' || cleaned === '/signin') {
    return { page: 'login' };
  }
  if (cleaned === '/' || cleaned === '/dashboard') {
    return { page: 'dashboard' };
  }
  if (cleaned === '/projects/new' || cleaned === '/new-project') {
    return { page: 'new-project' };
  }
  if (cleaned === '/projects' || cleaned === '/history') {
    return { page: 'history' };
  }
  if (cleaned === '/settings') {
    return { page: 'settings' };
  }
  if (cleaned.startsWith('/q/')) {
    const token = cleaned.slice('/q/'.length).split('/')[0] ?? '';
    if (token) {
      return { page: 'client-questionnaire', token };
    }
  }
  if (cleaned.startsWith('/modules/')) {
    const slug = cleaned.slice('/modules/'.length);
    if (isFutureModuleSlug(slug)) {
      return { page: 'modules', moduleSlug: slug };
    }
    return { page: 'modules', moduleSlug: 'ai-diagnosis' };
  }
  if (cleaned.startsWith('/projects/')) {
    const segments = cleaned.slice('/projects/'.length).split('/').filter(Boolean);
    const projectId = decodeURIComponent(segments[0] ?? '');
    if (projectId) {
      const maybeSlug = segments[1];
      return {
        page: 'project',
        projectId,
        moduleSlug: isFutureModuleSlug(maybeSlug) ? maybeSlug : undefined,
      };
    }
  }
  return { page: 'dashboard' };
}

export function buildRoute(route: AppRoute): string {
  switch (route.page) {
    case 'login':
      return '/login';
    case 'dashboard':
      return '/';
    case 'new-project':
      return '/projects/new';
    case 'history':
      return '/projects';
    case 'settings':
      return '/settings';
    case 'client-questionnaire':
      return `/q/${encodeURIComponent(route.token)}`;
    case 'modules':
      return `/modules/${route.moduleSlug}`;
    case 'project':
      return route.moduleSlug
        ? `/projects/${encodeURIComponent(route.projectId)}/${route.moduleSlug}`
        : `/projects/${encodeURIComponent(route.projectId)}`;
  }
}

/** Folds a client's submitted answers into the project: brief, labels, open questions, status. */
export function applyClientResponse(project: Project, response: ClientResponseSummary): Project {
  const diagnosis = project.diagnosis;
  if (!diagnosis) return project;

  const answered = diagnosis.questions.filter((q) => response.answers[q.id]?.trim());
  const requirements = diagnosis.requirements.map((r) => {
    const decision = response.scopeConfirmations[r.id];
    if (!decision) return r;
    return { ...r, label: decision === 'agree' ? ('Confirmed' as const) : ('Unclear' as const) };
  });
  const openQuestions = diagnosis.questions.length - answered.length;
  const settled = openQuestions === 0 && requirements.every((r) => r.label === 'Confirmed');

  return {
    ...project,
    openQuestions,
    status: settled ? 'Brief Completed' : openQuestions > 0 ? 'Pending Clarification' : 'In Review',
    updatedAt: new Date().toISOString(),
    appliedResponseAt: response.submittedAt,
    diagnosis: {
      ...diagnosis,
      requirements,
      brief: {
        ...diagnosis.brief,
        clientAnswers: answered.map((q) => `${q.prompt} ${response.answers[q.id].trim()}`),
      },
    },
  };
}
