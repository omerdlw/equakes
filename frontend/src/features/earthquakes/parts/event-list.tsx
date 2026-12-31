"use client";

import type { JSX } from "react";
import { useDockActions } from "@omerdlw/core/dock";
import {
  clockTime,
  type Earthquake,
  formatDepth,
  sourcesLabel,
} from "../model";
import { useCopy } from "../copy";
import { earthquakeDetailSurface } from "../surfaces";
import { Magnitude } from "./magnitude";

/** Past events, newest or strongest first as the caller ordered them. */
export function EventList({ quakes }: { quakes: Earthquake[] }): JSX.Element {
  const { locale } = useCopy();
  const { openSurface } = useDockActions();
  const day = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  });

  return (
    <ul className="divide-y divide-border overflow-clip rounded-panel ring-1 ring-border ring-inset">
      {quakes.map((quake) => (
        <li key={quake.id}>
          <button
            className="flex w-full cursor-pointer items-center gap-4 px-4 py-3 text-left hover:bg-fill-hover sm:px-5"
            onClick={() =>
              void earthquakeDetailSurface.open(openSurface, {
                // No neighbours here: a page of the archive is not a day's feed.
                earthquakes: [quake],
                now: Date.now(),
                quake,
              })
            }
            type="button"
          >
            <Magnitude
              className="w-9 shrink-0 text-title"
              value={quake.magnitude}
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body text-content">
                {quake.place}
              </span>
              <span className="truncate text-footnote text-content-tertiary">
                {quake.depthKm === null
                  ? ""
                  : `${formatDepth(quake.depthKm, locale)} · `}
                {sourcesLabel(quake)}
              </span>
            </span>
            <time
              className="flex shrink-0 flex-col items-end text-right tabular-nums"
              dateTime={quake.occurredAt}
            >
              <span className="text-body text-content-secondary">
                {clockTime(quake.occurredAt, locale)}
              </span>
              <span className="text-footnote text-content-tertiary">
                {day.format(new Date(quake.occurredAt))}
              </span>
            </time>
          </button>
        </li>
      ))}
    </ul>
  );
}
