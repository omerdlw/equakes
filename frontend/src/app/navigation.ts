import { createElement } from "react";
import type { AppRegistryEntry } from "@omerdlw/core/kernel";
import { Logo } from "@/design/primitives/logo";
import { TITLES } from "@/features/earthquakes/titles";
import type { Locale } from "@/shared/locale";
import { project } from "@/shared/project";

/** The pages the dock offers when it is opened. */
export function appRegistryEntries(
  locale: Locale,
): readonly AppRegistryEntry[] {
  const items = [
    {
      description: project.tagline[locale],
      icon: createElement(Logo, { size: 22 }),
      name: "home",
      path: "/",
      stackOrder: -1,
      title: project.name,
    },
    {
      description: project.name,
      icon: "solar:archive-linear",
      name: "archive",
      path: "/arsiv",
      stackOrder: -1,
      title: TITLES[locale].archive,
    },
    {
      description: project.name,
      icon: "solar:chart-2-linear",
      name: "stats",
      path: "/istatistik",
      stackOrder: -1,
      title: TITLES[locale].stats,
    },
  ];
  return [
    {
      type: "dock",
      items: Object.fromEntries(items.map((item) => [item.path, item])),
    },
  ];
}
