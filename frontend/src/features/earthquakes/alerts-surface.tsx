"use client";

import { Segmented, Switch } from "@omerdlw/ui-sdk";
import { type JSX, useEffect, useRef, useState } from "react";
import { defineSurface } from "@/design/dock/define";
import { SurfacePart, SurfaceStage } from "@/design/dock/surface";
import { cn, TONE } from "@/design/tokens";
import type { Locale } from "@/shared/locale";
import { COPY, useCopy } from "./copy";
import {
  type AlertRule,
  disableAlerts,
  enableAlerts,
  pushSupported,
  savedRule,
} from "./push";
import { locate } from "./use-location";

const MAGNITUDES = [2, 3, 4, 5, 6];
const RADII = [50, 100, 250, 500];
const LABEL = cn(TONE.label, "px-1 text-content-tertiary");

type Problem = "denied" | "noPosition" | "failed";

const DEFAULT: AlertRule = { minMagnitude: 4, radiusKm: null };

function Alerts(_: { locale: Locale }): JSX.Element {
  const { t } = useCopy();
  const [rule, setRule] = useState(DEFAULT);
  const [on, setOn] = useState(false);
  const [supported, setSupported] = useState(true);
  const [problem, setProblem] = useState<Problem | null>(null);
  // Changes run one after another, so the last choice is the one that stays.
  const queue = useRef(Promise.resolve());
  const latest = useRef(0);

  useEffect(() => {
    setSupported(pushSupported());
    const saved = savedRule();
    if (!saved) return;
    setOn(true);
    setRule(saved);
  }, []);

  const apply = (nextOn: boolean, next: AlertRule) => {
    const id = ++latest.current;
    setOn(nextOn);
    setRule(next);
    setProblem(null);
    queue.current = queue.current.then(async () => {
      let failure: Problem | null = null;
      try {
        if (!nextOn) await disableAlerts();
        else {
          const position = next.radiusKm ? await locate() : null;
          if (next.radiusKm && !position) failure = "noPosition";
          else if ((await enableAlerts(next, position)) === "denied")
            failure = "denied";
        }
      } catch {
        failure = "failed";
      }
      if (!failure || id !== latest.current) return;
      // Show what is really in force.
      const saved = savedRule();
      setOn(saved !== null);
      setRule(saved ?? next);
      setProblem(failure);
    });
  };

  // While off, a choice is only held until the switch is turned on.
  const choose = (next: AlertRule) => (on ? apply(true, next) : setRule(next));

  return (
    <SurfaceStage>
      <SurfacePart
        className="flex items-center gap-3 px-2 pt-1 pb-3"
        name="item"
      >
        <div className="min-w-0 flex-1">
          <p className="text-body font-semibold text-content">
            {t.alerts.title}
          </p>
          <p className="text-footnote text-pretty text-content-tertiary">
            {supported ? t.alerts.intro : t.alerts.unsupported}
          </p>
        </div>
        <Switch
          aria-label={t.alerts.title}
          checked={on}
          disabled={!supported}
          onChange={(next) => apply(next, rule)}
        />
      </SurfacePart>
      <SurfacePart className="flex flex-col gap-2.5" name="item">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={LABEL}>{t.alerts.minimum}</span>
          <Segmented<string>
            aria-label={t.alerts.minimum}
            items={MAGNITUDES.map((m) => ({ value: `${m}`, label: `${m}+` }))}
            onChange={(key) => choose({ ...rule, minMagnitude: Number(key) })}
            size="md"
            value={`${rule.minMagnitude}`}
            shape="pill"
            width="full"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={LABEL}>{t.alerts.where}</span>
          <Segmented<string>
            aria-label={t.alerts.where}
            items={[
              { value: "all", label: t.alerts.everywhere },
              ...RADII.map((km) => ({ value: `${km}`, label: `${km}` })),
            ]}
            onChange={(key) =>
              choose({ ...rule, radiusKm: key === "all" ? null : Number(key) })
            }
            size="md"
            value={rule.radiusKm ? `${rule.radiusKm}` : "all"}
            shape="pill"
            width="full"
          />
        </div>
      </SurfacePart>
      <p
        aria-live="polite"
        className="px-2 pt-2 text-footnote text-content-tertiary empty:hidden"
      >
        {problem ? t.alerts[problem] : ""}
      </p>
    </SurfaceStage>
  );
}

export const earthquakeAlertsSurface = defineSurface<{ locale: Locale }>({
  component: Alerts,
  icon: "solar:bell-linear",
  title: ({ locale }) => COPY[locale].alerts.title,
});
