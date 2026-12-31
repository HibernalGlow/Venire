import { mount, signal, Text, View } from "nsh";
import {
  PtiloSiteHomeView,
  type SiteFeedWorkItem,
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites";
import { KEMONO_SITE_PRESET } from "./kemono_contract";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Isolated Kemono preset mirroring:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (L328-337)
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_kemono.dart` (L3)
 * Re-exports `KEMONO_SITE_PRESET` from `kemono_contract.ts` to keep a single seed token.
 */
export const KEMONO_ISOLATED_PRESET: SitePresetConfig = KEMONO_SITE_PRESET;

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "patreon:12345:9001",
    characters: [],
    copyrights: [],
    fallbackTitle: "Winter Sketchbook & PSD Pack",
    artistName: "Aoi Atelier · Patreon",
    bookmarkCount: 642,
    cover: coverMain,
    aspectRatio: 1.5,
    ratingBadge: "Patreon",
    tags: [
      { name: "psd", kind: "favorite" },
      { name: "highres", kind: "normal" },
    ],
  },
  {
    id: "fanbox:67890:9002",
    characters: [],
    copyrights: [],
    fallbackTitle: "2026-12 Character Sheet (3P)",
    artistName: "Mio Works · Fanbox",
    bookmarkCount: 1180,
    cover: coverA,
    aspectRatio: 1.333,
    ratingBadge: "Fanbox",
    tags: [
      { name: "fanbox", kind: "favorite" },
      { name: "sketch", kind: "normal" },
    ],
  },
  {
    id: "fantia:24680:9003",
    characters: [],
    copyrights: [],
    fallbackTitle: "Timelapse Clip + Wallpaper",
    artistName: "Sora Studio · Fantia",
    bookmarkCount: 419,
    cover: coverB,
    aspectRatio: 1.6,
    ratingBadge: "Fantia",
    tags: [
      { name: "animation", kind: "normal" },
      { name: "commission", kind: "normal" },
    ],
  },
  {
    id: "gumroad:13579:9004",
    characters: [],
    copyrights: [],
    fallbackTitle: "Brushes & Lighting Study",
    artistName: "Kuro Lab · Gumroad",
    bookmarkCount: 875,
    cover: coverC,
    aspectRatio: 1.5,
    ratingBadge: "Gumroad",
    tags: [{ name: "psd", kind: "normal" }],
  },
];

function KemonoRealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);

  return (
    <View
      accessibilityLabel="Kemono 基准对比视图根容器"
      style={{ flex: 1, width: "100%", height: "100%" }}
    >
      <PtiloSiteHomeView
        preset={KEMONO_ISOLATED_PRESET}
        items={SAMPLE_ITEMS}
        isDark={isDark}
        isCompact={isCompact}
        testID="kemono-site-home"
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
          accessibilityLabel="切换暗色与亮色主题"
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="toggle-compact"
          accessibilityLabel="切换桌面与移动端布局"
          onPress={() => isCompact.update((v) => !v)}
        >
          <Text>toggle-compact</Text>
        </View>
      </View>
    </View>
  );
}

mount(KemonoRealParity);
