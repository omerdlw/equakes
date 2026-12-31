import { FLAT_PANE } from "@/design/tokens/surface";
import { dockTheme } from "@omerdlw/core/dock";
import { defineTheme } from "@omerdlw/core/theme";
import { SKELETON } from "@/design/primitives/skeleton";
import { TOOLTIP } from "@/design/primitives/tip";
import { RADIUS, SWELL_CLIP, Z_INDEX } from "@/design/tokens/shape";
import {
  BACKDROP,
  FLOAT,
  CHOSEN,
  TIP,
  WELL as WELL_FILL,
  WELL_HOVER,
} from "@/design/tokens/tones";
import { dockMotion } from "./dock.motion";

const INNER = "rounded-card";

const CHROME = { size: "size-9", text: "data-[text=true]:h-9" } as const;

const WELL = `${WELL_FILL} ${WELL_HOVER}`;

const CONTROL_BUTTON = `center relative ${CHROME.size} shrink-0 cursor-pointer text-content-secondary hover:text-content ${FLOAT}`;

const MEDIA_ICON_BUTTON = `center relative size-control-sm cursor-pointer rounded-full text-content-secondary hover:text-content ${WELL}`;

const HOLD_LIGHT =
  "pointer-events-none absolute inset-1.5 bg-fill-hover opacity-0 ui-fade";
const HOLD_PILL = `dock-resident center ${FLAT_PANE} rounded-shell text-body font-semibold whitespace-nowrap text-content`;

const TONE_MUTED = `text-content-secondary hover:text-content ${WELL}`;
const TIP_SHAPE = "rounded-full px-3 py-1.5 text-footnote font-medium";

export const DOCK_TOOLTIP = `${TOOLTIP.dock} ${TIP_SHAPE} ${TIP}`;

export const dockThemeConfig = defineTheme(dockTheme, {
  slots: {
    stack:
      "dock-root ui-motion @container fixed inset-x-0 bottom-1 mx-auto touch-manipulation select-none",
    backdrop: `fixed inset-0 cursor-pointer ${BACKDROP}`,

    card: [
      `dock-card group @container absolute h-auto w-full overflow-hidden rounded-shell p-3 cursor-pointer ${FLAT_PANE}`,
      "data-[anchored=true]:cursor-default",
      "data-[placement=top]:inset-0 data-[placement=top]:h-full data-[placement=bottom]:bottom-0 data-[placement=float]:top-0 data-[placement=float]:[#dock-card-stack[data-controls-hidden=false]_&]:h-full",
    ].join(" "),
    cardContent: `flow-root w-full ${SWELL_CLIP}`,
    cardSurface: `w-full ${SWELL_CLIP} ${INNER}`,
    cardStandard: "w-full",
    cardHud:
      "relative flex w-full items-center justify-between data-[placement=surface]:pt-3",
    cardBody: "relative flex h-auto w-full flex-col gap-2.5",
    cardFooter: "relative w-full overflow-visible has-[>:empty]:hidden",
    cardAction: "flow-root overflow-visible",

    bannerRoot:
      "pointer-events-none absolute inset-0 overflow-hidden select-none",
    bannerSharpImage: "absolute inset-0",
    bannerScrim: "pointer-events-none absolute inset-0",
    surfaceLoader:
      "flex min-h-40 w-full items-center justify-center p-8 [&_iconify-icon]:size-7 [&_iconify-icon]:text-[28px]",

    header: "relative min-h-[48px] w-full",
    headerRow: "relative flex w-full items-center gap-2.5",
    headerIcon: "center relative shrink-0",
    headerIconEmpty: "size-12",
    headerBody:
      "relative flex w-full flex-1 items-center justify-between gap-2.5 overflow-hidden",
    headerText:
      "flex h-full min-w-0 flex-1 flex-col justify-center -space-y-0.5",
    headerTitleRow: "flex items-center gap-1.5",
    headerTitle: "text-callout",
    title: "truncate font-semibold",
    titleWrap: "relative overflow-hidden",
    description: "relative min-h-5 w-full overflow-hidden text-body",
    descriptionText:
      "text-content-secondary data-[multiline=false]:truncate data-[multiline=true]:wrap-break-word data-[multiline=true]:whitespace-normal",

    icon: "dock-picture relative size-12 shrink-0",
    iconMotion: "size-full",
    iconImage: `size-12 shrink-0 ${INNER} bg-cover bg-center bg-no-repeat`,
    iconGlyph: `center size-12 shrink-0 ${INNER} text-content ${WELL}`,
    iconGlyphInner: "center shrink-0",
    iconButton: "size-full cursor-pointer p-0 focus:outline-none select-none",
    iconBadge:
      "center absolute -inset-e-1 -bottom-1 size-6 overflow-hidden rounded-full bg-surface text-caption leading-none font-bold tabular-nums text-content",
    iconOverlay:
      "center absolute -inset-e-1.5 -bottom-1.5 size-6 overflow-hidden rounded-full data-[interactive=false]:cursor-default data-[interactive=true]:cursor-pointer",
    iconOverlayImage:
      "size-full rounded-full bg-cover bg-center bg-no-repeat ring-1 ring-inset ring-border-strong",
    iconOverlayGlyph: "center text-content",

    commandBar: "dock-commands relative flex shrink-0 items-center",
    commandTooltip: "hidden",
    command: `dock-command center relative ${CHROME.size} cursor-pointer rounded-full bg-transparent text-content-secondary hover:text-content active:bg-fill-pressed select-none`,
    commandBadge:
      "center bg-accent absolute -right-0.5 -top-0.5 h-4 min-w-4 px-1 rounded-full text-caption leading-none font-semibold tabular-nums text-content-inverse",

    statusCard: FLOAT,
    statusIcon: "bg-fill text-content",
    statusTitle: "text-content",
    statusDescription: "text-content-secondary",

    surfaceHost: `@container relative w-full ${SWELL_CLIP} ${INNER}`,
    surfaceHostInner: "w-full",
    surfaceShell: `@container relative flex flex-col ${SWELL_CLIP} ${INNER}`,
    surfaceBody: `@container w-full ${SWELL_CLIP} ${INNER}`,

    controls:
      "dock-controls pointer-events-none absolute inset-x-0 bottom-[calc(100%+12px)] select-none flex items-end justify-center gap-2",
    controlAction:
      "pointer-events-none me-3 flex min-w-0 flex-1 items-end justify-end rounded-none!",
    controlBack: "pointer-events-auto order-first ms-3 me-auto shrink-0",
    controlClose:
      "pointer-events-auto shrink-0 sr-only focus-within:not-sr-only",
    controlButton: CONTROL_BUTTON,
    controlBackIcon: "rtl:rotate-180",
    controlHeaderButton: `pointer-events-auto ${CONTROL_BUTTON} disabled:opacity-50 disabled:pointer-events-none ${CHROME.text} data-[text=true]:w-auto data-[text=true]:px-4 data-[text=true]:text-body data-[text=true]:font-medium data-[text=true]:whitespace-nowrap`,
    controlRadiusSingle: "rounded-full",
    controlRadiusFirst: "rounded-full",
    controlRadiusLast: "rounded-full",
    controlRadiusMiddle: "rounded-full",

    residents:
      "pointer-events-none absolute inset-x-0 bottom-[calc(100%+18px)] flex items-end justify-center gap-2 max-lg:[#dock-card-stack[data-controls-hidden=true]_&]:hidden lg:contents",
    residentSide: [
      "pointer-events-none contents gap-2 lg:absolute lg:flex",
      "lg:data-[side=top]:inset-x-0 lg:data-[side=top]:bottom-[calc(100%+18px)] lg:data-[side=top]:justify-center",
      "lg:data-[side=left]:right-[calc(100%+8px)] lg:data-[side=left]:bottom-0 lg:data-[side=left]:w-max lg:data-[side=left]:max-w-[calc(50vw-18.25rem)] lg:data-[side=left]:items-end lg:max-xl:data-[side=left]:flex-col-reverse xl:data-[side=left]:flex-row-reverse",
      "lg:data-[side=right]:bottom-0 lg:data-[side=right]:left-[calc(100%+8px)] lg:data-[side=right]:w-max lg:data-[side=right]:max-w-[calc(50vw-18.25rem)] lg:data-[side=right]:items-start lg:max-xl:data-[side=right]:flex-col-reverse xl:data-[side=right]:flex-row",
    ].join(" "),
    resident: `dock-resident center h-12 max-w-full min-w-12 pointer-events-auto cursor-pointer data-dragging:cursor-grabbing data-leaving:filter-[opacity(0.5)] data-target:filter-[opacity(0.6)] data-undo:text-content-secondary overflow-clip rounded-shell px-3 lg:px-4 text-body font-semibold whitespace-nowrap text-content tabular-nums lg:h-18 lg:min-w-18 ${FLAT_PANE}`,
    residentContent: "block min-w-0 truncate text-center",
    residentTarget: `rounded-shell ${WELL_FILL}`,

    hold: "pointer-events-none absolute inset-x-0 bottom-full",
    holdTargets: "absolute inset-x-0 bottom-4 flex justify-center gap-2",
    holdTarget: `${HOLD_PILL} relative h-14 px-5 data-refused:text-content-tertiary`,
    holdTargetLight: `${HOLD_LIGHT} rounded-full in-data-aimed:opacity-100 in-data-done:opacity-100`,
    holdTargetContent:
      "ui-fade relative flex items-center gap-2 opacity-70 in-data-aimed:opacity-100 in-data-done:opacity-100 in-data-refused:opacity-50",
    holdSeat: `${HOLD_LIGHT} z-20 rounded-shell data-aimed:opacity-100`,
    holdHalo: `dock-resident ${FLAT_PANE} rounded-shell`,
    holdCarried: "overflow-clip rounded-card shadow-raised select-none",
    holdPicture: "size-full rounded-inner object-cover shadow-raised",
    holdPiece:
      "center size-full flex-col gap-1 overflow-clip rounded-inner bg-surface p-1.5 text-center text-caption text-content shadow-raised",
    holdSide:
      "absolute bottom-4 flex gap-2 data-[side=left]:left-0 data-[side=right]:right-0",
    holdButton: `${HOLD_PILL} pointer-events-auto h-12 cursor-pointer px-4`,
    holdFan:
      "pointer-events-none absolute inset-x-0 bottom-0 h-32 overflow-clip",
    holdFanItems: "pointer-events-auto absolute bottom-0 left-1/2",
    holdFanItem: "block cursor-grab active:cursor-grabbing",
    holdCount:
      "flex h-9 items-center gap-2 tabular-nums [&>img]:aspect-poster [&>img]:w-auto",

    progress:
      "center relative size-7 shrink-0 text-content data-[status=failed]:text-danger lg:size-10",
    progressRing: "absolute inset-0 size-full",
    progressTrack: "stroke-current opacity-15",
    progressValue: "stroke-current",
    operation: `flex w-full items-center gap-3 p-4 text-body text-content ${INNER} ${WELL_FILL}`,
    operationNews: "flex items-center gap-2.5",
    operationText: "min-w-0 truncate",
    operationValue: "ml-auto shrink-0 text-content-secondary tabular-nums",

    compact: "",
    compactFrame: "",
    compactView: "",
    compactActions: "",
    compactDivider: "",
    compactStatus: "",
    compactStatusIcon: "",
    compactStatusText: "",

    cardShelf: "",
    extensions: "",
    extensionsLeft: "",
    extensionsCenterLayer: "",
    extensionsCenter: "",
    extensionsRight: "",
    extensionPill: "",
    extensionBare: "",

    scrubber:
      "group absolute inset-x-0 top-0 h-3 cursor-pointer touch-none overflow-hidden rounded-t-shell select-none",
    scrubberTrack:
      "absolute inset-x-0 top-0 h-1 w-full origin-top scale-y-[0.625] transform-gpu bg-border-strong",
    scrubberProgress:
      "h-full w-full origin-left bg-content-secondary group-hover:bg-content",
    scrubberTooltip: `pointer-events-none absolute top-3 [transform:translateX(-50%)] tabular-nums ${TIP_SHAPE} ${TIP}`,

    media: "flex w-full items-center justify-between gap-2 select-none",
    mediaGroup: "flex items-center gap-1.5",
    mediaSpeed: `center h-control-sm cursor-pointer rounded-full px-3.5 text-footnote font-medium tabular-nums text-content-secondary select-none hover:text-content data-[active=true]:bg-accent/15 data-[active=true]:text-accent data-[active=true]:ring-accent/25 data-[active=true]:hover:bg-accent/20 data-[active=true]:hover:text-accent data-[active=true]:hover:ring-accent/30 ${WELL}`,
    mediaSkip: MEDIA_ICON_BUTTON,
    mediaToggle: `flex size-control-sm cursor-pointer items-center justify-center rounded-full text-content-secondary select-none hover:text-content data-[active=true]:bg-accent/15 data-[active=true]:text-accent data-[active=true]:ring-accent/25 data-[active=true]:hover:bg-accent/20 data-[active=true]:hover:text-accent data-[active=true]:hover:ring-accent/30 ${WELL}`,
    mediaMute:
      "center size-5 cursor-pointer p-0 text-content-secondary hover:text-content",
    mediaVolume: `group flex h-control-sm items-center gap-1.5 rounded-full px-3 select-none data-[active=true]:bg-fill-hover ${WELL}`,
    mediaVolumeTrack:
      "group/track relative flex h-6 w-16 cursor-pointer touch-none items-center select-none sm:w-20",
    mediaVolumeRail:
      "relative h-1.5 w-full overflow-hidden rounded-full bg-border-strong",
    mediaVolumeFill: "h-full origin-left rounded-full bg-content-secondary",
    mediaVolumeThumb:
      "ui-fade pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-action opacity-0 group-hover/track:opacity-100 data-[active=true]:opacity-100",

    breadcrumbs: `absolute inset-x-0 top-[calc(100%+6px)] flex h-control-md w-full items-center justify-center rounded-full px-5 text-footnote select-none ${FLOAT}`,
    breadcrumbsNav: "flex scrollbar-none items-center gap-1.5 overflow-x-auto",
    breadcrumbsEllipsis: "px-0.5 text-content-tertiary select-none",
    breadcrumbsItem: "flex items-center gap-1.5",
    breadcrumbsCurrent: "max-w-45 truncate font-medium text-content",
    breadcrumbsLink:
      "max-w-35 truncate text-content-secondary hover:text-content",
    breadcrumbsSeparator:
      "center shrink-0 text-content-tertiary rtl:rotate-180",

    loading: "flex min-h-[48px] w-full items-center gap-2.5",
    loadingIcon: `${SKELETON.block} size-12 shrink-0 ${INNER}`,
    loadingText: "flex min-w-0 flex-1 flex-col justify-center gap-1.5",
    loadingTitle: `${SKELETON.block} h-3.5 w-36 max-w-[60%] rounded-full`,
    loadingDescription: `${SKELETON.block} h-3 w-56 max-w-[85%] rounded-full`,
    loadingAction: `${SKELETON.block} h-control-md w-full ${INNER}`,

    action: `dock-action ui-sheen center h-control-md w-full ${INNER} gap-2 px-4 text-body font-medium cursor-pointer select-none`,
    actionActive: CHOSEN,
    actionFill: "min-w-0 flex-1 justify-center whitespace-nowrap",
    actionLabel: "truncate",
    actionMuted: TONE_MUTED,
    actionRow: "flex w-full items-center gap-2.5",
    actionStack: "flex flex-col gap-2.5",
    actionSurface: WELL,
  },
  styles: {
    stack: {
      zIndex: Z_INDEX.DOCK,
      maxWidth: "100vw",
      contain: "layout",
      borderRadius: RADIUS.shell,
    },
    backdrop: { zIndex: Z_INDEX.DOCK_BACKDROP },
    cardFooter: { zIndex: Z_INDEX.DOCK_CARD_CONTENT },
    bannerRoot: { zIndex: Z_INDEX.DOCK_CARD_BACKGROUND },
    iconBadge: { zIndex: Z_INDEX.DOCK_CARD_BADGE },
    iconOverlay: { zIndex: Z_INDEX.DOCK_CARD_BADGE },
    scrubber: { zIndex: Z_INDEX.DOCK_CARD_MEDIA },
    controls: { zIndex: Z_INDEX.DOCK_SURFACE_POPOVER },
    controlButton: { zIndex: Z_INDEX.DOCK_SURFACE_CONTROL },
    controlHeaderButton: { zIndex: Z_INDEX.DOCK_SURFACE_CONTROL },
    breadcrumbs: { zIndex: Z_INDEX.DOCK_BREADCRUMBS },
    holdCarried: { zIndex: Z_INDEX.NOTIFICATION },
  },
  motion: dockMotion,
});
