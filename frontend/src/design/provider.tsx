"use client";

import { type MouseEvent, type ReactNode, useEffect } from "react";
import { type ThemeComponents, ThemeProvider } from "@omerdlw/core/theme";
import { UIProvider } from "@omerdlw/ui-sdk";
import { Glyph } from "@/design/primitives/icon";
import { Spinner } from "@/design/primitives/loader";
import { FloatTip, FloatTipProvider } from "@/design/primitives/tooltip";
import { FRAMEWORK_ICONS, themes } from "@/design/themes/framework";
import { uiThemes } from "@/design/themes/ui";
import { moduleMotion } from "@/design/tokens/motion";

const TOOLTIP_DELAY = 300;
const TOOLTIP_SKIP_DELAY = 150;

const COMPONENTS: Partial<ThemeComponents> = Object.freeze({
  Icon: Glyph,
  Spinner,
  Tooltip: FloatTip,
});

export function DesignProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      components={COMPONENTS}
      icons={FRAMEWORK_ICONS}
      motion={moduleMotion}
      themes={themes}
    >
      <UIProvider themes={uiThemes}>
        <FloatTipProvider
          delayDuration={TOOLTIP_DELAY}
          skipDelayDuration={TOOLTIP_SKIP_DELAY}
        >
          {children}
        </FloatTipProvider>
      </UIProvider>
    </ThemeProvider>
  );
}

const KEYS = new Set([
  "Tab",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

export function keyboardAfter(event: {
  key?: string;
  target?: EventTarget | null;
  type: string;
}): boolean | null {
  if (event.type === "pointerdown") return false;
  const tag = (event.target as Element | null | undefined)?.tagName;
  if (event.key?.startsWith("Arrow") && /^(INPUT|TEXTAREA)$/.test(tag ?? "")) {
    return null;
  }
  return event.key && KEYS.has(event.key) ? true : null;
}

const toMain = (event: MouseEvent) => {
  const main = document.querySelector("main");
  if (!main) return;
  event.preventDefault();
  main.tabIndex = -1;
  main.focus();
};

export function Keyboard() {
  useEffect(() => {
    const note = (event: Event) => {
      const on = keyboardAfter(event as KeyboardEvent);
      if (on !== null) {
        document.documentElement.toggleAttribute("data-keyboard", on);
      }
    };
    window.addEventListener("keydown", note, true);
    window.addEventListener("pointerdown", note, true);
    return () => {
      window.removeEventListener("keydown", note, true);
      window.removeEventListener("pointerdown", note, true);
    };
  }, []);
  return (
    <a className="skip-link" href="#main" onClick={toMain}>
      Skip to content
    </a>
  );
}
