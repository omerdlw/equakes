"use client";

import { useEffect } from "react";
import { globalEvents } from "@omerdlw/core/events";
import { DOCK_EVENTS } from "@omerdlw/core/dock";

export default function NotFound(): null {
  useEffect(() => {
    const timer = setTimeout(
      () => globalEvents.emit(DOCK_EVENTS.NOT_FOUND, { path: "not-found" }),
      0,
    );
    return () => {
      clearTimeout(timer);
      globalEvents.emit(DOCK_EVENTS.NOT_FOUND, { clear: true, path: "" });
    };
  }, []);

  return null;
}
