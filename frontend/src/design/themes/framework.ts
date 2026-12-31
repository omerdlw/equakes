import { ambientTheme } from "@omerdlw/core/ambient";
import { controlsTheme } from "@omerdlw/core/controls";
import { errorTheme } from "@omerdlw/core/error";
import { defineTheme, type ThemeIcons } from "@omerdlw/core/theme";
import { Z_INDEX } from "@/design/tokens/shape";
import { dockThemeConfig } from "@/design/themes/dock";

export const FRAMEWORK_ICONS: ThemeIcons = Object.freeze({
  back: "solar:alt-arrow-left-linear",
  close: "solar:close-bold",
  danger: "solar:danger-triangle-bold",
  error: "solar:danger-circle-bold",
  forbidden: "solar:forbidden-circle-bold",
  forward: "solar:rewind-10-seconds-forward-bold",
  next: "solar:alt-arrow-right-linear",
  pause: "mdi:pause",
  pip: "solar:pip-bold",
  play: "mdi:play",
  repeat: "solar:repeat-bold",
  rewind: "solar:rewind-10-seconds-back-bold",
  volumeLoud: "solar:volume-loud-bold",
  volumeMuted: "solar:volume-cross-bold",
  volumeSmall: "solar:volume-small-bold",
  wifi: "lucide:wifi",
  wifiOff: "lucide:wifi-off",
});

const ambientThemeConfig = defineTheme(ambientTheme, {
  slots: {
    transition: "",
  },
});

const controlsThemeConfig = defineTheme(controlsTheme, {
  slots: {
    rail: "pointer-events-none fixed hidden w-max max-w-[calc(100vw-8px)] lg:block",
    stack:
      "pointer-events-auto flex w-max max-w-full flex-col-reverse gap-y-1 data-[side=left]:items-end data-[side=right]:items-start",
  },
  styles: {
    rail: { zIndex: Z_INDEX.DOCK },
  },
});

const errorThemeConfig = defineTheme(errorTheme, {
  slots: {
    screen:
      "ui-motion w-screen h-screen flex flex-col gap-2.5 center bg-danger/10",
    icon: "bg-fill text-content flex size-12 items-center justify-center rounded-full ring-1 ring-inset ring-border-strong text-heading font-bold",
    title: "text-title",
    retryButton:
      "center h-ui-md cursor-pointer rounded-full bg-action px-5 text-ui-md font-medium text-content-inverse hover:bg-action-hover",
  },
});

export const themes = Object.freeze([
  errorThemeConfig,
  ambientThemeConfig,
  controlsThemeConfig,
  dockThemeConfig,
]);
