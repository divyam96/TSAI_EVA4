import { UpdateMemberRoleRequestSchema } from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

type RouteContext = { params: Promise<{ id: string; memberId: string }> };

export async function PATCH(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id, memberId } = await context.params;
    const body = await parseJsonBody(req, UpdateMemberRoleRequestSchema);
    const store = getStoreForUser(user);
    const member = await store.updateProjectMemberRole(id, memberId, body.role);
    return jsonOk({ member });
  });
}

export async function DELETE(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id, memberId } = await context.params;
    const store = getStoreForUser(user);
    const result = await store.removeProjectMember(id, memberId);
    return jsonOk(result);
  });
}
