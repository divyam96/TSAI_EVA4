import { ContextQuerySchema } from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseQuery, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const query = parseQuery(req, ContextQuerySchema);
    const store = getStoreForUser(user);
    const contextWindow = await store.getBookmarkContext(id, query);
    return jsonOk(contextWindow);
  });
}
