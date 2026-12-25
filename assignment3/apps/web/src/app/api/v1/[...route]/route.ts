import { handleApiV1Request } from "@/server/router";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ route: string[] }>;
};

async function dispatch(request: Request, context: RouteContext): Promise<Response> {
  const { route } = await context.params;
  return handleApiV1Request(request, route ?? []);
}

export const GET = dispatch;
export const POST = dispatch;
export const PATCH = dispatch;
export const PUT = dispatch;
export const DELETE = dispatch;
export const OPTIONS = dispatch;
