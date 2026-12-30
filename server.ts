import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_VERCEL = process.env.VERCEL === '1';
// Where the email verification link sends the user back to.
const APP_URL =
  process.env.APP_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`);
const SUPABASE_URL = process.env.SUPABASE_URL?.trim();
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY?.trim();

if (!SUPABASE_ANON_KEY) {
  throw new Error('Missing SUPABASE_ANON_KEY environment variable');
}

const supabaseAuth = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
const IS_PRODUCTION =
  IS_VERCEL || process.env.NODE_ENV === 'production' || process.argv.includes('--production');
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '.data', 'store.json');

function persistedSecret(): string {
  // Vercel's filesystem is read-only and not shared between instances.
  if (IS_VERCEL) {
    throw new Error('Set SESSION_SECRET (at least 16 characters) in the Vercel environment variables');
  }
  const file = path.join(path.dirname(DATA_FILE), 'session-secret');
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  return fs.readFileSync(file, 'utf8');
}

// Generated-secret fallback avoids hardcoded secrets while keeping sessions valid per boot.
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : persistedSecret();

const SESSION_COOKIE_NAME = 'vaguecine_sid';
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ---------------------------------------------------------------------------
// Zod Schemas — Strict Validation for Incoming & AI Payloads
// ---------------------------------------------------------------------------

const DiagnoseRequestSchema = z.object({
  projectName: z.string().trim().min(3).max(80),
  category: z.enum([
    'Marketing Website',
    'E-commerce Platform',
    'Portfolio & Editorial',
    'Web Application',
    'Mobile App',
    'Brand & Design System',
  ]),
  originalMessage: z.string().trim().min(20).max(6000),
});

const VagueTermSchema = z.object({
  term: z.string().min(1).max(200),
  reason: z.string().min(1).max(600),
  severity: z.enum(['high', 'medium', 'low']),
});

const RequirementItemSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(1).max(220),
  category: z.string().min(1).max(100),
  label: z.enum(['Confirmed', 'Unclear', 'Missing']),
  evidenceQuote: z.string().max(600),
  rationale: z.string().min(1).max(800),
});

const AssumptionItemSchema = z.object({
  id: z.string().min(1).max(80),
  statement: z.string().min(1).max(500),
  riskLevel: z.enum(['high', 'medium', 'low']),
  impactNote: z.string().min(1).max(500),
});

const QuestionItemSchema = z.object({
  id: z.string().min(1).max(80),
  prompt: z.string().min(1).max(450),
  context: z.string().max(400),
  type: z.enum(['choice', 'text']),
  options: z.array(z.string().min(1).max(180)).max(8).optional(),
  relatedRequirementId: z.string().max(80).optional(),
});

const RippleNodeSchema = z.object({
  id: z.string().min(1).max(60),
  label: z.string().min(1).max(120),
  group: z.enum(['trigger', 'design', 'engineering', 'timeline', 'integration']),
  severity: z.enum(['high', 'medium', 'low']),
  detail: z.string().min(1).max(400),
});

const RippleEdgeSchema = z.object({
  from: z.string().min(1).max(60),
  to: z.string().min(1).max(60),
});

const ImmunityBreakdownSchema = z.object({
  overall: z.number().finite().transform((v) => Math.max(0, Math.min(100, Math.round(v)))),
  specificity: z.number().finite().transform((v) => Math.max(0, Math.min(100, Math.round(v)))),
  technicalClarity: z.number().finite().transform((v) => Math.max(0, Math.min(100, Math.round(v)))),
  contentReadiness: z.number().finite().transform((v) => Math.max(0, Math.min(100, Math.round(v)))),
  decisionOwnership: z.number().finite().transform((v) => Math.max(0, Math.min(100, Math.round(v)))),
});

const EditableBriefSchema = z.object({
  summary: z.string().min(1).max(2000),
  includedScope: z.array(z.string().min(1).max(400)).max(24),
  exclusions: z.array(z.string().min(1).max(400)).max(20),
  milestones: z.array(z.string().min(1).max(300)).max(12),
  acceptanceCriteria: z.array(z.string().min(1).max(360)).max(20),
  clientAnswers: z.array(z.string().max(2100)).max(16).optional(),
});

const DiagnosisResultSchema = z.object({
  vagueTerms: z.array(VagueTermSchema).max(24),
  requirements: z.array(RequirementItemSchema).min(1).max(28),
  privateAssumptions: z.array(AssumptionItemSchema).max(18),
  questions: z.array(QuestionItemSchema).max(16),
  rippleNodes: z.array(RippleNodeSchema).max(18),
  rippleEdges: z.array(RippleEdgeSchema).max(32),
  immunity: ImmunityBreakdownSchema,
  brief: EditableBriefSchema,
});

const CreateQuestionnaireSchema = z.object({
  projectId: z.string().trim().min(1).max(80),
  projectName: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  ttlDays: z.number().int().min(1).max(30).default(7),
  questions: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        prompt: z.string().min(1).max(450),
        context: z.string().max(400),
        type: z.enum(['choice', 'text']),
        options: z.array(z.string().min(1).max(180)).max(8).optional(),
      })
    )
    .min(1)
    .max(16),
  scopePreview: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        title: z.string().min(1).max(220),
        category: z.string().min(1).max(100),
      })
    )
    .max(28)
    .default([]),
});

const SubmitQuestionnaireResponseSchema = z.object({
  clientName: z.string().trim().min(1).max(100),
  answers: z.record(z.string().min(1).max(80), z.string().trim().max(1500)),
  scopeConfirmations: z
    .record(z.string().min(1).max(80), z.enum(['agree', 'adjust', 'unsure']))
    .default({}),
});

const TokenParamSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{24,64}$/);

const RegisterSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(80),
  workspaceName: z.string().trim().min(2, 'Enter a workspace name.').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(120),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128),
});

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(120),
  password: z.string().min(1, 'Enter your password.').max(128),
});

const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  workspaceName: z.string().trim().min(2).max(80),
});

const StoredProjectSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  category: z.enum([
    'Marketing Website',
    'E-commerce Platform',
    'Portfolio & Editorial',
    'Web Application',
    'Mobile App',
    'Brand & Design System',
  ]),
  status: z.enum([
    'Intake Saved',
    'Pending Clarification',
    'In Review',
    'Brief Completed',
  ]),
  originalMessage: z.string().max(10000),
  createdAt: z.string().max(64),
  updatedAt: z.string().max(64),
  immunityScore: z.number().int().min(0).max(100).nullable(),
  openQuestions: z.number().int().min(0).max(100).nullable(),
  isSample: z.boolean(),
  diagnosis: DiagnosisResultSchema.nullable(),
  diagnosisSource: z.enum(['sample-data', 'live-gemini']).nullable(),
  analysedAt: z.string().max(64).nullable(),
  appliedResponseAt: z.string().max(64).optional(),
});

// ---------------------------------------------------------------------------
// Secure Password Hashing (scrypt + random salt + timing-safe compare)
// ---------------------------------------------------------------------------

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

// ---------------------------------------------------------------------------
// Secure Token & Session Helpers (HMAC-SHA256 + Timing-Safe Comparison)
// ---------------------------------------------------------------------------

type SessionMode = 'authenticated' | 'demo';

interface VerifiedSession {
  ownerId: string;
  mode: SessionMode;
}

const DEMO_IDENTITY = {
  id: 'demo-user',
  name: 'User',
  firstName: 'User',
  email: 'demo@example.com',
  role: 'Demo Explorer',
  initials: 'U',
  workspaceName: 'Demo Workspace',
  workspaceType: 'Public Sandbox',
  isDemo: true,
} as const;

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

function computeFirstName(name: string): string {
  const first = name.trim().split(/\s+/)[0];
  return first || 'User';
}

function signSessionToken(ownerId: string, mode: SessionMode, issuedAt: number): string {
  const payload = `${mode}.${ownerId}.${issuedAt}`;
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySessionToken(token: string | undefined): VerifiedSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [modeStr, ownerId, issuedAtStr, providedSig] = parts;
  if ((modeStr !== 'authenticated' && modeStr !== 'demo') || !ownerId || !issuedAtStr || !providedSig) {
    return null;
  }
  const issuedAt = Number(issuedAtStr);
  if (!Number.isFinite(issuedAt) || Date.now() - issuedAt > SESSION_MAX_AGE_MS) {
    return null;
  }
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${modeStr}.${ownerId}.${issuedAtStr}`)
    .digest('base64url');

  const bufA = Buffer.from(providedSig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length) return null;
  if (!crypto.timingSafeEqual(bufA, bufB)) return null;
  return { ownerId, mode: modeStr };
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(value);
    }
  }
  return cookies;
}

function getVerifiedSession(req: Request): VerifiedSession | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = verifySessionToken(authHeader.slice('Bearer '.length).trim());
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

function setSessionCookie(res: Response, signedToken: string): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(signedToken)}; Path=/; Max-Age=${Math.floor(
      SESSION_MAX_AGE_MS / 1000
    )}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

// ---------------------------------------------------------------------------
// Sliding-Window Rate Limiter
// ---------------------------------------------------------------------------

interface RateBucket {
  timestamps: number[];
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const existing = buckets.get(ip) ?? { timestamps: [] };
    const recent = existing.timestamps.filter((t) => now - t < windowMs);

    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }

    recent.push(now);
    buckets.set(ip, { timestamps: recent });
    next();
  };
}

// ---------------------------------------------------------------------------
// In-Memory Real Accounts & Per-User Isolated Project Store
// (No personal data or default accounts are seeded here.)
// ---------------------------------------------------------------------------

interface StoredUserAccount {
  id: string;
  email: string;
  name: string;
  workspaceName: string;
  role: string;
  passwordHash: string;
  createdAt: string;
}

const accountsById = new Map<string, StoredUserAccount>();
const accountIdByEmail = new Map<string, string>();
const userProjects = new Map<string, Map<string, z.infer<typeof StoredProjectSchema>>>();

function toPublicUser(account: StoredUserAccount) {
  return {
    id: account.id,
    name: account.name,
    firstName: computeFirstName(account.name),
    email: account.email,
    role: account.role,
    initials: computeInitials(account.name),
    workspaceName: account.workspaceName,
    workspaceType: 'Private Workspace',
    isDemo: false,
  };
}

// ---------------------------------------------------------------------------
// In-Memory Questionnaire Share Store (Strictly Omitting Private Assumptions)
// ---------------------------------------------------------------------------

interface StoredQuestionnaire {
  id: string;
  ownerId: string;
  projectId: string;
  projectName: string;
  category: string;
  tokenHash: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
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
  response: {
    clientName: string;
    answers: Record<string, string>;
    scopeConfirmations: Record<string, 'agree' | 'adjust' | 'unsure'>;
    submittedAt: string;
  } | null;
}

const questionnaires = new Map<string, StoredQuestionnaire>();

function findQuestionnaireByToken(rawToken: string): StoredQuestionnaire | null {
  const incomingHash = Buffer.from(hashToken(rawToken), 'hex');
  for (const record of questionnaires.values()) {
    const storedHash = Buffer.from(record.tokenHash, 'hex');
    if (incomingHash.length === storedHash.length && crypto.timingSafeEqual(incomingHash, storedHash)) {
      return record;
    }
  }
  return null;
}

// File-backed persistence, so a restart does not wipe accounts, projects or links.
function loadStore(): void {
  if (!fs.existsSync(DATA_FILE)) return;
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  for (const a of data.accounts) {
    accountsById.set(a.id, a);
    accountIdByEmail.set(a.email, a.id);
  }
  for (const [owner, items] of data.projects) userProjects.set(owner, new Map(items));
  for (const q of data.questionnaires) questionnaires.set(q.id, q);
}

function saveStore(): void {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const data = {
    accounts: [...accountsById.values()],
    projects: [...userProjects].map(([owner, map]) => [owner, [...map]]),
    questionnaires: [...questionnaires.values()],
  };
  fs.writeFileSync(`${DATA_FILE}.tmp`, JSON.stringify(data), { mode: 0o600 });
  fs.renameSync(`${DATA_FILE}.tmp`, DATA_FILE);
}

// ---------------------------------------------------------------------------
// Express App & Security Middleware
// ---------------------------------------------------------------------------

export async function createApp() {
  loadStore();
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  // CSRF Origin verification on mutating API calls
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    const origin = req.headers.origin;
    if (origin) {
      try {
        const originHost = new URL(origin).host;
        const expectedHost =
          (typeof req.headers['x-forwarded-host'] === 'string'
            ? req.headers['x-forwarded-host'].split(',')[0]?.trim()
            : undefined) || req.headers.host;
        if (expectedHost && originHost !== expectedHost) {
          res.status(403).json({ error: 'Cross-origin request denied.' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid request origin.' });
        return;
      }
    }
    next();
  });

  const generalLimiter = createRateLimiter(90, 60 * 1000);
  const authLimiter = createRateLimiter(20, 15 * 60 * 1000);
  const aiLimiter = createRateLimiter(15, 15 * 60 * 1000);
  const publicSubmitLimiter = createRateLimiter(10, 10 * 60 * 1000);

  app.use('/api', generalLimiter);

  // Save before the success response leaves the server.
  app.use('/api', (req, res, next) => {
    if (req.method !== 'GET' && !IS_VERCEL) {
      const send = res.json.bind(res);
      res.json = (body) => {
        if (res.statusCode < 400) saveStore();
        return send(body);
      };
    }
    next();
  });

  const loadSupabaseAccount = async (
  ownerId: string
): Promise<StoredUserAccount | null> => {
  const [profileResult, authResult] = await Promise.all([
    supabaseAdmin
      .from('profiles')
      .select('id, display_name, workspace_name, created_at')
      .eq('id', ownerId)
      .maybeSingle(),

    supabaseAdmin.auth.admin.getUserById(ownerId),
  ]);

  if (
    profileResult.error ||
    authResult.error ||
    !profileResult.data ||
    !authResult.data.user?.email
  ) {
    return null;
  }

  const profile = profileResult.data;

  return {
    id: ownerId,
    email: authResult.data.user.email,
    name: profile.display_name,
    workspaceName: profile.workspace_name,
    role: 'Member',
    passwordHash: '',
    createdAt: profile.created_at,
  };
};

  const requireSession = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const session = getVerifiedSession(req);

  if (!session) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  // Demo sessions remain separate from real accounts.
  if (session.mode === 'demo') {
    res.locals.ownerId = session.ownerId;
    res.locals.sessionMode = 'demo';
    return next();
  }

  try {
    const account = await loadSupabaseAccount(session.ownerId);

    if (!account) {
      clearSessionCookie(res);
      res.status(401).json({ error: 'Your session is no longer valid. Please sign in again.' });
      return;
    }

    res.locals.ownerId = session.ownerId;
    res.locals.sessionMode = 'authenticated';
    res.locals.account = account;

    return next();
  } catch (error) {
    console.error('[auth] Session verification failed:', error);
    res.status(503).json({ error: 'Unable to verify your session right now.' });
  }
};

const requireAuthenticatedUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const session = getVerifiedSession(req);

  if (!session) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  if (session.mode !== 'authenticated') {
    res.status(403).json({ error: 'This action requires a registered account.' });
    return;
  }

  try {
    const account = await loadSupabaseAccount(session.ownerId);

    if (!account) {
      clearSessionCookie(res);
      res.status(401).json({ error: 'Your session is no longer valid. Please sign in again.' });
      return;
    }

    res.locals.ownerId = session.ownerId;
    res.locals.sessionMode = 'authenticated';
    res.locals.account = account;

    return next();
  } catch (error) {
    console.error('[auth] Account verification failed:', error);
    res.status(503).json({ error: 'Unable to verify your account right now.' });
  }
};
  // Health check with actual Supabase database connectivity
  app.get('/api/health', async (_req, res) => {
    const { error } = await supabaseAdmin
      .from('projects')
      .select('id')
      .limit(1);

    if (error) {
      console.error('[health] Supabase connection failed:', error.message);
      res.status(503).json({
        ok: false,
        databaseConnected: false,
        aiConfigured: Boolean(getGeminiClient()),
      });
      return;
    }

    res.json({
      ok: true,
      databaseConnected: true,
      aiConfigured: Boolean(getGeminiClient()),
    });
  });


  app.get('/api/auth/me', async (req, res) => {
  const session = getVerifiedSession(req);

  if (!session) {
    res.json({
      authenticated: false,
      mode: null,
      user: null,
    });
    return;
  }

  if (session.mode === 'demo') {
    res.json({
      authenticated: true,
      mode: 'demo',
      user: DEMO_IDENTITY,
    });
    return;
  }

  try {
    const account = await loadSupabaseAccount(session.ownerId);

    if (!account) {
      clearSessionCookie(res);

      res.json({
        authenticated: false,
        mode: null,
        user: null,
      });
      return;
    }

    res.json({
      authenticated: true,
      mode: 'authenticated',
      user: toPublicUser(account),
    });
  } catch (error) {
    console.error('[auth/me] Failed to load account:', error);

    res.status(503).json({
      error: 'Unable to load your account right now.',
    });
  }
});
    // Create a real user account using Supabase Auth
  app.post('/api/auth/register', authLimiter, async (req, res) => {
    const parsed = RegisterSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your registration details.',
      });
      return;
    }

    const { name, workspaceName, email, password } = parsed.data;

    if (email === 'demo@example.com') {
      res.status(400).json({
        error: 'This email is reserved for the public demo. Use your own email.',
      });
      return;
    }

    try {
      const { data, error } = await supabaseAuth.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: name,
            workspace_name: workspaceName,
          },
          emailRedirectTo: `${APP_URL.replace(/\/$/, '')}/`,
        },
      });

      if (error) {
        console.error('[auth/register] Supabase signup failed:', error.message);

        res.status(400).json({
          error: error.message,
        });
        return;
      }

      if (!data.user) {
        res.status(400).json({
          error: 'Unable to create your account. Please try again.',
        });
        return;
      }

      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .upsert(
          {
            id: data.user.id,
            display_name: name,
            workspace_name: workspaceName,
          },
          { onConflict: 'id' }
        );

      if (profileError) {
        console.error('[auth/register] Profile creation failed:', profileError.message);

        res.status(500).json({
          error: 'Account created, but profile setup failed. Please contact support.',
        });
        return;
      }

      res.status(201).json({
        authenticated: false,
        requiresEmailVerification: true,
        message: 'Account created! Please verify your email before signing in.',
        user: null,
        token: null,
      });
    } catch (error) {
      console.error(
        '[auth/register] Unexpected error:',
        error instanceof Error ? error.message : 'Unknown error'
      );

      res.status(500).json({
        error: 'Unable to create your account right now. Please try again.',
      });
    }
  });

  // Real user sign in (timing-safe scrypt verification)
  app.post('/api/auth/login', authLimiter, async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please enter your email and password.',
    });
    return;
  }

  const { email, password } = parsed.data;

  try {
    // Create a separate client for this login request.
    const authClient = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data, error } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user || !data.session) {
      const isUnconfirmed = error?.message
        ?.toLowerCase()
        .includes('email not confirmed');

      res.status(isUnconfirmed ? 403 : 401).json({
        error: isUnconfirmed
          ? 'Please verify your email before signing in.'
          : 'Invalid email or password.',
      });
      return;
    }

    const account = await loadSupabaseAccount(data.user.id);

    if (!account) {
      res.status(403).json({
        error: 'Your account profile could not be loaded. Please contact support.',
      });
      return;
    }

    const token = signSessionToken(
      account.id,
      'authenticated',
      Date.now()
    );

    setSessionCookie(res, token);

    res.json({
      authenticated: true,
      mode: 'authenticated',
      token,
      user: toPublicUser(account),
    });
  } catch (error) {
    console.error('[auth/login] Login failed:', error);

    res.status(503).json({
      error: 'Unable to sign in right now. Please try again.',
    });
  }
});

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // Start an isolated public demo session (generic User / Demo Workspace only)
  app.post('/api/auth/demo', authLimiter, (_req, res) => {
    const demoOwnerId = `demo_${crypto.randomBytes(12).toString('base64url')}`;
    const token = signSessionToken(demoOwnerId, 'demo', Date.now());
    setSessionCookie(res, token);
    res.json({
      authenticated: true,
      mode: 'demo',
      token,
      user: DEMO_IDENTITY,
    });
  });

  // Real authenticated users can update their own profile; demo mode is strictly forbidden (403)
  app.patch('/api/auth/profile', requireAuthenticatedUser, async (req, res) => {
  const parsed = UpdateProfileSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid profile details.',
    });
    return;
  }

  const ownerId = res.locals.ownerId as string;

  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({
        display_name: parsed.data.name,
        workspace_name: parsed.data.workspaceName,
        updated_at: new Date().toISOString(),
      })
      .eq('id', ownerId)
      .select('id, display_name, workspace_name, created_at')
      .maybeSingle();

    if (error || !data) {
      console.error('[auth/profile] Update failed:', error);

      res.status(500).json({
        error: 'Could not update your profile. Please try again.',
      });
      return;
    }

    const authResult = await supabaseAdmin.auth.admin.getUserById(ownerId);

    if (authResult.error || !authResult.data.user?.email) {
      res.status(500).json({
        error: 'Profile updated, but user details could not be loaded.',
      });
      return;
    }

    const account: StoredUserAccount = {
      id: ownerId,
      email: authResult.data.user.email,
      name: data.display_name,
      workspaceName: data.workspace_name,
      role: 'Member',
      passwordHash: '',
      createdAt: data.created_at,
    };

    res.json({
      user: toPublicUser(account),
    });
  } catch (error) {
    console.error('[auth/profile] Unexpected error:', error);

    res.status(500).json({
      error: 'Unable to update your profile right now.',
    });
  }
});
  
  // Owner-scoped project persistence using Supabase PostgreSQL
  app.get('/api/projects', requireAuthenticatedUser, async (_req, res) => {
    const ownerId = String(res.locals.ownerId);

    try {
      const { data, error } = await supabaseAdmin
        .from('projects')
        .select('data')
        .eq('owner_id', ownerId)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('[projects] Fetch failed:', error);
        res.status(500).json({ error: 'Could not load your projects.' });
        return;
      }

      const items = (data ?? [])
        .map((row) => StoredProjectSchema.safeParse(row.data))
        .filter((result) => result.success)
        .map((result) => result.data);

      res.json({ items });
    } catch (error) {
      console.error('[projects] Unexpected fetch error:', error);
      res.status(500).json({ error: 'Unable to load projects right now.' });
    }
  });

  app.put('/api/projects/:id', requireAuthenticatedUser, async (req, res) => {
    const parsed = StoredProjectSchema.safeParse(req.body);

    if (!parsed.success || parsed.data.id !== req.params.id) {
      res.status(400).json({ error: 'Invalid project payload.' });
      return;
    }

    const ownerId = String(res.locals.ownerId);
    const safeProject = { ...parsed.data, isSample: false };
    const now = new Date().toISOString();

    try {
      const { data, error } = await supabaseAdmin
        .from('projects')
        .upsert(
          {
            id: safeProject.id,
            owner_id: ownerId,
            title: safeProject.name,
            data: safeProject,
            updated_at: now,
          },
          { onConflict: 'id' }
        )
        .select('id, owner_id, data')
        .single();

      if (error || !data) {
        console.error('[projects] Save failed:', error);
        res.status(500).json({ error: 'Could not save your project.' });
        return;
      }

      // Never allow one user to overwrite another user's project.
      if (data.owner_id !== ownerId) {
        res.status(403).json({ error: 'You do not own this project.' });
        return;
      }

      const savedProject = StoredProjectSchema.safeParse(data.data);

      if (!savedProject.success) {
        res.status(500).json({ error: 'Saved project data could not be validated.' });
        return;
      }

      res.json({ project: savedProject.data });
    } catch (error) {
      console.error('[projects] Unexpected save error:', error);
      res.status(500).json({ error: 'Unable to save project right now.' });
    }
  });

  app.delete('/api/projects/:id', requireAuthenticatedUser, async (req, res) => {
    const ownerId = String(res.locals.ownerId);

    try {
      const { data, error } = await supabaseAdmin
        .from('projects')
        .delete()
        .eq('id', req.params.id)
        .eq('owner_id', ownerId)
        .select('id')
        .maybeSingle();

      if (error) {
        console.error('[projects] Delete failed:', error);
        res.status(500).json({ error: 'Could not delete your project.' });
        return;
      }

      if (!data) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      res.json({ ok: true });
    } catch (error) {
      console.error('[projects] Unexpected delete error:', error);
      res.status(500).json({ error: 'Unable to delete project right now.' });
    }
  });

  // Server-side Gemini requirement diagnosis route
  app.post('/api/diagnose', requireSession, aiLimiter, async (req, res) => {
    const parsed = DiagnoseRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid intake data provided.',
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'AI Diagnosis is not configured on this server yet. Set GEMINI_API_KEY in Settings > Secrets to enable live analysis.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const { projectName, category, originalMessage } = parsed.data;

    const systemInstruction = [
      'You are Vaguecine, a rigorous project requirement analyst for independent developers, designers, and small agencies.',
      'Your job is to transform a raw, vague client message into a structured, evidence-backed pre-agreement diagnosis.',
      'RULES:',
      '1. Quote exact verbatim substrings from the original client message for vagueTerms[].term and requirements[].evidenceQuote.',
      '2. Include 5-7 requirements covering core features, platform/stack, content/assets, payments/integrations, and timeline/launch. Label each as exactly "Confirmed", "Unclear", or "Missing". Keep rationale concise (1-2 sentences).',
      '3. For Missing requirements, evidenceQuote should be an empty string "".',
      '4. Provide 3-5 realistic privateAssumptions meant ONLY for the builder (hidden from the client).',
      '5. Produce 4-6 concise, plain-English client questions suitable for a 5-minute questionnaire (up to 4 options for choice questions).',
      '6. Produce 6-8 rippleNodes (triggers linked to design, engineering, integration, timeline impacts) and rippleEdges referencing exact node IDs.',
      '7. Score immunity honestly from 0 to 100 across overall, specificity, technicalClarity, contentReadiness, decisionOwnership.',
      '8. Write a concise editable brief (3-6 concrete includedScope items, 3-5 exclusions, 3-5 milestones, 3-5 acceptanceCriteria).',
      'Return strictly JSON matching the provided schema.',
    ].join('\n');

    const prompt = [
      `Project Name: ${projectName}`,
      `Category: ${category}`,
      'Original Client Message (verbatim):',
      originalMessage,
    ].join('\n\n');

    const responseSchema = {
      type: 'object',
      properties: {
        vagueTerms: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              term: { type: 'string' },
              reason: { type: 'string' },
              severity: { type: 'string', enum: ['high', 'medium', 'low'] },
            },
            required: ['term', 'reason', 'severity'],
          },
        },
        requirements: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              category: { type: 'string' },
              label: { type: 'string', enum: ['Confirmed', 'Unclear', 'Missing'] },
              evidenceQuote: { type: 'string' },
              rationale: { type: 'string' },
            },
            required: ['id', 'title', 'category', 'label', 'evidenceQuote', 'rationale'],
          },
        },
        privateAssumptions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              statement: { type: 'string' },
              riskLevel: { type: 'string', enum: ['high', 'medium', 'low'] },
              impactNote: { type: 'string' },
            },
            required: ['id', 'statement', 'riskLevel', 'impactNote'],
          },
        },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              prompt: { type: 'string' },
              context: { type: 'string' },
              type: { type: 'string', enum: ['choice', 'text'] },
              options: { type: 'array', items: { type: 'string' } },
              relatedRequirementId: { type: 'string' },
            },
            required: ['id', 'prompt', 'context', 'type'],
          },
        },
        rippleNodes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              label: { type: 'string' },
              group: {
                type: 'string',
                enum: ['trigger', 'design', 'engineering', 'timeline', 'integration'],
              },
              severity: { type: 'string', enum: ['high', 'medium', 'low'] },
              detail: { type: 'string' },
            },
            required: ['id', 'label', 'group', 'severity', 'detail'],
          },
        },
        rippleEdges: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              from: { type: 'string' },
              to: { type: 'string' },
            },
            required: ['from', 'to'],
          },
        },
        immunity: {
          type: 'object',
          properties: {
            overall: { type: 'integer' },
            specificity: { type: 'integer' },
            technicalClarity: { type: 'integer' },
            contentReadiness: { type: 'integer' },
            decisionOwnership: { type: 'integer' },
          },
          required: [
            'overall',
            'specificity',
            'technicalClarity',
            'contentReadiness',
            'decisionOwnership',
          ],
        },
        brief: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            includedScope: { type: 'array', items: { type: 'string' } },
            exclusions: { type: 'array', items: { type: 'string' } },
            milestones: { type: 'array', items: { type: 'string' } },
            acceptanceCriteria: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'includedScope', 'exclusions', 'milestones', 'acceptanceCriteria'],
        },
      },
      required: [
        'vagueTerms',
        'requirements',
        'privateAssumptions',
        'questions',
        'rippleNodes',
        'rippleEdges',
        'immunity',
        'brief',
      ],
    };

    const extractInteractionText = (interaction: {
      output_text?: string;
      steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
    }): string | undefined => {
      if (interaction.output_text && interaction.output_text.trim()) {
        return interaction.output_text;
      }
      if (Array.isArray(interaction.steps)) {
        const joined = interaction.steps
          .filter((s) => s.type === 'model_output' && Array.isArray(s.content))
          .flatMap((s) => s.content ?? [])
          .filter((c) => c.type === 'text' && typeof c.text === 'string')
          .map((c) => c.text ?? '')
          .join('')
          .trim();
        if (joined) return joined;
      }
      return undefined;
    };

    const callDiagnosis = async (model: string, timeoutMs: number) => {
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('AI_TIMEOUT')), timeoutMs);
      });
      try {
        const interaction = await Promise.race([
          ai.interactions.create({
            model,
            input: prompt,
            system_instruction: systemInstruction,
            // "minimal" is supported on both gemini-3.5-flash-lite and gemini-helium for fast structured JSON output.
            generation_config: { thinking_level: 'minimal' },
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: responseSchema,
            },
          }),
          timeoutPromise,
        ]);
        return extractInteractionText(
          interaction as {
            output_text?: string;
            steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
          }
        );
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    };

    try {
      const startedAt = Date.now();
      let outputText: string | undefined;

      // Primary: gemini-3.5-flash-lite (~5s, high free-tier quota)
      // Fallback: gemini-helium (if primary is transiently unavailable or rate-limited)
      const candidates = [
        { model: 'gemini-3.5-flash-lite', timeoutMs: 30_000 },
        { model: 'gemini-helium', timeoutMs: 25_000 },
      ];

      let lastErr: unknown = null;
      for (let i = 0; i < candidates.length; i++) {
        const candidate = candidates[i];
        try {
          outputText = await callDiagnosis(candidate.model, candidate.timeoutMs);
          lastErr = null;
          break;
        } catch (err: unknown) {
          lastErr = err;
          const status =
            typeof err === 'object' && err !== null && 'status' in err
              ? Number((err as { status?: number }).status)
              : 0;
          const isAuthError = status === 400 || status === 403;
          console.warn(
            `[diagnose] ${candidate.model} failed in ${Date.now() - startedAt}ms:`,
            err instanceof Error && err.message === 'AI_TIMEOUT' ? 'AI_TIMEOUT' : `status=${status}`
          );
          if (isAuthError) throw err;
        }
      }
      if (lastErr) throw lastErr;

      if (!outputText) {
        console.warn('[diagnose] empty output from Gemini after', Date.now() - startedAt, 'ms');
        res.status(502).json({
          error: 'The AI service returned an empty response. Please try again.',
        });
        return;
      }

      const cleaned = outputText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

      let rawJson: unknown;
      try {
        rawJson = JSON.parse(cleaned);
      } catch {
        console.warn('[diagnose] invalid JSON returned after', Date.now() - startedAt, 'ms');
        res.status(502).json({
          error: 'The AI diagnosis response was incomplete. Please try again.',
        });
        return;
      }

      const validated = DiagnosisResultSchema.safeParse(rawJson);
      if (!validated.success) {
        console.warn(
          '[diagnose] schema mismatch:',
          validated.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}:${i.code}`)
        );
        res.status(502).json({
          error: 'The AI diagnosis format could not be verified. Please retry.',
        });
        return;
      }

      // A quote counts as evidence only if it really is in the client's message.
      const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim();
      const source = norm(originalMessage);
      for (const r of validated.data.requirements) {
        if (r.evidenceQuote && !source.includes(norm(r.evidenceQuote))) {
          r.evidenceQuote = '';
          if (r.label === 'Confirmed') r.label = 'Unclear';
        }
      }

      res.json({
        diagnosis: validated.data,
        analysedAt: new Date().toISOString(),
        source: 'live-gemini',
      });
    } catch (error: unknown) {
      // Never log private client messages or credentials.
      const isTimeout = error instanceof Error && error.message === 'AI_TIMEOUT';
      const status =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: number }).status)
          : 500;
      console.warn('[diagnose] failed:', isTimeout ? 'AI_TIMEOUT' : `status=${status}`);

      if (isTimeout) {
        res.status(504).json({
          error: 'AI diagnosis took too long to respond. Please try again.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error: 'Rate limit reached on the AI service. Please wait a moment and retry.',
        });
        return;
      }
      if (status === 400 || status === 403) {
        res.status(502).json({
          error:
            'The server API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (status === 404) {
        res.status(502).json({
          error: 'The configured AI model is unavailable right now. Please try again shortly.',
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to complete AI diagnosis right now. Please try again shortly.',
      });
    }
  });


  // Convert database rows into the existing questionnaire structure.
  const readQuestionnaire = (row: {
    id: string;
    owner_id: string;
    project_id: string;
    token_hash: string;
    expires_at: string;
    data: Omit<StoredQuestionnaire, 'id' | 'ownerId' | 'projectId' | 'tokenHash' | 'expiresAt'>;
  }): StoredQuestionnaire => ({
    ...row.data,
    id: row.id,
    ownerId: row.owner_id,
    projectId: row.project_id,
    tokenHash: row.token_hash,
    expiresAt: row.expires_at,
  });

  // Create secure, random, expiring questionnaire link.
  app.post('/api/questionnaires', requireAuthenticatedUser, async (req, res) => {
    const parsed = CreateQuestionnaireSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid questionnaire payload.' });
      return;
    }

    const ownerId = String(res.locals.ownerId);

    try {
      // Verify that this project belongs to the signed-in user.
      const { data: project, error: projectError } = await supabaseAdmin
        .from('projects')
        .select('id')
        .eq('id', parsed.data.projectId)
        .eq('owner_id', ownerId)
        .maybeSingle();

      if (projectError || !project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      const rawToken = crypto.randomBytes(24).toString('base64url');
      const tokenHash = hashToken(rawToken);
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      const expiresAt = new Date(
        Date.now() + parsed.data.ttlDays * 24 * 60 * 60 * 1000
      ).toISOString();

      const record: StoredQuestionnaire = {
        id,
        ownerId,
        projectId: parsed.data.projectId,
        projectName: parsed.data.projectName,
        category: parsed.data.category,
        tokenHash,
        createdAt,
        expiresAt,
        revokedAt: null,
        questions: parsed.data.questions,
        scopePreview: parsed.data.scopePreview,
        response: null,
      };

      const { error } = await supabaseAdmin
        .from('questionnaires')
        .insert({
          id,
          owner_id: ownerId,
          project_id: record.projectId,
          token_hash: tokenHash,
          expires_at: expiresAt,
          data: {
            projectName: record.projectName,
            category: record.category,
            createdAt,
            revokedAt: null,
            questions: record.questions,
            scopePreview: record.scopePreview,
            response: null,
          },
        });

      if (error) {
        console.error('[questionnaires] Create failed:', error);
        res.status(500).json({ error: 'Could not create questionnaire link.' });
        return;
      }

      res.status(201).json({
        id,
        projectId: record.projectId,
        sharePath: `/q/${rawToken}`,
        createdAt,
        expiresAt,
        revokedAt: null,
        submitted: false,
      });
    } catch (error) {
      console.error('[questionnaires] Create error:', error);
      res.status(500).json({ error: 'Unable to create questionnaire right now.' });
    }
  });

  // Owner-only questionnaire list.
  app.get('/api/questionnaires', requireAuthenticatedUser, async (req, res) => {
    const ownerId = String(res.locals.ownerId);
    const projectId =
      typeof req.query.projectId === 'string'
        ? req.query.projectId.trim()
        : undefined;

    try {
      let query = supabaseAdmin
        .from('questionnaires')
        .select('id, owner_id, project_id, token_hash, expires_at, data')
        .eq('owner_id', ownerId);

      if (projectId) {
        query = query.eq('project_id', projectId);
      }

      const { data, error } = await query.order('created_at', {
        ascending: false,
      });

      if (error) {
        console.error('[questionnaires] List failed:', error);
        res.status(500).json({ error: 'Could not load questionnaires.' });
        return;
      }

      const items = (data ?? []).map((row) => {
        const record = readQuestionnaire(row);

        return {
          id: record.id,
          projectId: record.projectId,
          projectName: record.projectName,
          createdAt: record.createdAt,
          expiresAt: record.expiresAt,
          revokedAt: record.revokedAt,
          response: record.response,
        };
      });

      res.json({ items });
    } catch (error) {
      console.error('[questionnaires] List error:', error);
      res.status(500).json({ error: 'Unable to load questionnaires right now.' });
    }
  });

  // Owner-only immediate revocation.
  app.delete('/api/questionnaires/:id', requireAuthenticatedUser, async (req, res) => {
    const ownerId = String(res.locals.ownerId);

    try {
      const { data: row, error } = await supabaseAdmin
        .from('questionnaires')
        .select('id, owner_id, project_id, token_hash, expires_at, data')
        .eq('id', req.params.id)
        .eq('owner_id', ownerId)
        .maybeSingle();

      if (error || !row) {
        res.status(404).json({ error: 'Questionnaire link not found.' });
        return;
      }

      const record = readQuestionnaire(row);
      const revokedAt = new Date().toISOString();

      const { error: updateError } = await supabaseAdmin
        .from('questionnaires')
        .update({
          data: { ...row.data, revokedAt },
        })
        .eq('id', row.id)
        .eq('owner_id', ownerId);

      if (updateError) {
        console.error('[questionnaires] Revoke failed:', updateError);
        res.status(500).json({ error: 'Could not revoke questionnaire link.' });
        return;
      }

      res.json({ id: record.id, revokedAt });
    } catch (error) {
      console.error('[questionnaires] Revoke error:', error);
      res.status(500).json({ error: 'Unable to revoke questionnaire right now.' });
    }
  });

  // Public client questionnaire read.
  app.get('/api/q/:token', async (req, res) => {
    const parsedToken = TokenParamSchema.safeParse(req.params.token);

    if (!parsedToken.success) {
      res.status(404).json({ error: 'This questionnaire link is invalid or unavailable.' });
      return;
    }

    try {
      const { data: row, error } = await supabaseAdmin
        .from('questionnaires')
        .select('id, owner_id, project_id, token_hash, expires_at, data')
        .eq('token_hash', hashToken(parsedToken.data))
        .maybeSingle();

      if (error || !row) {
        res.status(404).json({ error: 'This questionnaire link is invalid or unavailable.' });
        return;
      }

      const record = readQuestionnaire(row);

      if (record.revokedAt) {
        res.status(410).json({ error: 'This questionnaire link has been revoked by the sender.' });
        return;
      }

      if (Date.parse(record.expiresAt) <= Date.now()) {
        res.status(410).json({ error: 'This questionnaire link has expired.' });
        return;
      }

      res.json({
        projectName: record.projectName,
        category: record.category,
        expiresAt: record.expiresAt,
        questions: record.questions,
        scopePreview: record.scopePreview,
        alreadySubmitted: Boolean(record.response),
      });
    } catch (error) {
      console.error('[questionnaires] Public read failed:', error);
      res.status(500).json({ error: 'Unable to load this questionnaire right now.' });
    }
  });

  // Public client answer submission.
  app.post('/api/q/:token/submit', publicSubmitLimiter, async (req, res) => {
    const parsedToken = TokenParamSchema.safeParse(req.params.token);

    if (!parsedToken.success) {
      res.status(404).json({ error: 'This questionnaire link is invalid or unavailable.' });
      return;
    }

    const parsed = SubmitQuestionnaireResponseSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete your name and review your answers.' });
      return;
    }

    try {
      const { data: row, error } = await supabaseAdmin
        .from('questionnaires')
        .select('id, owner_id, project_id, token_hash, expires_at, data')
        .eq('token_hash', hashToken(parsedToken.data))
        .maybeSingle();

      if (error || !row) {
        res.status(404).json({ error: 'This questionnaire link is invalid or unavailable.' });
        return;
      }

      const record = readQuestionnaire(row);

      if (record.revokedAt) {
        res.status(410).json({ error: 'This questionnaire link has been revoked.' });
        return;
      }

      if (Date.parse(record.expiresAt) <= Date.now()) {
        res.status(410).json({ error: 'This questionnaire link has expired.' });
        return;
      }

      if (record.response) {
        res.status(409).json({ error: 'A response has already been submitted for this link.' });
        return;
      }

      const questionIds = new Set(record.questions.map((q) => q.id));
      const scopeIds = new Set(record.scopePreview.map((r) => r.id));
      const { answers, scopeConfirmations } = parsed.data;

      if (
        Object.keys(answers).some((key) => !questionIds.has(key)) ||
        Object.keys(scopeConfirmations).some((key) => !scopeIds.has(key)) ||
        (!Object.values(answers).some(Boolean) &&
          Object.keys(scopeConfirmations).length === 0)
      ) {
        res.status(400).json({ error: 'Please answer at least one of the listed questions.' });
        return;
      }

      const submittedAt = new Date().toISOString();

      const response = {
        clientName: parsed.data.clientName,
        answers,
        scopeConfirmations,
        submittedAt,
      };

      // Unique questionnaire_id index prevents duplicate submissions.
      const { error: responseError } = await supabaseAdmin
        .from('questionnaire_responses')
        .insert({
          questionnaire_id: record.id,
          data: response,
          submitted_at: submittedAt,
        });

      if (responseError) {
        if (responseError.code === '23505') {
          res.status(409).json({
            error: 'A response has already been submitted for this link.',
          });
          return;
        }

        console.error('[questionnaires] Response insert failed:', responseError);
        res.status(500).json({ error: 'Could not submit your response.' });
        return;
      }

      const { error: updateError } = await supabaseAdmin
        .from('questionnaires')
        .update({
          data: { ...row.data, response },
        })
        .eq('id', record.id)
        .eq('token_hash', record.tokenHash);

      if (updateError) {
        console.error('[questionnaires] Response update failed:', updateError);
        res.status(500).json({
          error: 'Your response was received but could not be finalized. Please contact the sender.',
        });
        return;
      }

      res.json({ ok: true, submittedAt });
    } catch (error) {
      console.error('[questionnaires] Submit error:', error);
      res.status(500).json({ error: 'Unable to submit your response right now.' });
    }
  });


  // Return JSON 404 for unknown API paths in both dev and prod
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Mount Vite middleware in dev or serve built assets in prod
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!IS_VERCEL) {
    // On Vercel the built frontend is served by Vercel itself.
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vaguecine server running on http://localhost:${PORT}`);
  });
}

if (!IS_VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
    process.exit(1);
  });
}
