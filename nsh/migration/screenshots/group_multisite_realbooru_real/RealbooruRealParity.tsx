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
 * Local Realbooru preset for NSH-25 isolated verification harness
 * (does not modify shared `site_archetype_config.ts`).
 *
 * Grounded 1:1 in `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_realbooru.dart`
 * and `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart`:
 * - archetype: "booru", providerId: "gelbooru", canonicalKey: "realbooru"
 * - homeFeeds: ["latest"], sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"]
 * - resolved tabs: ["latest" ("最新"), "score" ("最高分", usesRankingLayout: true)]
 * - supportsDate: false across all tabs
 */
export const REALBOORU_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "realbooru",
  instanceId: "booru.realbooru",
  providerId: "gelbooru",
  name: "Realbooru",
  iconText: "RE",
  subtitle: "标签帖子流",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: "#2B6CB0",
  homeFeeds: ["latest"],
  sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"],
  contentTypes: ["illustration", "video"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "SENSITIVE",
};

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "rb-1001",
    characters: ["portrait_study"],
    copyrights: ["photography"],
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
  const isCompact = signal(false);

  return (
    <View style={{ flex: 1, width: "100%", height: "100%" }}>
      <PtiloSiteHomeView
        preset={REALBOORU_SITE_PRESET}
        items={SAMPLE_ITEMS}
        isDark={isDark}
        isCompact={isCompact}
        testID="realbooru-site-home"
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
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="toggle-compact"
          onPress={() => isCompact.update((v) => !v)}
        >
          <Text>toggle-compact</Text>
        </View>
      </View>
    </View>
  );
}

mount(RealbooruRealParity);
