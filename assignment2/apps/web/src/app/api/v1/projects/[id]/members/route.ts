import { InviteMemberInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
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
    const members = await getScopedClient(request).getProjectMembers(id);
    return jsonOk({ members });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await context.params;
    const body = InviteMemberInputSchema.parse(await parseJsonBody(request));
    const member = await getScopedClient(request).inviteProjectMember(
      id,
      body.email,
      body.role,
      body.displayName
    );
    return jsonOk(member, 201);
  } catch (err) {
    return jsonError(err);
  }
}
