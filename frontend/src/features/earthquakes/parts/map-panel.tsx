"use client";

import { Button } from "@omerdlw/ui-sdk";
import { type JSX, type ReactNode, useEffect, useState } from "react";
import { Icon } from "@/design/primitives/icon";
import { Bone, filler } from "./bone";
import { Tooltip } from "@/design/primitives/tooltip";
import { TONE } from "@/design/tokens";
import { SHELL } from "@/design/tokens/tones";
import { cn } from "@/design/tokens";
import { project } from "@/shared/project";
import {
  distanceKm,
  type Earthquake,
  formatCount,
  formatDepth,
  MAGNITUDE_TIERS,
  magnitudeTier,
  type MagnitudeTier,
  type Position,
  relativeTime,
  sourceLabel,
  tierRange,
} from "../model";
import { useCopy } from "../copy";
import { HourBars } from "./feed-summary";
import { Magnitude } from "./magnitude";

export const TIER_DOT: Record<MagnitudeTier, string> = {
  minor: "bg-mag-minor",
  light: "bg-mag-light",
  moderate: "bg-mag-moderate",
  strong: "bg-mag-strong",
};

const TIER_PLATE: Record<MagnitudeTier, string> = {
  minor: "bg-fill",
  light: "bg-mag-light/10",
  moderate: "bg-mag-moderate/12",
  strong: "bg-mag-strong/15",
};

const FRAME =
  "pointer-events-auto flex w-full flex-col gap-2 rounded-sheet p-2 sm:w-[23rem]";

function Stat({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}): JSX.Element {
  return (
    <div className="flex flex-col gap-0.5 px-2.5">
      <dd className="order-first text-title leading-6 text-content tabular-nums">
        {value}
      </dd>
      <dt className="truncate text-caption text-content-tertiary">{label}</dt>
    </div>
  );
}

function Legend(): JSX.Element {
  const { locale, t } = useCopy();
  return (
    <ul
      aria-label={t.map.legend}
      className="flex items-center justify-between gap-2 px-2.5 pb-1"
    >
      {MAGNITUDE_TIERS.map((tier) => (
        <li className="flex items-center gap-1.5" key={tier}>
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full", TIER_DOT[tier])}
          />
          <span className="text-caption text-content-tertiary">
            {tierRange(tier, locale)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MapPanel({
  filters,
  latest,
  live,
  notice,
  now,
  onOpen,
  onRefresh,
  position,
  quakes,
  refreshing,
  updatedLabel,
}: {
  filters: ReactNode;
  latest: Earthquake | null;
  live: boolean;
  notice: ReactNode;
  now: number;
  onOpen: (id: string) => void;
  onRefresh: () => void;
  position: Position | null;
  quakes: Earthquake[];
  refreshing: boolean;
  updatedLabel: string;
}): JSX.Element {
  const { locale, t } = useCopy();
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!matchMedia("(min-width: 640px)").matches) setOpen(false);
  }, []);

  const strongest = quakes.reduce<number | null>(
    (max, q) => (max === null || q.magnitude > max ? q.magnitude : max),
    null,
  );
  const felt = quakes.filter((q) => q.magnitude >= 4).length;
  const agencies = 1 + (latest?.also?.length ?? 0);

  return (
    <section aria-label={t.map.summary} className={cn(SHELL, FRAME)}>
      <header className="flex h-8 items-center gap-2 pl-2.5">
        <h1 className={`${TONE.label} flex-1 truncate text-content-secondary`}>
          {project.name}
          <span className="text-content-quaternary"> · {t.map.title}</span>
        </h1>
        {live ? (
          <span className="flex items-center gap-1.5 text-caption text-content-tertiary">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-action motion-safe:animate-pulse"
            />
            {t.map.live}
          </span>
        ) : null}
        <Tooltip position="bottom" text={updatedLabel}>
          <Button
            aria-busy={refreshing || undefined}
            aria-label={t.refresh}
            icon
            intent="ghost"
            onClick={onRefresh}
            shape="pill"
            size="xs"
          >
            <Icon icon="solar:refresh-linear" size={14} />
          </Button>
        </Tooltip>
        <Button
          aria-expanded={open}
          aria-label={open ? t.map.collapse : t.map.expand}
          icon
          intent="ghost"
          onClick={() => setOpen((value) => !value)}
          shape="pill"
          size="xs"
        >
          <Icon
            icon={
              open ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"
            }
            size={14}
          />
        </Button>
      </header>

      {latest ? (
        <button
          className="group flex w-full cursor-pointer items-stretch gap-3 rounded-card p-2 text-left hover:bg-fill-hover"
          onClick={() => onOpen(latest.id)}
          type="button"
        >
          <span
            className={cn(
              "flex w-18 shrink-0 flex-col items-center justify-center rounded-inset py-2",
              TIER_PLATE[magnitudeTier(latest.magnitude)],
            )}
          >
            <Magnitude
              className="font-zuume text-figure leading-none"
              value={latest.magnitude}
            />
            <span className="text-caption text-content-tertiary">
              {latest.magnitudeType}
            </span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
            <span className={`${TONE.label} text-content-quaternary`}>
              {t.map.latest} · {relativeTime(latest.occurredAt, now, locale)}
            </span>
            <span className="line-clamp-2 text-body font-semibold text-content">
              {latest.place}
            </span>
            <span className="truncate text-footnote text-content-tertiary">
              {[
                latest.depthKm === null
                  ? null
                  : formatDepth(latest.depthKm, locale),
                position
                  ? t.map.away(Math.round(distanceKm(position, latest)))
                  : null,
                agencies > 1
                  ? t.map.reported(agencies)
                  : sourceLabel(latest.source),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <Icon
            className="center shrink-0 self-center text-content-quaternary group-hover:text-content-tertiary"
            icon="solar:alt-arrow-right-linear"
            size={16}
          />
        </button>
      ) : (
        <p className="px-2.5 py-2 text-footnote text-content-tertiary">
          {t.map.none}
        </p>
      )}

      {open ? (
        <>
          <dl className="grid grid-cols-3 border-t border-border pt-3 pb-1">
            <Stat
              label={t.map.total}
              value={formatCount(quakes.length, locale)}
            />
            <Stat
              label={t.map.top}
              value={strongest === null ? "—" : <Magnitude value={strongest} />}
            />
            <Stat
              label={t.map.feltLabel}
              value={
                <span className={felt > 0 ? "text-mag-moderate" : undefined}>
                  {formatCount(felt, locale)}
                </span>
              }
            />
          </dl>

          <div className="px-1">
            <HourBars compact now={now} quakes={quakes} />
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border px-0.5 pt-2.5">
            {filters}
          </div>

          {notice}

          <Legend />
        </>
      ) : null}
    </section>
  );
}

export function MapPanelSkeleton({
  filters,
}: {
  filters: ReactNode;
}): JSX.Element {
  const { t } = useCopy();
  return (
    <section className={cn(SHELL, FRAME)}>
      <header className="flex h-8 items-center gap-2 pl-2.5">
        <p className={`${TONE.label} flex-1 truncate text-content-secondary`}>
          {project.name}
          <span className="text-content-quaternary"> · {t.map.title}</span>
        </p>
      </header>
      <div aria-hidden="true" className="flex w-full items-center gap-3 p-2">
        <span className="ui-skeleton size-18 shrink-0 rounded-inset" />
        <span className="flex min-w-0 flex-1 flex-col gap-1 overflow-hidden whitespace-nowrap">
          <span className="text-caption">
            <Bone>{filler(16)}</Bone>
          </span>
          <span className="text-body">
            <Bone>{filler(22, 2)}</Bone>
          </span>
          <span className="text-footnote">
            <Bone>{filler(24, 4)}</Bone>
          </span>
        </span>
      </div>
      <div className="flex flex-col gap-2 max-sm:hidden">
        <div
          aria-hidden="true"
          className="grid grid-cols-3 gap-6 border-t border-border px-2.5 pt-3"
        >
          {[0, 1, 2].map((i) => (
            <span className="ui-skeleton h-11 rounded-inset" key={i} />
          ))}
        </div>
        <div aria-hidden="true" className="px-1">
          <span className="ui-skeleton block h-13 rounded-inset" />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border px-0.5 pt-2.5">
          {filters}
        </div>
        <Legend />
      </div>
    </section>
  );
}
