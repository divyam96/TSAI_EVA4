import { requireAuth } from '@/server/auth';
import { jsonOk, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const repo = getStoreForUser(user);
    const result = await repo.followPublicProject(id);
    return jsonOk(result, 200);
  });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const repo = getStoreForUser(user);
    const result = await repo.unfollowPublicProject(id);
    return jsonOk(result, 200);
  });
}
