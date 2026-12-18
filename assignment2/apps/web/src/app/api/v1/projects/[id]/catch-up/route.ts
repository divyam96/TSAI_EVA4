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
    const brief = await getScopedClient(request).getCatchUpBrief(id);
    return jsonOk(brief);
  } catch (err) {
    return jsonError(err);
  }
}
