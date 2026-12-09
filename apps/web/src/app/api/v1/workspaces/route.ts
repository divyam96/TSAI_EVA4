import { requireAuth } from '@/server/auth';
import { jsonOk, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

export async function GET(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const store = getStoreForUser(user);
    const workspaces = await store.getWorkspaces();
    return jsonOk(workspaces);
  });
}
