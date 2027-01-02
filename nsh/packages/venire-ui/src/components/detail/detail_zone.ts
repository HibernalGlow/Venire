import type { PtiloDetailContextId, PtiloDetailCustomizerConfig, PtiloDetailZoneConfig } from "./detail_customizer_contract";

export type DetailPosition = "dockedLeft" | "dockedRight" | "floatingLeft" | "floatingRight" | "floatingCenter" | "domeSheet" | "fullFloating";
export type DetailScope = "global" | PtiloDetailContextId;
export type DetailEdit =
  | { kind: "move"; id: string; delta: -1 | 1; tool: boolean }
  | { kind: "reorder"; id: string; target: string; tool: boolean }
  | { kind: "place"; id: string; placement: "visible" | "overflow" | "hidden" }
  | { kind: "visibility"; id: string; tool: boolean }
  | { kind: "overflow"; id: string }
  | { kind: "patch"; fields: Partial<PtiloDetailZoneConfig> }
  | { kind: "position"; mode: DetailPosition }
  | { kind: "copy" | "reset" | "pin" };
export type EditZone = (scope: DetailScope, change: DetailEdit) => void;

export interface ZonePlacement {
  readonly position?: DetailPosition;
  readonly sidebarSide?: "left" | "right";
  readonly sidebarPinned?: boolean;
  readonly presentationStyle?: "sidePanel" | "floatingCenter" | "domeSheet";
  readonly freeFloating?: boolean;
  readonly sidebarWidth?: number;
  readonly moduleFrame?: number;
  readonly autoAdaptForNarrowWidth?: boolean;
  readonly narrowWidthFallbackStyle?: "floatingCenter" | "domeSheet";
  readonly compactButtons?: boolean;
  readonly showDragHandle?: boolean;
  readonly showDragOut?: boolean;
}

export function readPlacement(raw?: ZonePlacement | null): ZonePlacement {
  const left = raw?.sidebarSide === "left" || String(raw?.presentationStyle) === "docked_left";
  const pinned = raw?.sidebarPinned !== false;
  const style = String(raw?.presentationStyle ?? "");
  const center = style === "floatingCenter" || style === "floating_center";
  const dome = style === "domeSheet" || style === "dome_expand";
  return {
    position: center ? "floatingCenter" : dome ? "domeSheet"
      : pinned ? left ? "dockedLeft" : "dockedRight"
      : raw?.freeFloating ? "fullFloating" : left ? "floatingLeft" : "floatingRight",
    presentationStyle: center ? "floatingCenter" : dome ? "domeSheet" : "sidePanel",
    sidebarSide: left ? "left" : "right", sidebarPinned: pinned,
    freeFloating: raw?.freeFloating === true,
    moduleFrame: typeof raw?.moduleFrame === "number" && Number.isFinite(raw.moduleFrame) ? raw.moduleFrame : 0,
    sidebarWidth: typeof raw?.sidebarWidth === "number" && Number.isFinite(raw.sidebarWidth)
      ? Math.round(Math.min(820, Math.max(280, raw.sidebarWidth))) : 420,
    autoAdaptForNarrowWidth: raw?.autoAdaptForNarrowWidth !== false,
    narrowWidthFallbackStyle: ["domeSheet","dome_expand"].includes(String(raw?.narrowWidthFallbackStyle)) ? "domeSheet" : "floatingCenter",
    compactButtons: raw?.compactButtons === true, showDragHandle: raw?.showDragHandle !== false,
    showDragOut: raw?.showDragOut === true,
  };
}

export function flutterZones(config: PtiloDetailCustomizerConfig) {
  const zone = (z: PtiloDetailZoneConfig) => ({
    ...z, toolbarActions: z.toolbarActions.map(r => ({id:r.id, shaped:r.shaped ?? false,
      ...(!r.visible && r.overflowOnly ? {overflowOnly:true} : {}),
      placement: !r.visible ? "hidden" : r.overflowOnly ? "overflow" : "visible"})),
  });
  return {
    version: 1,
    default: zone(config.globalZone),
    contexts: Object.fromEntries(Object.entries(config.contextOverrides).map(([id,z]) => [id,zone(z)])),
  };
}

// Mirrors savePtiloDetailCustomization. Only global changes publish legacy keys.
export function flutterDetailPreferences(zone: PtiloDetailZoneConfig): Record<string, unknown> {
  const style = zone.presentationStyle === "floatingCenter" ? "floating_center"
    : zone.presentationStyle === "domeSheet" ? "dome_expand"
    : zone.sidebarSide === "left" ? "docked_left" : "docked_right";
  return {
    "cards.detailPresentationStyle": style,
    "cards.detailSidebarSide": zone.sidebarSide,
    "cards.detailSidebarPinned": zone.sidebarPinned,
    "cards.detailSidebarWidthDp": zone.sidebarWidth,
    "cards.detailAutoAdaptNarrowWidth": zone.autoAdaptForNarrowWidth,
    "cards.detailNarrowWidthFallbackStyle": zone.narrowWidthFallbackStyle,
    "detail.sidebarWidth": zone.sidebarWidth,
    "detail.moduleOrder": zone.moduleOrder,
  };
}

// Companion keys used by the Flutter image settings and NSH reader.
export function detailImagePreferences(config: PtiloDetailCustomizerConfig): Record<string, unknown> {
  const frame = config.imageLoadFrame;
  const image = config.imageInteraction;
  return {
    "appearance.detailImageLoadFrameEnabled": frame?.enabled,
    "appearance.detailImageLoadFrameStyle": frame?.style,
    "appearance.detailImageLoadFrameCenterIndicator": frame?.showCenterIndicator,
    "appearance.detailImageLoadFrameIndicatorStyle": frame?.indicatorStyle,
    "appearance.detailImageLoadFrameShowPercentage": frame?.showPercentage,
    "appearance.detailImageWheelHorizontalScroll": image?.wheelHorizontalScroll,
    "appearance.detailSwipeSwitchArtwork": image?.swipeSwitchArtwork,
    "detail.swipeSwitchArtwork": image?.swipeSwitchArtwork,
    "appearance.detailCarouselDistancePaging": image?.carouselDistancePaging,
    "appearance.detailCarouselDistanceThresholdPercent": image?.carouselDistanceThresholdPercent,
    "appearance.detailTagsGroupByCategory": image?.tagsGroupByCategory,
  };
}
