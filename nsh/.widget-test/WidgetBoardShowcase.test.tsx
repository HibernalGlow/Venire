import { expect, open, test } from "nsh/test";
import {
  assignUniqueRandomShapes,
  availableSpansForColumns,
  BoardEditHistory,
  boardPlacementsFromFreyaJson,
  boardPlacementsToFreyaJson,
  buildBoardSlots,
  cleanupSingletonGroups,
  createEmptyWorkspaceBoardLayout,
  cycleWidgetSpan,
  DEFAULT_DISCOVER_WIDGET_PLACEMENTS,
  DEFAULT_FOLLOWING_WIDGET_PLACEMENTS,
  DEFAULT_ME_WIDGET_PLACEMENTS,
  DEFAULT_SEARCH_WIDGET_PLACEMENTS,
  DEFAULT_STATS_WIDGET_PLACEMENTS,
  moveCard,
  moveWidgetPlacement,
  packGridSlots,
  packWidgetSlots,
  placeCard,
  placePanel,
  placementEquals,
  placementFromJson,
  placementToJson,
  removeWidgetPlacement,
  resizeWidgetPlacementFree,
  resolveResponsiveBoardMetrics,
  resolveWidgetDragTargetIndex,
  resolveWidgetSizeClass,
  restoreWidgetPlacement,
  sortByOrder,
  stackWidgets,
  unstackWidget,
  VENIRE_PREVIEW_SPACER_WIDGET_ID,
  VENIRE_PREVIEW_STAGE_WIDGET_ID,
  venireBuildBentoMetrics,
  venireDefaultPreviewPlacement,
  venireEstimateBentoWeight,
  venirePackBentoRows,
  venirePartitionStageAroundBento,
  venireSyncPreviewBoardPlacements,
  WIDGET_SPANS,
  workspaceBoardLayoutFromJson,
  workspaceBoardLayoutToJson,
  type VenireSettingPreviewItem,
  type VenireWidgetPlacement,
} from "../packages/venire-ui/src/components/widget_board";

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

function assertZeroOverlap(
  rects: readonly { col: number; row: number; colSpan: number; rowSpan: number; id: string }[],
  columns: number,
) {
  const occupied = new Set<string>();
  for (const rect of rects) {
    expect(rect.col).toBeGreaterThanOrEqual(0);
    expect(rect.col + rect.colSpan).toBeLessThanOrEqual(columns);
    for (let r = rect.row; r < rect.row + rect.rowSpan; r++) {
      for (let c = rect.col; c < rect.col + rect.colSpan; c++) {
        const key = `${r}:${c}`;
        expect(occupied.has(key)).toBe(false);
        occupied.add(key);
      }
    }
  }
}

test("widget_contract preserves unknown extra JSON, clamps values, and resolves 2/4 cols", () => {
  const parsed = placementFromJson({
    id: "setting:foo",
    cols: 99,
    rows: -3,
    visible: true,
    surfaceStyle: "tinted",
    chromeMode: "ambient",
    presentation: "widget",
    customHeightDp: 9999,
    futureField: "keep-me",
  });
  expect(parsed.span).toEqual({ cols: 4, rows: 1 });
  expect(parsed.customHeightDp).toBe(720);
  expect(parsed.extra?.futureField).toBe("keep-me");

  const serialized = placementToJson(parsed);
  expect(serialized.futureField).toBe("keep-me");
  expect("presentation" in serialized).toBe(false);
  expect(placementEquals(parsed, placementFromJson(serialized))).toBe(true);

  const freya = boardPlacementsToFreyaJson(
    { widgetBoards: { other: { items: [{ id: "x", cols: 1, rows: 1 }] } } },
    "discover",
    DEFAULT_DISCOVER_WIDGET_PLACEMENTS,
  );
  expect(boardPlacementsFromFreyaJson(freya, "other")?.length).toBe(1);
  expect(boardPlacementsFromFreyaJson(freya, "discover")?.length).toBe(6);

  expect(resolveResponsiveBoardMetrics({ availableWidth: 390 }).columns).toBe(2);
  expect(resolveResponsiveBoardMetrics({ availableWidth: 679 }).columns).toBe(2);
  expect(resolveResponsiveBoardMetrics({ availableWidth: 680 }).columns).toBe(4);
  expect(resolveResponsiveBoardMetrics({ availableWidth: 1024 }).columns).toBe(4);

  const twoColSpans = availableSpansForColumns(
    [WIDGET_SPANS.expanded4x2, WIDGET_SPANS.compact1x1, WIDGET_SPANS.wide2x1],
    2,
  );
  expect(twoColSpans).toEqual([WIDGET_SPANS.compact1x1, WIDGET_SPANS.wide2x1]);
  expect(resolveWidgetSizeClass(WIDGET_SPANS.expanded4x2)).toBe("expanded");
  expect(resolveWidgetSizeClass(WIDGET_SPANS.compact1x1)).toBe("compact");
});

test("grid_layout packs all Ptilo default catalogs without overlap in 2-col and 4-col", () => {
  const catalogs: readonly (readonly VenireWidgetPlacement[])[] = [
    DEFAULT_DISCOVER_WIDGET_PLACEMENTS,
    DEFAULT_ME_WIDGET_PLACEMENTS,
    DEFAULT_STATS_WIDGET_PLACEMENTS,
    DEFAULT_FOLLOWING_WIDGET_PLACEMENTS,
    DEFAULT_SEARCH_WIDGET_PLACEMENTS,
  ];
  expect(DEFAULT_DISCOVER_WIDGET_PLACEMENTS.length).toBe(6);
  expect(DEFAULT_ME_WIDGET_PLACEMENTS.length).toBe(9);
  expect(DEFAULT_STATS_WIDGET_PLACEMENTS.length).toBe(12);
  expect(DEFAULT_FOLLOWING_WIDGET_PLACEMENTS.length).toBe(1);
  expect(DEFAULT_SEARCH_WIDGET_PLACEMENTS.length).toBe(5);

  for (const catalog of catalogs) {
    for (const cols of [2, 4]) {
      const packed = packWidgetSlots(catalog, cols, 6);
      expect(packed.rects.length).toBe(catalog.length);
      assertZeroOverlap(packed.rects, cols);
    }
  }

  const geo = packGridSlots({
    crossAxisCellCounts: [2, 2, 4],
    mainAxisExtents: [100, 140, 80],
    crossAxisCount: 4,
    crossAxisExtent: 400,
    crossAxisSpacing: 8,
    mainAxisSpacing: 8,
  });
  expect(geo.slots[0].crossAxisIndex).toBe(0);
  expect(geo.slots[1].crossAxisIndex).toBe(2);
  expect(geo.slots[2].mainAxisOffset).toBe(148);

  const discoverPacked = packWidgetSlots(DEFAULT_DISCOVER_WIDGET_PLACEMENTS, 4, 6);
  expect(
    resolveWidgetDragTargetIndex({
      dragCenterX: 50,
      dragCenterY: 50,
      rects: discoverPacked.rects,
      cellWidthPx: 200,
      cellHeightPx: 140,
      spacingPx: 12,
      currentIndex: 3,
    }),
  ).toBe(0);

  let board = createEmptyWorkspaceBoardLayout();
  board = placePanel(board, { panelId: "p1", side: "left", siblingIds: [], insertIndex: 0 });
  board = placeCard(board, {
    cardId: "c1",
    panelId: "p1",
    siblingCardIds: [],
    insertIndex: 0,
    fallbackFor: () => ({ panelId: "p1", visible: true, order: 0, expanded: true }),
  });
  board = placeCard(board, {
    cardId: "c2",
    panelId: "p1",
    siblingCardIds: ["c1"],
    insertIndex: 1,
    fallbackFor: () => ({ panelId: "p1", visible: true, order: 1, expanded: true }),
  });
  const moved = moveCard(board, "c2", -1, ["c1", "c2"]);
  expect(moved).not.toBeNull();
  const roundTripped = workspaceBoardLayoutFromJson(workspaceBoardLayoutToJson(moved!));
  expect(sortByOrder(["c1", "c2"], (id) => roundTripped.cards[id].order)).toEqual(["c2", "c1"]);
});

test("settings_bento_layout balances orphan last row, assigns unique shapes, and syncs stage", () => {
  const items: VenireSettingPreviewItem[] = [
    { id: "a", label: "短开关A", hasToggle: true, placement: "callout", importance: 3 },
    { id: "b", label: "短开关B", hasToggle: true, placement: "callout", importance: 2 },
    { id: "c", label: "短开关C", hasToggle: true, placement: "callout", importance: 1 },
    { id: "d", label: "短开关D", hasToggle: true, placement: "callout", importance: 1 },
    { id: "e", label: "参数滑块组", description: "调节圆角与密度", hasToggle: false, importance: 5 },
  ];
  const metrics = venireBuildBentoMetrics(items, 7);
  const shapes = Object.values(metrics).map((m) => m.emblemShape);
  expect(new Set(shapes).size).toBe(items.length);

  expect(venireEstimateBentoWeight(items[0])).toBeLessThan(1.2);
  expect(venireEstimateBentoWeight(items[4])).toBeGreaterThanOrEqual(2.25);

  // 4x weight=0.9 items fit row 0; orphan 5th borrows one from prev row
  const smalls = items.slice(0, 4);
  const extra: VenireSettingPreviewItem = { id: "x", label: "短开关X", hasToggle: true, placement: "callout" };
  const rows = venirePackBentoRows(
    [...smalls, extra],
    venireBuildBentoMetrics([...smalls, extra], 1),
    3.1,
  );
  expect(rows.length).toBe(2);
  expect(rows[1].length).toBeGreaterThanOrEqual(2);

  const narrowPart = venirePartitionStageAroundBento({
    items,
    metricsById: metrics,
    leftSideHint: {},
    knownTargets: new Set(["e", "a"]),
    tier: "narrow",
  });
  expect(narrowPart.leftWing.length).toBe(0);
  expect(narrowPart.bottomItems.length).toBe(5);

  const dualPart = venirePartitionStageAroundBento({
    items,
    metricsById: metrics,
    leftSideHint: { e: true, a: false },
    knownTargets: new Set(["e", "a"]),
    tier: "dualCallout",
  });
  expect(dualPart.leftWing.length).toBeGreaterThan(0);
  expect(dualPart.rightWing.length).toBeGreaterThan(0);

  const compactPlacement = venireDefaultPreviewPlacement(items[0], metrics[items[0].id]);
  expect(compactPlacement.span).toEqual({ cols: 1, rows: 2 });
  const richPlacement = venireDefaultPreviewPlacement(items[4], metrics[items[4].id]);
  expect(richPlacement.span.cols).toBe(2);
  expect(richPlacement.span.rows).toBeGreaterThanOrEqual(3);

  const synced = venireSyncPreviewBoardPlacements({
    orderedItems: items,
    metricsById: metrics,
    includeStage: true,
    stageCols: 2,
    stageRows: 6,
    stageSpacerCells: 2,
    existing: [{ ...compactPlacement, span: { cols: 2, rows: 2 } }],
  });
  expect(synced.some((p) => p.id === VENIRE_PREVIEW_STAGE_WIDGET_ID)).toBe(true);
  expect(synced.some((p) => p.id === VENIRE_PREVIEW_SPACER_WIDGET_ID)).toBe(true);
  expect(synced.find((p) => p.id === "a")?.span).toEqual({ cols: 2, rows: 2 });
});

test("board_state handles stacking, singleton cleanup, remove semantics, and undo cap", () => {
  let list = [...DEFAULT_DISCOVER_WIDGET_PLACEMENTS];
  list = assignUniqueRandomShapes(list, 3);
  expect(new Set(list.map((p) => p.shapeToken)).size).toBe(list.length);

  list = cycleWidgetSpan(list, "hot_tags");
  expect(list.find((p) => p.id === "hot_tags")?.span).toEqual(WIDGET_SPANS.medium2x2);

  list = moveWidgetPlacement(list, "latest", -1);
  expect(list[1].id).toBe("latest");

  list = stackWidgets(list, "hot_tags", "latest");
  const slots = buildBoardSlots(list.filter((p) => p.visible));
  expect(slots.some((s) => s.isStacked && s.members.length === 2)).toBe(true);

  list = unstackWidget(list, "hot_tags");
  expect(list.find((p) => p.id === "latest")?.groupId).toBeUndefined();

  // Static widget hides; dynamic setting:* deletes
  const hidden = removeWidgetPlacement(list, "shaft_ranks");
  expect(hidden.find((p) => p.id === "shaft_ranks")?.visible).toBe(false);
  expect(restoreWidgetPlacement(hidden, "shaft_ranks").find((p) => p.id === "shaft_ranks")?.visible).toBe(true);

  const withDynamic: VenireWidgetPlacement[] = [
    ...list,
    { id: "setting:x", span: { cols: 2, rows: 1 }, visible: true, surfaceStyle: "card", chromeMode: "ambient", presentation: "widget" },
  ];
  expect(removeWidgetPlacement(withDynamic, "setting:x").some((p) => p.id === "setting:x")).toBe(false);

  const singletonCleaned = cleanupSingletonGroups([
    { id: "solo", span: { cols: 1, rows: 1 }, visible: true, surfaceStyle: "card", chromeMode: "header", presentation: "widget", groupId: "orphan" },
  ]);
  expect(singletonCleaned[0].groupId).toBeUndefined();

  const freeResized = resizeWidgetPlacementFree(list, "hottest", 2, 2, 310);
  expect(freeResized.find((p) => p.id === "hottest")?.customHeightDp).toBe(310);

  const history = new BoardEditHistory<number>(40);
  for (let i = 0; i < 45; i++) history.push(i);
  expect(history.size).toBe(40);
  expect(history.undo(45)).toBe(44);
  expect(history.redo(44)).toBe(45);
});

test("Test A: Desktop Discover view, edit, shuffle, cycle, hide/restore, undo (1040x860)", async () => {
  const app = await open("./WidgetBoardShowcase.tsx", {
    platform: "macos",
    width: 1040,
    height: 860,
    colorScheme: "dark",
  });

  expect(app.texts().some((t) => t.includes("board=discover") && t.includes("cols=4"))).toBe(true);
  await shot(app, "../migration/screenshots/group_widget_board/widget_board_discover_dark.png");

  await app.press("id:widget-board-toggle-edit");
  expect(app.texts().some((t) => t.includes("editing=true"))).toBe(true);

  await app.press("id:widget-board-shuffle");
  expect(app.texts().some((t) => t.includes("seed=1"))).toBe(true);

  await app.press("id:widget-cycle-span-hot_tags");
  await app.press("id:widget-remove-shaft_ranks");
  expect(app.texts().some((t) => t.includes("visible=5") && t.includes("hidden=1"))).toBe(true);
  await shot(app, "../migration/screenshots/group_widget_board/widget_board_discover_edit_dark.png");

  await app.press("id:widget-restore-shaft_ranks");
  expect(app.texts().some((t) => t.includes("visible=6") && t.includes("hidden=0"))).toBe(true);

  await app.press("id:widget-board-undo");
  expect(app.texts().some((t) => t.includes("hidden=1"))).toBe(true);

  await app.press("id:widget-board-toggle-edit");
  await app.press("id:showcase-toggle-theme");
  await shot(app, "../migration/screenshots/group_widget_board/widget_board_discover_light.png");
});

test("Test B: Desktop Layer 3 Inspector switches hot_tags to expressiveShape + header (1040x860)", async () => {
  const app = await open("./WidgetBoardShowcase.tsx", {
    platform: "macos",
    width: 1040,
    height: 860,
    colorScheme: "dark",
  });

  await app.press("id:widget-board-toggle-edit");
  await app.press("id:widget-inspect-hot_tags");
  expect(app.texts()).toContain("全局 Expressive 形状");
  await app.press("id:inspector-style-expressiveShape");
  await app.press("id:inspector-chrome-header");
  await shot(app, "../migration/screenshots/group_widget_board/widget_board_inspector_dark.png");
  await app.press("id:inspector-done");
});

test("Test C: Desktop Settings Bento stack switcher & setting:* presentation mode (1040x820)", async () => {
  const app = await open("./WidgetBoardShowcase.tsx", {
    platform: "macos",
    width: 1040,
    height: 820,
    colorScheme: "dark",
  });

  await app.press("id:showcase-board-settings");
  expect(app.texts().some((t) => t.includes("board=settings"))).toBe(true);
  expect(app.texts()).toContain("1/2");

  await app.press("id:venire_widget_stack_tab_stack_appearance_setting:shape_pool");
  expect(app.texts()).toContain("2/2");

  await app.press("id:widget-board-toggle-edit");
  await app.press("id:widget-inspect-setting:title");
  expect(app.texts()).toContain("展示形态");
  await app.press("id:inspector-presentation-native");
  await app.press("id:inspector-done");
  await shot(app, "../migration/screenshots/group_widget_board/widget_board_settings_dark.png");
});

test("Test D: Mobile 2-col Discover dark & light (390x844)", async () => {
  const app = await open("./WidgetBoardShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
    colorScheme: "dark",
    reducedMotion: true,
  });

  expect(app.texts().some((t) => t.includes("cols=2"))).toBe(true);
  await shot(app, "../migration/screenshots/group_widget_board/widget_board_mobile_dark.png");

  await app.press("id:showcase-toggle-theme");
  await shot(app, "../migration/screenshots/group_widget_board/widget_board_mobile_light.png");
});
