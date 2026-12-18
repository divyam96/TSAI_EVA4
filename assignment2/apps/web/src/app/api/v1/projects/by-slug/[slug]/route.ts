import { corsOptions, jsonError, jsonOk } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
): Promise<Response> {
  try {
    const { slug } = await context.params;
    const data = await getScopedClient(request).getProjectBySlug(slug);
    return jsonOk(data);
  } catch (err) {
    return jsonError(err);
  }
}
