/**
 * Contract test verifying `FREYA_PTILO_DEFAULTS.cards`, `parseCardInfoStyle`,
 * `createFreyaSharedStore` card getters/setters, and `parseCustomizersImportPayload`
 * against real `~/.freya/projects/ptilo/database/ptilo_rust.db` defaults (NSH-66).
 */
import { expect, test } from "nsh/test";
import { FREYA_PTILO_DEFAULTS } from "../packages/venire-ui/src/tokens/freya_defaults";
import {
  normalizeCardInfoStyleBucket,
  parseCardInfoStyle,
  parseCustomizersImportPayload,
} from "./src/freyaSharedStoreHelpers";
import { createFreyaSharedStore, type FreyaBackendAdapter } from "./src/freyaSharedStore";

function createMemoryAdapter(initial: Record<string, unknown> = {}): {
  adapter: FreyaBackendAdapter;
  writes: Array<{ key: string; value: unknown }>;
} {
  const writes: Array<{ key: string; value: unknown }> = [];
  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() {
      return { ...initial };
    },
    async fetchSetting(key) {
      return key in initial ? String(initial[key]) : null;
    },
    async saveSetting(key, value) {
      writes.push({ key, value });
    },
    async fetchWorkspaces() {
      return {
        workspaces: [],
        orderedWorkspaces: [],
        activeWorkspaceId: "ptilo",
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async switchWorkspace(workspaceId) {
      return {
        workspaces: [],
        orderedWorkspaces: [],
        activeWorkspaceId: workspaceId,
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async fetchWorkspaceSession() {
      return {};
    },
    async saveWorkspaceSession() {},
  };
  return { adapter, writes };
}

test("FREYA_PTILO_DEFAULTS.cards matches real ~/.freya/ ptilo_rust.db snapshot", () => {
  const c = FREYA_PTILO_DEFAULTS.cards;
  expect(c.feedLayoutMode).toBe("masonry");
  expect(c.cardAspectMode).toBe("MASONRY");
  expect(c.cardCornerRadiusDp).toBe(8);
  expect(c.cardGridSpacingDp).toBe(12);
  expect(c.cardMinWidthDp).toBe(210);
  expect(c.cardInfoStyle).toBe("overlay");
  expect(c.cardCompactBookmarkCount).toBe(true);
  expect(c.cardShowTags).toBe(true);
  expect(c.cardTagDisplayMode).toBe("FAVORITES_ONLY");
  expect(c.cardShowAiBadge).toBe(true);
  expect(c.cardDragFollow).toBe(false);
  expect(c.masonryHorizontalMode).toBe(false);
  expect(c.masonryHoverMagnifier).toBe(false);
  expect(c.masonryMultiImageCarousel).toBe(true);
  expect(c.masonrySwipeStepScroll).toBe(false);
  expect(c.mergeSingleImagePosts).toBe(true);
  expect(c.recommendationHistoryFeedLayout).toBe("MASONRY");
  expect(c.recommendedArtistPreviewCount).toBe(6);
  expect(c.socialFeedMinWidthDp).toBe(460);
  expect(c.socialHorizontalMode).toBe(false);
  expect(c.socialMultiColumnThresholdDp).toBe(600);
  expect(c.socialPostColumnMode).toBe("DOUBLE");
  expect(c.socialSwipeStepScroll).toBe(false);
});

test("parseCardInfoStyle & normalizeCardInfoStyleBucket support overlay/classic/pure + legacy aliases", () => {
  expect(parseCardInfoStyle("overlay")).toBe("overlay");
  expect(parseCardInfoStyle("CLASSIC")).toBe("classic");
  expect(parseCardInfoStyle("below")).toBe("below");
  expect(parseCardInfoStyle("PURE")).toBe("pure");
  expect(parseCardInfoStyle("minimal")).toBe("minimal");
  expect(parseCardInfoStyle("unknown")).toBe("overlay");

  expect(normalizeCardInfoStyleBucket("overlay")).toBe("overlay");
  expect(normalizeCardInfoStyleBucket("classic")).toBe("classic");
  expect(normalizeCardInfoStyleBucket("below")).toBe("classic");
  expect(normalizeCardInfoStyleBucket("pure")).toBe("pure");
  expect(normalizeCardInfoStyleBucket("minimal")).toBe("pure");
});

test("freyaSharedStore reads/writes canonical ~/.freya/ cards.* keys reactively", async () => {
  const { adapter, writes } = createMemoryAdapter({});
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  expect(store.cardCornerRadiusDp()).toBe(8);
  expect(store.cardGridSpacingDp()).toBe(12);
  expect(store.cardMinWidthDp()).toBe(210);
  expect(store.cardInfoStyle()).toBe("overlay");
  expect(store.cardShowTags()).toBe(true);
  expect(store.cardTagDisplayMode()).toBe("FAVORITES_ONLY");
  expect(store.cardShowAiBadge()).toBe(true);
  expect(store.masonryMultiImageCarousel()).toBe(true);
  expect(store.masonryHorizontalMode()).toBe(false);
  expect(store.masonrySwipeStepScroll()).toBe(false);

  await store.setCardDensityConfig({
    cornerRadiusDp: 16,
    gridSpacingDp: 8,
    cardMinWidthDp: 180,
    infoStyle: "classic",
    aspectMode: "square",
    cardShowTags: false,
    cardTagDisplayMode: "all",
    cardShowAiBadge: false,
    masonryMultiImageCarousel: false,
    masonryHorizontalMode: true,
    masonrySwipeStepScroll: true,
  });

  expect(store.cardCornerRadiusDp()).toBe(16);
  expect(store.cardGridSpacingDp()).toBe(8);
  expect(store.cardMinWidthDp()).toBe(180);
  expect(store.cardInfoStyle()).toBe("classic");
  expect(store.cardAspectMode()).toBe("square");
  expect(store.cardShowTags()).toBe(false);
  expect(store.cardTagDisplayMode()).toBe("ALL");
  expect(store.cardShowAiBadge()).toBe(false);
  expect(store.masonryMultiImageCarousel()).toBe(false);
  expect(store.masonryHorizontalMode()).toBe(true);
  expect(store.masonrySwipeStepScroll()).toBe(true);

  const writtenMap = Object.fromEntries(writes.map((w) => [w.key, w.value]));
  expect(writtenMap["cards.cardCornerRadiusDp"]).toBe(16);
  expect(writtenMap["cards.cardGridSpacingDp"]).toBe(8);
  expect(writtenMap["cards.cardMinWidthDp"]).toBe(180);
  expect(writtenMap["cards.cardInfoStyle"]).toBe("classic");
  expect(writtenMap["cards.cardAspectMode"]).toBe("SQUARE");
  expect(writtenMap["cards.cardShowTags"]).toBe(false);
  expect(writtenMap["cards.cardTagDisplayMode"]).toBe("ALL");
  expect(writtenMap["cards.cardShowAiBadge"]).toBe(false);
  expect(writtenMap["cards.masonryMultiImageCarousel"]).toBe(false);
  expect(writtenMap["cards.masonryHorizontalMode"]).toBe(true);
  expect(writtenMap["cards.masonrySwipeStepScroll"]).toBe(true);
});

test("parseCustomizersImportPayload writes canonical cards.cardInfoStyle & cards.cardAspectMode", () => {
  const res = parseCustomizersImportPayload({
    schemaVersion: 1,
    cards: {
      infoStyle: "pure",
      aspectMode: "portrait",
      cardCornerRadiusDp: 14,
      cardShowAiBadge: false,
      cardShowTags: false,
      masonryMultiImageCarousel: false,
    },
  });
  const map = Object.fromEntries(res.updates.map((u) => [u.key, u.value]));
  expect(map["cards.cardInfoStyle"]).toBe("pure");
  expect(map["cards.cardAspectMode"]).toBe("PORTRAIT");
  expect(map["cards.cardCornerRadiusDp"]).toBe(14);
  expect(map["cards.cardShowAiBadge"]).toBe(false);
  expect(map["cards.cardShowTags"]).toBe(false);
  expect(map["cards.masonryMultiImageCarousel"]).toBe(false);
});
