"use client";

import { type JSX, useMemo, useState } from "react";
import { useDockActions } from "@omerdlw/core/dock";
import { defineSurface } from "@/design/dock/define";
import {
  GROUP_HIGHLIGHT,
  groupRowVariants,
  SURFACE_GROUP,
  SURFACE_META,
  SURFACE_SCROLL,
  SURFACE_TEXT,
  SURFACE_TITLE,
  SurfacePart,
  SurfaceSearch,
  SurfaceStage,
} from "@/design/dock/surface";
import { HighlightGroup, useHighlight } from "@/design/primitives/highlight";
import { Icon } from "@/design/primitives/icon";
import { cn, TONE } from "@/design/tokens";
import type { Locale } from "@/shared/locale";
import { COPY, useCopy } from "./copy";
import {
  clockTime,
  type Earthquake,
  formatDepth,
  relativeTime,
  searchEarthquakes,
  sourcesLabel,
} from "./model";
import { Magnitude } from "./parts/magnitude";

interface SearchProps {
  earthquakes: Earthquake[];
  locale: Locale;
}

function Result({
  now,
  onPick,
  quake,
}: {
  now: number;
  onPick: (id: string) => void;
  quake: Earthquake;
}): JSX.Element {
  const { locale } = useCopy();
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
        <span className={cn(SURFACE_META, "tabular-nums")}>
          {clockTime(quake.occurredAt, locale)} ·{" "}
          {relativeTime(quake.occurredAt, now, locale)}
          {quake.depthKm !== null
            ? ` · ${formatDepth(quake.depthKm, locale)}`
            : ""}{" "}
          · {sourcesLabel(quake)}
        </span>
      </span>
    </button>
  );
}

function EarthquakeSearch({ earthquakes }: SearchProps): JSX.Element {
  const { closeSurface } = useDockActions();
  const { t } = useCopy();
  const [query, setQuery] = useState("");
  const [now] = useState(() => Date.now());
  const results = useMemo(
    () => searchEarthquakes(earthquakes, query),
    [earthquakes, query],
  );
  const searching = query.trim() !== "";

  return (
    <SurfaceStage>
      <SurfacePart name="item">
        <SurfaceSearch
          label={t.search.label}
          onChange={setQuery}
          value={query}
        />
      </SurfacePart>

      <SurfacePart className="mt-2.5 flex flex-col gap-1.5" name="item">
        <p
          className={cn(
            TONE.label,
            "flex justify-between gap-2 px-2 text-content-tertiary",
          )}
        >
          <span>{searching ? t.search.results : t.search.latest}</span>
          {searching ? (
            <span className="tabular-nums">{results.length}</span>
          ) : null}
        </p>

        {results.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-4 py-8">
            <Icon
              className="text-content-tertiary"
              icon="solar:magnifer-linear"
              size={20}
            />
            <p className="text-body text-content-secondary">{t.search.empty}</p>
            <p className="text-footnote text-content-tertiary">
              {t.search.hint}
            </p>
          </div>
        ) : (
          <div
            className={cn(SURFACE_SCROLL, "max-h-[min(52dvh,24rem)]")}
            data-scroll-native
          >
            <HighlightGroup className={SURFACE_GROUP}>
              {results.map((quake) => (
                <Result
                  key={quake.id}
                  now={now}
                  onPick={closeSurface}
                  quake={quake}
                />
              ))}
            </HighlightGroup>
          </div>
        )}
      </SurfacePart>
    </SurfaceStage>
  );
}

export const earthquakeSearchSurface = defineSurface<SearchProps>({
  component: EarthquakeSearch,
  icon: "solar:magnifer-linear",
  title: ({ locale }) => COPY[locale].search.title,
});
