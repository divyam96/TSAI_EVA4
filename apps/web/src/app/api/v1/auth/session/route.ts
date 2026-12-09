import { z } from 'zod';
import type { UserProfile } from '@queinb/contracts';
import {
  authenticateRequest,
  clearSessionCookieHeader,
  createSessionCookieHeader,
  deriveDisplayNameFromEmail,
  deriveUserIdFromEmail,
} from '@/server/auth';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http';

const SignInSchema = z.object({
  email: z.string().trim().email(),
  displayName: z.string().trim().min(1).max(80).optional(),
});

export async function GET(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await authenticateRequest(req);
    return jsonOk({ authenticated: Boolean(user), user });
  });
}

export async function POST(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const body = await parseJsonBody(req, SignInSchema);
    const email = body.email.toLowerCase();
    const displayName = body.displayName || deriveDisplayNameFromEmail(email);
    const user: UserProfile = {
      id: deriveUserIdFromEmail(email),
      email,
      displayName,
    };
    const token = `dev:${email}:${encodeURIComponent(displayName)}`;
    return jsonOk(
      { user, token },
      200,
      { 'Set-Cookie': createSessionCookieHeader(user) }
    );
  });
}

export async function DELETE(): Promise<Response> {
  return withApiHandler(async () => {
    return jsonOk(
      { ok: true },
      200,
      { 'Set-Cookie': clearSessionCookieHeader() }
    );
  });
}
