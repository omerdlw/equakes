"use client";

import { backdrop, expose } from "@/motion/choreography/pace";
import { defineStage } from "@/motion/choreography/stage";

/**
 * Guffin's one way to move: the page is there as soon as it is drawn and only
 * the picture behind it comes up. Here the picture is the map.
 */
export const QUAKES = defineStage({
  scope: "home",
  parts: ["backdrop"],
  motion: { parts: { backdrop: backdrop(expose()) } },
});

export const MAP_MOTION = {
  fly: 1100,
  ease: 420,
  focusZoom: 8,
} as const;
