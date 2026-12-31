"use client";

import { Button } from "@omerdlw/ui-sdk";
import { type JSX, useMemo } from "react";
import { useDockActions } from "@omerdlw/core/dock";
import { defineSurface } from "@/design/dock/define";
import {
  GROUP_HIGHLIGHT,
  groupRowVariants,
  SURFACE_GROUP,
  SURFACE_META,
  SURFACE_TEXT,
  SURFACE_TITLE,
  SurfacePart,
  SurfaceStage,
  tileVariants,
} from "@/design/dock/surface";
import { HighlightGroup, useHighlight } from "@/design/primitives/highlight";
import { Icon } from "@/design/primitives/icon";
import { Tooltip } from "@/design/primitives/tooltip";
import { cn, TONE } from "@/design/tokens";
import {
  clockTime,
  type Earthquake,
  formatCoordinates,
  formatDepth,
  fullDateTime,
  magnitudeTier,
  NEARBY_KM,
  nearbyEarthquakes,
  readings,
  relativeTime,
  sourceLabel,
  tierLabel,
} from "./model";
import { useCopy } from "./copy";
import { Magnitude, TIER_TEXT } from "./parts/magnitude";

interface DetailProps {
  quake: Earthquake;
  earthquakes: Earthquake[];
  now: number;
}

const NEARBY_LIMIT = 5;

const SOURCE_PAGE: Record<Earthquake["source"], string> = {
  emsc: "https://www.emsc-csem.org/",
  kandilli: "http://www.koeri.boun.edu.tr/scripts/lst0.asp",
  afad: "https://deprem.afad.gov.tr/last-earthquakes",
};

const LABEL = cn(TONE.label, "text-content-tertiary");

function Fact({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}): JSX.Element {
  return (
    <div className={tileVariants()}>
      <span className="center size-9 shrink-0 rounded-inset bg-fill text-content-tertiary">
        <Icon icon={icon} size={16} />
      </span>
      <span className={SURFACE_TEXT}>
        <span className={SURFACE_META}>{label}</span>
        <span className={cn(SURFACE_TITLE, "tabular-nums")}>{value}</span>
      </span>
    </div>
  );
}

function QuakeLine({
  meta,
  onPick,
  quake,
}: {
  meta: string;
  onPick: (id: string) => void;
  quake: Earthquake;
}): JSX.Element {
  const highlight = useHighlight(quake.id, GROUP_HIGHLIGHT);
  return (
    <button
      {...highlight.props}
      className={groupRowVariants({ action: true })}
      onClick={() => onPick(quake.id)}
      type="button"
    >
      <Magnitude className="w-7 shrink-0 text-body" value={quake.magnitude} />
      <span className={SURFACE_TEXT}>
        <span className={SURFACE_TITLE}>{quake.place}</span>
        <span className={SURFACE_META}>{meta}</span>
      </span>
    </button>
  );
}

function EarthquakeDetail({
  earthquakes,
  now,
  quake,
}: DetailProps): JSX.Element {
  const { closeSurface } = useDockActions();
  const { locale, t } = useCopy();
  const tier = magnitudeTier(quake.magnitude);
  const nearby = useMemo(
    () => nearbyEarthquakes(earthquakes, quake).slice(0, NEARBY_LIMIT),
    [earthquakes, quake],
  );
  const pick = (id: string) => closeSurface(id);
  const open = t.detail.open(sourceLabel(quake.source));

  return (
    <SurfaceStage>
      <SurfacePart name="item">
        <section
          aria-label={t.detail.summary}
          className="relative flex items-end gap-4 px-2 pt-1 pb-3 pe-12"
        >
          <span className="flex items-baseline gap-1.5">
            <span className={LABEL}>{quake.magnitudeType || "M"}</span>
            <Magnitude
              className="font-zuume text-display-md leading-none"
              value={quake.magnitude}
            />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 pb-1">
            <span className={cn(TONE.label, TIER_TEXT[tier])}>
              {tierLabel(tier, locale)}
              {quake.revised ? (
                <span className="text-content-tertiary">
                  {" "}
                  · {t.list.revised}
                </span>
              ) : null}
            </span>
            <span className="text-footnote text-content-secondary">
              {fullDateTime(quake.occurredAt, locale)}
            </span>
            <span className="text-footnote text-content-tertiary">
              {relativeTime(quake.occurredAt, now, locale)}
            </span>
          </span>
          <span className="absolute end-2 top-1">
            <Tooltip position="bottom" text={open}>
              <Button
                aria-label={open}
                href={SOURCE_PAGE[quake.source]}
                icon
                rel="noopener noreferrer"
                shape="pill"
                size="sm"
                target="_blank"
              >
                <Icon icon="solar:square-top-down-linear" size={16} />
              </Button>
            </Tooltip>
          </span>
        </section>
      </SurfacePart>

      <SurfacePart className="grid grid-cols-2 gap-2.5" name="item">
        <Fact
          icon="solar:layers-minimalistic-linear"
          label={t.detail.depth}
          value={
            quake.depthKm === null ? "—" : formatDepth(quake.depthKm, locale)
          }
        />
        <Fact
          icon="solar:point-on-map-linear"
          label={t.detail.epicentre}
          value={formatCoordinates(quake.latitude, quake.longitude, locale)}
        />
        <Fact
          icon="solar:buildings-2-linear"
          label={t.detail.source}
          value={readings(quake)
            .map((r) => sourceLabel(r.source))
            .join(", ")}
        />
        <Fact
          icon="solar:map-point-wave-linear"
          label={t.detail.province}
          value={quake.province ?? "—"}
        />
      </SurfacePart>

      {(quake.also?.length ?? 0) > 0 ? (
        <SurfacePart className="mt-2.5 flex flex-col gap-1.5" name="item">
          <p className={cn(LABEL, "px-2")}>{t.detail.readings}</p>
          <ul className={SURFACE_GROUP}>
            {readings(quake).map((reading) => (
              <li className={groupRowVariants()} key={reading.id}>
                <Magnitude
                  className="w-7 shrink-0 text-body"
                  value={reading.magnitude}
                />
                <span className={SURFACE_TEXT}>
                  <span className={SURFACE_TITLE}>
                    {sourceLabel(reading.source)}
                  </span>
                  <span className={cn(SURFACE_META, "tabular-nums")}>
                    {[
                      reading.magnitudeType,
                      reading.depthKm === null
                        ? null
                        : formatDepth(reading.depthKm, locale),
                      clockTime(reading.occurredAt, locale),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </SurfacePart>
      ) : null}

      {nearby.length > 0 ? (
        <SurfacePart className="mt-2.5 flex flex-col gap-1.5" name="item">
          <p className={cn(LABEL, "px-2")}>{t.detail.nearby(NEARBY_KM)}</p>
          <HighlightGroup className={SURFACE_GROUP}>
            {nearby.map(({ km, quake: other }) => (
              <QuakeLine
                key={other.id}
                meta={`${Math.round(km)} km · ${relativeTime(other.occurredAt, now, locale)}`}
                onPick={pick}
                quake={other}
              />
            ))}
          </HighlightGroup>
        </SurfacePart>
      ) : null}
    </SurfaceStage>
  );
}

export const earthquakeDetailSurface = defineSurface<DetailProps>({
  component: EarthquakeDetail,
  description: ({ quake }) => quake.rawPlace,
  icon: "solar:map-point-wave-bold",
  title: ({ quake }) => quake.place,
});
