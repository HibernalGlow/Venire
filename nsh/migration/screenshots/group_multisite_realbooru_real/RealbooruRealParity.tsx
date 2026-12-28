import { mount, signal, Text, View } from "nsh";
import {
  PtiloSiteHomeView,
  REALBOORU_SITE_PRESET,
  type BooruTitleMode,
  type SiteFeedWorkItem,
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites";
import type { VenireThemeMode } from "../../../packages/venire-ui/src/tokens/venire_theme";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Realbooru isolated parity harness (NSH-25, R28).
 *
 * Reuses declarative `REALBOORU_SITE_PRESET` (`site_archetype_config.ts`) and
 * `PtiloSiteHomeView` (`nsh-m3@0.3.3` Button/ButtonGroup/Card/Chip) with zero
 * hardcoded hex colors or inline vector markup.
 */
const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "rb-1001",
    characters: ["portrait_study"],
    copyrights: ["photography"],
    fallbackTitle: "LEAK_GUARD_FALLBACK_1001",
    artistName: "studio_north",
    bookmarkCount: 412,
    cover: coverMain,
    aspectRatio: 0.78,
    ratingBadge: "G",
    tags: [
      { name: "portrait_study", kind: "favorite" },
      { name: "natural_light", kind: "normal" },
    ],
  },
  {
    id: "rb-1002",
    characters: ["city_rain"],
    copyrights: ["street_photo"],
    fallbackTitle: "LEAK_GUARD_FALLBACK_1002",
    artistName: "akira_lens",
    bookmarkCount: 895,
    cover: coverA,
    aspectRatio: 0.85,
    ratingBadge: "S",
    tags: [
      { name: "city_rain", kind: "favorite" },
      { name: "night", kind: "normal" },
    ],
  },
  {
    id: "rb-1003",
    characters: ["alpine_ridge"],
    copyrights: ["landscape"],
    fallbackTitle: "LEAK_GUARD_FALLBACK_1003",
    artistName: "m_keller",
    bookmarkCount: 620,
    cover: coverB,
    aspectRatio: 0.72,
    ratingBadge: "G",
    tags: [{ name: "landscape", kind: "normal" }],
  },
  {
    id: "rb-1004",
    characters: [],
    copyrights: ["editorial"],
    fallbackTitle: "LEAK_GUARD_FALLBACK_1004",
    artistName: "s_tanaka",
    bookmarkCount: 278,
    cover: coverC,
    aspectRatio: 0.8,
    ratingBadge: "G",
    tags: [{ name: "editorial", kind: "normal" }],
  },
];

export default function RealbooruRealParity() {
  const isDark = signal(true);
  const themeMode = signal<VenireThemeMode>("calm_m3e");
  const isCompact = signal(false);
  const currentPage = signal(1);
  const errorMessage = signal<string | null>(null);
  const titleMode = signal<BooruTitleMode>("SEMANTIC");

  const activePreset = (): SitePresetConfig => ({
    ...REALBOORU_SITE_PRESET,
    booruTitleMode: titleMode(),
  });

  return (
    <View style={{ flex: 1, width: "100%", height: "100%" }}>
      <PtiloSiteHomeView
        preset={activePreset()}
        items={SAMPLE_ITEMS}
        isDark={isDark}
        themeMode={themeMode}
        isCompact={isCompact}
        currentPage={currentPage}
        totalPages={() => 3}
        errorMessage={errorMessage}
        onPageChange={(page) => currentPage.set(page)}
        onRetry={() => errorMessage.set(null)}
        testID="realbooru-site-home"
      />

      {/* Hidden test controls for theme, responsive, error, and title-mode switching */}
      <View
        accessibilityLabel="测试控制条"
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
          accessibilityLabel="切换暗亮色主题"
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="toggle-energy"
          accessibilityLabel="切换 Energy 主题"
          onPress={() =>
            themeMode.update((m) => (m === "energy" ? "calm_m3e" : "energy"))
          }
        >
          <Text>toggle-energy</Text>
        </View>
        <View
          role="button"
          testID="toggle-compact"
          accessibilityLabel="切换桌面或移动布局"
          onPress={() => isCompact.update((v) => !v)}
        >
          <Text>toggle-compact</Text>
        </View>
        <View
          role="button"
          testID="trigger-error"
          accessibilityLabel="模拟网络加载错误"
          onPress={() => errorMessage.set("Realbooru 接口连接超时")}
        >
          <Text>trigger-error</Text>
        </View>
        <View
          role="button"
          testID="toggle-title-mode"
          accessibilityLabel="切换语义标题与隐藏标题模式"
          onPress={() =>
            titleMode.update((m) => (m === "SEMANTIC" ? "HIDDEN" : "SEMANTIC"))
          }
        >
          <Text>toggle-title-mode</Text>
        </View>
      </View>
    </View>
  );
}

mount(RealbooruRealParity);
