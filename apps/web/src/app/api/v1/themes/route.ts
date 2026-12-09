import { CreateThemeRequestSchema } from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseJsonBody, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

export async function POST(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const body = await parseJsonBody(req, CreateThemeRequestSchema);
    const store = getStoreForUser(user);
    const theme = await store.createTheme(body.name);
    return jsonOk({ theme }, 201);
  });
}
