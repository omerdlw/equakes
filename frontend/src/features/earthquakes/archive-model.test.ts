import { describe, expect, test } from "vitest";
import {
  archiveQuery,
  archiveSearch,
  byWeek,
  fillDays,
  parseArchive,
} from "./archive-model";

describe("archive filters", () => {
  test("drops what it can't use", () => {
    expect(
      parseArchive({
        from: "yesterday",
        province: "Atlantis",
        source: "usgs",
        min: "9",
        page: "-2",
      }),
    ).toEqual({
      from: "",
      to: "",
      province: "",
      source: "",
      min: "",
      sort: "time",
      view: "list",
      page: 1,
    });
  });
  test("round-trips and asks the backend in Türkiye's days", () => {
    const filters = parseArchive({
      from: "2026-12-01",
      to: "2026-12-02",
      province: "İzmir",
      min: "3",
      view: "grid",
      page: "3",
    });
    expect(
      parseArchive(
        Object.fromEntries(new URLSearchParams(archiveSearch(filters))),
      ),
    ).toEqual(filters);
    expect(filters.view).toBe("grid");
    const query = archiveQuery(filters);
    expect(query.get("from")).toBe("2026-12-01T00:00:00+03:00");
    expect(query.get("to")).toBe("2026-12-02T23:59:59+03:00");
    expect(query.get("offset")).toBe("100");
    expect(query.get("minMag")).toBe("3");
  });
});

test("fillDays keeps quiet days, by Istanbul's calendar", () => {
  const days = fillDays(
    [{ day: "2026-12-23", count: 4, max: 3 }],
    3,
    Date.parse("2026-12-23T22:00:00Z"),
  );
  expect(days.map((d) => [d.day, d.count])).toEqual([
    ["2026-12-22", 0],
    ["2026-12-23", 4],
    ["2026-12-24", 0],
  ]);
});

test("byWeek sums seven days, ending on a whole week", () => {
  const days = Array.from({ length: 9 }, (_, i) => ({
    day: `2026-12-0${i + 1}`,
    count: 1,
    max: i,
  }));
  expect(byWeek(days)).toEqual([
    { day: "2026-12-01", count: 2, max: 1 },
    { day: "2026-12-03", count: 7, max: 8 },
  ]);
});
