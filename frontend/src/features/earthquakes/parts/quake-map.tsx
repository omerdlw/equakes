"use client";

import { Button } from "@omerdlw/ui-sdk";
import { PANE } from "@/design/tokens/surface";
import "maplibre-gl/dist/maplibre-gl.css";

import {
  type JSX,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  ExpressionSpecification,
  GeoJSONSource,
  LngLatBoundsLike,
  Map as MapLibreMap,
  MapLayerMouseEvent,
  Marker,
} from "maplibre-gl";
import { Icon } from "@/design/primitives/icon";
import { ExternalLink } from "@/design/primitives/link";
import { Tooltip } from "@/design/primitives/tooltip";
import { SHELL, TIP } from "@/design/tokens/tones";
import { cn } from "@/design/tokens";
import {
  clockTime,
  type Earthquake,
  formatDepth,
  formatMagnitude,
  magnitudeTier,
  type MagnitudeTier,
  relativeTime,
  whenLabel,
  sourcesLabel,
} from "../model";
import { MAP_MOTION } from "../motion";
import { useCopy } from "../copy";
import { Magnitude, TIER_TEXT } from "./magnitude";

const STYLE_URL = "https://tiles.openfreemap.org/styles/dark";

const TURKIYE: LngLatBoundsLike = [
  [25.4, 34.8],
  [45.2, 42.4],
];

const SOURCE = "quakes";
const HIT = "quakes-hit";

const SIZE_BASE = 1.6;
const SIZE_STOPS = [
  [0, 3],
  [2, 4.5],
  [3, 6],
  [4, 8],
  [5, 13],
  [6, 20],
  [7, 30],
] as const;
const SIZE: ExpressionSpecification = [
  "interpolate",
  ["exponential", SIZE_BASE],
  ["get", "mag"],
  ...SIZE_STOPS.flat(),
];

const ZOOM_STOPS = [
  [4, 0.85],
  [7, 1],
  [10, 1.6],
] as const;

const scaled = (
  factor: number,
  plus = 0,
  base: ExpressionSpecification = SIZE,
): ExpressionSpecification => [
  "interpolate",
  ["linear"],
  ["zoom"],
  ...ZOOM_STOPS.flatMap(([zoom, grow]): [number, ExpressionSpecification] => [
    zoom,
    ["+", ["*", grow * factor, base], plus],
  ]),
];

const SWELL = { plus: 1, times: 1.15 };

function between(
  stops: readonly (readonly [number, number])[],
  at: number,
  base = 1,
): number {
  const [first] = stops;
  if (!first || at <= first[0]) return first?.[1] ?? 0;
  for (let index = 1; index < stops.length; index += 1) {
    const [x0, y0] = stops[index - 1]!;
    const [x1, y1] = stops[index]!;
    if (at > x1) continue;
    const t =
      base === 1
        ? (at - x0) / (x1 - x0)
        : (base ** (at - x0) - 1) / (base ** (x1 - x0) - 1);
    return y0 + (y1 - y0) * t;
  }
  return stops[stops.length - 1]![1];
}

function swollenRadius(magnitude: number, zoom: number): number {
  const size = between(SIZE_STOPS, magnitude, SIZE_BASE);
  return between(ZOOM_STOPS, zoom) * (SWELL.times * size + SWELL.plus);
}

const RING = { least: 17, room: 7 };

const AGE_OPACITY: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["get", "age"],
  0,
  0.95,
  6,
  0.8,
  24,
  0.4,
];

const STATE = (key: "hover" | "selected"): ExpressionSpecification => [
  "boolean",
  ["feature-state", key],
  false,
];

interface Palette {
  page: string;
  plate: string;
  line: string;
  ink: string;
  muted: string;
  tier: Record<MagnitudeTier, string>;
}

function readPalette(host: HTMLElement): Palette {
  const probe = document.createElement("span");
  probe.hidden = true;
  host.append(probe);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const read = (token: string) => {
    probe.style.color = `var(${token})`;
    const css = getComputedStyle(probe).color;
    if (!ctx) return css;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return `rgba(${r}, ${g}, ${b}, ${((a ?? 255) / 255).toFixed(3)})`;
  };
  const palette: Palette = {
    page: read("--color-surface"),
    plate: read("--color-surface-raised"),
    line: read("--color-border-strong"),
    ink: read("--color-content"),
    muted: read("--color-content-tertiary"),
    tier: {
      minor: read("--color-mag-minor"),
      light: read("--color-mag-light"),
      moderate: read("--color-mag-moderate"),
      strong: read("--color-mag-strong"),
    },
  };
  probe.remove();
  return palette;
}

const NAME_TR: ExpressionSpecification = [
  "coalesce",
  ["get", "name:tr"],
  ["get", "name:latin"],
  ["get", "name"],
];

function dressStyle(map: MapLibreMap, palette: Palette) {
  for (const layer of map.getStyle().layers) {
    if (layer.id === "background") {
      map.setPaintProperty(layer.id, "background-color", palette.plate);
    } else if (layer.id === "water" || layer.id === "waterway") {
      map.setPaintProperty(
        layer.id,
        layer.type === "fill" ? "fill-color" : "line-color",
        palette.page,
      );
    } else if (layer.id.startsWith("boundary_country")) {
      map.setPaintProperty(layer.id, "line-color", palette.line);
    } else if (
      layer.type === "symbol" &&
      (layer.id.startsWith("place_") || layer.id === "water_name")
    ) {
      map.setLayoutProperty(layer.id, "text-field", NAME_TR);
    }
  }
}

function addQuakeLayers(map: MapLibreMap, palette: Palette) {
  map.addSource(SOURCE, {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] },
    promoteId: "id",
  });

  const color: ExpressionSpecification = [
    "match",
    ["get", "tier"],
    "minor",
    palette.tier.minor,
    "light",
    palette.tier.light,
    "moderate",
    palette.tier.moderate,
    palette.tier.strong,
  ];

  map.addLayer({
    id: "quakes-halo",
    type: "circle",
    source: SOURCE,
    filter: [">=", ["get", "mag"], 3],
    layout: { "circle-sort-key": ["get", "mag"] },
    paint: {
      "circle-color": color,
      "circle-radius": scaled(2.6),
      "circle-blur": 1,
      "circle-opacity": ["*", 0.32, AGE_OPACITY],
    },
  });

  map.addLayer({
    id: "quakes",
    type: "circle",
    source: SOURCE,
    layout: { "circle-sort-key": ["get", "mag"] },
    paint: {
      "circle-color": color,
      "circle-radius": scaled(1, 0, [
        "case",
        ["any", STATE("hover"), STATE("selected")],
        ["+", ["*", SWELL.times, SIZE], SWELL.plus],
        SIZE,
      ]),
      "circle-opacity": [
        "case",
        ["any", STATE("hover"), STATE("selected")],
        1,
        AGE_OPACITY,
      ],
      "circle-stroke-color": [
        "case",
        STATE("selected"),
        palette.ink,
        palette.page,
      ],
      "circle-stroke-width": [
        "case",
        STATE("selected"),
        2.5,
        STATE("hover"),
        1.5,
        0.75,
      ],
      "circle-stroke-opacity": 0.9,
    },
  });

  map.addLayer({
    id: "quakes-label",
    type: "symbol",
    source: SOURCE,
    filter: [">=", ["get", "mag"], 4],
    layout: {
      "symbol-sort-key": ["-", 10, ["get", "mag"]],
      "text-allow-overlap": true,
      "text-field": [
        "number-format",
        ["get", "mag"],
        { locale: "tr-TR", "min-fraction-digits": 1, "max-fraction-digits": 1 },
      ],
      "text-font": ["Noto Sans Regular"],
      "text-size": ["interpolate", ["linear"], ["get", "mag"], 4, 10, 7, 15],
    },
    paint: { "text-color": palette.page },
  });

  map.addLayer({
    id: HIT,
    type: "circle",
    source: SOURCE,
    paint: {
      "circle-color": palette.ink,
      "circle-opacity": 0,
      "circle-radius": scaled(1, 9),
    },
  });
}

const HOUR = 3_600_000;

function toGeoJSON(quakes: Earthquake[], now: number) {
  return {
    type: "FeatureCollection" as const,
    features: quakes.map((quake) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [quake.longitude, quake.latitude],
      },
      properties: {
        id: quake.id,
        mag: quake.magnitude,
        tier: magnitudeTier(quake.magnitude),
        age: Math.max(0, (now - Date.parse(quake.occurredAt)) / HOUR),
      },
    })),
  };
}

export interface MapInset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface MapFocus {
  id: string;
  at: number;
}

interface QuakeMapProps {
  quakes: Earthquake[];
  pulse: ReadonlySet<string>;
  selectedId: string | null;
  focus: MapFocus | null;
  now: number;
  inset: MapInset;
  onPick: (id: string) => void;
}

type Status = "loading" | "ready" | "failed";

function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

export function QuakeMap({
  focus,
  inset,
  now,
  onPick,
  pulse,
  quakes,
  selectedId,
}: QuakeMapProps): JSX.Element {
  const { locale, t } = useCopy();
  const host = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const markerClass = useRef<typeof Marker | null>(null);
  const touched = useRef(false);
  const [status, setStatus] = useState<Status>("loading");
  const [hovered, setHovered] = useState<Earthquake | null>(null);

  const latest = useLatest({ inset, locale, now, onPick, quakes });

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let cancelled = false;
    let map: MapLibreMap | null = null;
    let hoverId: string | null = null;

    void import("maplibre-gl")
      .then(({ Map: MapLibre, Marker: MarkerClass }) => {
        if (cancelled) return;
        markerClass.current = MarkerClass;
        const palette = readPalette(container);
        map = new MapLibre({
          attributionControl: false,
          bounds: TURKIYE,
          container,
          dragRotate: false,
          fitBoundsOptions: { padding: latest.current.inset },
          maxZoom: 13,
          minZoom: 3,
          pitchWithRotate: false,
          renderWorldCopies: false,
          style: STYLE_URL,
        });
        map.touchZoomRotate.disableRotation();
        map.keyboard.disableRotation();
        mapRef.current = map;

        map.on("movestart", (event) => {
          if ("originalEvent" in event && event.originalEvent) {
            touched.current = true;
          }
        });

        map.on("style.load", () => {
          if (!map) return;
          map.fitBounds(TURKIYE, {
            duration: 0,
            padding: latest.current.inset,
          });
          dressStyle(map, palette);
          addQuakeLayers(map, palette);
          const { now: at, quakes: list } = latest.current;
          (map.getSource(SOURCE) as GeoJSONSource).setData(toGeoJSON(list, at));
          setStatus("ready");
        });

        map.on("error", (event) => {
          if (!map?.isStyleLoaded() && !map?.getSource(SOURCE)) {
            console.warn("map:", event.error?.message);
          }
        });

        let ringed: Earthquake | null = null;
        let frame: DOMRect | null = null;
        const cursor = container.dataset;
        cursor.cursor = "aim";
        const placeRing = () => {
          if (!map || !ringed || !frame) return;
          const point = map.project([ringed.longitude, ringed.latitude]);
          const r = Math.max(
            swollenRadius(ringed.magnitude, map.getZoom()) + RING.room,
            RING.least,
          );
          const x = frame.left + point.x;
          const y = frame.top + point.y;
          cursor.cursorBox = [x - r, y - r, x + r, y + r]
            .map((n) => n.toFixed(1))
            .join(",");
        };
        const ring = (quake: Earthquake | null) => {
          ringed = quake;
          if (!quake) {
            cursor.cursor = "aim";
            for (const key of ["cursorBox", "cursorLabel", "cursorNote"])
              delete cursor[key];
            return;
          }
          frame = container.getBoundingClientRect();
          const { locale: words, now: at } = latest.current;
          cursor.cursorLabel = `M ${formatMagnitude(quake.magnitude, words)} · ${quake.place}`;
          cursor.cursorNote = whenLabel(quake.occurredAt, at, words);
          placeRing();
          cursor.cursor = "quake";
        };
        map.on("move", placeRing);
        map.on("dragstart", () => {
          cursor.dragging = "";
        });
        map.on("dragend", () => {
          delete cursor.dragging;
        });

        const setHover = (id: string | null) => {
          if (!map || id === hoverId) return;
          if (hoverId) {
            map.setFeatureState(
              { source: SOURCE, id: hoverId },
              { hover: false },
            );
          }
          hoverId = id;
          if (id) map.setFeatureState({ source: SOURCE, id }, { hover: true });
          map.getCanvas().style.cursor = id ? "pointer" : "";
          const quake = id
            ? (latest.current.quakes.find((q) => q.id === id) ?? null)
            : null;
          ring(quake);
          setHovered(quake);
        };

        const strongest = (event: MapLayerMouseEvent): string | null => {
          let best: { id: string; mag: number } | null = null;
          for (const feature of event.features ?? []) {
            const id = String(feature.properties.id);
            const mag = Number(feature.properties.mag);
            if (!best || mag > best.mag) best = { id, mag };
          }
          return best?.id ?? null;
        };

        map.on("mousemove", HIT, (event) => {
          setHover(strongest(event));
          const el = tip.current;
          if (el) {
            el.style.transform = `translate3d(${Math.round(event.point.x)}px, ${Math.round(event.point.y)}px, 0)`;
          }
        });
        map.on("mouseleave", HIT, () => setHover(null));
        map.on("click", HIT, (event) => {
          const id = strongest(event);
          if (id) latest.current.onPick(id);
        });
      })
      .catch((error: unknown) => {
        console.warn("map:", error);
        if (!cancelled) setStatus("failed");
      });

    const pins = markers.current;
    return () => {
      cancelled = true;
      for (const marker of pins.values()) marker.remove();
      pins.clear();
      map?.remove();
      mapRef.current = null;
    };
  }, [latest]);

  const { top, bottom, left, right } = inset;
  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !map || touched.current) return;
    map.fitBounds(TURKIYE, {
      duration: 0,
      padding: { top, bottom, left, right },
    });
  }, [top, bottom, left, right, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !map) return;
    (map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(
      toGeoJSON(quakes, now),
    );
  }, [quakes, now, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !map || !selectedId) return;
    map.setFeatureState({ source: SOURCE, id: selectedId }, { selected: true });
    return () => {
      if (map.getSource(SOURCE)) {
        map.setFeatureState(
          { source: SOURCE, id: selectedId },
          { selected: false },
        );
      }
    };
  }, [selectedId, status]);

  useEffect(() => {
    const map = mapRef.current;
    const MarkerClass = markerClass.current;
    if (status !== "ready" || !map || !MarkerClass) return;
    const pins = markers.current;
    const wanted = new Map(
      quakes.filter((q) => pulse.has(q.id)).map((q) => [q.id, q]),
    );
    for (const [id, marker] of pins) {
      if (!wanted.has(id)) {
        marker.remove();
        pins.delete(id);
      }
    }
    for (const [id, quake] of wanted) {
      if (pins.has(id)) continue;
      const element = document.createElement("span");
      element.className = cn(
        "quake-pulse",
        TIER_TEXT[magnitudeTier(quake.magnitude)],
      );
      element.setAttribute("aria-hidden", "true");
      pins.set(
        id,
        new MarkerClass({ element, interactive: false } as never)
          .setLngLat([quake.longitude, quake.latitude])
          .addTo(map),
      );
    }
  }, [pulse, quakes, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !map || !focus) return;
    const quake = latest.current.quakes.find((q) => q.id === focus.id);
    if (!quake) return;
    touched.current = true;
    const { inset: room } = latest.current;
    map.flyTo({
      center: [quake.longitude, quake.latitude],
      duration: MAP_MOTION.fly,
      padding: {
        ...room,
        bottom: Math.max(room.bottom, map.getContainer().clientHeight * 0.62),
      },
      zoom: Math.max(map.getZoom(), MAP_MOTION.focusZoom),
    });
  }, [focus, latest, status]);

  const zoom = (by: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ duration: MAP_MOTION.ease, zoom: map.getZoom() + by });
  };
  const fit = () => {
    touched.current = true;
    mapRef.current?.fitBounds(TURKIYE, {
      duration: MAP_MOTION.ease,
      padding: latest.current.inset,
    });
  };

  return (
    <div
      className={cn(
        "quake-map absolute inset-0 bg-page",
        status === "loading" && "ui-skeleton-soft",
      )}
    >
      <div aria-hidden="true" className="size-full" ref={host} />

      {status === "failed" ? (
        <div className="absolute inset-0 center px-6">
          <p className="max-w-sm text-center text-body text-content-tertiary">
            {t.map.failed}
          </p>
        </div>
      ) : null}

      <div
        className="pointer-events-none absolute top-0 left-0 z-10"
        data-map-tip=""
        ref={tip}
      >
        {hovered ? (
          <div
            className={cn(TIP, "ml-4 -translate-y-1/2 rounded-card px-3 py-2")}
          >
            <p className="flex items-baseline gap-2">
              <Magnitude className="text-body" value={hovered.magnitude} />
              <span className="max-w-56 truncate text-footnote font-medium text-content">
                {hovered.place}
              </span>
            </p>
            <p className="text-caption text-content-tertiary tabular-nums">
              {now - Date.parse(hovered.occurredAt) < 86_400_000
                ? `${clockTime(hovered.occurredAt, locale)} · ${relativeTime(hovered.occurredAt, now, locale)}`
                : whenLabel(hovered.occurredAt, now, locale)}
              {hovered.depthKm !== null
                ? ` · ${formatDepth(hovered.depthKm, locale)}`
                : ""}{" "}
              · {sourcesLabel(hovered)}
            </p>
          </div>
        ) : null}
      </div>

      <div
        className="absolute right-3 z-10 flex flex-col gap-2 sm:right-4"
        style={{ top: inset.top }}
      >
        <MapButton
          icon="solar:add-circle-linear"
          label={t.map.zoomIn}
          onClick={() => zoom(1)}
        />
        <MapButton
          icon="solar:minus-circle-linear"
          label={t.map.zoomOut}
          onClick={() => zoom(-1)}
        />
        <MapButton icon="solar:map-linear" label={t.map.fit} onClick={fit} />
        <Credits />
      </div>
    </div>
  );
}

function Credits(): JSX.Element {
  const { t } = useCopy();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="relative" ref={root}>
      <MapButton
        icon="solar:info-circle-linear"
        label={t.map.credits}
        onClick={() => setOpen((value) => !value)}
        pressed={open}
      />
      {open ? (
        <p
          className={cn(
            SHELL,
            "absolute top-1/2 right-full mr-2 -translate-y-1/2 rounded-card px-3 py-2 text-caption whitespace-nowrap text-content-tertiary",
          )}
          id="map-credits"
        >
          <ExternalLink href="https://openfreemap.org" variant="quiet">
            OpenFreeMap
          </ExternalLink>
          {" · © "}
          <ExternalLink href="https://www.openmaptiles.org" variant="quiet">
            OpenMapTiles
          </ExternalLink>
          {" · © "}
          <ExternalLink
            href="https://www.openstreetmap.org/copyright"
            variant="quiet"
          >
            {t.map.contributors}
          </ExternalLink>
        </p>
      ) : null}
    </div>
  );
}

function MapButton({
  disabled,
  icon,
  label,
  onClick,
  pressed,
}: {
  disabled?: boolean;
  icon: string;
  label: string;
  onClick?: () => void;
  pressed?: boolean;
}): JSX.Element {
  return (
    <Tooltip position="left" text={label}>
      <Button
        aria-controls={pressed === undefined ? undefined : "map-credits"}
        aria-expanded={pressed}
        aria-label={label}
        disabled={disabled}
        icon
        className={PANE}
        onClick={onClick}
        shape="pill"
        size="md"
      >
        <Icon icon={icon} size={18} />
      </Button>
    </Tooltip>
  );
}

export function MapControlsSkeleton(): JSX.Element {
  const { t } = useCopy();
  return (
    <div className="flex flex-col gap-2">
      <MapButton disabled icon="solar:add-circle-linear" label={t.map.zoomIn} />
      <MapButton
        disabled
        icon="solar:minus-circle-linear"
        label={t.map.zoomOut}
      />
      <MapButton disabled icon="solar:map-linear" label={t.map.fit} />
      <MapButton
        disabled
        icon="solar:info-circle-linear"
        label={t.map.credits}
      />
    </div>
  );
}
