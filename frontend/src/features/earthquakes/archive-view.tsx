"use client";

import { Button, Field, Input, Select } from "@omerdlw/ui-sdk";
import { type JSX, useCallback, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useDockActions } from "@omerdlw/core/dock";
import { DockAction } from "@/design/dock/surface";
import { Icon } from "@/design/primitives/icon";
import { cn } from "@/design/tokens";
import {
  ARCHIVE_PAGE,
  type ArchiveFilters,
  type ArchivePage,
  archiveSearch,
} from "./archive-model";
import { useCopy } from "./copy";
import {
  formatCount,
  MIN_MAGNITUDES,
  PROVINCES,
  sourceLabel,
  SOURCES,
} from "./model";
import { EventList } from "./parts/event-list";
import { QuakeCard } from "./parts/quake-grid";
import { SitePage } from "./site-page";
import { earthquakeDetailSurface } from "./surfaces";

export function ArchiveView({
  filters,
  result,
}: {
  filters: ArchiveFilters;
  result: ArchivePage | null;
}): JSX.Element {
  const { locale, t } = useCopy();
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = useCallback(
    (next: Partial<ArchiveFilters>) =>
      start(() =>
        router.replace(
          `/arsiv${archiveSearch({ ...filters, page: 1, ...next })}`,
          { scroll: next.page !== undefined },
        ),
      ),
    [filters, router],
  );
  const { openSurface } = useDockActions();
  const grid = filters.view === "grid";
  const toggle = useMemo(() => {
    const label = grid ? t.views.list : t.views.grid;
    return {
      key: "view",
      icon: grid ? "solar:list-linear" : "solar:widget-4-linear",
      label,
      tooltip: label,
      // The same page of results, drawn the other way, where the reader is.
      onClick: () =>
        start(() =>
          router.replace(
            `/arsiv${archiveSearch({ ...filters, view: grid ? "list" : "grid" })}`,
            { scroll: false },
          ),
        ),
    };
  }, [filters, grid, router, t]);
  const day = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  });
  const pages = result
    ? Math.max(1, Math.ceil(result.total / ARCHIVE_PAGE))
    : 1;
  const pager = useMemo(
    () =>
      pages > 1 ? (
        <DockAction>
          <nav className="flex items-center justify-between gap-3">
            <Button
              aria-label={t.archive.previous}
              disabled={filters.page <= 1}
              icon
              intent="neutral"
              onClick={() => go({ page: filters.page - 1 })}
              shape="pill"
            >
              <Icon icon="solar:alt-arrow-left-linear" size={16} />
            </Button>
            <span className="text-footnote text-content-secondary tabular-nums">
              {t.archive.page(filters.page, pages)}
            </span>
            <Button
              aria-label={t.archive.next}
              disabled={filters.page >= pages}
              icon
              intent="neutral"
              onClick={() => go({ page: filters.page + 1 })}
              shape="pill"
            >
              <Icon icon="solar:alt-arrow-right-linear" size={16} />
            </Button>
          </nav>
        </DockAction>
      ) : undefined,
    [filters.page, go, pages, t],
  );

  return (
    <SitePage
      action={pager}
      command={toggle}
      description={
        result ? t.archive.total(formatCount(result.total, locale)) : undefined
      }
      section="archive"
      title={t.archive.title}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {(["from", "to"] as const).map((key) => (
          <Field key={key} label={t.archive[key]}>
            <Input
              aria-label={t.archive[key]}
              onChange={(event) => go({ [key]: event.target.value })}
              type="date"
              value={filters[key]}
              width="full"
            />
          </Field>
        ))}
        <Field label={t.archive.province}>
          <Select<string>
            width="full"
            aria-label={t.archive.province}
            onChange={(value) => go({ province: value === "all" ? "" : value })}
            items={[
              { label: t.archive.allProvinces, value: "all" },
              ...[...PROVINCES]
                .sort((a, b) => a.localeCompare(b, "tr"))
                .map((name) => ({ label: name, value: name })),
            ]}
            value={filters.province || "all"}
          />
        </Field>
        <Field label={t.filters.source}>
          <Select<string>
            width="full"
            aria-label={t.filters.source}
            onChange={(value) => go({ source: value === "all" ? "" : value })}
            items={[
              { label: t.filters.all, value: "all" },
              ...SOURCES.map((s) => ({ label: sourceLabel(s), value: s })),
            ]}
            value={filters.source || "all"}
          />
        </Field>
        <Field label={t.filters.minimum}>
          <Select<string>
            width="full"
            aria-label={t.filters.minimum}
            onChange={(value) => go({ min: value === "all" ? "" : value })}
            items={[
              { label: t.filters.anyMagnitude, value: "all" },
              ...MIN_MAGNITUDES.map((m) => ({
                label: `M${m}+`,
                value: `${m}`,
              })),
            ]}
            value={filters.min || "all"}
          />
        </Field>
        <Field label={t.archive.sort}>
          <Select<string>
            width="full"
            aria-label={t.archive.sort}
            onChange={(value) =>
              go({ sort: value === "magnitude" ? "magnitude" : "time" })
            }
            items={[
              { label: t.archive.newest, value: "time" },
              { label: t.archive.strongest, value: "magnitude" },
            ]}
            value={filters.sort}
          />
        </Field>
      </div>

      {result === null ? (
        <p className="py-16 text-center text-body text-content-tertiary">
          {t.archive.down}
        </p>
      ) : (
        <div
          aria-busy={pending || undefined}
          className={cn("flex flex-col gap-3", pending && "opacity-60")}
        >
          <p aria-live="polite" className="sr-only">
            {t.archive.total(formatCount(result.total, locale))}
          </p>
          {result.earthquakes.length === 0 ? (
            <p className="border-y border-border px-4 py-16 text-center text-body text-content-tertiary">
              {t.archive.none}
            </p>
          ) : grid ? (
            <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {result.earthquakes.map((quake) => (
                <QuakeCard
                  key={quake.id}
                  onOpen={() =>
                    void earthquakeDetailSurface.open(openSurface, {
                      // No neighbours here, as in the list view.
                      earthquakes: [quake],
                      now: Date.now(),
                      quake,
                    })
                  }
                  quake={quake}
                  when={day.format(new Date(quake.occurredAt))}
                />
              ))}
            </ol>
          ) : (
            <EventList quakes={result.earthquakes} />
          )}
        </div>
      )}
    </SitePage>
  );
}
