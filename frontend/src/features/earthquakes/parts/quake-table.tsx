"use client";

import { Button } from "@omerdlw/ui-sdk";
import { type JSX, useMemo, useState } from "react";
import { Icon } from "@/design/primitives/icon";
import { Bone, filler } from "./bone";
import { cn } from "@/design/tokens";
import {
  clockTime,
  distanceKm,
  type Earthquake,
  formatDepth,
  magnitudeTier,
  quakeAnchor,
  type MagnitudeTier,
  relativeTime,
  type SortDirection,
  type SortKey,
  sortEarthquakes,
  sourcesLabel,
} from "../model";
import { usePosition } from "../use-location";
import { type Copy, useCopy } from "../copy";
import { Magnitude } from "./magnitude";

const PAGE = 100;

const TIER_ROW: Record<MagnitudeTier, string> = {
  minor: "",
  light: "",
  moderate: "bg-mag-moderate/6",
  strong: "bg-mag-strong/8",
};

const COLUMNS: {
  key: SortKey | null;
  label: keyof Copy["table"];
  className: string;
  first?: SortDirection;
}[] = [
  {
    key: "magnitude",
    label: "magnitude",
    className: "w-16 pl-4 sm:w-20 sm:pl-5",
    first: "desc",
  },
  { key: null, label: "place", className: "" },
  {
    key: "depth",
    label: "depth",
    className: "hidden w-28 text-right md:table-cell",
    first: "asc",
  },
  {
    key: "time",
    label: "time",
    className: "w-28 pr-4 text-right sm:w-44 sm:pr-3",
    first: "desc",
  },
  {
    key: null,
    label: "source",
    className: "hidden w-52 pr-5 text-right sm:table-cell",
  },
];

function SortIcon({
  on,
  direction,
}: {
  on: boolean;
  direction: SortDirection;
}) {
  return (
    <Icon
      className={cn(
        "center shrink-0",
        on ? "text-content" : "text-content-quaternary",
      )}
      icon={
        on
          ? direction === "asc"
            ? "solar:alt-arrow-up-linear"
            : "solar:alt-arrow-down-linear"
          : "solar:sort-vertical-linear"
      }
      size={12}
    />
  );
}

export function QuakeTable({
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
  const { position } = usePosition();
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: "time",
    direction: "desc",
  });
  const [more, setMore] = useState(PAGE);
  const rows = useMemo(
    () => sortEarthquakes(quakes, sort.key, sort.direction),
    [quakes, sort],
  );
  const shown = Math.max(
    more,
    revealId ? rows.findIndex((q) => q.id === revealId) + 1 : 0,
  );

  const toggle = (key: SortKey, first: SortDirection) =>
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: first },
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-clip rounded-panel ring-1 ring-border ring-inset">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">{t.table.caption}</caption>
          <thead className="sticky top-0 z-10 bg-surface-raised">
            <tr className="border-b border-border">
              {COLUMNS.map((column) => {
                const on = column.key === sort.key;
                return (
                  <th
                    aria-sort={
                      on
                        ? sort.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                    className={cn(
                      "h-10 px-3 align-middle font-normal",
                      column.className,
                    )}
                    key={column.label}
                    scope="col"
                  >
                    {column.key ? (
                      <button
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1 text-footnote",
                          on
                            ? "text-content"
                            : "text-content-tertiary hover:text-content",
                        )}
                        onClick={() =>
                          toggle(column.key!, column.first ?? "desc")
                        }
                        type="button"
                      >
                        {t.table[column.label]}
                        <SortIcon direction={sort.direction} on={on} />
                      </button>
                    ) : (
                      <span className="text-footnote text-content-tertiary">
                        {t.table[column.label]}
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.slice(0, shown).map((quake) => {
              const tier = magnitudeTier(quake.magnitude);
              return (
                <tr
                  className={cn(
                    "group relative scroll-mt-24 cursor-pointer hover:bg-fill-hover",
                    TIER_ROW[tier],
                  )}
                  data-fresh={fresh(quake.id) || undefined}
                  id={quakeAnchor(quake.id)}
                  key={quake.id}
                  onClick={() => onOpen(quake.id)}
                >
                  <td className="py-2.5 pr-3 pl-4 sm:pl-5">
                    <Magnitude className="text-title" value={quake.magnitude} />
                  </td>
                  <td className="min-w-0 px-3 py-2.5">
                    <button
                      className="block w-full min-w-0 cursor-pointer text-left"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpen(quake.id);
                      }}
                      type="button"
                    >
                      <span className="block truncate text-body text-content">
                        {quake.place}
                        {quake.revised ? (
                          <span className="text-footnote text-content-quaternary">
                            {" "}
                            · {t.list.revised}
                          </span>
                        ) : null}
                      </span>
                      {position ? (
                        <span className="hidden truncate text-footnote text-content-quaternary md:block">
                          {t.map.away(Math.round(distanceKm(position, quake)))}
                        </span>
                      ) : null}
                      <span className="block truncate text-footnote text-content-tertiary md:hidden">
                        {position
                          ? `${t.map.away(Math.round(distanceKm(position, quake)))} · `
                          : ""}
                        {quake.depthKm !== null
                          ? `${formatDepth(quake.depthKm, locale)} · `
                          : ""}
                        {sourcesLabel(quake)}
                      </span>
                    </button>
                  </td>
                  <td className="hidden px-3 py-2.5 text-right text-body text-content-secondary tabular-nums md:table-cell">
                    {quake.depthKm === null
                      ? "—"
                      : formatDepth(quake.depthKm, locale)}
                  </td>
                  <td className="py-2.5 pr-4 pl-3 text-right tabular-nums sm:pr-3">
                    <span className="flex flex-col-reverse items-end gap-x-2 sm:flex-row sm:items-baseline sm:justify-end">
                      <span className="text-footnote text-content-tertiary">
                        {relativeTime(quake.occurredAt, now, locale)}
                      </span>
                      <time
                        className="text-body text-content-secondary"
                        dateTime={quake.occurredAt}
                      >
                        {clockTime(quake.occurredAt, locale)}
                      </time>
                    </span>
                  </td>
                  <td className="hidden py-2.5 pr-5 pl-3 text-right text-footnote text-content-tertiary sm:table-cell">
                    {sourcesLabel(quake)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > shown ? (
        <Button
          intent="neutral"
          onClick={() => setMore(shown + PAGE)}
          shape="pill"
          width="full"
        >
          {t.list.more(Math.min(PAGE, rows.length - shown))}
        </Button>
      ) : null}
    </div>
  );
}

const PLACE_LENGTHS = [24, 16, 11, 26, 38, 30, 30, 14, 28, 22, 18, 34];

export function QuakeTableSkeleton({
  rows = PLACE_LENGTHS.length,
}: {
  rows?: number;
}): JSX.Element {
  const { t } = useCopy();
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-clip rounded-panel ring-1 ring-border ring-inset">
        <table
          aria-hidden="true"
          className="w-full table-fixed border-collapse text-left"
        >
          <thead className="bg-surface-raised">
            <tr className="border-b border-border">
              {COLUMNS.map((column) => (
                <th
                  className={cn(
                    "h-10 px-3 align-middle font-normal",
                    column.className,
                  )}
                  key={column.label}
                >
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-footnote",
                      column.key === "time"
                        ? "text-content"
                        : "text-content-tertiary",
                    )}
                  >
                    {t.table[column.label]}
                    {column.key ? (
                      <SortIcon direction="desc" on={column.key === "time"} />
                    ) : null}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {Array.from({ length: rows }, (_, i) => (
              <tr key={i}>
                <td className="py-2.5 pr-3 pl-4 sm:pl-5">
                  <span className="text-title tabular-nums">
                    <Bone>0.0</Bone>
                  </span>
                </td>
                <td className="min-w-0 px-3 py-2.5">
                  <span className="block overflow-hidden text-body whitespace-nowrap">
                    <Bone>
                      {filler(PLACE_LENGTHS[i % PLACE_LENGTHS.length]!, i)}
                    </Bone>
                  </span>
                  <span className="block overflow-hidden text-footnote whitespace-nowrap md:hidden">
                    <Bone>{filler(16, i + 3)}</Bone>
                  </span>
                </td>
                <td className="hidden px-3 py-2.5 text-right text-body tabular-nums md:table-cell">
                  <Bone>00.0 km</Bone>
                </td>
                <td className="py-2.5 pr-4 pl-3 text-right tabular-nums sm:pr-3">
                  <span className="flex flex-col-reverse items-end gap-x-2 sm:flex-row sm:items-baseline sm:justify-end">
                    <span className="text-footnote">
                      <Bone>00 min ago</Bone>
                    </span>
                    <span className="text-body">
                      <Bone>00:00</Bone>
                    </span>
                  </span>
                </td>
                <td className="hidden py-2.5 pr-5 pl-3 text-right text-footnote sm:table-cell">
                  <Bone>{i % 3 === 1 ? "AFAD" : "Kandilli"}</Bone>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
