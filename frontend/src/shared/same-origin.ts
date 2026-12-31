/**
 * Whether a request comes from this site's own pages. It keeps the data routes
 * from being opened directly or used by other sites; a client that forges
 * these headers still gets through, so it is not authentication.
 */
export function fromThisSite({ headers }: Request): boolean {
  const site = headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  // Browsers leave Sec-Fetch-* out over plain HTTP on a network address.
  try {
    return new URL(headers.get("referer") ?? "").host === headers.get("host");
  } catch {
    return false;
  }
}

export const forbidden = (): Response => new Response(null, { status: 403 });
