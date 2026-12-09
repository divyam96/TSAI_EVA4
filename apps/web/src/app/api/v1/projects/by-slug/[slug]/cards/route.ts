import { requireAuth } from '@/server/auth';
import { jsonOk, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(req: Request, context: RouteContext): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { slug } = await context.params;
    const store = getStoreForUser(user);
    const data = await store.getProjectCardsBySlug(slug);
    return jsonOk(data);
  });
}
