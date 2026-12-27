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
 * Local Rule34 preset matching Flutter ground truth:
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_rule34.dart`
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_site_plugins.dart`
 * Kept local to this isolated parity harness (does not touch shared files).
 */
export const RULE34_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "rule34",
  instanceId: "booru.rule34",
  providerId: "gelbooru",
  name: "Rule34",
  iconText: "RU",
  subtitle: "Rule34 DAPI QuickJS 站点适配器",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: "#AAE5A4",
  homeFeeds: ["latest"],
  sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"],
  contentTypes: ["illustration", "video"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "EXPLICIT",
};

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "r34-9001",
    characters: ["frieren", "fern"],
    copyrights: ["sousou_no_frieren"],
    artistName: "mika_pikazo",
    bookmarkCount: 4820,
    cover: coverMain,
    aspectRatio: 0.78,
    ratingBadge: "G",
    tags: [
      { name: "frieren", kind: "favorite" },
      { name: "scenery", kind: "normal" },
    ],
  },
  {
    id: "r34-9002",
    characters: ["hatsune_miku"],
    copyrights: ["vocaloid"],
    artistName: "rella",
    bookmarkCount: 12400,
    cover: coverA,
    aspectRatio: 0.85,
    ratingBadge: "S",
    tags: [
      { name: "hatsune_miku", kind: "favorite" },
      { name: "twintails", kind: "normal" },
    ],
  },
  {
    id: "r34-9003",
    characters: ["raiden_shogun"],
    copyrights: ["genshin_impact"],
    artistName: "askzy",
    bookmarkCount: 8390,
    cover: coverB,
    aspectRatio: 0.72,
    ratingBadge: "Q",
    tags: [{ name: "lightning", kind: "normal" }],
  },
  {
    id: "r34-9004",
    characters: [],
    copyrights: ["original"],
    artistName: "loundraw",
    bookmarkCount: 3150,
    cover: coverC,
    aspectRatio: 0.8,
    ratingBadge: "E",
    tags: [{ name: "landscape", kind: "normal" }],
  },
];

function Rule34RealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);

  return (
    <View style={{ flex: 1, width: "100%", height: "100%" }}>
      <PtiloSiteHomeView
        preset={RULE34_SITE_PRESET}
        items={SAMPLE_ITEMS}
        isDark={isDark}
        isCompact={isCompact}
        testID="rule34-site-home"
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

mount(Rule34RealParity);
export default Rule34RealParity;
