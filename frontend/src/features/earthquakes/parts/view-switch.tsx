"use client";

import type { JSX } from "react";
import { Segmented } from "@omerdlw/ui-sdk";
import { Icon } from "@/design/primitives/icon";
import { DockAction } from "@/design/dock/surface";
import { useCopy } from "../copy";
import type { QuakeView } from "../model";

const ICONS: Record<QuakeView, string> = {
  map: "solar:map-point-wave-linear",
  table: "solar:list-linear",
  grid: "solar:widget-4-linear",
};
const ORDER = ["map", "table", "grid"] as const satisfies readonly QuakeView[];

export function ViewSwitch({
  onChange,
  value,
}: {
  onChange: (view: QuakeView) => void;
  value: QuakeView;
}): JSX.Element {
  const { t } = useCopy();
  const items = ORDER.map((key) => ({
    label: (
      <>
        <Icon className="center size-3" icon={ICONS[key]} size={12} />
        {t.views[key]}
      </>
    ),
    value: key,
  }));
  return (
    <DockAction>
      <Segmented<QuakeView>
        aria-label={t.views.label}
        items={items}
        onChange={onChange}
        shape="pill"
        size="md"
        value={value}
        width="full"
      />
    </DockAction>
  );
}
