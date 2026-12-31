import {
  type Earthquake,
  type MagnitudeTier,
  MIN_MAGNITUDES,
  PROVINCES,
  SOURCES,
} from "./model";

export const ARCHIVE_PAGE = 50;
export const STAT_DAYS = [7, 30, 90, 365] as const;

export interface ArchiveFilters {
  from: string;
  to: string;
  province: string;
  source: string;
  min: string;
  sort: "time" | "magnitude";
  view: "list" | "grid";
  page: number;
}

export interface ArchivePage {
  earthquakes: Earthquake[];
  total: number;
}

export interface Stats {
  total: number;
  /** When the oldest record in the archive happened. */
  since: string | null;
  days: { day: string; count: number; max: number }[];
  tiers: Record<MagnitudeTier, number>;
  provinces: { province: string; count: number; max: number }[];
  strongest: Earthquake | null;
}

type Params = Record<string, string | string[] | undefined>;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Reads the archive filters from the URL, dropping anything unusable. */
export function parseArchive(params: Params): ArchiveFilters {
  const get = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };
  const date = (key: string) =>
    DATE.test(get(key)) && !Number.isNaN(Date.parse(get(key))) ? get(key) : "";
  const page = Math.floor(Number(get("page")));
  return {
    from: date("from"),
    to: date("to"),
    province: PROVINCES.includes(get("province")) ? get("province") : "",
    source: (SOURCES as readonly string[]).includes(get("source"))
      ? get("source")
      : "",
    min: (MIN_MAGNITUDES as readonly number[]).includes(Number(get("min")))
      ? get("min")
      : "",
    sort: get("sort") === "magnitude" ? "magnitude" : "time",
    view: get("view") === "grid" ? "grid" : "list",
    page: page > 1 && page < 100_000 ? page : 1,
  };
}

/** The page's own URL for a set of filters. */
export function archiveSearch(filters: ArchiveFilters): string {
  const params = new URLSearchParams();
  for (const key of ["from", "to", "province", "source", "min"] as const) {
    if (filters[key]) params.set(key, filters[key]);
  }
  if (filters.sort !== "time") params.set("sort", filters.sort);
  if (filters.view === "grid") params.set("view", "grid");
  if (filters.page > 1) params.set("page", String(filters.page));
  const search = params.toString();
  return search ? `?${search}` : "";
}

/** The backend's query for the same filters; days are Türkiye's days. */
export function archiveQuery(filters: ArchiveFilters): URLSearchParams {
  const params = new URLSearchParams({
    sort: filters.sort,
    limit: String(ARCHIVE_PAGE),
    offset: String((filters.page - 1) * ARCHIVE_PAGE),
  });
  if (filters.from) params.set("from", `${filters.from}T00:00:00+03:00`);
  if (filters.to) params.set("to", `${filters.to}T23:59:59+03:00`);
  if (filters.province) params.set("province", filters.province);
  if (filters.source) params.set("source", filters.source);
  if (filters.min) params.set("minMag", filters.min);
  return params;
}

/** One entry per day of the period, the quiet ones included. */
export function fillDays(
  days: Stats["days"],
  count: number,
  now: number,
): Stats["days"] {
  const known = new Map(days.map((d) => [d.day, d]));
  const TURKEY = 3 * 3_600_000;
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(now + TURKEY - (count - 1 - i) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    return known.get(day) ?? { day, count: 0, max: 0 };
  });
}

/** Sums runs of seven days, so a year still has bars wide enough to see. */
export function byWeek(days: Stats["days"]): Stats["days"] {
  const weeks: Stats["days"] = [];
  // Counted from the end, so the latest week is always a whole one.
  for (let end = days.length; end > 0; end -= 7) {
    const week = days.slice(Math.max(0, end - 7), end);
    weeks.unshift({
      day: week[0]!.day,
      count: week.reduce((sum, d) => sum + d.count, 0),
      max: Math.max(...week.map((d) => d.max)),
    });
  }
  return weeks;
}
