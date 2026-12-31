"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { newIds, type EarthquakeFeed } from "./model";

const POLL_MS = 60_000;
const FRESH_MS = 6_000;

export function useEarthquakeFeed(initial: EarthquakeFeed): {
  feed: EarthquakeFeed;
  fresh: Set<string>;
  refreshing: boolean;
  lastUpdatedAt: number;
  refresh(): Promise<void>;
} {
  const [feed, setFeed] = useState(initial);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() =>
    Date.parse(initial.generatedAt),
  );
  const current = useRef(feed);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    try {
      const response = await fetch("/api/earthquakes", { cache: "no-store" });
      if (!response.ok) return;
      const next = (await response.json()) as EarthquakeFeed;
      const arrived = newIds(current.current.earthquakes, next.earthquakes);
      current.current = next;
      setFeed(next);
      setLastUpdatedAt(Date.now());
      if (arrived.size > 0) setFresh(arrived);
    } catch {
    } finally {
      busy.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (timer) return;
      timer = setInterval(() => void refresh(), POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refresh();
        start();
      } else {
        stop();
      }
    };
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  // The backend says when something arrived; polling stays as the fallback.
  useEffect(() => {
    const stream = new EventSource("/api/stream");
    stream.addEventListener("update", () => void refresh());
    return () => stream.close();
  }, [refresh]);

  useEffect(() => {
    if (fresh.size === 0) return;
    const timer = setTimeout(() => setFresh(new Set()), FRESH_MS);
    return () => clearTimeout(timer);
  }, [fresh]);

  return { feed, fresh, refreshing, lastUpdatedAt, refresh };
}

export function useNow(initial: number, everyMs = 1_000): number {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}
