import { intlTag, type Locale } from "@/shared/locale";
import { foldTurkish } from "@/shared/text";

/** The record the backend serves; see backend/internal/quake. */
export interface Earthquake {
  id: string;
  source: SourceId;
  occurredAt: string;
  magnitude: number;
  magnitudeType: string;
  depthKm: number | null;
  latitude: number;
  longitude: number;
  place: string;
  province: string | null;
  rawPlace: string;
  revised: boolean;
  /** The other sources' readings of the same event. */
  also?: Earthquake[];
}

export type SourceId = "kandilli" | "afad" | "emsc";

export type SourceState = "ok" | "stale" | "down";

export interface SourceStatus {
  source: SourceId;
  state: SourceState;
  fetchedAt: string | null;
  error: string | null;
}

export interface EarthquakeFeed {
  earthquakes: Earthquake[];
  sources: SourceStatus[];
  generatedAt: string;
}

export const SOURCES: readonly SourceId[] = ["kandilli", "afad", "emsc"];

export type MinMagnitude = 2 | 3 | 4 | 5;
export const MIN_MAGNITUDES: readonly MinMagnitude[] = [2, 3, 4, 5];

export interface FeedFilters {
  source: SourceId | null;
  minMagnitude: MinMagnitude | null;
  /** Only events this close to the reader, in km. */
  near: NearRadius | null;
}

export type NearRadius = 50 | 100 | 250;
export const NEAR_RADII: readonly NearRadius[] = [50, 100, 250];

export interface Position {
  latitude: number;
  longitude: number;
}

export const NO_FILTERS: FeedFilters = {
  source: null,
  minMagnitude: null,
  near: null,
};

type Params = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseFilters(params: Params): FeedFilters {
  const source = first(params.source) ?? first(params.kaynak);
  const min = Number(first(params.min));
  const near = Number(first(params.near));
  return {
    source: SOURCES.includes(source as SourceId) ? (source as SourceId) : null,
    minMagnitude: MIN_MAGNITUDES.includes(min as MinMagnitude)
      ? (min as MinMagnitude)
      : null,
    near: NEAR_RADII.includes(near as NearRadius) ? (near as NearRadius) : null,
  };
}

export type QuakeView = "map" | "table" | "grid";

const LEGACY_VIEW: Record<string, QuakeView> = {
  tablo: "table",
  izgara: "grid",
};

export function parseView(params: Params): QuakeView {
  const value = first(params.view);
  if (value === "table" || value === "grid") return value;
  return LEGACY_VIEW[first(params.gorunum) ?? ""] ?? "map";
}

export function filtersToSearch(
  filters: FeedFilters,
  view: QuakeView = "map",
): string {
  const params = new URLSearchParams();
  if (view !== "map") params.set("view", view);
  if (filters.source) params.set("source", filters.source);
  if (filters.minMagnitude) params.set("min", String(filters.minMagnitude));
  if (filters.near) params.set("near", String(filters.near));
  const search = params.toString();
  return search ? `?${search}` : "";
}

/** An event's own reading first, then the other sources'. */
export function readings(quake: Earthquake): Earthquake[] {
  return [quake, ...(quake.also ?? [])];
}

export function findEvent(
  list: Earthquake[],
  id: string,
): Earthquake | undefined {
  return list.find((quake) => readings(quake).some((r) => r.id === id));
}

/** The event as one source read it, or null when that source has no reading. */
function asSource(quake: Earthquake, source: SourceId): Earthquake | null {
  const all = readings(quake);
  const own = all.find((r) => r.source === source);
  if (!own || own === quake) return own ?? null;
  return { ...own, also: all.filter((r) => r !== own).map(withoutAlso) };
}

function withoutAlso({ also: _, ...quake }: Earthquake): Earthquake {
  return quake;
}

export function applyFilters(
  list: Earthquake[],
  filters: FeedFilters,
  position: Position | null = null,
): Earthquake[] {
  const found: Earthquake[] = [];
  for (const event of list) {
    const quake = filters.source ? asSource(event, filters.source) : event;
    if (!quake) continue;
    if (filters.minMagnitude && quake.magnitude < filters.minMagnitude) {
      continue;
    }
    // Until the reader's position is known there is nothing to measure from.
    if (
      filters.near &&
      position &&
      distanceKm(position, quake) > filters.near
    ) {
      continue;
    }
    found.push(quake);
  }
  return found;
}

export type MagnitudeTier = "minor" | "light" | "moderate" | "strong";

export function magnitudeTier(magnitude: number): MagnitudeTier {
  if (magnitude >= 5) return "strong";
  if (magnitude >= 4) return "moderate";
  if (magnitude >= 3) return "light";
  return "minor";
}

const formatters = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat>();

function dateFormat(
  locale: Locale,
  name: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}:date:${name}`;
  let format = formatters.get(key) as Intl.DateTimeFormat | undefined;
  if (!format) {
    format = new Intl.DateTimeFormat(intlTag(locale), {
      timeZone: "Europe/Istanbul",
      ...options,
    });
    formatters.set(key, format);
  }
  return format;
}

function numberFormat(
  locale: Locale,
  name: string,
  options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const key = `${locale}:number:${name}`;
  let format = formatters.get(key) as Intl.NumberFormat | undefined;
  if (!format) {
    format = new Intl.NumberFormat(intlTag(locale), options);
    formatters.set(key, format);
  }
  return format;
}

const TIER_LABEL: Record<Locale, Record<MagnitudeTier, string>> = {
  en: {
    minor: "Minor",
    light: "Light",
    moderate: "Moderate",
    strong: "Strong",
  },
  tr: { minor: "Küçük", light: "Hafif", moderate: "Orta", strong: "Güçlü" },
};

export function tierLabel(tier: MagnitudeTier, locale: Locale): string {
  return TIER_LABEL[locale][tier];
}

export const MAGNITUDE_TIERS: readonly MagnitudeTier[] = [
  "minor",
  "light",
  "moderate",
  "strong",
];

export function tierRange(tier: MagnitudeTier, locale: Locale): string {
  switch (tier) {
    case "minor":
      return "M<3";
    case "light":
      return `M3–${formatMagnitude(3.9, locale)}`;
    case "moderate":
      return `M4–${formatMagnitude(4.9, locale)}`;
    case "strong":
      return "M5+";
  }
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const AGO: Record<
  Locale,
  {
    now: string;
    unit: (n: number, unit: "m" | "h" | "d" | "mo" | "y") => string;
  }
> = {
  en: {
    now: "just now",
    unit: (n, unit) =>
      unit === "m"
        ? `${n} min ago`
        : unit === "h"
          ? `${n} h ago`
          : unit === "d"
            ? `${n} ${n === 1 ? "day" : "days"} ago`
            : unit === "mo"
              ? `${n} ${n === 1 ? "month" : "months"} ago`
              : `${n} ${n === 1 ? "year" : "years"} ago`,
  },
  tr: {
    now: "az önce",
    unit: (n, unit) =>
      `${n} ${{ m: "dk", h: "sa", d: "gün", mo: "ay", y: "yıl" }[unit]} önce`,
  },
};

export function relativeTime(
  iso: string,
  nowMs: number,
  locale: Locale,
): string {
  const ago = AGO[locale];
  const elapsed = Math.max(0, nowMs - Date.parse(iso));
  if (elapsed < MINUTE) return ago.now;
  if (elapsed < HOUR) return ago.unit(Math.floor(elapsed / MINUTE), "m");
  if (elapsed < DAY) return ago.unit(Math.floor(elapsed / HOUR), "h");
  if (elapsed < MONTH) return ago.unit(Math.floor(elapsed / DAY), "d");
  if (elapsed < YEAR) return ago.unit(Math.floor(elapsed / MONTH), "mo");
  return ago.unit(Math.floor(elapsed / YEAR), "y");
}

export function clockTime(iso: string, locale: Locale): string {
  return dateFormat(locale, "clock", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

function shortDate(iso: string, locale: Locale): string {
  return dateFormat(locale, "short", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function whenLabel(iso: string, nowMs: number, locale: Locale): string {
  return nowMs - Date.parse(iso) < DAY
    ? relativeTime(iso, nowMs, locale)
    : `${shortDate(iso, locale)} ${clockTime(iso, locale)}`;
}

export function quakeAnchor(id: string): string {
  return `quake-${id}`;
}

const SOURCE_LABEL: Record<SourceId, string> = {
  kandilli: "Kandilli",
  afad: "AFAD",
  emsc: "EMSC",
};

export function sourceLabel(source: SourceId): string {
  return SOURCE_LABEL[source];
}

/** Every agency reporting the event, by name. */
export function sourcesLabel(quake: Earthquake): string {
  return readings(quake)
    .map((r) => sourceLabel(r.source))
    .join(" · ");
}

export function formatMagnitude(magnitude: number, locale: Locale): string {
  return numberFormat(locale, "magnitude", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(magnitude);
}

export function formatDepth(km: number, locale: Locale): string {
  return `${numberFormat(locale, "depth", { maximumFractionDigits: 1 }).format(km)} km`;
}

export function formatCount(count: number, locale: Locale): string {
  return numberFormat(locale, "count", {}).format(count);
}

export function fullDateTime(iso: string, locale: Locale): string {
  return dateFormat(locale, "full", {
    day: "numeric",
    month: "long",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

const COMPASS: Record<
  Locale,
  [north: string, south: string, east: string, west: string]
> = {
  en: ["N", "S", "E", "W"],
  tr: ["K", "G", "D", "B"],
};

export function formatCoordinates(
  latitude: number,
  longitude: number,
  locale: Locale,
): string {
  const degree = numberFormat(locale, "degree", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const [n, s, e, w] = COMPASS[locale];
  return `${degree.format(Math.abs(latitude))}° ${latitude >= 0 ? n : s} · ${degree.format(Math.abs(longitude))}° ${longitude >= 0 ? e : w}`;
}

export type SortKey = "time" | "magnitude" | "depth";
export type SortDirection = "asc" | "desc";

export function sortEarthquakes(
  list: Earthquake[],
  key: SortKey,
  direction: SortDirection,
): Earthquake[] {
  const value = (quake: Earthquake) =>
    key === "time"
      ? Date.parse(quake.occurredAt)
      : key === "magnitude"
        ? quake.magnitude
        : (quake.depthKm ?? -1);
  const sign = direction === "asc" ? 1 : -1;
  return [...list].sort(
    (a, b) =>
      sign * (value(a) - value(b)) ||
      Date.parse(b.occurredAt) - Date.parse(a.occurredAt),
  );
}

const EARTH_RADIUS_KM = 6371;
const RADIAN = Math.PI / 180;

export function distanceKm(
  a: Pick<Earthquake, "latitude" | "longitude">,
  b: Pick<Earthquake, "latitude" | "longitude">,
): number {
  const dLat = (b.latitude - a.latitude) * RADIAN;
  const dLon = (b.longitude - a.longitude) * RADIAN;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * RADIAN) *
      Math.cos(b.latitude * RADIAN) *
      Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const NEARBY_KM = 50;

export function nearbyEarthquakes(
  list: Earthquake[],
  quake: Earthquake,
  radiusKm: number = NEARBY_KM,
): { quake: Earthquake; km: number }[] {
  const own = new Set(readings(quake).map((r) => r.id));
  return list
    .filter((other) => !readings(other).some((r) => own.has(r.id)))
    .map((other) => ({ quake: other, km: distanceKm(other, quake) }))
    .filter((entry) => entry.km <= radiusKm);
}

const REVISION_WINDOW_MS = 60_000;
const REVISION_WINDOW_DEG = 0.1;

export function newIds(
  previous: Earthquake[] | null,
  next: Earthquake[],
): Set<string> {
  if (!previous || previous.length === 0) return new Set();
  const seen = previous.flatMap(readings);
  const known = new Set(seen.map((q) => q.id));
  const newest = new Map<string, number>();
  for (const q of seen) {
    const at = Date.parse(q.occurredAt);
    newest.set(q.source, Math.max(newest.get(q.source) ?? -Infinity, at));
  }
  const isRevisionOfKnown = (q: Earthquake) =>
    seen.some(
      (p) =>
        p.source === q.source &&
        Math.abs(Date.parse(p.occurredAt) - Date.parse(q.occurredAt)) <=
          REVISION_WINDOW_MS &&
        Math.abs(p.latitude - q.latitude) <= REVISION_WINDOW_DEG &&
        Math.abs(p.longitude - q.longitude) <= REVISION_WINDOW_DEG,
    );
  return new Set(
    next
      .filter((q) => {
        // A preferred source catching up is not a new earthquake.
        if (readings(q).some((r) => known.has(r.id))) return false;
        const since = newest.get(q.source);
        if (since === undefined) return false;
        if (Date.parse(q.occurredAt) <= since) return false;
        return !(q.revised && isRevisionOfKnown(q));
      })
      .map((q) => q.id),
  );
}

export function matchesQuery(quake: Earthquake, query: string): boolean {
  const terms = foldTurkish(query).split(/\s+/).filter(Boolean);
  const text = foldTurkish(
    `${quake.place} ${quake.province ?? ""} ${quake.rawPlace} ${readings(quake)
      .map((r) => sourceLabel(r.source))
      .join(" ")}`,
  );
  return terms.every((term) => {
    const magnitude = Number(term.replace(",", "."));
    if (/^\d+([.,]\d+)?$/.test(term) && Number.isFinite(magnitude)) {
      return quake.magnitude >= magnitude;
    }
    return text.includes(term);
  });
}

const SEARCH_LIMIT = 50;

export function searchEarthquakes(
  list: Earthquake[],
  query: string,
  limit: number = SEARCH_LIMIT,
): Earthquake[] {
  const found: Earthquake[] = [];
  for (const quake of list) {
    if (found.length >= limit) break;
    if (matchesQuery(quake, query)) found.push(quake);
  }
  return found;
}

export const PROVINCES: readonly string[] = [
  "Adana",
  "Adıyaman",
  "Afyonkarahisar",
  "Ağrı",
  "Amasya",
  "Ankara",
  "Antalya",
  "Artvin",
  "Aydın",
  "Balıkesir",
  "Bilecik",
  "Bingöl",
  "Bitlis",
  "Bolu",
  "Burdur",
  "Bursa",
  "Çanakkale",
  "Çankırı",
  "Çorum",
  "Denizli",
  "Diyarbakır",
  "Edirne",
  "Elazığ",
  "Erzincan",
  "Erzurum",
  "Eskişehir",
  "Gaziantep",
  "Giresun",
  "Gümüşhane",
  "Hakkari",
  "Hatay",
  "Isparta",
  "Mersin",
  "İstanbul",
  "İzmir",
  "Kars",
  "Kastamonu",
  "Kayseri",
  "Kırklareli",
  "Kırşehir",
  "Kocaeli",
  "Konya",
  "Kütahya",
  "Malatya",
  "Manisa",
  "Kahramanmaraş",
  "Mardin",
  "Muğla",
  "Muş",
  "Nevşehir",
  "Niğde",
  "Ordu",
  "Rize",
  "Sakarya",
  "Samsun",
  "Siirt",
  "Sinop",
  "Sivas",
  "Tekirdağ",
  "Tokat",
  "Trabzon",
  "Tunceli",
  "Şanlıurfa",
  "Uşak",
  "Van",
  "Yozgat",
  "Zonguldak",
  "Aksaray",
  "Bayburt",
  "Karaman",
  "Kırıkkale",
  "Batman",
  "Şırnak",
  "Bartın",
  "Ardahan",
  "Iğdır",
  "Yalova",
  "Karabük",
  "Kilis",
  "Osmaniye",
  "Düzce",
];

export function provinceSlug(name: string): string {
  return foldTurkish(name).toLowerCase();
}

export function provinceFromSlug(slug: string): string | null {
  return PROVINCES.find((name) => provinceSlug(name) === slug) ?? null;
}
