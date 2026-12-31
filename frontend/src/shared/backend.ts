import "server-only";

/** Where the Go service listens; the browser never calls it directly. */
export const BACKEND_URL = (
  process.env.BACKEND_URL || "http://127.0.0.1:8080"
).replace(/\/+$/, "");
