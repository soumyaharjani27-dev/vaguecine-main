export type ProjectCategory =
  | 'Marketing Website'
  | 'E-commerce Platform'
  | 'Portfolio & Editorial'
  | 'Web Application'
  | 'Mobile App'
  | 'Brand & Design System';

export type ProjectStatus =
  | 'Intake Saved'
  | 'Pending Clarification'
  | 'In Review'
  | 'Brief Completed';

export type WorkflowStageId = 'symptoms' | 'diagnosis' | 'vaccine' | 'immunity';

export type FutureModuleSlug =
  | 'ai-diagnosis'
  | 'evidence-requirements'
  | 'editable-brief'
  | 'two-side-match'
  | 'client-questionnaire'
  | 'ripple-map'
  | 'immunity-score'
  | 'final-export';

export type RequirementLabel = 'Confirmed' | 'Unclear' | 'Missing';

export type RiskLevel = 'high' | 'medium' | 'low';

export interface VagueTerm {
  term: string;
  reason: string;
  severity: RiskLevel;
}

export interface RequirementItem {
  id: string;
  title: string;
  category: string;
  label: RequirementLabel;
  evidenceQuote: string;
  rationale: string;
}

export interface AssumptionItem {
  id: string;
  statement: string;
  riskLevel: RiskLevel;
  impactNote: string;
}

export interface QuestionItem {
  id: string;
  prompt: string;
  context: string;
  type: 'choice' | 'text';
  options?: string[];
  relatedRequirementId?: string;
}

export interface RippleNode {
  id: string;
  label: string;
  group: 'trigger' | 'design' | 'engineering' | 'timeline' | 'integration';
  severity: RiskLevel;
  detail: string;
}

export interface RippleEdge {
  from: string;
  to: string;
}

export interface ImmunityBreakdown {
  overall: number;
  specificity: number;
  technicalClarity: number;
  contentReadiness: number;
  decisionOwnership: number;
}

export interface EditableBrief {
  summary: string;
  includedScope: string[];
  exclusions: string[];
  milestones: string[];
  acceptanceCriteria: string[];
  clientAnswers?: string[];
}

export interface DiagnosisResult {
  vagueTerms: VagueTerm[];
  requirements: RequirementItem[];
  privateAssumptions: AssumptionItem[];
  questions: QuestionItem[];
  rippleNodes: RippleNode[];
  rippleEdges: RippleEdge[];
  immunity: ImmunityBreakdown;
  brief: EditableBrief;
}

export interface ClientResponseSummary {
  clientName: string;
  answers: Record<string, string>;
  scopeConfirmations: Record<string, 'agree' | 'adjust' | 'unsure'>;
  submittedAt: string;
}

export interface QuestionnaireLinkRecord {
  id: string;
  projectId: string;
  sharePath?: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  response: ClientResponseSummary | null;
}

export interface Project {
  id: string;
  name: string;
  category: ProjectCategory;
  status: ProjectStatus;
  originalMessage: string;
  createdAt: string;
  updatedAt: string;
  /** Immunity score from 0 to 100; null when intake has not yet been diagnosed. */
  immunityScore: number | null;
  /** Number of unresolved clarification questions; null when not yet analysed. */
  openQuestions: number | null;
  /** Clearly identifies seeded demonstration projects vs. user-created records. */
  isSample: boolean;
  /** Structured diagnosis payload (either sample demo data or live Gemini output). */
  diagnosis: DiagnosisResult | null;
  diagnosisSource: 'sample-data' | 'live-gemini' | null;
  analysedAt: string | null;
  appliedResponseAt?: string;
}

export interface NewProjectInput {
  name: string;
  category: ProjectCategory | '';
  originalMessage: string;
}

export interface ValidationErrors {
  name?: string;
  category?: string;
  originalMessage?: string;
}

export interface DashboardStats {
  totalProjects: number;
  briefsCompleted: number;
  pendingClarifications: number;
  averageImmunityScore: number | null;
  scoredProjectCount: number;
}

export interface WorkflowStage {
  id: WorkflowStageId;
  order: string;
  title: string;
  summary: string;
  outcome: string;
}

export interface FutureModule {
  slug: FutureModuleSlug;
  order: string;
  title: string;
  shortLabel: string;
  stage: WorkflowStageId;
  description: string;
  inputsRequired: string[];
  expectedArtifact: string;
  availabilityLabel: string;
}

export interface UserProfile {
  name: string;
  firstName: string;
  email: string;
  role: string;
  initials: string;
}

export interface TeamInfo {
  name: string;
  workspaceType: string;
  memberCount: number;
}

export interface WorkspacePreferences {
  requireCategorySelection: boolean;
  showSampleLabels: boolean;
  defaultExportFormat: 'Markdown' | 'JSON Schema';
}

export type SortOption = 'updated-desc' | 'created-desc' | 'score-desc' | 'score-asc' | 'name-asc';

export type StatusFilter = 'All' | ProjectStatus;

export type ThemeMode = 'light' | 'dark';

export type AuthMode = 'authenticated' | 'demo';

export interface AuthSessionUser {
  id: string;
  name: string;
  firstName: string;
  email: string;
  role: string;
  initials: string;
  workspaceName: string;
  workspaceType: string;
  isDemo: boolean;
}

export type AppRoute =
  | { page: 'login' }
  | { page: 'dashboard' }
  | { page: 'new-project' }
  | { page: 'history' }
  | { page: 'settings' }
  | { page: 'modules'; moduleSlug: FutureModuleSlug }
  | { page: 'project'; projectId: string; moduleSlug?: FutureModuleSlug }
  | { page: 'client-questionnaire'; token: string };
