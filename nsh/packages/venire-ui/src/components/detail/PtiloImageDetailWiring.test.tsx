import { expect, test } from "nsh/test";
import {
  clampCarouselIndex,
  getPreloadNeighborIndices,
  resolveCarouselIndicatorText,
  stepCarouselIndex,
} from "../carousel/VenireGlobalCarousel";
import {
  clampPtiloDetailZoom,
  formatPtiloDetailMediaA11yLabel,
  resolvePtiloDetailDoubleTapZoom,
  stepPtiloDetailRotation,
} from "./detail_customizer_contract";
import {
  detailSchemeFromExpressiveColors,
  getDetailThumbnailFallbackTints,
  VENIRE_DETAIL_SCHEME_DARK,
  VENIRE_DETAIL_SCHEME_LIGHT,
} from "./detail_tokens";
import {
  appendCommentReplies,
  buildLocalCommentEntry,
  resolveKeyboardNavKey,
  resolveSwipeDeltaOutcome,
  toggleCommentExpanded,
  toggleCommentLike,
} from "./PtiloDetailCommentsAndSwipe";
import {
  groupDetailTags,
  resolveTagDisplayLabel,
  toggleGroupCollapsed,
} from "./PtiloDetailTagGroups";
import { resolveSidebarModePolicy } from "./detail_sidebar_modes_contract";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  deserializeDetailSidebarOrderConfig,
  moveDetailSidebarModule,
  serializeDetailSidebarOrderConfig,
} from "./PtiloDetailSidebarTabsAndOrder";
import { PtiloImageDetailPage } from "./PtiloImageDetailPage";
import {
  PtiloDetailArtworkShelf,
  PtiloDetailCommentsList,
  PtiloDetailMediaStage,
  PtiloDetailModuleCard,
} from "./PtiloDetailMediaModules";

test("NSH-67 dynamic color projection drives detail scheme and thumbnail tints", () => {
  const projectedDark = detailSchemeFromExpressiveColors(
    {
      ...VENIRE_DETAIL_SCHEME_DARK,
      primary: "#AABBCC",
      onError: "#000000",
    },
    true,
  );
  expect(projectedDark.primary).toBe("#AABBCC");
  expect(getDetailThumbnailFallbackTints(projectedDark).length).toBe(4);
  expect(getDetailThumbnailFallbackTints(projectedDark)[1]).toBe(
    projectedDark.primaryContainer,
  );

  const projectedLight = detailSchemeFromExpressiveColors(
    {
      ...VENIRE_DETAIL_SCHEME_LIGHT,
      surface: "#F5F5F5",
      onError: "#FFFFFF",
    },
    false,
  );
  expect(projectedLight.isDark).toBe(false);
  expect(projectedLight.surface).toBe("#F5F5F5");
});

test("NSH-67 multi-image carousel integration clamps, steps, and preloads neighbors", () => {
  expect(clampCarouselIndex(-3, 5)).toBe(0);
  expect(clampCarouselIndex(9, 5)).toBe(4);
  expect(stepCarouselIndex(0, -1, 5, false)).toBe(0);
  expect(stepCarouselIndex(4, 1, 5, false)).toBe(4);
  expect(getPreloadNeighborIndices(2, 5, 1, false)).toEqual([3, 1]);
  expect(resolveCarouselIndicatorText(1, 5)).toBe("2 / 5");
  expect(resolveCarouselIndicatorText(0, 0)).toBe("0 / 0");
});

test("NSH-67 zoom, double-tap zoom, rotation, and a11y label stay bounded", () => {
  expect(clampPtiloDetailZoom(0.1)).toBe(0.5);
  expect(clampPtiloDetailZoom(9)).toBe(4);
  expect(resolvePtiloDetailDoubleTapZoom(1)).toBe(2);
  expect(resolvePtiloDetailDoubleTapZoom(2)).toBe(1);
  expect(stepPtiloDetailRotation(270, 90)).toBe(0);
  expect(
    formatPtiloDetailMediaA11yLabel({
      title: "星海",
      pageIndex: 1,
      pageCount: 3,
      zoom: 1.5,
      rotationDeg: 90,
    }),
  ).toBe("星海，第 2 页，共 3 页，缩放 150%，旋转 90°");
});

test("NSH-67 tag grouping, collapse state, and translation mode switch work", () => {
  const groups = groupDetailTags(
    [
      { name: "hoshino", translatedName: "星野", category: "character" },
      { name: "sunset", translatedName: "日落", category: "style" },
    ],
    ["hoshino"],
    [],
  );
  expect(groups.length).toBe(2);
  expect(groups[0].items[0].kind).toBe("favorite");
  expect(resolveTagDisplayLabel(groups[0].items[0], "translated")).toBe("星野");
  expect(resolveTagDisplayLabel(groups[0].items[0], "original")).toBe("hoshino");

  const collapsed = toggleGroupCollapsed(new Set(), "character");
  expect(collapsed.has("character")).toBe(true);
  expect(toggleGroupCollapsed(collapsed, "character").has("character")).toBe(false);
});

test("NSH-67 comments pane helpers handle send, like, reply append, and expand", () => {
  const base = buildLocalCommentEntry("  测试评论  ", 42);
  expect(base.content).toBe("测试评论");
  const liked = toggleCommentLike([base], base.id);
  expect(liked[0].liked).toBe(true);
  expect(liked[0].likeCount).toBe(1);
  const replied = appendCommentReplies(liked, base.id, [
    { id: "r1", userId: 2, userName: "U2", content: "回复", likeCount: 0, liked: false },
  ]);
  expect(replied[0].replies?.length).toBe(1);
  expect(toggleCommentExpanded([], base.id)).toEqual([base.id]);
});

test("NSH-67 swipe gesture, 4-mode sidebar policy, and module order persistence", () => {
  expect(resolveSwipeDeltaOutcome({ deltaX: -96, currentIndex: 0, itemCount: 3 }).action).toBe("next");
  expect(resolveSwipeDeltaOutcome({ deltaX: 96, currentIndex: 0, itemCount: 3 }).action).toBe("bounce-start");
  expect(resolveKeyboardNavKey("ArrowRight", 0, 2).nextIndex).toBe(1);

  const policy = resolveSidebarModePolicy({
    mode: "dockedLeft",
    expanded: true,
    availableWidth: 1280,
    sidebarWidth: 340,
  });
  expect(policy.isDocked).toBe(true);
  expect(policy.effectiveMode).toBe("dockedLeft");

  const moved = moveDetailSidebarModule(DEFAULT_DETAIL_SIDEBAR_MODULES, 4, 2);
  const roundTrip = deserializeDetailSidebarOrderConfig(serializeDetailSidebarOrderConfig(moved));
  expect(roundTrip.map((m) => m.id)).toEqual(moved.map((m) => m.id));
});

test("NSH-67 detail components export valid functions", () => {
  expect(typeof PtiloImageDetailPage).toBe("function");
  expect(typeof PtiloDetailMediaStage).toBe("function");
  expect(typeof PtiloDetailModuleCard).toBe("function");
  expect(typeof PtiloDetailCommentsList).toBe("function");
  expect(typeof PtiloDetailArtworkShelf).toBe("function");
});
