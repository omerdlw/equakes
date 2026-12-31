"use client";

import {
  cloneElement,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
} from "react";
import { FINE_POINTER } from "@/motion";
import { spring } from "@/motion/choreography/pace";
import { Tooltip as Base } from "@base-ui/react/tooltip";
import {
  tipProps,
  type TipSide as Side,
  TOOLTIP,
  TOOLTIP_PARTS,
} from "@/design/primitives/tip";
import { DOCK_TOOLTIP } from "@/design/themes/dock";

export function FloatTipProvider({
  children,
  delayDuration = 700,
  skipDelayDuration = 300,
}: {
  children?: ReactNode;
  delayDuration?: number;
  skipDelayDuration?: number;
}) {
  return (
    <Base.Provider delay={delayDuration} timeout={skipDelayDuration}>
      {children}
    </Base.Provider>
  );
}

interface FloatTipProps {
  align?: "start" | "center" | "end";
  children: ReactNode;
  className?: string;
  classNames?: { content?: string; label?: string };
  collisionPadding?: number;
  contentProps?: Omit<
    HTMLAttributes<HTMLDivElement>,
    "children" | "className" | "id" | "role"
  > &
    Record<`data-${string}`, string | undefined>;
  defaultOpen?: boolean;
  delayMs?: number;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  position?: Side;
  sideOffset?: number;
  text?: ReactNode;
  triggerRef?: Ref<HTMLButtonElement>;
}

export function FloatTip({
  align = "center",
  children,
  className,
  classNames,
  collisionPadding = 0,
  contentProps,
  defaultOpen,
  delayMs,
  onOpenChange,
  open,
  position = "top",
  sideOffset = 0,
  text,
  triggerRef,
}: FloatTipProps) {
  const empty =
    text === undefined || text === null || text === false || text === "";
  const child = isValidElement(children) ? (
    (children as ReactElement<Record<string, unknown>>)
  ) : (
    <span>{children}</span>
  );

  return (
    <Base.Root
      defaultOpen={defaultOpen}
      disabled={empty}
      onOpenChange={(next) => onOpenChange?.(next)}
      open={empty ? false : open}
    >
      <Base.Trigger delay={delayMs} ref={triggerRef} render={child} />
      <Base.Portal>
        <Base.Positioner
          align={align}
          collisionPadding={collisionPadding}
          data-tooltip-wrapper=""
          side={position}
          sideOffset={sideOffset}
          className={TOOLTIP.layer}
        >
          <Base.Popup
            {...contentProps}
            className={TOOLTIP_PARTS.content({
              className: [classNames?.content, className],
            })}
            role="tooltip"
            style={{ pointerEvents: "none", ...contentProps?.style }}
          >
            <span
              className={TOOLTIP_PARTS.label({ className: classNames?.label })}
            >
              {text}
            </span>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

interface TooltipProps {
  children: ReactNode;
  "data-cursor-owned"?: string;
  position?: Side;
  text: string;
  triggerClassName?: string;
}

export function Tooltip({
  children,
  position = "top",
  text,
  triggerClassName,
  ...props
}: TooltipProps) {
  const tip = tipProps(text, {
    owned: "data-cursor-owned" in props,
    side: position,
  });
  if (triggerClassName === undefined && isValidElement(children)) {
    return cloneElement(children as React.ReactElement<object>, tip);
  }
  return (
    <span className={triggerClassName} {...tip}>
      {children}
    </span>
  );
}

const TRIGGER = "[data-tip], .dock-command[aria-label]";
const OFF = ":disabled, [aria-disabled='true']";

const DELAY = 300;
const SKIP = 150;
const MORPH = 340;
const GRACE = 140;
const PAN = 320;

const PAN_EASE = spring("smooth").ease;
const GAP = 10;
const DOCK_GAP = 6;
const PAD = 8;
const SLATE = /^(.*\S)\s+\((\d{4})\)(?:,\s*(.+))?$/;

const BASE = "pointer-events-none w-max";

interface Spec {
  image?: string;
  sub?: string;
  text: string;
}

function part(tag: string, className: string, text?: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

function line({ image, sub, text }: Spec): HTMLElement {
  const span = document.createElement("span");
  if (image) {
    span.dataset.layout = "portrait";
    span.append(
      Object.assign(document.createElement("img"), { alt: text, src: image }),
    );
    return span;
  }
  if (sub) {
    span.append(text, part("span", TOOLTIP.meta, sub));
    return span;
  }
  const slate = SLATE.exec(text);
  if (!slate) {
    span.textContent = text;
    return span;
  }
  const [, title, year, detail] = slate;
  const meta = detail ? `${year} \u00b7 ${detail}` : year;
  span.append(title!, part("span", TOOLTIP.meta, meta));
  return span;
}

export function TipHost(): null {
  useEffect(() => {
    const fine = matchMedia(FINE_POINTER);
    let tip: HTMLElement | null = null;
    let open = false;
    let timer = 0;
    let morphTimer = 0;
    let leaveTimer = 0;
    let resize: Animation | null = null;
    let closedAt = -Infinity;
    let current: HTMLElement | null = null;

    const element = () => {
      if (tip?.isConnected) return tip;
      tip = document.createElement("div");
      tip.setAttribute("aria-hidden", "true");
      tip.dataset.part = "tip";
      tip.dataset.shown = "false";
      Object.assign(tip.style, { left: "0", position: "fixed", top: "0" });
      document.body.append(tip);
      return tip;
    };

    const fill = (node: HTMLElement, spec: Spec, morph: boolean) => {
      clearTimeout(morphTimer);
      resize?.cancel();
      node.querySelectorAll("[data-leaving]").forEach((gone) => gone.remove());
      const from = { height: node.offsetHeight, width: node.offsetWidth };
      const old = morph ? node.firstElementChild : null;
      const next = line(spec);
      const layout = next.dataset.layout;
      node.style.padding = layout === "portrait" ? "6px" : "";
      node.replaceChildren(next);
      if (layout) node.dataset.layout = layout;
      else delete node.dataset.layout;
      node.style.width = "";
      node.style.height = "";
      const to = { height: node.offsetHeight, width: node.offsetWidth };
      if (!old || (from.width === to.width && from.height === to.height)) {
        return to;
      }
      const style = getComputedStyle(node);
      const pad =
        parseFloat(style.paddingLeft) +
        parseFloat(style.paddingRight) +
        parseFloat(style.borderLeftWidth) +
        parseFloat(style.borderRightWidth);
      next.style.width = `${to.width - pad}px`;
      if (!layout) next.style.whiteSpace = "nowrap";
      next.dataset.entering = "";
      const leaving = old as HTMLElement;
      leaving.style.width = `${from.width - pad}px`;
      if (!leaving.dataset.layout) leaving.style.whiteSpace = "nowrap";
      leaving.dataset.leaving = "";
      node.append(leaving);
      resize = node.animate(
        [
          { height: `${from.height}px`, width: `${from.width}px` },
          { height: `${to.height}px`, width: `${to.width}px` },
        ],
        { duration: PAN, easing: PAN_EASE },
      );
      const done = () => {
        leaving.remove();
        next.style.width = "";
        next.style.whiteSpace = "";
        next.removeAttribute("data-entering");
      };
      morphTimer = window.setTimeout(done, MORPH);
      return to;
    };

    const place = (control: HTMLElement, spec: Spec) => {
      const node = element();
      const dock =
        control.matches(".dock-command") || control.dataset.tipKind === "dock";
      const kind = dock ? DOCK_TOOLTIP : TOOLTIP.content;
      const same = node.dataset.kind === (dock ? "dock" : "card");
      const look = `${kind} ${BASE}`;
      if (node.className !== look) node.className = look;
      node.dataset.kind = dock ? "dock" : "card";
      const { height, width } = fill(node, spec, open && same);
      const box = control.getBoundingClientRect();
      const gap = dock ? DOCK_GAP : GAP;
      const root = document.documentElement;
      let side = control.dataset.tipSide ?? "top";
      const vertical = side === "top" || side === "bottom";
      const need = (vertical ? height : width) + gap + PAD;
      const room: Record<string, number> = {
        bottom: root.clientHeight - box.bottom,
        left: box.left,
        right: root.clientWidth - box.right,
        top: box.top,
      };
      const opposite = {
        bottom: "top",
        left: "right",
        right: "left",
        top: "bottom",
      }[side] as string;
      if (room[side] < need && room[opposite] > room[side]) side = opposite;
      const across = (start: number, size: number, own: number, view: number) =>
        Math.min(
          Math.max(start + (size - own) / 2, PAD),
          Math.max(view - own - PAD, PAD),
        );
      let x: number;
      let y: number;
      if (side === "top" || side === "bottom") {
        x = across(box.left, box.width, width, root.clientWidth);
        y = side === "top" ? box.top - height - gap : box.bottom + gap;
      } else {
        y = across(box.top, box.height, height, root.clientHeight);
        x = side === "left" ? box.left - width - gap : box.right + gap;
      }
      node.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
      node.dataset.side = side;
      node.style.setProperty("--tooltip-transform-origin", "50% 50%");
    };

    const show = (control: HTMLElement, spec: Spec) => {
      current = control;
      place(control, spec);
      const node = tip;
      if (!node || open) return;
      open = true;
      node.dataset.shown = "landing";
      requestAnimationFrame(() => {
        if (open) node.dataset.shown = "true";
      });
    };

    const hide = () => {
      clearTimeout(timer);
      clearTimeout(leaveTimer);
      current = null;
      if (!open) return;
      open = false;
      closedAt = performance.now();
      if (tip) tip.dataset.shown = "false";
    };

    const specOf = (control: HTMLElement): Spec | null => {
      const text = control.dataset.tip ?? control.getAttribute("aria-label");
      if (!text) return null;
      const image = control.dataset.tipImage;
      if (image) new Image().src = image;
      return { image, sub: control.dataset.tipSub, text };
    };

    const prepare = (control: HTMLElement, spec: Spec) => {
      clearTimeout(timer);
      current = control;
      return () => {
        if (current === control) show(control, spec);
      };
    };

    const onOver = (event: globalThis.PointerEvent) => {
      if (!fine.matches || event.pointerType === "touch") return;
      const control = (event.target as Element | null)?.closest<HTMLElement>(
        TRIGGER,
      );
      if (!control) return;
      clearTimeout(leaveTimer);
      if (control === current) return;
      const found = specOf(control);
      if (!found || control.matches(OFF)) return hide();
      const run = prepare(control, found);
      if (open || performance.now() - closedAt < SKIP) run();
      else {
        timer = window.setTimeout(run, DELAY);
      }
    };

    const onOut = (event: globalThis.PointerEvent) => {
      if (!current) return;
      const to = event.relatedTarget as Element | null;
      if (to && current.contains(to)) return;
      if (to?.closest?.(TRIGGER)) return;
      clearTimeout(leaveTimer);
      if (!open) return hide();
      leaveTimer = window.setTimeout(hide, GRACE);
    };

    const onFocus = (event: globalThis.FocusEvent) => {
      const target = event.target as Element | null;
      const control = target?.closest<HTMLElement>(TRIGGER);
      if (!control || !target?.matches(":focus-visible")) return;
      const found = specOf(control);
      if (!found || control.matches(OFF)) return;
      prepare(control, found)();
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };

    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", hide);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerover", onOver, true);
    document.addEventListener("pointerout", onOut, true);
    document.addEventListener("pointerdown", hide, true);
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    return () => {
      clearTimeout(timer);
      clearTimeout(morphTimer);
      clearTimeout(leaveTimer);
      tip?.remove();
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerover", onOver, true);
      document.removeEventListener("pointerout", onOut, true);
      document.removeEventListener("pointerdown", hide, true);
      window.removeEventListener("scroll", hide, true);
    };
  }, []);

  return null;
}
