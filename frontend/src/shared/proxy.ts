import "server-only";

import { BACKEND_URL } from "./backend";

/** Passes a GET through to the backend, keeping its query and its stream. */
export async function proxy(request: Request, path: string): Promise<Response> {
  try {
    const response = await fetch(
      `${BACKEND_URL}${path}${new URL(request.url).search}`,
      { cache: "no-store", signal: request.signal },
    );
    return new Response(response.body, {
      status: response.status,
      headers: {
        "Cache-Control": "no-store, no-transform",
        "Content-Type":
          response.headers.get("Content-Type") ?? "application/json",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return Response.json({ error: "backend" }, { status: 502 });
  }
}
