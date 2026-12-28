import type { ImageAsset } from "nsh";
import type { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { SitePresetConfig } from "../../../packages/venire-ui/src/components/sites/site_archetype_config";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Isolated Wallhaven preset mirroring:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (L318-327)
 * Built exclusively with `nsh-m3@0.3.3` chrome primitives and dynamic semantic tokens.
 */
export const WALLHAVEN_M3_PRESET: SitePresetConfig = {
  canonicalKey: "wallhaven",
  instanceId: "booru.wallhaven",
  providerId: "wallhaven",
  name: "Wallhaven",
  iconText: "WH",
  subtitle: "高分辨率桌面壁纸",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "LATEST",
  accentColor: "#2B6CB0",
  homeFeeds: ["latest", "day", "week", "month"],
  sorts: ["toplist", "views", "favorites", "random"],
  contentTypes: ["image"],
  booruTitleMode: "HIDDEN",
  defaultMaxRating: "GENERAL",
};

export type WallhavenColorKey =
  | "cobalt"
  | "crimson"
  | "forest"
  | "amber"
  | "violet"
  | "slate";

export interface WallhavenColorOption {
  readonly key: WallhavenColorKey;
  readonly label: string;
  readonly swatchRole: "primary" | "error" | "tertiary" | "secondary" | "outline";
}

export const WALLHAVEN_COLOR_FILTERS: readonly WallhavenColorOption[] = [
  { key: "cobalt", label: "深海蓝", swatchRole: "primary" },
  { key: "crimson", label: "绯红", swatchRole: "error" },
  { key: "forest", label: "松林绿", swatchRole: "tertiary" },
  { key: "amber", label: "琥珀金", swatchRole: "secondary" },
  { key: "slate", label: "极简灰", swatchRole: "outline" },
];

export interface WallhavenWallpaperItem {
  readonly id: string;
  readonly title: string;
  readonly uploader: string;
  readonly bookmarkCount: number;
  readonly cover: string | ImageAsset;
  readonly aspectRatio: number;
  readonly ratioLabel: string;
  readonly resolutionLabel: string;
  readonly resolutionBadge: "2K" | "4K" | "5K" | "21:9";
  readonly purity: "SFW" | "Sketchy";
  readonly colorKey: WallhavenColorKey;
  readonly tags: readonly string[];
}

export const SAMPLE_WALLPAPERS: readonly WallhavenWallpaperItem[] = [
  {
    id: "wh:6oxk1q",
    title: "3840×2160 · Alpine Twilight",
    uploader: "wh_landscape",
    bookmarkCount: 1842,
    cover: coverMain,
    aspectRatio: 1.778,
    ratioLabel: "16:9",
    resolutionLabel: "3840×2160",
    resolutionBadge: "4K",
    purity: "SFW",
    colorKey: "cobalt",
    tags: ["landscape", "mountains"],
  },
  {
    id: "wh:9mjoy1",
    title: "2560×1440 · Minimal Architecture",
    uploader: "wh_mono",
    bookmarkCount: 930,
    cover: coverA,
    aspectRatio: 1.778,
    ratioLabel: "16:9",
    resolutionLabel: "2560×1440",
    resolutionBadge: "2K",
    purity: "SFW",
    colorKey: "slate",
    tags: ["minimalism", "architecture"],
  },
  {
    id: "wh:p9grze",
    title: "3440×1440 · Neon Rain Ultrawide",
    uploader: "wh_cyber",
    bookmarkCount: 2410,
    cover: coverB,
    aspectRatio: 2.388,
    ratioLabel: "21:9",
    resolutionLabel: "3440×1440",
    resolutionBadge: "21:9",
    purity: "SFW",
    colorKey: "forest",
    tags: ["ultrawide", "night"],
  },
  {
    id: "wh:l8y5xy",
    title: "5120×2880 · Coastal Mist 5K",
    uploader: "wh_scenery",
    bookmarkCount: 1205,
    cover: coverC,
    aspectRatio: 1.778,
    ratioLabel: "16:9",
    resolutionLabel: "5120×2880",
    resolutionBadge: "5K",
    purity: "Sketchy",
    colorKey: "amber",
    tags: ["nature", "ocean"],
  },
];

export function resolveSwatchColor(
  colors: ReturnType<ReturnType<typeof useVenireExpressiveTheme>>["colors"],
  role: WallhavenColorOption["swatchRole"],
): string {
  switch (role) {
    case "primary":
      return colors.primary;
    case "error":
      return colors.error;
    case "tertiary":
      return colors.tertiary;
    case "secondary":
      return colors.secondary;
    case "outline":
    default:
      return colors.outline;
  }
}
