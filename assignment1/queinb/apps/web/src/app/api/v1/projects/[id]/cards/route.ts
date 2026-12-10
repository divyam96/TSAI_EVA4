import { requireAuth } from '@/server/auth';
import { jsonOk, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const store = getStoreForUser(user);
    const data = await store.getProjectCards(id);
    return jsonOk(data);
  });
}
