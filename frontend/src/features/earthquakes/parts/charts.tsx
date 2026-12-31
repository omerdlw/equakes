"use client";

import type { JSX } from "react";
import { cn } from "@/design/tokens";
import { byWeek, type Stats } from "../archive-model";
import { useCopy } from "../copy";
import {
  formatCount,
  formatMagnitude,
  MAGNITUDE_TIERS,
  provinceSlug,
  tierLabel,
  tierRange,
} from "../model";
import { Link } from "@/design/primitives/link";
import { TIER_DOT } from "./map-panel";

const PANEL =
  "flex flex-col gap-4 rounded-panel p-5 ring-1 ring-border ring-inset";
const HEADING = "text-body font-medium text-content";

export function DailyChart({ days }: { days: Stats["days"] }): JSX.Element {
  const weekly = days.length > 100;
  const bars = weekly ? byWeek(days) : days;
  const { locale, t } = useCopy();
  const peak = Math.max(1, ...bars.map((d) => d.count));
  const format = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const label = (day: string) => format.format(new Date(`${day}T00:00:00Z`));
  const describe = (d: Stats["days"][number]) =>
    d.count
      ? `${label(d.day)} · ${t.stats.count(d.count)} · ${t.stats.max(formatMagnitude(d.max, locale))}`
      : `${label(d.day)} · ${t.stats.count(0)}`;

  return (
    <section className={PANEL}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={HEADING}>{weekly ? t.stats.weekly : t.stats.daily}</h2>
        <span className="text-caption text-content-tertiary tabular-nums">
          {formatCount(peak, locale)}
        </span>
      </div>
      <div className="flex h-44 items-end gap-0.5 border-t border-b border-border pt-2">
        {bars.map((d) => (
          <span
            aria-label={describe(d)}
            className="group flex h-full min-w-0 flex-1 items-end justify-center"
            key={d.day}
            role="img"
            title={describe(d)}
          >
            <span
              className="w-full max-w-10 rounded-t-mark bg-content-tertiary group-hover:bg-content"
              style={{ height: `${(d.count / peak) * 100}%` }}
            />
          </span>
        ))}
      </div>
      <div className="flex justify-between text-caption text-content-quaternary tabular-nums">
        <span>{days[0] ? label(days[0].day) : ""}</span>
        <span>{days.length > 1 ? label(days[days.length - 1]!.day) : ""}</span>
      </div>
    </section>
  );
}

function Bar({ dot, share }: { dot: string; share: number }): JSX.Element {
  return (
    <span className="h-1.5 overflow-hidden rounded-full bg-fill">
      <span
        className={cn("block h-full rounded-full", dot)}
        style={{ width: `${share * 100}%` }}
      />
    </span>
  );
}

export function TierChart({ tiers }: { tiers: Stats["tiers"] }): JSX.Element {
  const { locale, t } = useCopy();
  const peak = Math.max(1, ...Object.values(tiers));
  return (
    <section className={PANEL}>
      <h2 className={HEADING}>{t.stats.tiers}</h2>
      <ul className="flex flex-col gap-3">
        {MAGNITUDE_TIERS.map((tier) => (
          <li className="flex flex-col gap-1.5" key={tier}>
            <span className="flex justify-between gap-2 text-footnote">
              <span className="text-content-secondary">
                {tierLabel(tier, locale)}{" "}
                <span className="text-content-quaternary">
                  {tierRange(tier, locale)}
                </span>
              </span>
              <span className="text-content tabular-nums">
                {formatCount(tiers[tier], locale)}
              </span>
            </span>
            <Bar dot={TIER_DOT[tier]} share={tiers[tier] / peak} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProvinceChart({
  provinces,
}: {
  provinces: Stats["provinces"];
}): JSX.Element {
  const { locale, t } = useCopy();
  const peak = Math.max(1, ...provinces.map((p) => p.count));
  return (
    <section className={PANEL}>
      <h2 className={HEADING}>{t.stats.provinces}</h2>
      <ol className="flex flex-col gap-3">
        {provinces.map((p) => (
          <li className="flex flex-col gap-1.5" key={p.province}>
            <span className="flex justify-between gap-2 text-footnote">
              <Link
                className="text-content-secondary hover:text-content"
                href={`/il/${provinceSlug(p.province)}`}
              >
                {p.province}
              </Link>
              <span className="text-content tabular-nums">
                {formatCount(p.count, locale)}
                <span className="text-content-quaternary">
                  {" "}
                  · {t.stats.max(formatMagnitude(p.max, locale))}
                </span>
              </span>
            </span>
            <Bar dot="bg-content-tertiary" share={p.count / peak} />
          </li>
        ))}
      </ol>
    </section>
  );
}
