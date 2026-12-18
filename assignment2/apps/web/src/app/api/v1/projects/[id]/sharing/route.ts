import { UpdateSharingInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await context.params;
    const body = UpdateSharingInputSchema.parse(await parseJsonBody(request));
    const updated = await getScopedClient(request).updateProjectSharing(id, body.visibility);
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}
