import { proxy } from "@/shared/proxy";
import { forbidden, fromThisSite } from "@/shared/same-origin";

export const dynamic = "force-dynamic";

export function GET(request: Request): Promise<Response> {
  if (!fromThisSite(request)) return Promise.resolve(forbidden());
  return proxy(request, "/v1/stream");
}
