"use client";

import { useCallback, useSyncExternalStore } from "react";
import { project } from "@/shared/project";
import type { Position } from "./model";

const KEY = `${project.storagePrefix}-position`;
const CHANGED = "eq:position";

let cache: { raw: string | null; value: Position | null } = {
  raw: null,
  value: null,
};

function read(): Position | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw !== cache.raw) {
    let value: Position | null = null;
    try {
      value = raw ? (JSON.parse(raw) as Position) : null;
    } catch {}
    cache = { raw, value };
  }
  return cache.value;
}

function subscribe(change: () => void): () => void {
  window.addEventListener(CHANGED, change);
  window.addEventListener("storage", change);
  return () => {
    window.removeEventListener(CHANGED, change);
    window.removeEventListener("storage", change);
  };
}

/** Asks the browser where the reader is; null when they say no. */
export function locate(): Promise<Position | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Two decimals is about a kilometre, which is all the filters need.
        const position = {
          latitude: Math.round(coords.latitude * 100) / 100,
          longitude: Math.round(coords.longitude * 100) / 100,
        };
        try {
          localStorage.setItem(KEY, JSON.stringify(position));
        } catch {}
        window.dispatchEvent(new Event(CHANGED));
        resolve(position);
      },
      () => resolve(null),
      { maximumAge: 600_000, timeout: 10_000 },
    );
  });
}

/** The reader's last known position, kept in this browser only. */
export function usePosition(): {
  position: Position | null;
  request: () => Promise<Position | null>;
} {
  const position = useSyncExternalStore(subscribe, read, () => null);
  const request = useCallback(() => locate(), []);
  return { position, request };
}
