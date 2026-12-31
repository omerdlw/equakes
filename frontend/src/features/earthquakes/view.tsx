"use client";

import { Button } from "@omerdlw/ui-sdk";
import {
  type JSX,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useDockActions, useSurfacePreload } from "@omerdlw/core/dock";
import { DockClear } from "@/design/dock/control";
import { Icon } from "@/design/primitives/icon";
import { PAGE_CLASS } from "@/design/tokens";
import { type Copy, useCopy } from "./copy";
import { useHomeDock } from "./home-shell";
import { listContainer, MAP_MAIN, MAP_PANEL_FRAME } from "./layout";
import {
  applyFilters,
  type Earthquake,
  type EarthquakeFeed,
  type FeedFilters as Filters,
  filtersToSearch,
  findEvent,
  formatMagnitude,
  NO_FILTERS,
  quakeAnchor,
  type QuakeView,
} from "./model";
import { QUAKES } from "./motion";
import { FeedFilters, FilterPickers } from "./parts/feed-filters";
import { FeedFooter } from "./parts/feed-footer";
import { ActivityStrip, FeedHeadline } from "./parts/feed-summary";
import { MapPanel } from "./parts/map-panel";
import { type MapFocus, QuakeMap } from "./parts/quake-map";
import { QuakeGrid } from "./parts/quake-grid";
import { QuakeTable } from "./parts/quake-table";
import { SourceNotice } from "./parts/source-notice";
import { earthquakeDetailSurface, earthquakeSearchSurface } from "./surfaces";
import { useEarthquakeFeed, useNow } from "./use-feed";
import { useMapInset } from "./use-map-inset";
import { usePosition } from "./use-location";

function updatedLabel(lastUpdatedAt: number, now: number, t: Copy): string {
  const seconds = Math.max(0, Math.round((now - lastUpdatedAt) / 1000));
  if (seconds < 5) return t.updated.now;
  if (seconds < 60) return t.updated.seconds(seconds);
  return t.updated.minutes(Math.floor(seconds / 60));
}

export function HomeView({
  initialFeed,
  initialFilters,
  initialView,
}: {
  initialFeed: EarthquakeFeed;
  initialFilters: Filters;
  initialView: QuakeView;
}): JSX.Element {
  const router = useRouter();
  const { locale, t } = useCopy();
  const { feed, fresh, refresh, refreshing, lastUpdatedAt } =
    useEarthquakeFeed(initialFeed);
  const start = Date.parse(initialFeed.generatedAt);
  const now = useNow(start);
  const minute = useNow(start, 60_000);
  const [filters, setFilters] = useState(initialFilters);
  const [view, setView] = useState(initialView);

  const { position } = usePosition();
  const visible = useMemo(
    () => applyFilters(feed.earthquakes, filters, position),
    [feed.earthquakes, filters, position],
  );
  const latest = visible[0] ?? null;
  const allDown = feed.sources.every((s) => s.state === "down");

  const changeFilters = useCallback(
    (next: Filters) => {
      setFilters(next);
      router.replace(filtersToSearch(next, view) || "/", { scroll: false });
    },
    [router, view],
  );

  const changeView = useCallback(
    (next: QuakeView) => {
      setView(next);
      router.replace(filtersToSearch(filters, next) || "/", { scroll: false });
      window.scrollTo({ top: 0 });
    },
    [filters, router],
  );

  const { openSurface } = useDockActions();
  useSurfacePreload(earthquakeDetailSurface, earthquakeSearchSurface);

  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const earthquakes = useRef(feed.earthquakes);
  useEffect(() => {
    earthquakes.current = feed.earthquakes;
  }, [feed.earthquakes]);

  const openDetail = useCallback(
    function open(id: string) {
      const quake = findEvent(earthquakes.current, id);
      if (!quake) return;
      setSelected(id);
      setFocus({ id, at: Date.now() });
      void earthquakeDetailSurface
        .open(openSurface, {
          earthquakes: earthquakes.current,
          now: Date.now(),
          quake,
        })
        .then((result) => {
          if (typeof result === "string") open(result);
          else setSelected(null);
        });
    },
    [openSurface],
  );

  const [picked, setPicked] = useState<string | null>(null);
  const search = useCallback(() => {
    void earthquakeSearchSurface
      .open(openSurface, { earthquakes: feed.earthquakes, locale })
      .then((result) => {
        if (typeof result !== "string") return;
        const hidden = !findEvent(
          applyFilters(feed.earthquakes, filters, position),
          result,
        );
        if (hidden) changeFilters(NO_FILTERS);
        if (view === "map") openDetail(result);
        else setPicked(result);
      });
  }, [
    changeFilters,
    feed.earthquakes,
    filters,
    locale,
    openDetail,
    openSurface,
    position,
    view,
  ]);
  useHomeDock(
    useMemo(() => ({ changeView, search, view }), [changeView, search, view]),
  );

  useEffect(() => {
    if (!picked) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(quakeAnchor(picked))?.scrollIntoView({
      block: "center",
      behavior: reduced ? "auto" : "smooth",
    });
    const timer = setTimeout(() => setPicked(null), 6_000);
    return () => clearTimeout(timer);
  }, [picked]);

  const isFresh = useCallback(
    (id: string) => fresh.has(id) || picked === id,
    [fresh, picked],
  );

  const pulse = useMemo(() => {
    const ids = new Set(fresh);
    if (latest) ids.add(latest.id);
    return ids;
  }, [fresh, latest]);

  const panel = useRef<HTMLDivElement>(null);
  const inset = useMapInset(panel, view === "map");

  const announcement = (
    <p aria-live="polite" className="sr-only">
      {latest && fresh.has(latest.id)
        ? t.announce(formatMagnitude(latest.magnitude, locale), latest.place)
        : ""}
    </p>
  );

  const controls = (
    <div className="flex flex-col gap-3">
      <FeedFilters
        filters={filters}
        onChange={changeFilters}
        onRefresh={() => void refresh()}
        refreshing={refreshing}
        updatedLabel={updatedLabel(lastUpdatedAt, now, t)}
      />
      <SourceNotice now={now} sources={feed.sources} />
    </div>
  );

  if (view === "map") {
    return (
      <QUAKES.StageRoot light={null}>
        <main className={MAP_MAIN} id="main">
          <QUAKES.Part className="absolute inset-0" name="backdrop">
            <QuakeMap
              focus={focus}
              inset={inset}
              now={minute}
              onPick={openDetail}
              pulse={pulse}
              quakes={visible}
              selectedId={selected}
            />
          </QUAKES.Part>
          <div className={MAP_PANEL_FRAME}>
            <div className="w-full sm:w-fit" ref={panel}>
              <MapPanel
                filters={
                  <FilterPickers
                    compact
                    filters={filters}
                    onChange={changeFilters}
                  />
                }
                latest={latest}
                live={feed.sources.some((s) => s.state === "ok")}
                position={position}
                notice={<SourceNotice now={now} sources={feed.sources} />}
                now={now}
                onOpen={openDetail}
                onRefresh={() => void refresh()}
                quakes={visible}
                refreshing={refreshing}
                updatedLabel={updatedLabel(lastUpdatedAt, now, t)}
              />
            </div>
          </div>
          {announcement}
        </main>
      </QUAKES.StageRoot>
    );
  }

  return (
    <QUAKES.StageRoot light={null}>
      <main className={`ui-scene ${PAGE_CLASS}`} id="main">
        <DockClear extra="2rem" />
        <div className={listContainer(view)}>
          <header>
            <FeedHeadline
              now={minute}
              quakes={visible}
              total={feed.earthquakes.length}
            />
          </header>

          {announcement}

          {visible.length > 0 ? (
            <ActivityStrip now={minute} quakes={visible} />
          ) : null}

          {controls}

          <Listing
            allDown={allDown}
            filters={filters}
            onClear={() => changeFilters(NO_FILTERS)}
            quakes={visible}
          >
            {view === "table" ? (
              <QuakeTable
                fresh={isFresh}
                now={now}
                onOpen={openDetail}
                quakes={visible}
                revealId={picked}
              />
            ) : (
              <QuakeGrid
                fresh={isFresh}
                now={minute}
                onOpen={openDetail}
                quakes={visible}
                revealId={picked}
              />
            )}
          </Listing>

          <FeedFooter />
        </div>
      </main>
    </QUAKES.StageRoot>
  );
}

function Listing({
  allDown,
  children,
  filters,
  onClear,
  quakes,
}: {
  allDown: boolean;
  children: JSX.Element;
  filters: Filters;
  onClear: () => void;
  quakes: Earthquake[];
}): JSX.Element {
  const { t } = useCopy();
  if (allDown) {
    return (
      <div className="flex flex-col items-center gap-4 border-y border-border px-4 py-16 text-center">
        <Icon
          className="center text-content-quaternary"
          icon="solar:cloud-cross-linear"
          size={24}
        />
        <p className="max-w-sm text-body text-pretty text-content-tertiary">
          {t.list.down}
        </p>
      </div>
    );
  }
  if (quakes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 border-y border-border px-4 py-16 text-center">
        <Icon
          className="center text-content-quaternary"
          icon="solar:filter-linear"
          size={24}
        />
        <p className="max-w-sm text-body text-pretty text-content-tertiary">
          {t.list.empty(filters.source !== null, filters.minMagnitude !== null)}
        </p>
        <Button intent="neutral" onClick={onClear} shape="pill">
          {t.list.clear}
        </Button>
      </div>
    );
  }
  return children;
}
