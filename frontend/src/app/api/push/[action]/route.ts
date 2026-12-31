import { BACKEND_URL } from "@/shared/backend";
import { proxy } from "@/shared/proxy";
import { forbidden, fromThisSite } from "@/shared/same-origin";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ action: string }> };

export async function GET(request: Request, context: Context) {
  if (!fromThisSite(request)) return forbidden();
  if ((await context.params).action !== "key") {
    return new Response(null, { status: 404 });
  }
  return proxy(request, "/v1/push/key");
}

export async function POST(request: Request, context: Context) {
  if (!fromThisSite(request)) return forbidden();
  const { action } = await context.params;
  if (action !== "subscribe" && action !== "unsubscribe") {
    return new Response(null, { status: 404 });
  }
  const body = await request.text();
  if (body.length > 8_192) return new Response(null, { status: 413 });
  try {
    const response = await fetch(`${BACKEND_URL}/v1/push/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
    });
    return new Response(response.body, { status: response.status });
  } catch {
    return Response.json({ error: "backend" }, { status: 502 });
  }
}
