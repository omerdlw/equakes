"use client";

import { Segmented } from "@omerdlw/ui-sdk";
import { type JSX, type ReactNode, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DockAction } from "@/design/dock/surface";
import { Link } from "@/design/primitives/link";
import { cn } from "@/design/tokens";
import { fillDays, STAT_DAYS, type Stats } from "./archive-model";
import { useCopy } from "./copy";
import { formatCount, PROVINCES, provinceSlug } from "./model";
import { DailyChart, ProvinceChart, TierChart } from "./parts/charts";
import { EventList } from "./parts/event-list";
import { Magnitude } from "./parts/magnitude";
import { SitePage } from "./site-page";

function Figure({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}): JSX.Element {
  return (
    <div className="flex flex-col gap-1 rounded-panel bg-fill p-5 ring-1 ring-border ring-inset">
      <dd className="order-first text-figure leading-none text-content">
        {value}
      </dd>
      <dt className="text-footnote text-content-tertiary">{label}</dt>
    </div>
  );
}

function Summary({ stats }: { stats: Stats }): JSX.Element {
  const { locale, t } = useCopy();
  return (
    <dl className="grid grid-cols-2 gap-3 max-sm:[&>:last-child]:col-span-2 sm:grid-cols-3">
      <Figure label={t.stats.total} value={formatCount(stats.total, locale)} />
      <Figure
        label={t.stats.strongest}
        value={
          stats.strongest ? (
            <Magnitude value={stats.strongest.magnitude} />
          ) : (
            "—"
          )
        }
      />
      <Figure
        label={t.map.feltLabel}
        value={formatCount(stats.tiers.moderate + stats.tiers.strong, locale)}
      />
    </dl>
  );
}

export function StatsView({
  days,
  now,
  stats,
}: {
  days: number;
  now: number;
  stats: Stats | null;
}): JSX.Element {
  const { locale, t } = useCopy();
  const router = useRouter();
  // Say so when the archive is younger than the period asked for.
  const short =
    stats?.since && Date.parse(stats.since) > now - (days - 1) * 86_400_000
      ? new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
          new Date(stats.since),
        )
      : null;
  const [pending, start] = useTransition();

  const range = useMemo(
    () => (
      <DockAction>
        <Segmented<string>
          aria-label={t.stats.range}
          items={STAT_DAYS.map((d) => ({
            value: `${d}`,
            label: t.stats.days(d),
          }))}
          onChange={(key) =>
            start(() =>
              router.replace(`/istatistik?days=${key}`, { scroll: false }),
            )
          }
          size="md"
          value={`${days}`}
          shape="pill"
          width="full"
        />
      </DockAction>
    ),
    [days, router, t],
  );

  return (
    <SitePage action={range} section="stats" title={t.stats.title}>
      {!stats ? (
        <p className="py-16 text-center text-body text-content-tertiary">
          {t.archive.down}
        </p>
      ) : stats.total === 0 ? (
        <p className="py-16 text-center text-body text-content-tertiary">
          {t.stats.none}
        </p>
      ) : (
        <div className={cn("flex flex-col gap-3", pending && "opacity-60")}>
          {short ? (
            <p className="text-footnote text-content-tertiary">
              {t.stats.since(short)}
            </p>
          ) : null}
          <Summary stats={stats} />
          <DailyChart days={fillDays(stats.days, days, now)} />
          <div className="grid gap-3 md:grid-cols-2">
            <ProvinceChart provinces={stats.provinces} />
            <TierChart tiers={stats.tiers} />
          </div>
        </div>
      )}
    </SitePage>
  );
}

export function ProvinceView({
  now,
  province,
  recent,
  stats,
}: {
  now: number;
  province: string;
  recent: Parameters<typeof EventList>[0]["quakes"] | null;
  stats: Stats | null;
}): JSX.Element {
  const { t } = useCopy();
  return (
    <SitePage
      description={t.province.note}
      section="province"
      title={t.province.title(province)}
    >
      {!stats || !recent ? (
        <p className="py-16 text-center text-body text-content-tertiary">
          {t.archive.down}
        </p>
      ) : stats.total === 0 ? (
        <p className="py-16 text-center text-body text-content-tertiary">
          {t.stats.none}
        </p>
      ) : (
        <>
          <Summary stats={stats} />
          <DailyChart days={fillDays(stats.days, 30, now)} />
          <section className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-body font-medium text-content">
                {t.province.recent}
              </h2>
              <Link
                className="text-footnote text-content-secondary hover:text-content"
                href={`/arsiv?province=${encodeURIComponent(province)}`}
              >
                {t.province.all}
              </Link>
            </div>
            <EventList quakes={recent} />
          </section>
        </>
      )}

      <nav aria-label={t.province.every} className="flex flex-col gap-3">
        <h2 className="text-body font-medium text-content">
          {t.province.every}
        </h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {[...PROVINCES]
            .sort((a, b) => a.localeCompare(b, "tr"))
            .map((name) => (
              <li key={name}>
                <Link
                  className={cn(
                    "text-footnote hover:text-content",
                    name === province
                      ? "text-content"
                      : "text-content-tertiary",
                  )}
                  href={`/il/${provinceSlug(name)}`}
                >
                  {name}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </SitePage>
  );
}
