"use client";

import { type RefObject, useEffect, useMemo, useState } from "react";
import { useDockSelector } from "@omerdlw/core/dock";
import type { MapInset } from "./parts/quake-map";

const EDGE = 16;
const CONTROLS_WIDTH = 64;
const WIDE = "(min-width: 640px)";

export function useMapInset(
  panel: RefObject<HTMLElement | null>,
  active: boolean,
): MapInset {
  const liveDock = useDockSelector((state) => state.dockHeight);
  const surface = useDockSelector(
    (state) =>
      state.isSurfaceOpen ||
      (state.surfaceLifecycle !== "" && state.surfaceLifecycle !== "idle"),
  );
  const [dockHeight, setDockHeight] = useState(liveDock);
  if (!surface && liveDock !== dockHeight) setDockHeight(liveDock);
  const [box, setBox] = useState({ width: 0, height: 0, wide: true });

  useEffect(() => {
    const el = panel.current;
    if (!active || !el) return;
    const wide = matchMedia(WIDE);
    let size = { width: 0, height: 0 };
    const publish = () =>
      setBox((prev) =>
        prev.width === size.width &&
        prev.height === size.height &&
        prev.wide === wide.matches
          ? prev
          : { ...size, wide: wide.matches },
      );
    const observer = new ResizeObserver(([entry]) => {
      const border = entry?.borderBoxSize[0];
      if (!border) return;
      size = {
        width: Math.round(border.inlineSize),
        height: Math.round(border.blockSize),
      };
      publish();
    });
    observer.observe(el);
    wide.addEventListener("change", publish);
    return () => {
      observer.disconnect();
      wide.removeEventListener("change", publish);
    };
  }, [active, panel]);

  return useMemo(
    () => ({
      top: box.wide ? EDGE : box.height + EDGE * 1.5,
      bottom: Math.max(dockHeight, EDGE) + EDGE,
      left: box.wide ? box.width + EDGE * 2 : EDGE,
      right: CONTROLS_WIDTH,
    }),
    [box, dockHeight],
  );
}
