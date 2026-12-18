import { ProjectRoleSchema } from "@queinb/contracts";
import { z } from "zod";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

const RoleBodySchema = z.object({ role: ProjectRoleSchema });

export function OPTIONS(): Response {
  return corsOptions();
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
): Promise<Response> {
  try {
    const { id, memberId } = await context.params;
    const body = RoleBodySchema.parse(await parseJsonBody(request));
    const updated = await getScopedClient(request).updateProjectMemberRole(
      id,
      memberId,
      body.role
    );
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
): Promise<Response> {
  try {
    const { id, memberId } = await context.params;
    await getScopedClient(request).removeProjectMember(id, memberId);
    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
