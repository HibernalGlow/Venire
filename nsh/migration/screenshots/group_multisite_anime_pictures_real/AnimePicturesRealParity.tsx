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
 * Local isolated preset for NSH-27 verification without touching shared
 * `site_archetype_config.ts` while parallel multi-site groups are active.
 * Grounded 1:1 in `ptilo_qjs_anime_pictures.dart:3` and `workspace_and_query.rs:359`.
 */
export const ANIME_PICTURES_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "anime_pictures",
  instanceId: "booru.anime_pictures",
  providerId: "anime_pictures",
  name: "Anime-Pictures",
  iconText: "AP",
  subtitle: "Anime-Pictures API v3",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: "#2B6CB0",
  homeFeeds: ["latest"],
  sorts: ["date_desc", "date_asc", "score_desc"],
  contentTypes: ["illustration"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "GENERAL",
};

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "ap-834153",
    characters: [],
    copyrights: [],
    fallbackTitle: "ptilopsis arknights solo",
    artistName: "",
    bookmarkCount: 412,
    cover: coverMain,
    aspectRatio: 0.75,
    ratingBadge: "G",
    tags: [
      { name: "ptilopsis", kind: "favorite" },
      { name: "arknights", kind: "normal" },
    ],
  },
  {
    id: "ap-834154",
    characters: [],
    copyrights: [],
    fallbackTitle: "hatsune_miku vocaloid twilight",
    artistName: "",
    bookmarkCount: 980,
    cover: coverA,
    aspectRatio: 0.8,
    ratingBadge: "S",
    tags: [
      { name: "hatsune_miku", kind: "favorite" },
      { name: "twilight", kind: "normal" },
    ],
  },
  {
    id: "ap-834155",
    characters: [],
    copyrights: [],
    fallbackTitle: "landscape sunset clouds",
    artistName: "",
    bookmarkCount: 645,
    cover: coverB,
    aspectRatio: 0.72,
    ratingBadge: "G",
    tags: [{ name: "landscape", kind: "normal" }],
  },
  {
    id: "ap-834156",
    characters: [],
    copyrights: [],
    fallbackTitle: "original silver_hair ribbons",
    artistName: "",
    bookmarkCount: 318,
    cover: coverC,
    aspectRatio: 0.78,
    ratingBadge: "G",
    tags: [{ name: "original", kind: "normal" }],
  },
];

function AnimePicturesRealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);

  return (
    <View style={{ flex: 1, width: "100%", height: "100%" }}>
      <PtiloSiteHomeView
        preset={ANIME_PICTURES_SITE_PRESET}
        items={SAMPLE_ITEMS}
        isDark={isDark}
        isCompact={isCompact}
        testID="anime-pictures-site-home"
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

mount(AnimePicturesRealParity);
