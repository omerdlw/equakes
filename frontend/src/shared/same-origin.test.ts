import { expect, test } from "vitest";
import { fromThisSite } from "./same-origin";

const from = (headers: Record<string, string>) =>
  fromThisSite(new Request("http://host:3000/api/earthquakes", { headers }));

test("lets the site's own pages in", () => {
  expect(from({ "sec-fetch-site": "same-origin" })).toBe(true);
  expect(from({ host: "host:3000", referer: "http://host:3000/" })).toBe(true);
});

test("keeps everyone else out", () => {
  expect(from({})).toBe(false);
  expect(from({ "sec-fetch-site": "none" })).toBe(false);
  expect(from({ "sec-fetch-site": "cross-site" })).toBe(false);
  expect(from({ host: "host:3000", referer: "http://other.test/" })).toBe(
    false,
  );
});
