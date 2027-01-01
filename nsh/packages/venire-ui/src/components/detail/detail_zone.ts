import type { PtiloDetailContextId, PtiloDetailCustomizerConfig, PtiloDetailZoneConfig } from "./detail_customizer_contract";

export type DetailPosition = "dockedLeft" | "dockedRight" | "floatingLeft" | "floatingRight" | "floatingCenter" | "domeSheet" | "fullFloating";
export type DetailScope = "global" | PtiloDetailContextId;
export type DetailEdit =
  | { kind: "move"; id: string; delta: -1 | 1; tool: boolean }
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
  readonly autoAdaptForNarrowWidth?: boolean;
  readonly narrowWidthFallbackStyle?: "floatingCenter" | "domeSheet";
  readonly compactButtons?: boolean;
  readonly showDragHandle?: boolean;
  readonly showDragOut?: boolean;
}

export function readPlacement(raw?: ZonePlacement | null): ZonePlacement {
  const left = raw?.sidebarSide === "left";
  const pinned = raw?.sidebarPinned !== false;
  const style = String(raw?.presentationStyle ?? "");
  const center = style === "floatingCenter" || style === "floating_center";
  const dome = style === "domeSheet" || style === "dome_expand";
  return {
    ...(style ? {position: center ? "floatingCenter" : dome ? "domeSheet"
      : pinned ? left ? "dockedLeft" : "dockedRight"
      : raw?.freeFloating ? "fullFloating" : left ? "floatingLeft" : "floatingRight"} : {}),
    presentationStyle: !style ? undefined : center ? "floatingCenter" : dome ? "domeSheet" : "sidePanel",
    sidebarSide: left ? "left" : "right", sidebarPinned: pinned,
    freeFloating: raw?.freeFloating === true,
    sidebarWidth: typeof raw?.sidebarWidth === "number" ? Math.min(820,Math.max(280,raw.sidebarWidth)) : undefined,
    autoAdaptForNarrowWidth: raw?.autoAdaptForNarrowWidth !== false,
    narrowWidthFallbackStyle: raw?.narrowWidthFallbackStyle === "domeSheet" ? "domeSheet" : "floatingCenter",
    compactButtons: raw?.compactButtons === true, showDragHandle: raw?.showDragHandle !== false,
    showDragOut: raw?.showDragOut === true,
  };
}

export function flutterZones(config: PtiloDetailCustomizerConfig) {
  const zone = (z: PtiloDetailZoneConfig) => ({
    ...z, toolbarActions: z.toolbarActions.map(r => ({id:r.id, shaped:r.shaped ?? false,
      placement: !r.visible ? "hidden" : r.overflowOnly ? "overflow" : "visible"})),
  });
  return {
    default: zone(config.globalZone),
    contexts: Object.fromEntries(Object.entries(config.contextOverrides).map(([id,z]) => [id,zone(z)])),
  };
}
