"use client";

import { Button, Segmented, Select } from "@omerdlw/ui-sdk";
import type { JSX, ReactNode } from "react";
import { Icon } from "@/design/primitives/icon";
import { useCopy } from "../copy";
import {
  type FeedFilters as Filters,
  MIN_MAGNITUDES,
  type MinMagnitude,
  NEAR_RADII,
  type NearRadius,
  type SourceId,
} from "../model";
import { usePosition } from "../use-location";

type SourceKey = SourceId | "all";
type MinKey = "all" | `${MinMagnitude}`;

const MAGNITUDE_OPTIONS = MIN_MAGNITUDES.map((m) => ({
  label: `M${m}+`,
  value: `${m}` as MinKey,
}));

export function FilterPickers({
  compact = false,
  filters,
  onChange,
}: {
  compact?: boolean;
  filters: Filters;
  onChange: (filters: Filters) => void;
}): JSX.Element {
  const { t } = useCopy();
  const { position, request } = usePosition();
  const nearOptions = [
    { label: t.filters.anywhere, value: "all" },
    ...NEAR_RADII.map((km) => ({
      label: t.filters.within(km),
      value: `${km}`,
    })),
  ];
  const sourceItems = [
    { value: "all", label: t.filters.all },
    { value: "kandilli", label: "Kandilli" },
    { value: "afad", label: "AFAD" },
    { value: "emsc", label: "EMSC" },
  ] as const;
  const minOptions = [
    {
      label: compact ? t.filters.anyShort : t.filters.anyMagnitude,
      value: "all" as MinKey,
    },
    ...MAGNITUDE_OPTIONS,
  ];
  return (
    <>
      {/* Segmented fills its frame, so the frame decides its width. */}
      <div className={compact ? "w-full" : "w-full sm:w-80"}>
        <Segmented<SourceKey>
          aria-label={t.filters.source}
          items={sourceItems}
          onChange={(key) =>
            onChange({ ...filters, source: key === "all" ? null : key })
          }
          size={compact ? "sm" : "md"}
          value={filters.source ?? "all"}
          shape="pill"
          width="full"
        />
      </div>
      <Select<MinKey>
        aria-label={t.filters.minimum}
        className={
          compact ? "min-w-0 flex-1" : "min-w-0 flex-1 sm:w-44 sm:flex-none"
        }
        onChange={(value) =>
          onChange({
            ...filters,
            minMagnitude:
              value === "all" ? null : (Number(value) as MinMagnitude),
          })
        }
        items={minOptions}
        shape="pill"
        size={compact ? "sm" : "md"}
        width="full"
        value={filters.minMagnitude ? `${filters.minMagnitude}` : "all"}
      />
      <Select<string>
        aria-label={t.filters.near}
        className={
          compact ? "min-w-0 flex-1" : "min-w-0 flex-1 sm:w-40 sm:flex-none"
        }
        onChange={(value) => {
          const near = value === "all" ? null : (Number(value) as NearRadius);
          if (near && !position) void request();
          onChange({ ...filters, near });
        }}
        items={nearOptions}
        shape="pill"
        size={compact ? "sm" : "md"}
        width="full"
        value={filters.near ? `${filters.near}` : "all"}
      />
      {filters.near && !position ? (
        <p className="w-full text-footnote text-content-tertiary">
          {t.filters.noPosition}
        </p>
      ) : null}
    </>
  );
}

export function FeedFilters({
  filters,
  onChange,
  onRefresh,
  refreshing,
  updatedLabel,
}: {
  filters: Filters;
  onChange: (filters: Filters) => void;
  onRefresh: () => void;
  refreshing: boolean;
  updatedLabel: ReactNode;
}): JSX.Element {
  const { t } = useCopy();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <FilterPickers filters={filters} onChange={onChange} />
      <div className="ml-auto flex items-center gap-2 max-sm:w-full max-sm:justify-end">
        <span aria-live="off" className="text-footnote text-content-tertiary">
          {updatedLabel}
        </span>
        <Button
          aria-busy={refreshing || undefined}
          aria-label={t.refresh}
          className="-me-2"
          icon
          intent="ghost"
          onClick={onRefresh}
          shape="rounded"
          size="sm"
        >
          <Icon icon="solar:refresh-linear" size={16} />
        </Button>
      </div>
    </div>
  );
}
