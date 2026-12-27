/**
 * Real user `me` workbench placements captured from local
 * `~/.Freya/projects/ptilo/database/ptilo_rust.db` (`__widget_boards__` -> `widgetBoards.me.items`).
 * Non-sensitive UI layout configuration only.
 */

export type MeSurfaceStyle =
  | "card"
  | "tinted"
  | "borderless"
  | "expressiveShape"
  | "transparent";

export type MeChromeMode = "header" | "ambient";

export interface MeWidgetPlacement {
  readonly id: string;
  readonly cols: number;
  readonly rows: number;
  readonly customHeightDp: number;
  readonly surfaceStyle: MeSurfaceStyle;
  readonly chromeMode: MeChromeMode;
  readonly shapeToken: string;
  readonly visible: boolean;
}

export const FREYA_ME_PLACEMENTS: readonly MeWidgetPlacement[] = [
  {
    id: "me_library",
    cols: 2,
    rows: 2,
    customHeightDp: 240,
    surfaceStyle: "borderless",
    chromeMode: "ambient",
    shapeToken: "clover4Leaf",
    visible: true,
  },
  {
    id: "me_statistics",
    cols: 1,
    rows: 1,
    customHeightDp: 168,
    surfaceStyle: "expressiveShape",
    chromeMode: "ambient",
    shapeToken: "slanted",
    visible: true,
  },
  {
    id: "me_following_artists",
    cols: 1,
    rows: 1,
    customHeightDp: 168,
    surfaceStyle: "expressiveShape",
    chromeMode: "ambient",
    shapeToken: "cookie9Sided",
    visible: true,
  },
  {
    id: "me_appearance",
    cols: 2,
    rows: 1,
    customHeightDp: 108,
    surfaceStyle: "tinted",
    chromeMode: "ambient",
    shapeToken: "gem",
    visible: true,
  },
  {
    id: "me_downloads",
    cols: 2,
    rows: 1,
    customHeightDp: 156,
    surfaceStyle: "tinted",
    chromeMode: "ambient",
    shapeToken: "boom",
    visible: true,
  },
  {
    id: "me_card_style",
    cols: 2,
    rows: 1,
    customHeightDp: 96,
    surfaceStyle: "tinted",
    chromeMode: "ambient",
    shapeToken: "clamShell",
    visible: false,
  },
  {
    id: "settings:frequent",
    cols: 1,
    rows: 1,
    customHeightDp: 156,
    surfaceStyle: "card",
    chromeMode: "header",
    shapeToken: "cookie4Sided",
    visible: true,
  },
  {
    id: "me_dock_nav",
    cols: 1,
    rows: 1,
    customHeightDp: 156,
    surfaceStyle: "card",
    chromeMode: "ambient",
    shapeToken: "softBoom",
    visible: true,
  },
  {
    id: "me_system_quick",
    cols: 1,
    rows: 1,
    customHeightDp: 168,
    surfaceStyle: "borderless",
    chromeMode: "ambient",
    shapeToken: "fan",
    visible: false,
  },
  {
    id: "me_quick_review",
    cols: 2,
    rows: 1,
    customHeightDp: 96,
    surfaceStyle: "tinted",
    chromeMode: "ambient",
    shapeToken: "diamond",
    visible: false,
  },
] as const;

export function getShapeParams(shapeToken: string): { lobes: number; amplitude: number; rotationRad: number } {
  switch (shapeToken) {
    case "clover4Leaf":
    case "cookie4Sided":
      return { lobes: 4, amplitude: 0.16, rotationRad: Math.PI / 4 };
    case "cookie7Sided":
      return { lobes: 7, amplitude: 0.08, rotationRad: 0 };
    case "cookie9Sided":
      return { lobes: 9, amplitude: 0.08, rotationRad: 0 };
    case "flower":
    case "boom":
    case "softBoom":
      return { lobes: 8, amplitude: 0.13, rotationRad: Math.PI / 8 };
    case "gem":
    case "diamond":
    case "slanted":
      return { lobes: 4, amplitude: 0.11, rotationRad: 0 };
    case "fan":
    case "clamShell":
    default:
      return { lobes: 6, amplitude: 0.09, rotationRad: 0 };
  }
}
