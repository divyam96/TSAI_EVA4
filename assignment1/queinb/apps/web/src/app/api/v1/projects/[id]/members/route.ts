import { AddMemberRequestSchema } from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const body = await parseJsonBody(req, AddMemberRequestSchema);
    const store = getStoreForUser(user);
    const member = await store.addProjectMember(id, body);
    return jsonOk({ member }, 201);
  });
}
