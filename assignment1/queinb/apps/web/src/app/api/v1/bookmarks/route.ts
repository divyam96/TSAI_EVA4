import { z } from 'zod';
import {
  BookmarkVisibilitySchema,
  CreateBookmarkRequestSchema,
} from '@queinb/contracts';
import { requireAuth } from '@/server/auth';
import { jsonOk, parseJsonBody, parseQuery, withApiHandler } from '@/server/http';
import { getStoreForUser } from '@/server/store';

const ListBookmarksQuerySchema = z.object({
  visibility: BookmarkVisibilitySchema.optional(),
});

export async function GET(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const query = parseQuery(req, ListBookmarksQuerySchema);
    const store = getStoreForUser(user);
    const result = await store.getAllMyBookmarks(query);
    return jsonOk(result);
  });
}

export async function POST(req: Request): Promise<Response> {
  return withApiHandler(async () => {
    const user = await requireAuth(req);
    const body = await parseJsonBody(req, CreateBookmarkRequestSchema);
    const store = getStoreForUser(user);
    const created = await store.createBookmark(body);
    return jsonOk(created, 201);
  });
}
