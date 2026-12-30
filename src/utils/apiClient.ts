import type {
  AuthMode,
  AuthSessionUser,
  ClientResponseSummary,
  DiagnosisResult,
  Project,
  ProjectCategory,
  QuestionnaireLinkRecord,
  QuestionItem,
} from '../types/project';

// Held strictly in JS memory (never written to localStorage or sessionStorage).
let memorySessionToken: string | null = null;

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (memorySessionToken) {
    headers.Authorization = `Bearer ${memorySessionToken}`;
  }
  return headers;
}

export function clearMemorySessionToken(): void {
  memorySessionToken = null;
}

export interface AuthResponsePayload {
  authenticated: boolean;
  mode: AuthMode | null;
  user: AuthSessionUser | null;
  token?: string;
  error?: string;
}

export async function getAuthMe(): Promise<{
  authenticated: boolean;
  mode: AuthMode | null;
  user: AuthSessionUser | null;
}> {
  const response = await fetch('/api/auth/me', {
    credentials: 'same-origin',
    headers: authHeaders(),
  });
  if (!response.ok) {
    return { authenticated: false, mode: null, user: null };
  }
  const data = (await response.json()) as AuthResponsePayload;
  return {
    authenticated: Boolean(data.authenticated && data.user),
    mode: data.mode ?? null,
    user: data.user ?? null,
  };
}


export async function registerAccount(payload: {
  name: string;
  workspaceName: string;
  email: string;
  password: string;
}): Promise<
  | { mode: 'authenticated'; user: AuthSessionUser }
  | { mode: 'verification-required'; message: string }
> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as AuthResponsePayload & {
    requiresEmailVerification?: boolean;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Could not create your account. Please try again.');
  }

  if (data.requiresEmailVerification) {
    return {
      mode: 'verification-required',
      message: data.message || 'Account created! Please verify your email before signing in.',
    };
  }

  if (!data.user) {
    throw new Error(data.error || 'Could not create your account. Please try again.');
  }

  if (typeof data.token === 'string') {
    memorySessionToken = data.token;
  }

  return { mode: 'authenticated', user: data.user };
}


export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<{ mode: AuthMode; user: AuthSessionUser }> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as AuthResponsePayload;
  if (!response.ok || !data.user) {
    throw new Error(data.error || 'Invalid email or password.');
  }
  if (typeof data.token === 'string') {
    memorySessionToken = data.token;
  }
  return { mode: 'authenticated', user: data.user };
}

export async function startDemoSession(): Promise<{ mode: AuthMode; user: AuthSessionUser }> {
  const response = await fetch('/api/auth/demo', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = (await response.json().catch(() => ({}))) as AuthResponsePayload;
  if (!response.ok || !data.user) {
    throw new Error(data.error || 'Could not start demo mode. Please try again.');
  }
  if (typeof data.token === 'string') {
    memorySessionToken = data.token;
  }
  return { mode: 'demo', user: data.user };
}

export async function updateUserProfile(payload: {
  name: string;
  workspaceName: string;
}): Promise<AuthSessionUser> {
  const response = await fetch('/api/auth/profile', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as { user?: AuthSessionUser; error?: string };
  if (!response.ok || !data.user) {
    throw new Error(data.error || 'Could not update profile.');
  }
  return data.user;
}

export async function logoutSession(): Promise<void> {
  memorySessionToken = null;
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => {
    // Ignore network error during logout; local state is already cleared.
  });
}

export async function fetchUserProjects(): Promise<Project[]> {
  const response = await fetch('/api/projects', {
    credentials: 'same-origin',
    headers: authHeaders(),
  });
  if (!response.ok) return [];
  const data = (await response.json().catch(() => ({}))) as { items?: Project[] };
  return Array.isArray(data.items) ? data.items : [];
}

export async function saveUserProject(project: Project): Promise<Project> {
  const response = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
    method: 'PUT',
    keepalive: true,
    credentials: 'same-origin',
    headers: authHeaders(),
    body: JSON.stringify(project),
  });
  const data = (await response.json().catch(() => ({}))) as { project?: Project; error?: string };
  if (!response.ok || !data.project) {
    throw new Error(data.error || 'Could not save project to your account.');
  }
  return data.project;
}

export async function deleteUserProject(projectId: string): Promise<void> {
  const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: authHeaders(),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Could not delete project.');
  }
}

export async function checkServerHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  try {
    const response = await fetch('/api/health', { credentials: 'same-origin' });
    if (!response.ok) return { ok: false, aiConfigured: false };
    return (await response.json()) as { ok: boolean; aiConfigured: boolean };
  } catch {
    return { ok: false, aiConfigured: false };
  }
}

export async function runAiDiagnosis(payload: {
  projectName: string;
  category: ProjectCategory;
  originalMessage: string;
}): Promise<{ diagnosis: DiagnosisResult; analysedAt: string; source: 'live-gemini' }> {
  const response = await fetch('/api/diagnose', {
    method: 'POST',
    credentials: 'same-origin',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    diagnosis?: DiagnosisResult;
    analysedAt?: string;
    source?: 'live-gemini';
    error?: string;
  };

  if (!response.ok || !data.diagnosis) {
    throw new Error(data.error || 'AI diagnosis failed. Please try again.');
  }

  return {
    diagnosis: data.diagnosis,
    analysedAt: data.analysedAt || new Date().toISOString(),
    source: 'live-gemini',
  };
}

export async function createQuestionnaireLink(payload: {
  projectId: string;
  projectName: string;
  category: string;
  ttlDays: number;
  questions: QuestionItem[];
  scopePreview: Array<{ id: string; title: string; category: string }>;
}): Promise<QuestionnaireLinkRecord> {
  const response = await fetch('/api/questionnaires', {
    method: 'POST',
    credentials: 'same-origin',
    headers: authHeaders(),
    body: JSON.stringify({
      projectId: payload.projectId,
      projectName: payload.projectName,
      category: payload.category,
      ttlDays: payload.ttlDays,
      questions: payload.questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        context: q.context,
        type: q.type,
        options: q.options,
      })),
      scopePreview: payload.scopePreview,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as QuestionnaireLinkRecord & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error || 'Could not create questionnaire link.');
  }

  return {
    id: data.id,
    projectId: data.projectId,
    sharePath: data.sharePath,
    createdAt: data.createdAt,
    expiresAt: data.expiresAt,
    revokedAt: null,
    response: null,
  };
}

export async function listQuestionnaireLinks(projectId: string): Promise<QuestionnaireLinkRecord[]> {
  const response = await fetch(
    `/api/questionnaires?projectId=${encodeURIComponent(projectId)}`,
    {
      credentials: 'same-origin',
      headers: authHeaders(),
    }
  );
  if (!response.ok) return [];
  const data = (await response.json()) as {
    items?: Array<{
      id: string;
      projectId: string;
      createdAt: string;
      expiresAt: string;
      revokedAt: string | null;
      response: ClientResponseSummary | null;
    }>;
  };
  return data.items ?? [];
}

export async function revokeQuestionnaireLink(id: string): Promise<void> {
  const response = await fetch(`/api/questionnaires/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: authHeaders(),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Could not revoke questionnaire link.');
  }
}

export interface PublicQuestionnairePayload {
  projectName: string;
  category: string;
  expiresAt: string;
  questions: Array<{
    id: string;
    prompt: string;
    context: string;
    type: 'choice' | 'text';
    options?: string[];
  }>;
  scopePreview: Array<{
    id: string;
    title: string;
    category: string;
  }>;
  alreadySubmitted: boolean;
}

export async function fetchPublicQuestionnaire(
  token: string
): Promise<PublicQuestionnairePayload> {
  const response = await fetch(`/api/q/${encodeURIComponent(token)}`, {
    credentials: 'same-origin',
  });
  const data = (await response.json().catch(() => ({}))) as PublicQuestionnairePayload & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error || 'This questionnaire link is unavailable.');
  }
  return data;
}

export async function submitPublicQuestionnaire(
  token: string,
  payload: {
    clientName: string;
    answers: Record<string, string>;
    scopeConfirmations: Record<string, 'agree' | 'adjust' | 'unsure'>;
  }
): Promise<{ ok: boolean; submittedAt: string }> {
  const response = await fetch(`/api/q/${encodeURIComponent(token)}/submit`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    submittedAt?: string;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error || 'Could not submit your answers.');
  }
  return { ok: true, submittedAt: data.submittedAt || new Date().toISOString() };
}
