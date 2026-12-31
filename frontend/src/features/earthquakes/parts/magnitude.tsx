"use client";

import type { JSX } from "react";
import { cn } from "@/design/tokens";
import { useCopy } from "../copy";
import { formatMagnitude, magnitudeTier, type MagnitudeTier } from "../model";

export const TIER_TEXT: Record<MagnitudeTier, string> = {
  minor: "text-mag-minor",
  light: "text-mag-light",
  moderate: "text-mag-moderate",
  strong: "text-mag-strong",
};

export function Magnitude({
  className,
  value,
}: {
  className?: string;
  value: number;
}): JSX.Element {
  const { locale } = useCopy();
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        TIER_TEXT[magnitudeTier(value)],
        className,
      )}
    >
      {formatMagnitude(value, locale)}
    </span>
  );
}
