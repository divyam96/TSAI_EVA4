import { UpdateExclusionsRequestSchema } from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

export async function GET(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const store = getStoreForUser(user);
    const settings = await store.getExclusionSettings();
    return jsonOk(settings);
  });
}

export async function PUT(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const body = await parseJsonBody(req, UpdateExclusionsRequestSchema);
    const store = getStoreForUser(user);
    const settings = await store.updateExclusionSettings(body);
    return jsonOk(settings);
  });
}
