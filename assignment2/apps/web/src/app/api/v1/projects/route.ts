import { CreateProjectInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const input = CreateProjectInputSchema.parse(await parseJsonBody(request));
    const project = await getScopedClient(request).createProject(input);
    return jsonOk(project, 201);
  } catch (err) {
    return jsonError(err);
  }
}
