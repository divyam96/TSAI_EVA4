import { UpdateBookmarkRequestSchema } from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const body = await parseJsonBody(req, UpdateBookmarkRequestSchema);
    const store = getStoreForUser(user);
    const bookmark = await store.updateBookmark(id, body);
    return jsonOk({ bookmark });
  });
}

export async function DELETE(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const store = getStoreForUser(user);
    const result = await store.deleteBookmark(id);
    return jsonOk(result);
  });
}
