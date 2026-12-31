import { getFeed } from "@/features/earthquakes/server";
import { forbidden, fromThisSite } from "@/shared/same-origin";

export async function GET(request: Request): Promise<Response> {
  if (!fromThisSite(request)) return forbidden();
  return Response.json(await getFeed(), {
    headers: { "Cache-Control": "no-store" },
  });
}
