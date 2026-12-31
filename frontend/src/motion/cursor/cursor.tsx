"use client";

import { useEffect, useRef } from "react";
import { Z_INDEX } from "@/design/tokens/shape";
import { pointerSample, watchPointer } from "@/motion/core/engine";
import { useReducedMotion } from "@/motion/core/react";
import { shapeOf } from "./shape";
import "./cursor.css";

interface CursorSpring {
  v: number;
  x: number;
}

const spring = (x = 0): CursorSpring => ({ v: 0, x });

type CursorMode =
  | "action"
  | "aim"
  | "drag"
  | "idle"
  | "inside"
  | "none"
  | "point"
  | "quake"
  | "text";

interface CursorReading {
  corner?: number;
  label: string;
  mode: CursorMode;
  note: string;
  shape?: HTMLElement;
  target: HTMLElement | null;
}

interface CursorShape {
  aim: number;
  caption: number;
  dot: number;
  glass: number;
  h: number;
  r: number;
  solid: number;
  swell: number;
  w: number;
}

interface SpringTune {
  damping: number;
  stiffness: number;
}

interface CursorBox {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

const NONE: Omit<CursorShape, "h" | "r" | "w"> = {
  aim: 0,
  caption: 0,
  dot: 0,
  glass: 0,
  solid: 0,
  swell: 0,
};

const CURSOR_SHAPES: Record<Exclude<CursorMode, "none">, CursorShape> = {
  action: { ...NONE, glass: 1, h: 0, r: 0, w: 0 },
  aim: { ...NONE, aim: 1, dot: 1, h: 26, r: 13, w: 26 },
  drag: { ...NONE, aim: 1, glass: 1, h: 44, r: 22, w: 44 },
  idle: { ...NONE, dot: 1, glass: 1, h: 34, r: 17, w: 34 },
  inside: { ...NONE, dot: 1, glass: 1, h: 34, r: 17, swell: 1, w: 34 },
  point: { ...NONE, dot: 1, h: 0, r: 0, w: 0 },
  quake: { ...NONE, aim: 1, caption: 1, glass: 1, h: 0, r: 0, w: 0 },
  text: { ...NONE, h: 26, r: 1, solid: 1, w: 2 },
};

const CURSOR_TEXT_INPUT =
  "input:not([type=button],[type=checkbox],[type=file],[type=image],[type=radio],[type=range],[type=reset],[type=submit]), textarea, [contenteditable=''], [contenteditable='true']";

const CURSOR_OWNER = `[data-cursor], [data-dragging], ${CURSOR_TEXT_INPUT}, a[href], button, summary, select, label, [role='button'], [role='link'], [role='tab'], [role='switch'], [role='menuitem'], [role='menuitemradio'], [role='menuitemcheckbox'], [role='option'], [role='checkbox'], [role='radio'], [role='combobox'], [role='slider'], [aria-haspopup]:not([aria-haspopup='false'])`;

const CURSOR_SWELL = 0.32;

const CURSOR_WRAP = 7;

const CURSOR_SNUG_FRAMING = 4;

const CURSOR_SLATE_MARGIN = 12;

const CURSOR_SNAP_MAX = [560, 280] as const;

const CURSOR_ROW_MAX = [960, 120] as const;

const CURSOR_RELEASED = "data-reticle-off";

const CURSOR_MAGNET = 0.08;

const CURSOR_MAGNET_MAX = 6;

const CURSOR_LEAVE_GRACE = 90;

const CURSOR_STEP = 1 / 240;

const CURSOR_MOST = 1 / 20;

const CURSOR_TURN = 9;

const CURSOR_STILL = 0.01;

const CURSOR_REREAD_MS = 120;

const reading = (
  mode: CursorMode,
  target: HTMLElement | null = null,
): CursorReading => ({ label: "", mode, note: "", target });

const CURSOR_IDLE = reading("idle");

const tune = (stiffness: number, ratio: number): SpringTune => ({
  damping: 2 * ratio * Math.sqrt(stiffness),
  stiffness,
});

function pullSpring(
  s: CursorSpring,
  to: number,
  dt: number,
  { damping, stiffness }: SpringTune,
) {
  s.v += ((to - s.x) * stiffness - s.v * damping) * dt;
  s.x += s.v * dt;
}

const unitClamp = (n: number) => Math.max(0, Math.min(n, 1));

const LAYER_MEMORY_MS = 750;

const raised = new WeakMap<Element, { at: number; layer: boolean }>();

function isLayer(node: Element, now: number) {
  const known = raised.get(node);
  if (known && now - known.at < LAYER_MEMORY_MS) return known.layer;
  const style = getComputedStyle(node);
  /* A popover or a modal is in the top layer, where it needs no z-index. */
  const layer =
    node.matches(":popover-open, :modal") ||
    (style.position !== "static" &&
      Number.parseInt(style.zIndex, 10) >= Z_INDEX.DOCK_BACKDROP);
  raised.set(node, { at: now, layer });
  return layer;
}

function layerOf(from: Element): HTMLElement | null {
  const now = performance.now();
  for (let node: Element | null = from; node; node = node.parentElement) {
    if (isLayer(node, now)) return node instanceof HTMLElement ? node : null;
  }
  return null;
}

const FOLLOW = tune(210, 0.92);
const GRIP = tune(340, 1);
const FADE = tune(170, 1);
const PRESS = tune(380, 0.38);
const JELLY = tune(170, 0.45);
const ABSORB = tune(520, 1);
const LANDING_KICK = 1.4;
const CURSOR_GIVE = 40;

function boxOf(target: HTMLElement, shape?: HTMLElement): CursorBox {
  if (shape && shape !== target) return shape.getBoundingClientRect();
  const drawn = target.dataset.cursorBox?.split(",").map(Number);
  if (drawn?.length === 4 && drawn.every(Number.isFinite)) {
    const [left, top, right, bottom] = drawn as [
      number,
      number,
      number,
      number,
    ];
    return { bottom, left, right, top };
  }
  return target.getBoundingClientRect();
}

function read(x: number, y: number): CursorReading {
  const hit = document.elementFromPoint(x, y);
  if (!hit || hit.tagName === "IFRAME") return reading("none");
  const layer = layerOf(hit);
  if (layer) return reading("none", layer);

  const dragging = hit.closest<HTMLElement>("[data-dragging]");
  if (dragging) return reading("drag", dragging);

  const own = hit.closest<HTMLElement>(CURSOR_OWNER);
  if (!own) return CURSOR_IDLE;

  const named = own.dataset.cursor as CursorMode | undefined;
  if (named === "none") return reading("none", own);
  if (named === "quake" && !own.dataset.cursorBox) return reading("aim", own);
  if (named && named in CURSOR_SHAPES) {
    const corner = Number.parseFloat(own.dataset.cursorCorner ?? "");
    return {
      corner: Number.isFinite(corner) ? corner : undefined,
      label: own.dataset.cursorLabel ?? "",
      mode: named,
      note: own.dataset.cursorNote ?? "",
      target: own,
    };
  }
  if (own.matches(CURSOR_TEXT_INPUT)) return reading("text", own);
  if (own.matches(":disabled, [aria-disabled='true']")) return CURSOR_IDLE;
  const box = own.getBoundingClientRect();
  const fits = (limit: readonly [number, number]) =>
    box.width <= limit[0] && box.height <= limit[1];
  if (fits(CURSOR_SNAP_MAX) || fits(CURSOR_ROW_MAX)) {
    const shape = shapeOf(own);
    return {
      ...reading("action", own),
      corner: shape.radius,
      shape: shape.node as HTMLElement,
    };
  }
  return reading("inside", own);
}

function Reticle() {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const bead = useRef<HTMLSpanElement>(null);
  const sheet = useRef<HTMLSpanElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const cross = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const slate = useRef<HTMLSpanElement>(null);
  const slateName = useRef<HTMLSpanElement>(null);
  const slateNote = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = root.current;
    const lens = body.current;
    const pin = dot.current;
    const ticks = cross.current;
    const caption = slate.current;
    const name = slateName.current;
    const note = slateNote.current;
    const drop = bead.current;
    const pane = sheet.current;
    const bar = caret.current;
    if (!host || !lens || !pin || !ticks) return;
    if (!drop || !pane || !bar || !caption || !name || !note) return;

    const html = document.documentElement;
    const stopWatching = watchPointer();
    html.classList.add("reticle");

    const edge = {
      b: spring(),
      l: spring(),
      r: spring(),
      t: spring(),
    };
    const radius = spring(CURSOR_SHAPES.idle.r);
    const weights = {
      aim: spring(),
      bead: spring(1),
      caption: spring(),
      dot: spring(1),
      glass: spring(1),
      solid: spring(),
      swell: spring(),
      presence: spring(),
    };
    const press = spring(1);
    const stretch = spring();
    const slide = spring();
    let slateWidth = 0;

    let current: CursorReading = CURSOR_IDLE;
    let slated = "";
    let slating = "";
    let slatedAt = 0;
    const roll = (
      track: HTMLElement,
      value: string,
      way: number,
      still: boolean,
    ) => {
      for (const old of Array.from(track.children) as HTMLElement[]) {
        if (still || old.classList.contains("ticker-out")) {
          old.remove();
          continue;
        }
        old.className = "ticker-out [grid-area:1/1] truncate";
        old.style.setProperty("--to", `${way * -0.7}em`);
        old.addEventListener("animationend", () => old.remove(), {
          once: true,
        });
      }
      if (!value) return;
      const word = document.createElement("span");
      word.className = still
        ? "[grid-area:1/1] truncate"
        : "ticker-in [grid-area:1/1] truncate";
      word.style.setProperty("--from", `${way * 0.7}em`);
      word.textContent = value;
      track.append(word);
    };
    let dirty = true;
    let landing = false;
    let pressed = false;
    let landed = false;
    let leaving = 0;
    let busy = 0;
    let heading = { x: 1, y: 0 };
    let last = performance.now();
    let seen = { x: 0, y: 0 };
    let owed = 0;
    let raf = 0;
    let released: HTMLElement | null = null;
    let held: { at: number; box: CursorBox; target: HTMLElement } | null = null;
    let steady = false;
    let touched = true;
    const written = new Map<string, string>();
    const put = (
      element: HTMLElement,
      key: string,
      property: "borderRadius" | "height" | "opacity" | "transform" | "width",
      value: string,
    ) => {
      if (written.get(key) === value) return;
      written.set(key, value);
      element.style[property] = value;
    };

    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const mark = () => {
      dirty = true;
      touched = true;
      wake();
    };
    const down = () => {
      pressed = true;
      wake();
    };
    const up = () => {
      pressed = false;
      mark();
    };

    const resolve = (now: number, x: number, y: number) => {
      const next = read(x, y);
      const holding =
        next.mode === "idle" &&
        current.mode !== "idle" &&
        current.mode !== "none" &&
        current.target?.isConnected;
      if (holding) {
        leaving ||= now + CURSOR_LEAVE_GRACE;
        if (now < leaving) return;
      }
      leaving = 0;
      dirty = false;
      const snapping = next.mode === "action" || next.mode === "quake";
      const moved =
        next.target !== current.target ||
        next.mode !== current.mode ||
        next.label !== current.label;
      if (snapping && moved) landing = true;
      current = next;
      slating = next.label ? `${next.label}\n${next.note}` : "";
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const elapsed = Math.min((now - last) / 1000, CURSOR_MOST);
      last = now;
      if (elapsed <= 0) return;

      const pointer = pointerSample();
      const moved = touched;
      touched = false;
      const scrolling = html.hasAttribute("data-scrolling");
      if (scrolling) {
        if (current.mode !== "none") current = CURSOR_IDLE;
        slating = "";
        dirty = true;
      } else if (dirty && pointer.present) {
        resolve(now, pointer.x, pointer.y);
      }

      const px = pointer.x;
      const py = pointer.y;
      const speed = Math.hypot(px - seen.x, py - seen.y) / elapsed;
      seen = { x: px, y: py };
      busy += (unitClamp(speed / 1800) - busy) * Math.min(elapsed * 7, 1);

      const hidden = current.mode === "none" || !pointer.present;
      const off = current.mode === "none" ? current.target : null;
      if (off !== released) {
        released?.removeAttribute(CURSOR_RELEASED);
        off?.setAttribute(CURSOR_RELEASED, "");
        released = off;
      }
      const mode = current.mode === "none" ? "idle" : current.mode;
      const shape = CURSOR_SHAPES[mode];
      const snap =
        (mode === "action" || mode === "quake") &&
        Boolean(current.target?.isConnected);

      let cx = px;
      let cy = py;
      let tw = shape.w;
      let th = shape.h;
      let tr = shape.r;

      if (snap) {
        const target = current.target!;
        const stale =
          !held ||
          held.target !== target ||
          moved ||
          now - held.at >= CURSOR_REREAD_MS;
        if (stale) {
          const box = boxOf(target, current.shape);
          const before = held?.target === target ? held.box : null;
          steady =
            before !== null &&
            Math.abs(before.left - box.left) < 0.5 &&
            Math.abs(before.top - box.top) < 0.5 &&
            Math.abs(before.right - box.right) < 0.5 &&
            Math.abs(before.bottom - box.bottom) < 0.5;
          held = { at: now, box, target };
        }
        const box = held!.box;
        const ring = mode === "quake";
        const snug = mode === "action" && target.dataset.cursorFit === "snug";
        const pad = ring ? 0 : snug ? CURSOR_SNUG_FRAMING : CURSOR_WRAP;
        const corner = current.corner ?? Number.NaN;
        const mx = (box.left + box.right) / 2;
        const my = (box.top + box.bottom) / 2;
        const lean = (to: number, from: number) =>
          ring || snug
            ? 0
            : Math.max(
                -CURSOR_MAGNET_MAX,
                Math.min((to - from) * CURSOR_MAGNET, CURSOR_MAGNET_MAX),
              );
        cx = mx + lean(px, mx);
        cy = my + lean(py, my);
        tw = box.right - box.left + pad * 2;
        th = box.bottom - box.top + pad * 2;
        tr = ring
          ? Math.min(tw, th) / 2
          : Math.min(
              (Number.isFinite(corner) ? corner : 12) + pad,
              Math.min(tw, th) / 2,
            );
      }

      if (hidden && weights.presence.x < 0.02) landed = false;
      if (!landed && pointer.present) {
        edge.l.x = cx - tw / 2;
        edge.r.x = cx + tw / 2;
        edge.t.x = cy - th / 2;
        edge.b.x = cy + th / 2;
        radius.x = tr;
        for (const key of Object.keys(edge) as (keyof typeof edge)[]) {
          edge[key].v = 0;
        }
        landed = true;
      }

      if (slating !== slated) {
        const still = weights.caption.x < 0.06;
        const way = cx >= slatedAt ? 1 : -1;
        slated = slating;
        slatedAt = cx;
        const [title = "", quiet = ""] = slated.split("\n");
        roll(name, title, way, still);
        roll(note, quiet, way, still);
        note.hidden = !quiet;
      }

      const travel = snap ? GRIP : FOLLOW;
      const width = Math.max(edge.r.x - edge.l.x, 0);
      const height = Math.max(edge.b.x - edge.t.x, 0);
      const inset = 12 / Math.max(width, height, 1);
      const centred = Math.min(
        Math.max((width - slateWidth) / 2, CURSOR_SLATE_MARGIN - edge.l.x),
        window.innerWidth - CURSOR_SLATE_MARGIN - slateWidth - edge.l.x,
      );
      if (weights.caption.x < 0.06) slide.x = centred;

      const flowing = Math.hypot(
        (edge.l.v + edge.r.v) / 2,
        (edge.t.v + edge.b.v) / 2,
      );
      const smear =
        unitClamp(flowing / 1800) * 0.62 * unitClamp(weights.bead.x);
      if (landing) {
        landing = false;
        stretch.v += LANDING_KICK * unitClamp(80 / Math.max(tw, th, 1));
      }

      const goals: [CursorSpring, number, SpringTune][] = [
        [edge.l, cx - tw / 2, travel],
        [edge.r, cx + tw / 2, travel],
        [edge.t, cy - th / 2, travel],
        [edge.b, cy + th / 2, travel],
        [radius, tr, travel],
        [weights.bead, mode === "idle" || mode === "inside" ? 1 : 0, ABSORB],
        [weights.aim, shape.aim, FADE],
        [weights.swell, shape.swell, FADE],
        [weights.caption, slating ? shape.caption : 0, FADE],
        [weights.dot, shape.dot, FADE],
        [weights.glass, shape.glass, FADE],
        [weights.solid, shape.solid, FADE],
        [weights.presence, hidden ? 0 : 1, FADE],
        [press, pressed ? 1 - Math.min(inset, 0.14) : 1, PRESS],
        [slide, centred, FADE],
        [stretch, smear, JELLY],
      ];
      owed += elapsed;
      while (owed >= CURSOR_STEP) {
        owed -= CURSOR_STEP;
        for (const [state, to, feel] of goals)
          pullSpring(state, to, CURSOR_STEP, feel);
      }

      const vx = (edge.l.v + edge.r.v) / 2;
      const vy = (edge.t.v + edge.b.v) / 2;
      const flow = Math.hypot(vx, vy);
      if (flow > 40) {
        const k = Math.min(elapsed * CURSOR_TURN, 1);
        const hx = heading.x + (vx / flow - heading.x) * k;
        const hy = heading.y + (vy / flow - heading.y) * k;
        const norm = Math.hypot(hx, hy) || 1;
        heading = { x: hx / norm, y: hy / norm };
      }
      const angle = Math.atan2(heading.y, heading.x);
      const give = Math.min(1, CURSOR_GIVE / Math.max(width, height, 1));
      const along = Math.min(Math.max(1 + stretch.x * give, 0.7), 1.8);
      const across = 1 / along;

      const presence = unitClamp(weights.presence.x);
      const solid = unitClamp(weights.solid.x);
      const glass = unitClamp(weights.glass.x);
      const beaded = unitClamp(weights.bead.x);
      const aiming = unitClamp(weights.aim.x);
      const scale = Math.max(press.x, 0);

      const fine = (n: number) => n.toFixed(3);
      put(host, "presence", "opacity", fine(presence));
      put(lens, "width", "width", `${width.toFixed(2)}px`);
      put(lens, "height", "height", `${height.toFixed(2)}px`);
      put(
        lens,
        "radius",
        "borderRadius",
        `${Math.max(radius.x, 0).toFixed(2)}px`,
      );
      put(
        lens,
        "lens",
        "transform",
        `translate3d(${edge.l.x.toFixed(2)}px, ${edge.t.x.toFixed(2)}px, 0) rotate(${fine(angle)}rad) scale(${fine(along * scale)}, ${fine(across * scale)}) rotate(${fine(-angle)}rad)`,
      );
      put(drop, "drop", "opacity", fine(beaded * beaded));
      put(
        drop,
        "absorb",
        "transform",
        `translate(-50%, -50%) scale(${fine((0.3 + 0.7 * beaded) * (1 + CURSOR_SWELL * unitClamp(weights.swell.x)))})`,
      );
      put(pane, "pane", "opacity", fine(glass * (1 - beaded) * (1 - solid)));
      put(bar, "caret", "opacity", fine(solid));
      put(ticks, "aim", "opacity", fine(aiming));
      put(
        ticks,
        "aim-spread",
        "transform",
        `scale(${fine(1 + (1 - aiming) * 0.4)})`,
      );
      put(caption, "caption", "opacity", fine(unitClamp(weights.caption.x)));
      put(caption, "slide", "transform", `translateX(${slide.x.toFixed(2)}px)`);
      put(
        pin,
        "pin",
        "transform",
        `translate3d(${px - 2.5}px, ${py - 2.5}px, 0)`,
      );
      put(pin, "dot", "opacity", fine(unitClamp(weights.dot.x) * presence));

      const resting =
        (!dirty || !pointer.present) &&
        !scrolling &&
        (!snap || steady) &&
        busy < 0.002 &&
        goals.every(
          ([state, to]) =>
            Math.abs(state.v) < CURSOR_STILL &&
            Math.abs(state.x - to) < CURSOR_STILL,
        );
      if (resting) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const env = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => {
      html.classList.toggle("reticle", env.matches);
      wake();
    };
    sync();
    env.addEventListener("change", sync);

    const sizing = new ResizeObserver(([entry]) => {
      slateWidth = entry?.borderBoxSize[0]?.inlineSize ?? 0;
      wake();
    });
    sizing.observe(caption);

    const watch = new MutationObserver(mark);
    watch.observe(document.body, {
      attributeFilter: [
        "data-cursor",
        "data-cursor-box",
        "data-cursor-label",
        "data-cursor-note",
        "data-dragging",
      ],
      attributes: true,
      subtree: true,
    });
    window.addEventListener("pointermove", mark, { passive: true });
    window.addEventListener("scroll", mark, { capture: true, passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("blur", up);
    wake();

    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      sizing.disconnect();
      env.removeEventListener("change", sync);
      window.removeEventListener("pointermove", mark);
      window.removeEventListener("scroll", mark, { capture: true });
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("blur", up);
      html.classList.remove("reticle");
      released?.removeAttribute(CURSOR_RELEASED);
      stopWatching();
    };
  }, []);

  const tick = "absolute rounded-full bg-content";
  return (
    <div
      aria-hidden="true"
      data-reticle=""
      className="pointer-events-none fixed inset-0 overflow-hidden opacity-0 [@media(hover:none),(pointer:coarse)]:hidden"
      ref={root}
      style={{ zIndex: Z_INDEX.TOOLTIP + 20 }}
    >
      <div
        className="absolute top-0 left-0 flex items-center justify-center will-change-transform"
        ref={body}
      >
        <span
          className="absolute top-1/2 left-1/2 size-[34px] rounded-full ring-1 ring-content-quaternary ring-inset"
          ref={bead}
          style={{ transform: "translate(-50%, -50%)" }}
        />
        <span
          className="absolute inset-0 rounded-[inherit] ring-1 ring-content-quaternary ring-inset"
          ref={sheet}
          style={{ opacity: 0 }}
        />
        <span
          className="absolute inset-0 rounded-[inherit] bg-content"
          ref={caret}
          style={{ opacity: 0 }}
        />
        <span className="absolute inset-0" ref={cross} style={{ opacity: 0 }}>
          <i className={`${tick} top-0 left-1/2 h-1.5 w-px -translate-x-1/2`} />
          <i
            className={`${tick} bottom-0 left-1/2 h-1.5 w-px -translate-x-1/2`}
          />
          <i className={`${tick} top-1/2 left-0 h-px w-1.5 -translate-y-1/2`} />
          <i
            className={`${tick} top-1/2 right-0 h-px w-1.5 -translate-y-1/2`}
          />
        </span>
        <span
          className="absolute bottom-full left-0 mb-2.5 flex w-max max-w-[calc(100vw-2rem)] items-center gap-2 tabular-nums text-caption leading-none font-semibold whitespace-nowrap text-content"
          ref={slate}
          style={{ opacity: 0 }}
        >
          <span
            className="relative inline-grid min-w-0 max-w-72 overflow-hidden"
            ref={slateName}
          />
          <span
            className="relative inline-grid shrink-0 overflow-hidden border-l border-border-control pl-2 font-medium text-content-tertiary"
            hidden
            ref={slateNote}
          />
        </span>
      </div>
      <div
        className="absolute top-0 left-0 size-[5px] rounded-full bg-content ring-1 ring-black/25"
        ref={dot}
        style={{ opacity: 0 }}
      />
    </div>
  );
}

export function Cursor() {
  const reduced = useReducedMotion();
  return reduced ? null : <Reticle />;
}
