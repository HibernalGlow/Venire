import { mount, signal, Text, View } from "nsh";
import type { ColorOverrides } from "nsh-m3";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloQuickReviewShellPage } from "../../../workbench/pages/PtiloQuickReviewShellPage";
import type { FreyaSharedStore } from "../../../workbench/src/freyaSharedStore";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackend";

import coverMain from "./assets/FeedCardsShowcase_cover_main.png";
import coverA from "./assets/FeedCardsShowcase_tag_a.png";
import coverB from "./assets/FeedCardsShowcase_tag_b.png";
import coverC from "./assets/FeedCardsShowcase_tag_c.png";

function buildAppearanceExtraColors(mode: "dark" | "light"): ColorOverrides | null {
  if (mode === "dark") return null;
  const theme = resolveVenireM3ThemeSafe(buildVenireM3ThemeOptions({ preset: "ptiloSage" }));
  const c = resolveVenireThemeColors(theme, "light");
  return {
    primary: c.primary,
    onPrimary: c.onPrimary,
    primaryContainer: c.primaryContainer,
    onPrimaryContainer: c.onPrimaryContainer,
    secondary: c.secondary,
    onSecondary: c.onSecondary,
    secondaryContainer: c.secondaryContainer,
    onSecondaryContainer: c.onSecondaryContainer,
    tertiary: c.tertiary,
    onTertiary: c.onTertiary,
    tertiaryContainer: c.tertiaryContainer,
    onTertiaryContainer: c.onTertiaryContainer,
    surface: c.surface,
    surfaceContainerLowest: c.surfaceContainerLowest,
    surfaceContainerLow: c.surfaceContainerLow,
    surfaceContainer: c.surfaceContainer,
    surfaceContainerHigh: c.surfaceContainerHigh,
    surfaceContainerHighest: c.surfaceContainerHighest,
    onSurface: c.onSurface,
    onSurfaceVariant: c.onSurfaceVariant,
    outline: c.outline,
    outlineVariant: c.outlineVariant,
    error: c.error,
    onError: c.onError,
  };
}

function createInMemoryFreyaStore(): FreyaSharedStore {
  const kv = new Map<string, string>([
    ["quickReview.presentation", "masonry"],
    ["quickReview.autoEnterReview", "true"],
    ["ptiloExtensions.completeBatchAdvances", "false"],
  ]);

  const mock = {
    stringValue(key: string, fallback = ""): string {
      return kv.get(key) ?? fallback;
    },
    boolValue(key: string, fallback = false): boolean {
      const raw = kv.get(key);
      if (raw === undefined) return fallback;
      if (raw === "true") return true;
      if (raw === "false") return false;
      return fallback;
    },
    async setSettingValue(key: string, value: unknown): Promise<void> {
      kv.set(key, typeof value === "string" ? value : String(value));
    },
  };

  return mock as unknown as FreyaSharedStore;
}

const ARTWORKS: readonly LivePtiloArtwork[] = [
  {
    id: "illust:101",
    illustId: 101,
    authorId: 9001,
    title: "暮色海平线",
    artistName: "星野凛",
    artistRelation: "followed",
    bookmarkCount: 4520,
    cover: coverMain,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 4,
    tags: [{ name: "风景" }, { name: "黄昏" }],
    width: 900,
    height: 1200,
    totalViews: 18200,
    createDate: "2026-12-20",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: true,
  },
  {
    id: "illust:102",
    illustId: 102,
    authorId: 9002,
    title: "晨曦云海",
    artistName: "苍羽",
    artistRelation: "neutral",
    bookmarkCount: 1940,
    cover: coverA,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    tags: [{ name: "天空" }],
    width: 1200,
    height: 900,
    totalViews: 9400,
    createDate: "2026-12-22",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
  },
  {
    id: "illust:103",
    illustId: 103,
    authorId: 9003,
    title: "星夜穹顶",
    artistName: "月见草",
    artistRelation: "followed",
    bookmarkCount: 3120,
    cover: coverB,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 6,
    tags: [{ name: "星空" }],
    width: 1000,
    height: 1000,
    totalViews: 14500,
    createDate: "2026-12-25",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
  },
  {
    id: "illust:104",
    illustId: 104,
    authorId: 9004,
    title: "雨后街角",
    artistName: "白石",
    artistRelation: "neutral",
    bookmarkCount: 860,
    cover: coverC,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 2,
    tags: [{ name: "街景" }],
    width: 800,
    height: 1120,
    totalViews: 5100,
    createDate: "2026-12-28",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: false,
  },
];

function QuickReviewShellRealParity() {
  const appearance = signal<"dark" | "light">("dark");
  const bookmarkedIds = signal<readonly string[]>(["illust:101", "illust:104"]);
  const keptIds = signal<readonly string[]>(["illust:102", "illust:104"]);
  const store = createInMemoryFreyaStore();

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={appearance()}
      extraColors={buildAppearanceExtraColors(appearance())}
    >
      <View
        testID="quick-review-shell-parity-root"
        style={{
          width: 960,
          height: 720,
          position: "relative",
        }}
      >
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            flexDirection: "row",
            opacity: 0.001,
            zIndex: 99,
          }}
        >
          <View
            role="button"
            testID="toggle-theme"
            accessibilityLabel="toggle-theme"
            onPress={() =>
              appearance.update((prev) => (prev === "dark" ? "light" : "dark"))
            }
          >
            <Text>toggle-theme</Text>
          </View>
        </View>

        <PtiloQuickReviewShellPage
          store={store}
          isCompact={false}
          artworks={ARTWORKS}
          bookmarkedIds={bookmarkedIds()}
          keptIds={keptIds()}
          bubbleCount={2}
          onOpenDetail={() => {}}
          onToggleBookmark={(id) => {
            bookmarkedIds.update((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
            );
          }}
          onToggleKeep={(art) => {
            keptIds.update((prev) =>
              prev.includes(art.id) ? prev.filter((x) => x !== art.id) : [...prev, art.id],
            );
          }}
          onOpenBubbles={() => {}}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(QuickReviewShellRealParity);
