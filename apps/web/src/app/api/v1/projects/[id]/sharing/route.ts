import { UpdateSharingRequestSchema } from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const body = await parseJsonBody(req, UpdateSharingRequestSchema);
    const store = getStoreForUser(user);
    const project = await store.updateProjectSharing(id, body.visibility);
    return jsonOk({ project });
  });
}
