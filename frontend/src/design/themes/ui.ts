import { button, defineTheme, field, segmented, select } from "@omerdlw/ui-sdk";
import { PANE } from "@/design/tokens/surface";
import { TONE } from "@/design/tokens/tones";

export const uiThemes = [
  defineTheme(button, { look: { root: "choreo-button" } }),
  defineTheme(segmented, {
    look: { root: "choreo-segmented ring-1 ring-border ring-inset" },
  }),
  defineTheme(field, {
    look: { label: `${TONE.label} text-content-tertiary` },
  }),
  defineTheme(select, {
    look: {
      popup: `rounded-card ${PANE}`,
      list: "p-1.5",
    },
  }),
];
