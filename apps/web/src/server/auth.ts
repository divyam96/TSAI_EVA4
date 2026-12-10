import { createClient } from '@supabase/supabase-js';
import {
  QueinbApiError,
  UserProfileSchema,
  type UserProfile,
} from '@queinb/contracts';
import { z } from 'zod';
import { ensureSupabaseAuthUser, ensureSupabaseDemoSeeded } from './supabase-seed';

export const SESSION_COOKIE_NAME = 'queinb_session';

const KNOWN_SEEDED_USER_IDS: Record<string, string> = {
  'divyam@queinb.app': 'user_divyam',
  'alice@queinb.app': 'user_alice',
  'guest@example.com': 'user_viewer',
};

const EmailSchema = z.string().trim().email();

export function deriveUserIdFromEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (KNOWN_SEEDED_USER_IDS[normalized]) {
    return KNOWN_SEEDED_USER_IDS[normalized];
  }
  const slug = normalized.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `user_${slug || 'member'}`;
}

export function deriveDisplayNameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? 'User';
  const cleaned = local.replace(/[._-]+/g, ' ').trim();
  if (!cleaned) return 'User';
  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function encodeSessionCookie(user: UserProfile): string {
  const payload = UserProfileSchema.parse(user);
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeSessionCookie(rawValue: string): UserProfile | null {
  try {
    const decoded = Buffer.from(rawValue, 'base64url').toString('utf8');
    const parsed = JSON.parse(decoded);
    const result = UserProfileSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function createSessionCookieHeader(user: UserProfile): string {
  const value = encodeSessionCookie(user);
  const parts = [
    `${SESSION_COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=2592000',
  ];
  if (process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://')) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function clearSessionCookieHeader(): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://')) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  const map: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      map[key] = decodeURIComponent(val);
    }
  }
  return map;
}

function parseDevBearerToken(token: string): UserProfile | null {
  if (!token.startsWith('dev:')) return null;
  const rest = token.slice(4);
  const colonIdx = rest.indexOf(':');
  const rawEmail = (colonIdx === -1 ? rest : rest.slice(0, colonIdx)).trim();
  const rawName = colonIdx === -1 ? '' : rest.slice(colonIdx + 1).trim();

  const emailResult = EmailSchema.safeParse(rawEmail);
  if (!emailResult.success) return null;

  const email = emailResult.data.toLowerCase();
  let displayName = rawName;
  if (displayName) {
    try {
      displayName = decodeURIComponent(displayName);
    } catch {
      // keep rawName if not URI-encoded
    }
  } else {
    displayName = deriveDisplayNameFromEmail(email);
  }

  return {
    id: deriveUserIdFromEmail(email),
    email,
    displayName,
  };
}

async function verifySupabaseJwt(token: string): Promise<UserProfile | null> {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  try {
    const client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user || !data.user.email) {
      return null;
    }
    const email = data.user.email.toLowerCase();
    const metaName =
      (typeof data.user.user_metadata?.display_name === 'string' &&
        data.user.user_metadata.display_name) ||
      (typeof data.user.user_metadata?.full_name === 'string' &&
        data.user.user_metadata.full_name) ||
      deriveDisplayNameFromEmail(email);

    return {
      id: data.user.id,
      email,
      displayName: metaName,
    };
  } catch {
    return null;
  }
}

const supabaseUserCache = new Map<string, UserProfile>();

export async function resolveUserForSignIn(
  rawEmail: string,
  rawDisplayName?: string
): Promise<UserProfile> {
  const email = rawEmail.trim().toLowerCase();
  const displayName = rawDisplayName?.trim() || deriveDisplayNameFromEmail(email);

  if (process.env.QUEINB_DATA_MODE !== 'supabase') {
    return {
      id: deriveUserIdFromEmail(email),
      email,
      displayName,
    };
  }

  const cached = supabaseUserCache.get(email);
  if (cached) {
    return { ...cached, displayName: rawDisplayName?.trim() || cached.displayName };
  }

  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !secretKey || secretKey === 'your-secret-key') {
    throw new QueinbApiError(
      {
        code: 'CONFIG_ERROR',
        message:
          'SUPABASE_SECRET_KEY in apps/web/.env.local must be set to your sb_secret_... key when QUEINB_DATA_MODE=supabase',
        retryable: false,
      },
      500
    );
  }

  const adminClient = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  await ensureSupabaseDemoSeeded();

  try {
    const profile = await ensureSupabaseAuthUser(adminClient, email, displayName);
    supabaseUserCache.set(email, profile);
    return profile;
  } catch (err) {
    throw new QueinbApiError(
      {
        code: 'AUTH_ERROR',
        message: err instanceof Error ? err.message : 'Unable to provision Supabase user',
        retryable: true,
      },
      500
    );
  }
}

export async function authenticateRequest(req: Request): Promise<UserProfile | null> {
  // 1. Authorization: Bearer <token>
  const authHeader = req.headers.get('authorization');
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match) {
      const token = match[1].trim();
      if (token.startsWith('dev:')) {
        const parsed = parseDevBearerToken(token);
        if (!parsed) return null;
        if (process.env.QUEINB_DATA_MODE === 'supabase') {
          return resolveUserForSignIn(parsed.email, parsed.displayName);
        }
        return parsed;
      }
      // Try Supabase JWT verification when configured
      if (token.split('.').length === 3) {
        const supabaseUser = await verifySupabaseJwt(token);
        if (supabaseUser) return supabaseUser;
      }
      // Fallback: base64url JSON session token
      const sessionUser = decodeSessionCookie(token);
      if (sessionUser) return sessionUser;
      return null;
    }
  }

  // 2. Cookie: queinb_session=<base64url JSON>
  const cookies = parseCookies(req.headers.get('cookie'));
  const sessionCookie = cookies[SESSION_COOKIE_NAME];
  if (sessionCookie) {
    return decodeSessionCookie(sessionCookie);
  }

  return null;
}

export async function requireAuth(req: Request): Promise<UserProfile> {
  const user = await authenticateRequest(req);
  if (!user) {
    throw new QueinbApiError(
      {
        code: 'UNAUTHORIZED',
        message: 'Sign in required',
        retryable: false,
      },
      401
    );
  }
  return user;
}
