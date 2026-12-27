import { mount, signal, Text, View } from "nsh";
import {
  DANBOORU_SITE_PRESET,
  PtiloSiteHomeView,
  type SiteFeedWorkItem,
} from "../../../packages/venire-ui/src/components/sites";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "db-1001",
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
    id: "db-1002",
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
    id: "db-1003",
    characters: ["raiden_shogun"],
    copyrights: ["genshin_impact"],
    artistName: "askzy",
    bookmarkCount: 8390,
    cover: coverB,
    aspectRatio: 0.72,
    ratingBadge: "S",
    tags: [{ name: "lightning", kind: "normal" }],
  },
  {
    id: "db-1004",
    characters: [],
    copyrights: ["original"],
    artistName: "loundraw",
    bookmarkCount: 3150,
    cover: coverC,
    aspectRatio: 0.8,
    ratingBadge: "G",
    tags: [{ name: "landscape", kind: "normal" }],
  },
];

function DanbooruRealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);

  return (
    <View style={{ flex: 1, width: "100%", height: "100%" }}>
      <PtiloSiteHomeView
        preset={DANBOORU_SITE_PRESET}
        items={SAMPLE_ITEMS}
        isDark={isDark}
        isCompact={isCompact}
        testID="danbooru-site-home"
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

mount(DanbooruRealParity);
