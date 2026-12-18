import { corsOptions, jsonError, jsonOk } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function GET(request: Request): Promise<Response> {
  try {
    const workspace = await getScopedClient(request).getWorkspace();
    return jsonOk(workspace);
  } catch (err) {
    return jsonError(err);
  }
}
