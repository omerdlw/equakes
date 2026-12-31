import { FLAT_PANE, PANE } from "@/design/tokens/surface";

export const SHELL = PANE;
export const FLOAT = FLAT_PANE;
export const TIP = `${FLAT_PANE} text-content`;
export const BACKDROP = "bg-scrim";
export const DIM = "bg-scrim";

export const TONES = {
  neutral:
    "bg-fill text-content-secondary ring-1 ring-border ring-inset hover:bg-fill-hover hover:text-content hover:ring-border-strong",
  accent:
    "bg-accent-fill text-accent-content ring-1 ring-accent-border ring-inset hover:bg-accent-fill-hover",
  primary:
    "ui-sheen bg-action text-content-inverse ring-1 ring-action ring-inset [--sheen-ink:0_0_0] [--sheen:0.1] hover:bg-action-hover disabled:not-aria-busy:bg-fill-hover disabled:not-aria-busy:text-content disabled:not-aria-busy:ring-border aria-disabled:not-aria-busy:bg-fill-hover aria-disabled:not-aria-busy:text-content aria-disabled:not-aria-busy:ring-border",
  danger:
    "bg-danger/15 text-danger ring-1 ring-danger/25 ring-inset hover:bg-danger/20 hover:ring-danger/30",
  glass: `${FLOAT} text-content`,
  ghost:
    "bg-transparent text-content-secondary hover:bg-fill-hover hover:text-content active:bg-fill-pressed",
} as const;

export const STATE = {
  disabled:
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
  busy: "aria-busy:cursor-wait disabled:aria-busy:opacity-100",
} as const;

export const FILL =
  "bg-fill ring-1 ring-border ring-inset hover:bg-fill-hover hover:ring-border-strong";

export const WELL = "bg-fill ring-1 ring-border ring-inset";
export const WELL_HOVER = "hover:bg-fill-hover active:bg-fill-pressed";

export const CHOSEN =
  "bg-accent/15 text-accent ring-1 ring-accent/25 ring-inset hover:bg-accent/20 hover:text-accent hover:ring-accent/30";

const PAGE_GLASS = `${FLOAT} rounded-full text-content`;

const CLEAR_GLASS = PAGE_GLASS;

export const TONE = {
  arrows: CLEAR_GLASS,
  bar: PAGE_GLASS,
  accent: TONES.accent,
  glass: PAGE_GLASS,
  grade: "bg-accent/15 text-accent ring-1 ring-accent/25 ring-inset",
  label: "text-caption font-semibold tracking-label uppercase",
  link: "text-caption font-semibold tracking-label uppercase text-content-tertiary hover:text-content",
  rule: "bg-border",
  rules: "divide-border",
  surface: TONES.neutral,
} as const;

export const INLINE_LINK =
  "underline decoration-content-quaternary underline-offset-2 hover:text-content hover:decoration-content-tertiary";

export const ACTION_TONE =
  "bg-action/10 text-action hover:bg-action hover:text-content-inverse";
