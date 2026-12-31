import { describe, expect, test } from "vitest";
import type { Earthquake, SourceId } from "./model";
import {
  applyFilters,
  findEvent,
  provinceFromSlug,
  provinceSlug,
  PROVINCES,
  sourcesLabel,
  distanceKm,
  formatCoordinates,
  nearbyEarthquakes,
  parseView,
  searchEarthquakes,
  sortEarthquakes,
  formatDepth,
  clockTime,
  filtersToSearch,
  magnitudeTier,
  matchesQuery,
  newIds,
  parseFilters,
  relativeTime,
  sourceLabel,
} from "./model";

function quake(
  over: Partial<Earthquake> & { source?: SourceId } = {},
): Earthquake {
  const occurredAt = over.occurredAt ?? "2026-11-24T12:31:42.000Z";
  const source = over.source ?? "kandilli";
  return {
    id: `${source}-${occurredAt}`,
    source,
    occurredAt,
    magnitude: 2,
    magnitudeType: "ML",
    depthKm: 7,
    latitude: 38,
    longitude: 30,
    place: "Kazandere-Goksun (Kahramanmaraş)",
    province: "Kahramanmaraş",
    rawPlace: "KAZANDERE-GOKSUN (KAHRAMANMARAS)",
    revised: false,
    ...over,
  };
}

describe("filters", () => {
  test("parses the URL parameters", () => {
    expect(parseFilters({ kaynak: "afad", min: "3" })).toEqual({
      source: "afad",
      minMagnitude: 3,
      near: null,
    });
  });
  test("ignores unknown values", () => {
    expect(parseFilters({ kaynak: "x", min: "7" })).toEqual({
      source: null,
      minMagnitude: null,
      near: null,
    });
    expect(parseFilters({ kaynak: ["afad", "kandilli"] })).toEqual({
      source: "afad",
      minMagnitude: null,
      near: null,
    });
  });
  test("round-trips through the query string", () => {
    for (const filters of [
      { source: null, minMagnitude: null, near: null },
      { source: "afad", minMagnitude: 3, near: null },
      { source: "kandilli", minMagnitude: null, near: 100 },
    ] as const) {
      const search = filtersToSearch(filters);
      expect(
        parseFilters(Object.fromEntries(new URLSearchParams(search))),
      ).toEqual(filters);
    }
    expect(
      filtersToSearch({ source: null, minMagnitude: null, near: null }),
    ).toBe("");
    expect(
      filtersToSearch({ source: "afad", minMagnitude: 3, near: null }),
    ).toBe("?source=afad&min=3");
    expect(parseFilters({ kaynak: "afad" }).source).toBe("afad");
  });
  test("applies source and minimum magnitude", () => {
    const list = [
      quake({ magnitude: 4.1 }),
      quake({ source: "afad", magnitude: 2.9 }),
      quake({ source: "afad", magnitude: 3 }),
    ];
    expect(
      applyFilters(list, { source: "afad", minMagnitude: 3, near: null }),
    ).toEqual([list[2]]);
    expect(
      applyFilters(list, { source: null, minMagnitude: null, near: null }),
    ).toEqual(list);
  });
});

test("magnitudeTier", () => {
  expect([2.9, 3, 4.0, 4.9, 5, 7.8].map(magnitudeTier)).toEqual([
    "minor",
    "light",
    "moderate",
    "moderate",
    "strong",
    "strong",
  ]);
});

describe("relativeTime", () => {
  const at = Date.parse("2026-11-24T12:00:00.000Z");
  const iso = (ms: number) => new Date(at - ms).toISOString();
  test("never goes negative under clock skew", () => {
    expect(relativeTime(iso(-5_000), at, "tr")).toBe("az önce");
  });
  test("speaks English by default", () => {
    expect(relativeTime(iso(30_000), at, "en")).toBe("just now");
    expect(relativeTime(iso(3 * 60_000), at, "en")).toBe("3 min ago");
    expect(relativeTime(iso(26 * 3_600_000), at, "en")).toBe("1 day ago");
    expect(relativeTime(iso(50 * 3_600_000), at, "en")).toBe("2 days ago");
  });
  test("labels each range", () => {
    expect(relativeTime(iso(30_000), at, "tr")).toBe("az önce");
    expect(relativeTime(iso(3 * 60_000), at, "tr")).toBe("3 dk önce");
    expect(relativeTime(iso((2 * 60 + 5) * 60_000), at, "tr")).toBe(
      "2 sa önce",
    );
    expect(relativeTime(iso(26 * 3_600_000), at, "tr")).toBe("1 gün önce");
  });
});

test("clockTime shows Istanbul time", () => {
  expect(clockTime("2026-11-24T12:31:42.000Z", "tr")).toBe("15:31");
  expect(clockTime("2026-11-24T12:31:42.000Z", "en")).toBe("15:31");
});

describe("newIds", () => {
  const older = quake({ occurredAt: "2026-11-24T12:00:00.000Z" });
  const newest = quake({ occurredAt: "2026-11-24T12:10:00.000Z" });
  test("highlights nothing on first load", () => {
    expect(newIds(null, [newest, older]).size).toBe(0);
  });
  test("highlights only records later than the previous newest", () => {
    const later = quake({ occurredAt: "2026-11-24T12:20:00.000Z" });
    expect([...newIds([newest, older], [later, newest, older])]).toEqual([
      later.id,
    ]);
  });
  test("a source coming back from down does not flag its backlog", () => {
    const afad = quake({
      occurredAt: "2026-11-24T12:00:00.000Z",
      source: "afad",
    });
    const kandilliBacklog = quake({ occurredAt: "2026-11-24T12:20:00.000Z" });
    expect(newIds([afad], [kandilliBacklog, afad]).size).toBe(0);
  });
  test("each source is compared with its own newest record", () => {
    const afad = quake({
      occurredAt: "2026-11-24T12:30:00.000Z",
      source: "afad",
    });
    const kandilli = quake({ occurredAt: "2026-11-24T12:00:00.000Z" });
    const kandilliNew = quake({ occurredAt: "2026-11-24T12:10:00.000Z" });
    expect([
      ...newIds([afad, kandilli], [afad, kandilliNew, kandilli]),
    ]).toEqual([kandilliNew.id]);
  });
  test("a revision that moves the origin time later is not new", () => {
    const first = quake({
      occurredAt: "2026-11-24T12:10:00.000Z",
      source: "afad",
    });
    const moved = quake({
      occurredAt: "2026-11-24T12:10:20.000Z",
      source: "afad",
      latitude: 38.05,
      revised: true,
    });
    expect(newIds([first], [moved]).size).toBe(0);
  });
  test("a revised record far from the previous ones is still new", () => {
    const first = quake({
      occurredAt: "2026-11-24T12:10:00.000Z",
      source: "afad",
    });
    const other = quake({
      occurredAt: "2026-11-24T12:15:00.000Z",
      source: "afad",
      latitude: 40,
      revised: true,
    });
    expect([...newIds([first], [other, first])]).toEqual([other.id]);
  });
  test("a revision or a backfilled record is not new", () => {
    const revised = { ...newest, magnitude: 3.4, revised: true };
    expect(newIds([newest, older], [revised, older]).size).toBe(0);
    const backfilled = quake({
      occurredAt: "2026-11-24T12:05:00.000Z",
      source: "afad",
    });
    expect(newIds([newest, older], [newest, backfilled, older]).size).toBe(0);
  });
});

describe("matchesQuery", () => {
  const q = quake({ magnitude: 4.2 });
  test("matches place text with or without Turkish letters", () => {
    expect(matchesQuery(q, "goksun")).toBe(true);
    expect(matchesQuery(q, "maraş")).toBe(true);
    expect(matchesQuery(q, "MARAS")).toBe(true);
    expect(matchesQuery(q, "izmir")).toBe(false);
  });
  test("treats a number as a minimum magnitude", () => {
    expect(matchesQuery(q, "4")).toBe(true);
    expect(matchesQuery(q, "4,5")).toBe(false);
  });
  test("matches by source", () => {
    expect(matchesQuery(quake({ source: "afad" }), "afad")).toBe(true);
    expect(matchesQuery(q, "afad")).toBe(false);
  });
  test("an empty query matches everything", () => {
    expect(matchesQuery(q, "  ")).toBe(true);
  });
});

test("sourceLabel", () => {
  expect(sourceLabel("kandilli")).toBe("Kandilli");
  expect(sourceLabel("afad")).toBe("AFAD");
});

test("formatDepth follows the locale's decimal mark", () => {
  expect(formatDepth(6.8, "tr")).toBe("6,8 km");
  expect(formatDepth(7, "tr")).toBe("7 km");
  expect(formatDepth(6.82, "tr")).toBe("6,8 km");
  expect(formatDepth(6.82, "en")).toBe("6.8 km");
});

describe("searchEarthquakes", () => {
  const list = Array.from({ length: 80 }, (_, i) =>
    quake({
      occurredAt: new Date(Date.UTC(2026, 10, 24, 12, 0, 80 - i)).toISOString(),
      magnitude: i % 2 ? 4.5 : 1.2,
    }),
  );
  test("keeps feed order and caps the results at 50", () => {
    const found = searchEarthquakes(list, "maras");
    expect(found).toHaveLength(50);
    expect(found[0]).toBe(list[0]);
  });
  test("combines place and magnitude terms", () => {
    expect(
      searchEarthquakes(list, "goksun 4").every((q) => q.magnitude >= 4),
    ).toBe(true);
    expect(searchEarthquakes(list, "goksun 4")).toHaveLength(40);
  });
  test("an empty query lists the newest records", () => {
    expect(searchEarthquakes(list, "")).toHaveLength(50);
  });
});

describe("views", () => {
  test("the map is the default", () => {
    expect(parseView({})).toBe("map");
    expect(parseView({ gorunum: "nope" })).toBe("map");
    expect(parseView({ gorunum: "tablo" })).toBe("table");
    expect(parseView({ gorunum: ["izgara"] })).toBe("grid");
    expect(parseView({ view: "table" })).toBe("table");
    expect(parseView({ view: ["grid"] })).toBe("grid");
  });

  test("only a non-default view goes in the URL", () => {
    const filters = { source: "afad", minMagnitude: 3, near: null } as const;
    expect(filtersToSearch(filters)).toBe("?source=afad&min=3");
    expect(filtersToSearch(filters, "map")).toBe("?source=afad&min=3");
    expect(filtersToSearch(filters, "grid")).toBe(
      "?view=grid&source=afad&min=3",
    );
    expect(
      filtersToSearch(
        { source: null, minMagnitude: null, near: null },
        "table",
      ),
    ).toBe("?view=table");
  });
});

describe("sortEarthquakes", () => {
  const a = quake({ occurredAt: "2026-11-24T10:00:00.000Z", magnitude: 3 });
  const b = quake({
    occurredAt: "2026-11-24T11:00:00.000Z",
    magnitude: 5,
    depthKm: null,
  });
  const c = quake({
    occurredAt: "2026-11-24T12:00:00.000Z",
    magnitude: 3,
    depthKm: 20,
  });

  test("sorts by each key both ways, newest first on ties", () => {
    expect(sortEarthquakes([a, b, c], "time", "desc")).toEqual([c, b, a]);
    expect(sortEarthquakes([a, b, c], "magnitude", "desc")).toEqual([b, c, a]);
    expect(sortEarthquakes([a, b, c], "magnitude", "asc")).toEqual([c, a, b]);
    expect(sortEarthquakes([a, b, c], "depth", "asc")).toEqual([b, a, c]);
  });

  test("does not mutate the list", () => {
    const list = [a, b, c];
    sortEarthquakes(list, "time", "desc");
    expect(list).toEqual([a, b, c]);
  });
});

describe("geography", () => {
  test("measures great-circle distance", () => {
    const km = distanceKm(
      { latitude: 41.01, longitude: 28.98 },
      { latitude: 39.93, longitude: 32.86 },
    );
    expect(km).toBeGreaterThan(340);
    expect(km).toBeLessThan(360);
  });

  test("formats coordinates per locale", () => {
    expect(formatCoordinates(38.123, 30.456, "tr")).toBe("38,12° K · 30,46° D");
    expect(formatCoordinates(-1.5, -2, "tr")).toBe("1,50° G · 2,00° B");
    expect(formatCoordinates(38.123, 30.456, "en")).toBe("38.12° N · 30.46° E");
  });

  test("lists nearby events, never the event's own readings", () => {
    const own = quake({ source: "afad" });
    const k = quake({ occurredAt: "2026-11-24T10:00:00.000Z", also: [own] });
    const near = quake({
      occurredAt: "2026-11-24T09:00:00.000Z",
      latitude: 38.2,
    });
    const far = quake({ occurredAt: "2026-11-24T08:00:00.000Z", latitude: 39 });
    const found = nearbyEarthquakes([k, near, far], own);
    expect(found.map((entry) => entry.quake)).toEqual([near]);
    expect(found[0]!.km).toBeGreaterThan(20);
  });
});

describe("merged events", () => {
  const afad = quake({ source: "afad", magnitude: 3.2 });
  const emsc = quake({ source: "emsc", magnitude: 2.8 });
  const event = quake({ magnitude: 2.9, also: [afad, emsc] });
  const none = { source: null, minMagnitude: null, near: null } as const;

  test("a source filter shows that source's reading", () => {
    const [found] = applyFilters([event], {
      ...none,
      source: "afad",
      minMagnitude: 3,
    });
    expect(found!.id).toBe(afad.id);
    expect(found!.also!.map((q) => q.source)).toEqual(["kandilli", "emsc"]);
    expect(applyFilters([quake()], { ...none, source: "emsc" })).toEqual([]);
  });
  test("filters by distance once the position is known", () => {
    const filters = { ...none, near: 50 } as const;
    expect(applyFilters([event], filters)).toHaveLength(1);
    expect(
      applyFilters([event], filters, { latitude: 41, longitude: 29 }),
    ).toHaveLength(0);
  });
  test("is found by any reading and labelled by all of them", () => {
    expect(findEvent([event], emsc.id)).toBe(event);
    expect(sourcesLabel(event)).toBe("Kandilli · AFAD · EMSC");
    expect(matchesQuery(event, "emsc")).toBe(true);
  });
  test("a preferred source catching up is not a new event", () => {
    const alone = quake({
      source: "afad",
      occurredAt: "2026-11-24T12:31:40.000Z",
    });
    const before = [quake({ occurredAt: "2026-11-24T12:00:00.000Z" }), alone];
    const after = [quake({ also: [alone] }), before[0]!];
    expect(newIds(before, after).size).toBe(0);
  });
});

test("province slugs round-trip", () => {
  expect(PROVINCES).toHaveLength(81);
  expect(provinceSlug("Şanlıurfa")).toBe("sanliurfa");
  for (const name of PROVINCES) {
    expect(provinceFromSlug(provinceSlug(name))).toBe(name);
  }
  expect(provinceFromSlug("atlantis")).toBeNull();
});

describe("long ago and between", () => {
  const now = Date.parse("2026-11-24T12:00:00Z");
  const ago = (days: number) => new Date(now - days * 86_400_000).toISOString();
  test("relative time grows into months and years", async () => {
    const { relativeTime } = await import("./model");
    expect(relativeTime(ago(3), now, "tr")).toBe("3 gün önce");
    expect(relativeTime(ago(65), now, "tr")).toBe("2 ay önce");
    expect(relativeTime(ago(3 * 365 + 10), now, "tr")).toBe("3 yıl önce");
  });
  test("a recent record says how long ago, an old one its day", async () => {
    const { whenLabel } = await import("./model");
    expect(whenLabel(ago(0.5), now, "tr")).toBe("12 sa önce");
    expect(whenLabel("2023-02-06T01:17:32.000Z", now, "tr")).toBe(
      "6 Şub 2023 04:17",
    );
  });
});
