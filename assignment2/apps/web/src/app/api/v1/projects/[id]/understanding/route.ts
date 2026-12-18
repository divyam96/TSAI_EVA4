import { corsOptions, jsonError, jsonOk } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await context.params;
    const tab = await getScopedClient(request).getUnderstandingTab(id);
    return jsonOk(tab);
  } catch (err) {
    return jsonError(err);
  }
}
