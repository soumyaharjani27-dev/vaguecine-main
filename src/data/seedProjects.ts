import type {
  FutureModule,
  Project,
  ProjectCategory,
  TeamInfo,
  UserProfile,
  WorkflowStage,
  WorkspacePreferences,
} from '../types/project';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Marketing Website',
  'E-commerce Platform',
  'Portfolio & Editorial',
  'Web Application',
  'Mobile App',
  'Brand & Design System',
];

export const DEMO_USER: UserProfile = {
  name: 'User',
  firstName: 'User',
  email: 'demo@example.com',
  role: 'Demo Explorer',
  initials: 'U',
};

export const DEMO_TEAM: TeamInfo = {
  name: 'Demo Workspace',
  workspaceType: 'Public Sandbox',
  memberCount: 1,
};

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  requireCategorySelection: true,
  showSampleLabels: true,
  defaultExportFormat: 'Markdown',
};

export const SAMPLE_PROJECTS: Project[] = [
  {
    id: 'sample-coaching-website',
    name: 'Coaching Business Website',
    category: 'Marketing Website',
    status: 'Pending Clarification',
    originalMessage:
      'I need a modern website for my coaching business as soon as possible. It should look trustworthy, let people book discovery calls, maybe sell a small guide later, and be easy for me to update on my own without hiring someone every week.',
    createdAt: '2026-12-18T10:15:00Z',
    updatedAt: '2026-12-27T16:40:00Z',
    immunityScore: 54,
    openQuestions: 4,
    isSample: true,
    diagnosisSource: 'sample-data',
    analysedAt: '2026-12-27T16:40:00Z',
    diagnosis: {
      vagueTerms: [
        {
          term: 'modern website',
          reason: 'Subjective aesthetic descriptor with no reference sites, layout constraints, or brand tokens.',
          severity: 'medium',
        },
        {
          term: 'as soon as possible',
          reason: 'Open-ended urgency creates unspoken launch deadlines and rush expectations.',
          severity: 'high',
        },
        {
          term: 'maybe sell a small guide later',
          reason: 'Deferred e-commerce scope affects CMS architecture, payments, tax handling, and email delivery.',
          severity: 'high',
        },
        {
          term: 'easy for me to update',
          reason: 'Does not specify which sections are editable or whether a headless CMS/training session is expected.',
          severity: 'medium',
        },
      ],
      requirements: [
        {
          id: 'req-1',
          title: 'Discovery call booking integration',
          category: 'Integrations',
          label: 'Confirmed',
          evidenceQuote: 'let people book discovery calls',
          rationale: 'Clear user action stated directly, though calendar provider and time-zone rules need selection.',
        },
        {
          id: 'req-2',
          title: 'Self-service content editing workflow',
          category: 'CMS & Content',
          label: 'Unclear',
          evidenceQuote: 'be easy for me to update on my own without hiring someone every week',
          rationale: 'Editing frequency and exact editable content types (copy, testimonials, blog, pricing) are undefined.',
        },
        {
          id: 'req-3',
          title: 'Digital guide checkout & delivery',
          category: 'Payments',
          label: 'Unclear',
          evidenceQuote: 'maybe sell a small guide later',
          rationale: 'Leaving payments as "maybe later" requires confirming whether to include foundation now or exclude to Phase 2.',
        },
        {
          id: 'req-4',
          title: 'Launch deadline & milestone sign-off date',
          category: 'Timeline',
          label: 'Missing',
          evidenceQuote: 'as soon as possible',
          rationale: 'No calendar launch date, review turnaround SLA, or decision-maker sign-off cadence is specified.',
        },
        {
          id: 'req-5',
          title: 'Brand copy, portrait photography & legal pages',
          category: 'Content Assets',
          label: 'Missing',
          evidenceQuote: '',
          rationale: 'Message does not state who supplies final copy, photography, privacy policy, or client testimonials.',
        },
      ],
      privateAssumptions: [
        {
          id: 'asm-1',
          statement: 'Assume Calendly or Cal.com embed instead of custom booking backend unless budgeted separately.',
          riskLevel: 'high',
          impactNote: 'Custom scheduling adds 2–3 weeks of engineering, reminders, and calendar sync maintenance.',
        },
        {
          id: 'asm-2',
          statement: 'Digital guide checkout is out of scope for Phase 1 unless tax/VAT and Stripe account are ready.',
          riskLevel: 'high',
          impactNote: 'Prevents unpaid checkout creep mid-project.',
        },
        {
          id: 'asm-3',
          statement: 'Client supplies all final copy before design handoff; copywriting is billed separately.',
          riskLevel: 'medium',
          impactNote: 'Missing copy is the #1 blocker for marketing site launch dates.',
        },
      ],
      questions: [
        {
          id: 'q-1',
          prompt: 'Which booking tool do you currently use or prefer for discovery calls?',
          context: 'Embedding an existing tool avoids rebuilding scheduling and email reminders.',
          type: 'choice',
          options: ['Calendly', 'Cal.com', 'Acuity Scheduling', 'Not decided yet'],
          relatedRequirementId: 'req-1',
        },
        {
          id: 'q-2',
          prompt: 'Should selling the digital guide be part of Phase 1 launch or deferred to Phase 2?',
          context: 'Impacts checkout, receipts, and file delivery scope.',
          type: 'choice',
          options: ['Defer to Phase 2 (link out later)', 'Include simple Stripe checkout in Phase 1', 'Use external Gumroad / Lemon Squeezy link'],
          relatedRequirementId: 'req-3',
        },
        {
          id: 'q-3',
          prompt: 'What is your target launch date, and what event drives it?',
          context: 'Replaces "as soon as possible" with a realistic milestone schedule.',
          type: 'text',
          relatedRequirementId: 'req-4',
        },
        {
          id: 'q-4',
          prompt: 'Which areas of the site do you want to edit yourself every month?',
          context: 'Helps size the CMS editor and training walkthrough accurately.',
          type: 'text',
          relatedRequirementId: 'req-2',
        },
      ],
      rippleNodes: [
        { id: 'n1', label: 'Maybe sell guide', group: 'trigger', severity: 'high', detail: 'Deferred payment requirement changes architecture and compliance scope.' },
        { id: 'n2', label: 'Checkout & Tax Flow', group: 'integration', severity: 'high', detail: 'Requires Stripe onboarding, invoices, and regional VAT handling.' },
        { id: 'n3', label: 'CMS Data Model', group: 'engineering', severity: 'medium', detail: 'Product collections and gated download URLs must be modeled.' },
        { id: 'n4', label: 'Visual Design System', group: 'design', severity: 'low', detail: 'Additional sales page, cart drawer, and receipt templates.' },
        { id: 'n5', label: 'As soon as possible', group: 'trigger', severity: 'high', detail: 'Undefined urgency compresses design feedback windows.' },
        { id: 'n6', label: 'Launch Schedule', group: 'timeline', severity: 'high', detail: 'Unclear deadline risks +2–4 weeks of unbudgeted rush work.' },
        { id: 'n7', label: 'Self-service CMS', group: 'engineering', severity: 'medium', detail: 'Requires structured schemas, preview mode, and handoff training.' },
      ],
      rippleEdges: [
        { from: 'n1', to: 'n2' },
        { from: 'n1', to: 'n3' },
        { from: 'n1', to: 'n4' },
        { from: 'n2', to: 'n6' },
        { from: 'n3', to: 'n7' },
        { from: 'n5', to: 'n6' },
        { from: 'n4', to: 'n6' },
      ],
      immunity: {
        overall: 54,
        specificity: 46,
        technicalClarity: 58,
        contentReadiness: 35,
        decisionOwnership: 77,
      },
      brief: {
        summary:
          'Responsive marketing website for an independent coaching practice focused on credibility, clear program overview, discovery call booking, and self-service content updates.',
        includedScope: [
          'Core pages: Home, About, Programs / Offer, Testimonials, Contact',
          'Discovery call booking embed connected to client calendar provider',
          'Editable CMS collections for copy blocks, FAQs, and testimonials',
          'Responsive mobile/tablet/desktop polish with basic SEO metadata',
        ],
        exclusions: [
          'Custom-built calendar scheduling backend',
          'Full digital product checkout, tax engine, and automated email sequences (Phase 2)',
          'Copywriting, portrait photography, and legal policy drafting',
        ],
        milestones: [
          'Week 1: Questionnaire sign-off, sitemap, and visual direction approval',
          'Week 2: Responsive UI design and CMS schema setup',
          'Week 3: Engineering build, booking embed, and QA testing',
          'Week 4: Content loading, editor walkthrough, and launch',
        ],
        acceptanceCriteria: [
          'Visitor can book a discovery call from mobile and desktop without leaving the site flow',
          'Client can update headline copy and testimonials independently in under 5 minutes',
          'All pages load cleanly across modern browsers with zero broken links or console errors',
        ],
      },
    },
  },
  {
    id: 'sample-ecommerce-store',
    name: 'E-commerce Store',
    category: 'E-commerce Platform',
    status: 'In Review',
    originalMessage:
      'We are moving our boutique homeware catalog online. Around 140 SKUs with seasonal drops, shipping rules across two regions, wholesale discount codes for interior designers, and a clean checkout that works seamlessly on mobile phones.',
    createdAt: '2026-12-11T09:00:00Z',
    updatedAt: '2026-12-26T14:20:00Z',
    immunityScore: 72,
    openQuestions: 2,
    isSample: true,
    diagnosisSource: 'sample-data',
    analysedAt: '2026-12-26T14:20:00Z',
    diagnosis: {
      vagueTerms: [
        {
          term: 'Around 140 SKUs',
          reason: 'Variant matrices (size, glaze, fabric) can multiply product management effort significantly.',
          severity: 'medium',
        },
        {
          term: 'clean checkout that works seamlessly',
          reason: 'Needs confirmation on guest checkout, express wallets (Apple Pay / Shop Pay), and tax calculation.',
          severity: 'medium',
        },
      ],
      requirements: [
        {
          id: 'ec-1',
          title: 'Multi-region shipping rule matrix',
          category: 'Logistics',
          label: 'Confirmed',
          evidenceQuote: 'shipping rules across two regions',
          rationale: 'Two distinct regions identified; exact carrier rates, weight bands, and free-shipping thresholds remain pending.',
        },
        {
          id: 'ec-2',
          title: 'Wholesale discount code workflow',
          category: 'Pricing',
          label: 'Unclear',
          evidenceQuote: 'wholesale discount codes for interior designers',
          rationale: 'Unclear whether simple promo codes suffice or if gated trade accounts with tax-exempt validation are required.',
        },
        {
          id: 'ec-3',
          title: 'Catalog import format & photography readiness',
          category: 'Content Assets',
          label: 'Missing',
          evidenceQuote: 'Around 140 SKUs with seasonal drops',
          rationale: 'No mention of existing CSV/ERP export or whether studio photos already exist for all SKUs.',
        },
      ],
      privateAssumptions: [
        {
          id: 'ec-a1',
          statement: 'Trade accounts use promo-code pricing initially; custom B2B login portals are scoped separately.',
          riskLevel: 'high',
          impactNote: 'Full B2B portal doubles auth, invoice, and approval workflow effort.',
        },
      ],
      questions: [
        {
          id: 'ec-q1',
          prompt: 'Do interior designers only need shareable discount codes, or dedicated trade login accounts?',
          context: 'Determines auth complexity and order approval workflow.',
          type: 'choice',
          options: ['Simple discount codes', 'Dedicated trade login accounts', 'Manual quote invoices'],
          relatedRequirementId: 'ec-2',
        },
        {
          id: 'ec-q2',
          prompt: 'What format is your current 140-SKU catalog stored in?',
          context: 'Determines automated migration vs. manual entry cost.',
          type: 'text',
          relatedRequirementId: 'ec-3',
        },
      ],
      rippleNodes: [
        { id: 'en1', label: 'Wholesale codes', group: 'trigger', severity: 'medium', detail: 'Clarifies promo codes vs full B2B portal.' },
        { id: 'en2', label: 'Auth & Account Roles', group: 'engineering', severity: 'high', detail: 'Trade accounts require approval queues and tax IDs.' },
        { id: 'en3', label: 'Two-region shipping', group: 'integration', severity: 'medium', detail: 'Carrier zone rules, duties, and weight tiers.' },
        { id: 'en4', label: 'Mobile checkout UX', group: 'design', severity: 'low', detail: 'Express pay wallets and compact order summary.' },
        { id: 'en5', label: 'Catalog migration', group: 'timeline', severity: 'medium', detail: 'CSV cleanup and SKU variant mapping.' },
      ],
      rippleEdges: [
        { from: 'en1', to: 'en2' },
        { from: 'en2', to: 'en5' },
        { from: 'en3', to: 'en4' },
        { from: 'en4', to: 'en5' },
      ],
      immunity: {
        overall: 72,
        specificity: 74,
        technicalClarity: 68,
        contentReadiness: 61,
        decisionOwnership: 85,
      },
      brief: {
        summary:
          'Online boutique homeware storefront supporting ~140 SKUs, seasonal collection drops, two-region shipping rules, interior designer pricing, and mobile-first checkout.',
        includedScope: [
          'Product catalog templates with seasonal drop collections',
          'Two-region shipping rule configuration',
          'Wholesale discount code setup',
          'Mobile-optimized checkout with express wallets',
        ],
        exclusions: [
          'ERP / warehouse inventory automation',
          'Dedicated B2B trade approval portal (unless confirmed)',
          'Studio product photography',
        ],
        milestones: [
          'Week 1: SKU CSV audit and trade pricing decision',
          'Week 2–3: Storefront design & shipping matrix configuration',
          'Week 4–5: Catalog import, checkout QA, and soft launch',
        ],
        acceptanceCriteria: [
          'Accurate shipping rates calculate for both configured regions',
          'Wholesale codes apply discounts without breaking taxes or totals',
          'Mobile checkout completes end-to-end under 60 seconds',
        ],
      },
    },
  },
  {
    id: 'sample-portfolio-website',
    name: 'Portfolio Website',
    category: 'Portfolio & Editorial',
    status: 'Brief Completed',
    originalMessage:
      'A calm, editorial architecture portfolio displaying 12 selected residential projects with high-resolution floorplans, material notes, press archive, and a direct inquiry form routed to our studio coordinator. Launch window is mid-February.',
    createdAt: '2026-12-02T11:30:00Z',
    updatedAt: '2026-12-23T18:05:00Z',
    immunityScore: 91,
    openQuestions: 0,
    isSample: true,
    diagnosisSource: 'sample-data',
    analysedAt: '2026-12-23T18:05:00Z',
    diagnosis: {
      vagueTerms: [
        {
          term: 'calm, editorial',
          reason: 'Well-aligned with architecture aesthetic, validated against studio moodboard.',
          severity: 'low',
        },
      ],
      requirements: [
        {
          id: 'pf-1',
          title: '12 residential project case studies',
          category: 'Editorial CMS',
          label: 'Confirmed',
          evidenceQuote: 'displaying 12 selected residential projects with high-resolution floorplans, material notes',
          rationale: 'Exact project count and structured metadata fields clearly defined.',
        },
        {
          id: 'pf-2',
          title: 'Press archive & inquiry routing',
          category: 'Workflow',
          label: 'Confirmed',
          evidenceQuote: 'press archive, and a direct inquiry form routed to our studio coordinator',
          rationale: 'Recipient role and content section explicitly specified.',
        },
        {
          id: 'pf-3',
          title: 'Mid-February target launch window',
          category: 'Timeline',
          label: 'Confirmed',
          evidenceQuote: 'Launch window is mid-February',
          rationale: 'Concrete delivery window agreed for milestone planning.',
        },
      ],
      privateAssumptions: [
        {
          id: 'pf-a1',
          statement: 'Floorplan zooms use optimized progressive image tiles rather than interactive CAD viewers.',
          riskLevel: 'low',
          impactNote: 'Keeps page weight fast and matches agreed budget.',
        },
      ],
      questions: [
        {
          id: 'pf-q1',
          prompt: 'Confirm final studio coordinator email address for form notifications.',
          context: 'Needed only before final deployment DNS switch.',
          type: 'text',
        },
      ],
      rippleNodes: [
        { id: 'pn1', label: '12 Case Studies', group: 'trigger', severity: 'low', detail: 'Fixed count locks gallery layout and image budget.' },
        { id: 'pn2', label: 'Editorial Grid', group: 'design', severity: 'low', detail: 'Typography-led project monographs and floorplan sheets.' },
        { id: 'pn3', label: 'Image Optimization', group: 'engineering', severity: 'low', detail: 'WebP/AVIF lazy loading preserves crisp architectural detail.' },
        { id: 'pn4', label: 'Mid-Feb Launch', group: 'timeline', severity: 'low', detail: 'On schedule with clear freeze dates.' },
      ],
      rippleEdges: [
        { from: 'pn1', to: 'pn2' },
        { from: 'pn2', to: 'pn3' },
        { from: 'pn3', to: 'pn4' },
      ],
      immunity: {
        overall: 91,
        specificity: 93,
        technicalClarity: 88,
        contentReadiness: 90,
        decisionOwnership: 93,
      },
      brief: {
        summary:
          'Editorial residential architecture portfolio showcasing 12 curated monographs, floorplans, material palettes, press archive, and studio inquiry routing.',
        includedScope: [
          '12 structured residential case studies with floorplans and material notes',
          'Press archive index with external publication links',
          'Studio inquiry form routed to coordinator inbox',
          'Responsive typography and progressive high-res image delivery',
        ],
        exclusions: [
          'Interactive 3D / CAD floorplan viewer',
          'Multi-language localization (Phase 2)',
        ],
        milestones: [
          'Milestone 1: Editorial grid and type specimens approved',
          'Milestone 2: CMS populated with all 12 residential projects',
          'Milestone 3: Performance audit and mid-February launch',
        ],
        acceptanceCriteria: [
          'All 12 projects render crisp floorplans on desktop and mobile',
          'Inquiry submissions deliver reliably with spam protection',
        ],
      },
    },
  },
];

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    id: 'symptoms',
    order: '01',
    title: 'Symptoms',
    summary: 'Identify vague language.',
    outcome: 'Highlights subjective phrasing directly inside the verbatim client request with clear risk rationale.',
  },
  {
    id: 'diagnosis',
    order: '02',
    title: 'Diagnosis',
    summary: 'Find missing requirements.',
    outcome: 'Classifies every deliverable as Confirmed, Unclear, or Missing with verbatim evidence quotes.',
  },
  {
    id: 'vaccine',
    order: '03',
    title: 'Vaccine',
    summary: 'Generate a clear brief.',
    outcome: 'Builds an editable specification separating included scope, exclusions, milestones, and builder assumptions.',
  },
  {
    id: 'immunity',
    order: '04',
    title: 'Immunity',
    summary: 'Resolve outstanding questions.',
    outcome: 'Shares expiring, revocable client questionnaires to align both sides before quoting.',
  },
];

export const FUTURE_MODULES: FutureModule[] = [
  {
    slug: 'ai-diagnosis',
    order: '01',
    title: 'AI Diagnosis',
    shortLabel: 'AI Diagnosis',
    stage: 'diagnosis',
    description:
      'Runs server-side Gemini analysis on raw client messages to flag vague phrases, uncover risks, and prepare structured outputs.',
    inputsRequired: ['Original client message', 'Project name', 'Project category'],
    expectedArtifact: 'Annotated message with animated vague-phrase highlights and structured risk analysis.',
    availabilityLabel: 'Live module',
  },
  {
    slug: 'evidence-requirements',
    order: '02',
    title: 'Evidence-backed requirements',
    shortLabel: 'Evidence Ledger',
    stage: 'diagnosis',
    description:
      'Tags every requirement as Confirmed, Unclear, or Missing and anchors each decision to verbatim quotes from the client request.',
    inputsRequired: ['Diagnosis output', 'Verbatim client message'],
    expectedArtifact: 'Filterable requirement matrix with provenance quotes and builder-only private assumptions.',
    availabilityLabel: 'Live module',
  },
  {
    slug: 'editable-brief',
    order: '03',
    title: 'Editable Project Brief',
    shortLabel: 'Project Brief',
    stage: 'vaccine',
    description:
      'Refines scope summary, included deliverables, exclusions, milestones, and acceptance criteria into a living specification.',
    inputsRequired: ['Confirmed requirements', 'Out-of-scope boundaries'],
    expectedArtifact: 'Editable specification synced locally and ready for client export.',
    availabilityLabel: 'Live module',
  },
  {
    slug: 'two-side-match',
    order: '04',
    title: 'Two-Side Match',
    shortLabel: 'Two-Side Match',
    stage: 'immunity',
    description:
      'Compares the studio scope draft against real client questionnaire responses to surface disagreements before work begins.',
    inputsRequired: ['Studio scope items', 'Submitted client questionnaire responses'],
    expectedArtifact: 'Side-by-side agreement comparison with live status indicators.',
    availabilityLabel: 'Live module',
  },
  {
    slug: 'client-questionnaire',
    order: '05',
    title: 'Client Questionnaire',
    shortLabel: 'Questionnaire',
    stage: 'immunity',
    description:
      'Generates secure, random, expiring, and revocable client links that never expose private builder assumptions.',
    inputsRequired: ['Unresolved diagnosis questions', 'Expiry duration'],
    expectedArtifact: 'Protected share link with live submission tracking and instant revocation.',
    availabilityLabel: 'Live module',
  },
  {
    slug: 'ripple-map',
    order: '06',
    title: 'Ripple Map',
    shortLabel: 'Ripple Map',
    stage: 'diagnosis',
    description:
      'Lazy-loaded interactive graph mapping how vague requests cascade across design, engineering, integrations, and timeline.',
    inputsRequired: ['Ripple nodes', 'Dependency edges'],
    expectedArtifact: 'Animated dependency map with click-to-propagate ripple rings.',
    availabilityLabel: 'Live module',
  },
  {
    slug: 'immunity-score',
    order: '07',
    title: 'Immunity Score',
    shortLabel: 'Immunity Score',
    stage: 'immunity',
    description:
      'Visualizes brief readiness with an animated circular progress gauge across four transparent dimensions.',
    inputsRequired: ['Specificity', 'Technical clarity', 'Content readiness', 'Decision ownership'],
    expectedArtifact: '0–100 readiness breakdown showing exact gaps lowering agreement confidence.',
    availabilityLabel: 'Live module',
  },
  {
    slug: 'final-export',
    order: '08',
    title: 'Final Brief Export',
    shortLabel: 'Brief Export',
    stage: 'vaccine',
    description:
      'Packages the finalized brief, exclusions, requirements, and acceptance criteria into Markdown or structured JSON.',
    inputsRequired: ['Approved editable brief', 'Preferred export format'],
    expectedArtifact: 'Instant client-ready file download (.md or .json) and copy-to-clipboard.',
    availabilityLabel: 'Live module',
  },
];

export const CLIENT_MESSAGE_EXAMPLES: Array<{
  label: string;
  name: string;
  category: ProjectCategory;
  message: string;
}> = [
  {
    label: 'Coaching site inquiry',
    name: 'Executive Coaching Site',
    category: 'Marketing Website',
    message:
      'I need a modern website for my coaching business as soon as possible. It should explain my programs, let clients book sessions, and feel warm and high-end.',
  },
  {
    label: 'SaaS redesign note',
    name: 'Team Analytics Redesign',
    category: 'Web Application',
    message:
      'Our dashboard feels dated and customers complain it is confusing. We want a sleek redesign with better reports, role permissions, and mobile support next quarter.',
  },
];
