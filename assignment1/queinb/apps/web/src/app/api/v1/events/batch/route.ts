import { BatchEventsRequestSchema } from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

export async function POST(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const body = await parseJsonBody(req, BatchEventsRequestSchema);
    const store = getStoreForUser(user);
    const result = await store.persistEventsBatch(body.events);
    return jsonOk(result, 200);
  });
}
