import { cn, CONTAINER_CLASS } from "@/design/tokens";
import type { QuakeView } from "./model";

export function listContainer(view: Exclude<QuakeView, "map">): string {
  return cn(
    CONTAINER_CLASS,
    "gap-6 pt-16 sm:gap-8 sm:pt-20",
    view === "table" ? "max-w-5xl" : "max-w-6xl",
  );
}

export const MAP_MAIN = "ui-scene relative h-dvh w-full overflow-hidden";
export const MAP_PANEL_FRAME =
  "pointer-events-none absolute inset-x-0 top-0 z-20 p-3 sm:p-4";
