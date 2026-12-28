import { mount, signal, Text, View } from "nsh";
import {
  PtiloSiteHomeView,
  type SiteFeedWorkItem,
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Local isolated Wallhaven preset mirroring:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (L318-327)
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_wallhaven.dart` (L3)
 * Kept inside the isolated harness to avoid parallel edits to shared `site_archetype_config.ts` (NSH-23/24 boundary).
 */
export const WALLHAVEN_ISOLATED_PRESET: SitePresetConfig = {
  canonicalKey: "wallhaven",
  instanceId: "booru.wallhaven",
  providerId: "wallhaven",
  name: "Wallhaven",
  iconText: "WH",
  subtitle: "高分辨率桌面壁纸",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentRole: "primary",
  homeFeeds: ["latest", "day", "week", "month"],
  sorts: ["date_desc", "date_asc", "score_desc", "random"],
  contentTypes: ["illustration"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "GENERAL",
};

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "wh-9d8x1k",
    characters: [],
    copyrights: [],
    fallbackTitle: "anime landscape sunset",
    artistName: "",
    bookmarkCount: 1842,
    cover: coverMain,
    aspectRatio: 1.777,
    ratingBadge: "SFW",
    tags: [
      { name: "anime", kind: "favorite" },
      { name: "landscape", kind: "normal" },
    ],
  },
  {
    id: "wh-p9k3m2",
    characters: [],
    copyrights: [],
    fallbackTitle: "cyberpunk city neon",
    artistName: "",
    bookmarkCount: 3290,
    cover: coverA,
    aspectRatio: 1.777,
    ratingBadge: "SFW",
    tags: [
      { name: "cyberpunk", kind: "favorite" },
      { name: "neon", kind: "normal" },
    ],
  },
  {
    id: "wh-7v2q8n",
    characters: [],
    copyrights: [],
    fallbackTitle: "mountain night stars",
    artistName: "",
    bookmarkCount: 956,
    cover: coverB,
    aspectRatio: 1.6,
    ratingBadge: "SFW",
    tags: [{ name: "stars", kind: "normal" }],
  },
  {
    id: "wh-4r5t6y",
    characters: [],
    copyrights: [],
    fallbackTitle: "minimalist ocean dusk",
    artistName: "",
    bookmarkCount: 2410,
    cover: coverC,
    aspectRatio: 1.777,
    ratingBadge: "SFW",
    tags: [{ name: "minimalist", kind: "normal" }],
  },
];

function WallhavenRealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);

  return (
    <View style={{ flex: 1, width: "100%", height: "100%" }}>
      <PtiloSiteHomeView
        preset={WALLHAVEN_ISOLATED_PRESET}
        items={SAMPLE_ITEMS}
        isDark={isDark}
        isCompact={isCompact}
        testID="wallhaven-site-home"
      />

      {/* Hidden test controls for theme & responsive switching */}
      <View
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          flexDirection: "row",
          opacity: 0.001,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="切换深浅色主题（测试控制）"
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="toggle-compact"
          accessibilityLabel="切换移动紧凑布局（测试控制）"
          onPress={() => isCompact.update((v) => !v)}
        >
          <Text>toggle-compact</Text>
        </View>
      </View>
    </View>
  );
}

mount(WallhavenRealParity);
