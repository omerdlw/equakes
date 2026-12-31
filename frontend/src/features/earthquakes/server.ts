import "server-only";

import { BACKEND_URL } from "@/shared/backend";
import {
  type ArchiveFilters,
  type ArchivePage,
  archiveQuery,
  type Stats,
} from "./archive-model";
import { type EarthquakeFeed, SOURCES } from "./model";

const TIMEOUT_MS = 10_000;

/** The last 24 hours. An unreachable backend reads as both sources down. */
export async function getFeed(): Promise<EarthquakeFeed> {
  try {
    const response = await fetch(`${BACKEND_URL}/v1/feed`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return (await response.json()) as EarthquakeFeed;
  } catch {}
  return {
    earthquakes: [],
    sources: SOURCES.map((source) => ({
      source,
      state: "down",
      fetchedAt: null,
      error: "backend",
    })),
    generatedAt: new Date().toISOString(),
  };
}

async function read<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return (await response.json()) as T;
  } catch {}
  return null;
}

export function getArchive(
  filters: ArchiveFilters,
): Promise<ArchivePage | null> {
  return read(`/v1/earthquakes?${archiveQuery(filters)}`);
}

export function getStats(days: number, province = ""): Promise<Stats | null> {
  const params = new URLSearchParams({
    from: new Date(Date.now() - days * 86_400_000).toISOString(),
  });
  if (province) params.set("province", province);
  return read(`/v1/stats?${params}`);
}

/** The request's clock, so server and browser draw the same days. */
export const serverNow = (): number => Date.now();
