"use client";

import { type JSX, type ReactNode, useMemo } from "react";
import { actionModule } from "@omerdlw/core/action";
import { ambientModule, configureAmbient } from "@omerdlw/core/ambient";
import { controlsModule } from "@omerdlw/core/controls";
import { dockModule } from "@omerdlw/core/dock";
import { Compose } from "@omerdlw/core/kernel";
import { navigationModule } from "@omerdlw/core/navigation";
import { CoreProvider } from "@omerdlw/core/provider";
import { RouterProvider } from "@omerdlw/core/router";
import { sceneModule } from "@omerdlw/core/scene";
import { DockHover } from "@/design/dock/control";
import { SurfaceStyle } from "@/design/dock/surface";
import { TipHost } from "@/design/primitives/tooltip";
import { DesignProvider, Keyboard } from "@/design/provider";
import RouteLink from "@/lib/link";
import { usePathname, useRouter } from "@/lib/router";
import { Cursor } from "@/motion/cursor/cursor";
import { AMBIENT_ANALYSIS } from "@/shared/ambient";
import type { Locale } from "@/shared/locale";
import { LocaleProvider } from "@/shared/locale-provider";
import { appRegistryEntries } from "./navigation";

configureAmbient({ analysis: AMBIENT_ANALYSIS });

const MODULES = Object.freeze([
  ambientModule,
  navigationModule,
  sceneModule,
  actionModule,
  dockModule,
  controlsModule,
]);

function AppRouter({ children }: { children?: ReactNode }): JSX.Element {
  return (
    <RouterProvider
      link={RouteLink}
      pathname={usePathname()}
      router={useRouter()}
    >
      {children}
    </RouterProvider>
  );
}

export function Providers({
  children,
  locale,
}: {
  children: ReactNode;
  locale: Locale;
}): JSX.Element {
  const registryEntries = useMemo(() => appRegistryEntries(locale), [locale]);
  return (
    <LocaleProvider initial={locale}>
      <Compose
        providers={[
          AppRouter,
          DesignProvider,
          [CoreProvider, { modules: MODULES, registryEntries }],
        ]}
      >
        <Keyboard />
        <DockHover />
        <SurfaceStyle />
        {children}
        <Cursor />
        <TipHost />
      </Compose>
    </LocaleProvider>
  );
}
