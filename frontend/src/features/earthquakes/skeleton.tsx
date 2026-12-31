"use client";

import type { JSX } from "react";
import { useRouter } from "next/navigation";
import { Bone } from "./parts/bone";
import { DockClear } from "@/design/dock/control";
import { PAGE_CLASS } from "@/design/tokens";
import { useCopy } from "./copy";
import { listContainer, MAP_MAIN, MAP_PANEL_FRAME } from "./layout";
import {
  type FeedFilters as Filters,
  filtersToSearch,
  type QuakeView,
} from "./model";
import { FeedFilters, FilterPickers } from "./parts/feed-filters";
import { FeedFooter } from "./parts/feed-footer";
import {
  ActivityStripSkeleton,
  FeedHeadlineSkeleton,
} from "./parts/feed-summary";
import { MapPanelSkeleton } from "./parts/map-panel";
import { MapControlsSkeleton } from "./parts/quake-map";
import { QuakeGridSkeleton } from "./parts/quake-grid";
import { QuakeTableSkeleton } from "./parts/quake-table";

const noop = () => {};

export function HomeSkeleton({
  filters,
  view,
}: {
  filters: Filters;
  view: QuakeView;
}): JSX.Element {
  const router = useRouter();
  const { t } = useCopy();

  const go = (next: { filters?: Filters; view?: QuakeView }) =>
    router.replace(
      filtersToSearch(next.filters ?? filters, next.view ?? view) || "/",
      { scroll: false },
    );

  const status = (
    <p className="sr-only" role="status">
      {t.loading}
    </p>
  );

  if (view === "map") {
    return (
      <main aria-busy="true" className={MAP_MAIN} id="main">
        <div className="ui-skeleton-soft absolute inset-0" />
        <div
          className={`${MAP_PANEL_FRAME} flex flex-col items-end gap-3 sm:flex-row sm:items-start sm:justify-between`}
        >
          <div className="w-full sm:w-fit">
            <MapPanelSkeleton
              filters={
                <FilterPickers
                  compact
                  filters={filters}
                  onChange={(next) => go({ filters: next })}
                />
              }
            />
          </div>
          <div className="pointer-events-auto">
            <MapControlsSkeleton />
          </div>
        </div>
        {status}
      </main>
    );
  }

  return (
    <main aria-busy="true" className={`ui-scene ${PAGE_CLASS}`} id="main">
      <DockClear extra="2rem" />
      <div className={listContainer(view)}>
        <header>
          <FeedHeadlineSkeleton />
        </header>
        {status}
        <ActivityStripSkeleton />
        <FeedFilters
          filters={filters}
          onChange={(next) => go({ filters: next })}
          onRefresh={noop}
          refreshing
          updatedLabel={<Bone>{t.updated.now}</Bone>}
        />
        {view === "table" ? <QuakeTableSkeleton /> : <QuakeGridSkeleton />}
        <FeedFooter />
      </div>
    </main>
  );
}
