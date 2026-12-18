import { CreateTaskInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const input = CreateTaskInputSchema.parse(await parseJsonBody(request));
    const task = await getScopedClient(request).createTask(input);
    return jsonOk(task, 201);
  } catch (err) {
    return jsonError(err);
  }
}
