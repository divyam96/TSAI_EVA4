import { CreateThemeInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const input = CreateThemeInputSchema.parse(await parseJsonBody(request));
    const theme = await getScopedClient(request).createTheme(input);
    return jsonOk(theme, 201);
  } catch (err) {
    return jsonError(err);
  }
}
