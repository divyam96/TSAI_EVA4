import { corsOptions, jsonError, jsonOk } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const privateOnly = url.searchParams.get("privateOnly") === "true";
    const cards = await getScopedClient(request).getAllMyCards({ privateOnly });
    return jsonOk({ cards });
  } catch (err) {
    return jsonError(err);
  }
}
