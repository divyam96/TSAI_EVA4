import { UpdatePrivacyInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function GET(request: Request): Promise<Response> {
  try {
    const settings = await getScopedClient(request).getPrivacySettings();
    return jsonOk(settings);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PUT(request: Request): Promise<Response> {
  try {
    const body = UpdatePrivacyInputSchema.parse(await parseJsonBody(request));
    const updated = await getScopedClient(request).updatePrivacySettings(body);
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}
