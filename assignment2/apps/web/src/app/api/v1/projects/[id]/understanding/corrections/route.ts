import { QueinbContractError, SaveCorrectionInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await context.params;
    const body = SaveCorrectionInputSchema.parse(await parseJsonBody(request));
    const tab = await getScopedClient(request).saveUnderstandingCorrection(
      id,
      body.statementId,
      body.action,
      body.userText
    );
    return jsonOk(tab);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const statementId = url.searchParams.get("statementId")?.trim();
    if (!statementId) {
      throw new QueinbContractError("VALIDATION_ERROR", "statementId query param is required.");
    }
    const tab = await getScopedClient(request).clearUnderstandingCorrection(id, statementId);
    return jsonOk(tab);
  } catch (err) {
    return jsonError(err);
  }
}
