"use client";

import type { JSX } from "react";
import { type Copy, useCopy } from "../copy";
import { relativeTime, type SourceStatus, sourceLabel } from "../model";
import type { Locale } from "@/shared/locale";

function message(
  status: SourceStatus,
  now: number,
  t: Copy,
  locale: Locale,
): string | null {
  const source = sourceLabel(status.source);
  switch (status.state) {
    case "ok":
      return null;
    case "stale":
      return status.fetchedAt
        ? t.sources.stale(source, relativeTime(status.fetchedAt, now, locale))
        : t.sources.down(source);
    case "down":
      return t.sources.down(source);
  }
}

export function SourceNotice({
  now,
  sources,
}: {
  now: number;
  sources: SourceStatus[];
}): JSX.Element | null {
  const { locale, t } = useCopy();
  const lines = sources
    .map((status) => message(status, now, t, locale))
    .filter((line): line is string => line !== null);
  if (lines.length === 0) return null;
  return (
    <div className="flex flex-col gap-1 rounded-card bg-rated/10 px-4 py-3 ring-1 ring-rated/25 ring-inset">
      {lines.map((line) => (
        <p className="text-footnote text-content-secondary" key={line}>
          {line}
        </p>
      ))}
    </div>
  );
}
