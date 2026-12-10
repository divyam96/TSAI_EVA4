import { requireAuth } from '@/server/auth';
import { jsonOk, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

export async function GET(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const repo = getStoreForUser(user);
    const data = await repo.getPublicProjects();
    return jsonOk(data);
  });
}
