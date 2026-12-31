"use client";

import { useMemo } from "react";
import { useDockActions } from "@omerdlw/core/dock";
import { useDockCommands } from "@/design/dock/control";
import { useLocale } from "@/shared/locale-provider";
import { useCopy } from "./copy";
import { earthquakeAlertsSurface } from "./surfaces";

export interface Command {
  disabled?: boolean;
  icon: string;
  key: string;
  label: string;
  onClick?: () => void;
  tooltip: string;
}

/** The dock's buttons, the same on every page plus the page's own. */
export function useSiteDock(own?: Command): void {
  const { locale, t } = useCopy();
  const { setLocale } = useLocale();
  const { openSurface } = useDockActions();

  const commands = useMemo(
    () => [
      ...(own ? [own] : []),
      {
        key: "alerts",
        icon: "solar:bell-linear",
        label: t.nav.alerts,
        tooltip: t.nav.alerts,
        onClick: () =>
          void earthquakeAlertsSurface.open(openSurface, { locale }),
      },
      {
        key: "language",
        icon: "solar:global-linear",
        label: t.dock.language,
        tooltip: t.dock.languageTooltip,
        onClick: () => setLocale(locale === "en" ? "tr" : "en"),
      },
    ],
    [locale, openSurface, own, setLocale, t],
  );
  useDockCommands(commands);
}
