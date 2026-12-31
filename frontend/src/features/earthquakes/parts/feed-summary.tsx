"use client";

import { type JSX, useMemo } from "react";
import { Bone, filler } from "./bone";
import { cn } from "@/design/tokens";
import { useCopy } from "../copy";
import {
  clockTime,
  type Earthquake,
  formatCount,
  formatMagnitude,
  magnitudeTier,
  type MagnitudeTier,
  relativeTime,
} from "../model";
import { Magnitude } from "./magnitude";

const HOUR = 3_600_000;
const HOURS = 24;

const TIER_BAR: Record<MagnitudeTier, string> = {
  minor: "bg-content-quaternary/60",
  light: "bg-mag-light",
  moderate: "bg-mag-moderate",
  strong: "bg-mag-strong",
};

export function FeedHeadline({
  now,
  quakes,
  total,
}: {
  now: number;
  quakes: Earthquake[];
  total: number;
}): JSX.Element {
  const { locale, t } = useCopy();
  const latest = quakes[0] ?? null;
  const strongest = quakes.reduce<Earthquake | null>(
    (max, q) => (max === null || q.magnitude > max.magnitude ? q : max),
    null,
  );
  const felt = quakes.filter((q) => q.magnitude >= 4).length;

  if (quakes.length === 0 && total > 0) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-heading font-semibold text-balance text-content">
          {t.headline.filtered}
        </h1>
        <p className="max-w-3xl text-body text-pretty text-content-tertiary">
          {t.headline.filteredTotal(formatCount(total, locale))}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-heading font-semibold text-balance text-content">
        {quakes.length === 0
          ? t.headline.none
          : quakes.length === 1
            ? t.headline.one
            : t.headline.count(formatCount(quakes.length, locale))}
      </h1>
      {latest && strongest ? (
        <p className="max-w-3xl text-body text-pretty text-content-tertiary">
          {t.headline.latest}:{" "}
          <span className="text-content-secondary">{latest.place}</span>,{" "}
          {relativeTime(latest.occurredAt, now, locale)}. {t.headline.strongest}
          : <Magnitude value={strongest.magnitude} />{" "}
          <span className="text-content-secondary">{strongest.place}</span>,{" "}
          {relativeTime(strongest.occurredAt, now, locale)}.
          {felt > 0 ? ` ${t.headline.felt(felt)}` : ""}
        </p>
      ) : null}
    </div>
  );
}

interface Bucket {
  start: number;
  count: number;
  strongest: number | null;
}

export const ActivityStrip = HourBars;

/** One bar per hour of the last day, coloured by the hour's strongest. */
export function HourBars({
  compact = false,
  now,
  quakes,
}: {
  compact?: boolean;
  now: number;
  quakes: Earthquake[];
}): JSX.Element {
  const { locale, t } = useCopy();
  const buckets = useMemo(() => {
    const top = Math.floor(now / HOUR) * HOUR;
    const list: Bucket[] = Array.from({ length: HOURS }, (_, i) => ({
      start: top - (HOURS - 1 - i) * HOUR,
      count: 0,
      strongest: null,
    }));
    const first = list[0]!.start;
    for (const quake of quakes) {
      const index = Math.floor((Date.parse(quake.occurredAt) - first) / HOUR);
      const bucket = list[Math.min(HOURS - 1, index)];
      if (!bucket || index < 0) continue;
      bucket.count += 1;
      if (bucket.strongest === null || quake.magnitude > bucket.strongest) {
        bucket.strongest = quake.magnitude;
      }
    }
    return list;
  }, [now, quakes]);

  const peak = Math.max(1, ...buckets.map((b) => b.count));
  const busiest = buckets.reduce((a, b) => (b.count > a.count ? b : a));
  const hour = (start: number) =>
    clockTime(new Date(start).toISOString(), locale);

  return (
    <figure className={cn("flex flex-col", compact ? "gap-1" : "gap-2")}>
      <div
        aria-label={t.strip.label(hour(busiest.start), busiest.count)}
        className={cn(
          "flex items-end gap-0.5",
          compact ? "h-8" : "h-16 sm:gap-1",
        )}
        role="img"
      >
        {buckets.map((bucket) => (
          <span
            className="flex h-full flex-1 items-end"
            key={bucket.start}
            title={
              bucket.strongest === null
                ? t.strip.empty(hour(bucket.start))
                : t.strip.bar(
                    hour(bucket.start),
                    bucket.count,
                    formatMagnitude(bucket.strongest, locale),
                  )
            }
          >
            <span
              className={cn(
                "w-full rounded-t-mark",
                bucket.strongest === null
                  ? "h-px bg-border"
                  : TIER_BAR[magnitudeTier(bucket.strongest)],
              )}
              style={
                bucket.strongest === null
                  ? undefined
                  : {
                      height: `${Math.max(6, Math.round((bucket.count / peak) * 100))}%`,
                    }
              }
            />
          </span>
        ))}
      </div>
      <figcaption className="flex justify-between text-caption text-content-quaternary tabular-nums">
        <span>{hour(buckets[0]!.start)}</span>
        <span>{hour(buckets[HOURS / 2]!.start)}</span>
        <span>{t.strip.now}</span>
      </figcaption>
    </figure>
  );
}

export function FeedHeadlineSkeleton(): JSX.Element {
  const { t } = useCopy();
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      <div className="text-heading font-semibold text-balance">
        <Bone>{t.headline.count("000")}</Bone>
      </div>
      <p className="max-w-3xl text-body text-pretty">
        <Bone>{filler(78)}</Bone>
      </p>
    </div>
  );
}

const BAR_HEIGHTS = [
  24, 24, 10, 16, 24, 40, 24, 46, 18, 24, 16, 8, 18, 70, 82, 66, 46, 46, 70, 66,
  90, 60, 56, 26,
];

export function ActivityStripSkeleton(): JSX.Element {
  const { t } = useCopy();
  return (
    <figure aria-hidden="true" className="flex flex-col gap-2">
      <div className="flex h-16 items-end gap-0.5 sm:gap-1">
        {BAR_HEIGHTS.map((height, i) => (
          <span className="flex h-full flex-1 items-end" key={i}>
            <span
              className="ui-skeleton w-full rounded-t-mark"
              style={{ height: `${height}%` }}
            />
          </span>
        ))}
      </div>
      <figcaption className="flex justify-between text-caption tabular-nums">
        <Bone>00:00</Bone>
        <Bone>00:00</Bone>
        <Bone>{t.strip.now}</Bone>
      </figcaption>
    </figure>
  );
}
