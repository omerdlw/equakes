"use client";

import { Button } from "@omerdlw/ui-sdk";
import { type JSX, useMemo, useState } from "react";
import { Bone, filler } from "./bone";
import { cn } from "@/design/tokens";
import { useCopy } from "../copy";
import {
  clockTime,
  distanceKm,
  type Earthquake,
  formatDepth,
  magnitudeTier,
  quakeAnchor,
  type MagnitudeTier,
  relativeTime,
  sourcesLabel,
  tierLabel,
} from "../model";
import { usePosition } from "../use-location";
import { Magnitude, TIER_TEXT } from "./magnitude";

const PAGE = 60;
const HOUR = 3_600_000;

const BAND_UNTIL = [1, 6, 12, Infinity] as const;

const TIER_CARD: Record<MagnitudeTier, string> = {
  minor: "bg-fill",
  light: "bg-fill",
  moderate: "bg-mag-moderate/8",
  strong: "bg-mag-strong/10",
};

export function QuakeCard({
  fresh = false,
  onOpen,
  quake,
  when,
}: {
  fresh?: boolean;
  onOpen: (id: string) => void;
  quake: Earthquake;
  /** Said after the clock: how long ago, or which day. */
  when: string;
}): JSX.Element {
  const { locale, t } = useCopy();
  const { position } = usePosition();
  const tier = magnitudeTier(quake.magnitude);
  const felt = quake.magnitude >= 4;
  return (
    <li
      className="scroll-mt-24 rounded-card"
      data-fresh={fresh || undefined}
      id={quakeAnchor(quake.id)}
    >
      <button
        className={cn(
          "flex h-full w-full cursor-pointer items-start gap-3 rounded-card p-4 text-left ring-1 ring-border ring-inset hover:bg-fill-hover hover:ring-border-strong",
          TIER_CARD[tier],
        )}
        onClick={() => onOpen(quake.id)}
        type="button"
      >
        <Magnitude
          className="w-11 shrink-0 text-heading leading-5"
          value={quake.magnitude}
        />
        {/* One line per kind of fact, so none of them breaks into columns. */}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="line-clamp-2 text-body font-medium text-content">
            {quake.place}
          </span>
          <span className="mt-1 text-footnote text-content-secondary tabular-nums">
            <time dateTime={quake.occurredAt}>
              {clockTime(quake.occurredAt, locale)}
            </time>
            {" · "}
            {when}
          </span>
          <span className="mt-3 text-footnote text-content-secondary tabular-nums">
            {felt ? (
              <span className={cn("font-medium", TIER_TEXT[tier])}>
                {tierLabel(tier, locale)}
                {" · "}
              </span>
            ) : null}
            {quake.depthKm === null
              ? "—"
              : `${formatDepth(quake.depthKm, locale)} ${t.grid.depth}`}
            {position
              ? ` · ${t.map.away(Math.round(distanceKm(position, quake)))}`
              : null}
          </span>
          <span className="text-footnote text-content-tertiary">
            {sourcesLabel(quake)}
            {quake.revised ? ` · ${t.list.revised}` : null}
          </span>
        </span>
      </button>
    </li>
  );
}

export function QuakeGrid({
  fresh,
  now,
  onOpen,
  quakes,
  revealId,
}: {
  fresh: (id: string) => boolean;
  now: number;
  onOpen: (id: string) => void;
  quakes: Earthquake[];
  revealId: string | null;
}): JSX.Element {
  const { locale, t } = useCopy();
  const [more, setMore] = useState(PAGE);
  const shown = Math.max(
    more,
    revealId ? quakes.findIndex((q) => q.id === revealId) + 1 : 0,
  );
  const bands = useMemo(() => {
    const groups = BAND_UNTIL.map((until, index) => ({
      index,
      until,
      total: 0,
      quakes: [] as Earthquake[],
    }));
    quakes.forEach((quake, position) => {
      const hours = (now - Date.parse(quake.occurredAt)) / HOUR;
      const group = groups.find((g) => hours < g.until)!;
      group.total += 1;
      if (position < shown) group.quakes.push(quake);
    });
    return groups.filter((group) => group.quakes.length > 0);
  }, [quakes, shown, now]);

  return (
    <div className="flex flex-col gap-10">
      {bands.map((band) => {
        const label = t.grid.bands[band.index]!;
        return (
          <section
            aria-label={label}
            className="flex flex-col gap-3"
            key={band.index}
          >
            <h2 className="flex items-baseline gap-3 border-b border-border pb-2">
              <span className="text-body font-medium text-content">
                {label}
              </span>
              <span className="text-footnote text-content-tertiary tabular-nums">
                {band.total}
              </span>
            </h2>
            <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {band.quakes.map((quake) => (
                <QuakeCard
                  fresh={fresh(quake.id)}
                  key={quake.id}
                  onOpen={onOpen}
                  quake={quake}
                  when={relativeTime(quake.occurredAt, now, locale)}
                />
              ))}
            </ol>
          </section>
        );
      })}
      {quakes.length > shown ? (
        <Button
          intent="neutral"
          onClick={() => setMore(shown + PAGE)}
          shape="pill"
          width="full"
        >
          {t.list.more(Math.min(PAGE, quakes.length - shown))}
        </Button>
      ) : null}
    </div>
  );
}

const CARD_PLACES = [24, 16, 11, 26, 38, 30, 30, 14];

export function QuakeGridSkeleton({
  cards = CARD_PLACES.length,
}: {
  cards?: number;
}): JSX.Element {
  const { t } = useCopy();
  return (
    <div aria-hidden="true" className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-3 border-b border-border pb-2">
          <span className="text-body font-medium">
            <Bone>{t.grid.bands[0]}</Bone>
          </span>
          <span className="text-footnote tabular-nums">
            <Bone>00</Bone>
          </span>
        </div>
        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: cards }, (_, i) => (
            <li className="rounded-card" key={i}>
              <div className="flex h-full w-full items-start gap-3 rounded-card bg-fill p-4 ring-1 ring-border ring-inset">
                <span className="w-11 shrink-0 text-heading leading-5 tabular-nums">
                  <Bone>0.0</Bone>
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="line-clamp-2 text-body font-medium">
                    <Bone>
                      {filler(CARD_PLACES[i % CARD_PLACES.length]!, i)}
                    </Bone>
                  </p>
                  <p className="mt-1 text-footnote tabular-nums">
                    <Bone>00:00 · 00 min ago</Bone>
                  </p>
                  <p className="mt-3 text-footnote tabular-nums">
                    <Bone>{filler(20, i + 2)}</Bone>
                  </p>
                  <p className="text-footnote">
                    <Bone>{filler(14, i + 3)}</Bone>
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
