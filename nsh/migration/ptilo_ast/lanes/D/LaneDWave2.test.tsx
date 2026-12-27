import { expect, open, test } from "nsh/test";

const desktop = { platform: "macos", width: 960, height: 1400 } as const;

test("PtiloSearchBarWidgetCardAdapter + PtiloActiveFilterChipsBar enforce searchMode==0 guard and hit isolation", async () => {
  const app = await open("./Wave2App.tsx", desktop);

  expect(app.shows("搜索与筛选")).toBe(true);
  expect(app.shows("最新")).toBe(true);
  expect(app.shows("300+ 收藏")).toBe(true);

  // Tapping chip body opens filter sheet without clearing dimension
  await app.press("id:ptilo_active_filter_open_sort");
  expect(app.texts("id:w2-open-filter")).toEqual(["1"]);
  expect(app.texts("id:w2-cleared-dims")).toEqual(["none"]);

  // Tapping trailing clear button clears dimension without triggering onOpenFilter
  await app.press("id:ptilo_active_filter_clear_sort");
  expect(app.texts("id:w2-open-filter")).toEqual(["1"]);
  expect(app.texts("id:w2-cleared-dims")).toEqual(["sort"]);
  expect(app.shows("最新")).toBe(false);
  expect(app.shows("300+ 收藏")).toBe(true);

  // Switching searchMode to 1 (画师) hides active filter bar (Dart L171)
  await app.press("id:ptilo_search_mode_tab_1");
  expect(app.shows("300+ 收藏")).toBe(false);

  // Switching back to 0 restores remaining filter chip
  await app.press("id:ptilo_search_mode_tab_0");
  expect(app.shows("300+ 收藏")).toBe(true);

  // Clearing last dimension collapses bar
  await app.press("id:ptilo_active_filter_clear_bookmarks");
  expect(app.texts("id:ptilo_active_filter_chips_bar")).toEqual([]);
});

test("PtiloSearchPresetCardAdapter handles site isolation, category/timeline mutual exclusion, and all 5 menu actions", async () => {
  const app = await open("./Wave2App.tsx", desktop);

  // Default site = pixiv: shows 2 Pixiv presets (1 unread), hides Danbooru preset
  expect(app.texts("id:search_preset_badge")).toEqual(["1 更新"]);
  expect(app.shows("狼嵜光（メダリスト）")).toBe(true);
  expect(app.shows("2834篇")).toBe(true);
  expect(app.shows("+3")).toBe(true);
  expect(app.shows("blue_eyes")).toBe(false);

  // Switch site picker to 全部站点 -> shows Danbooru preset + site badges
  await app.press("id:search_preset_site_scope_toggle");
  await app.press("id:search_preset_site_opt___all__");
  expect(app.shows("blue_eyes")).toBe(true);
  expect(app.texts("id:search_preset_badge")).toEqual(["2 更新"]);

  // Timeline mode via generated PtiloSearchTimelineView & mutual exclusion with Category toggle
  await app.press("id:search_preset_timeline_toggle");
  expect(app.texts("id:search_preset_category_toggle")).toEqual(["按分类"]);
  expect(app.shows("今天")).toBe(true);
  expect(app.shows("19:10")).toBe(true);

  await app.press("id:search_preset_category_toggle");
  expect(app.texts("id:search_preset_category_toggle")).toEqual(["分类中"]);
  expect(app.shows("今天")).toBe(false);
  expect(app.shows("角色")).toBe(true);

  // Apply preset body
  await app.press("id:search_preset_apply_p2");
  expect(app.texts("id:w2-preset-action")).toEqual(["apply:p2:__all__"]);

  // Open preset menu via more button -> does not re-fire apply
  await app.press("id:search_preset_more_p1");
  expect(app.shows("用当前搜索条件更新")).toBe(true);
  expect(app.shows("暂停自动监测")).toBe(true);
  await app.press("id:search_preset_edit_p1");
  expect(app.texts("id:w2-preset-action")).toEqual(["edit:p1"]);

  await app.press("id:search_preset_more_p1");
  await app.press("id:search_preset_overwrite_p1");
  expect(app.texts("id:w2-preset-action")).toEqual(["overwrite:p1"]);

  await app.press("id:search_preset_more_p1");
  await app.press("id:search_preset_inspect_p1");
  expect(app.texts("id:w2-preset-action")).toEqual(["inspect:狼嵜光"]);

  await app.press("id:search_preset_more_p1");
  await app.press("id:search_preset_autocheck_p1");
  expect(app.texts("id:w2-preset-action")).toEqual(["autocheck:p1"]);

  // After toggling autoCheck off + canOverwrite=false: verify label switches to 开启自动监测 and overwrite hides
  await app.keyboard.press("o");
  await app.press("id:search_preset_more_p1");
  expect(app.shows("用当前搜索条件更新")).toBe(false);
  expect(app.shows("开启自动监测")).toBe(true);
  await app.press("id:search_preset_delete_p1");
  expect(app.texts("id:w2-preset-action")).toEqual(["delete:p1"]);
  expect(app.shows("狼嵜光（メダリスト）")).toBe(false);

  // Clear all presets -> global empty copy
  await app.keyboard.press("p");
  expect(
    app.shows("暂无搜索预设。在上方输入关键词后点击「存为预设」即可保存条件并追踪更新。"),
  ).toBe(true);
});

test("PtiloSearchFavoriteTagsCardAdapter reuses generated category wrap/toggle and handles empty state", async () => {
  const app = await open("./Wave2App.tsx", desktop);

  expect(app.texts("id:search_favorite_tags_badge")).toEqual(["3"]);
  expect(app.texts("id:search_favorite_category_toggle")).toEqual(["分类中"]);
  expect(app.shows("阿慈谷日富美")).toBe(true);

  await app.press("id:search_favorite_tag_pill_蔚蓝档案");
  expect(app.texts("id:w2-fav-tag")).toEqual(["蔚蓝档案"]);

  await app.press("id:search_favorite_category_toggle");
  expect(app.texts("id:search_favorite_category_toggle")).toEqual(["按分类"]);
  expect(app.texts("id:search_favorite_tags_flat").length).toBe(1);

  await app.keyboard.press("f");
  expect(
    app.shows("可从作品标签的菜单选择「收藏此标签」，加入快捷搜索。"),
  ).toBe(true);
});

test("PtiloSearchSourceScopeSheetAdapter wires sources, media lenses, M3E tool list, and pop-then-invoke order", async () => {
  const app = await open("./Wave2App.tsx", desktop);

  // Select source & media lens
  await app.press("id:scope_sheet_src_danbooru");
  expect(app.texts("id:w2-source")).toEqual(["danbooru"]);

  await app.press("id:scope_sheet_media_manga");
  expect(app.texts("id:w2-lens")).toEqual(["manga"]);

  // Pop-then-invoke order verified on all 4 tool items
  await app.press("id:scope_sheet_tool_local_pools");
  expect(app.texts("id:w2-sheet-log")).toEqual(["dismissed->local_pools"]);

  await app.press("id:scope_sheet_tool_visibility");
  expect(app.texts("id:w2-sheet-log")).toEqual(["dismissed->visibility"]);

  await app.press("id:scope_sheet_tool_tag_workspace");
  expect(app.texts("id:w2-sheet-log")).toEqual(["dismissed->tag_workspace"]);

  await app.press("id:scope_sheet_tool_subscriptions");
  expect(app.texts("id:w2-sheet-log")).toEqual(["dismissed->subscriptions"]);

  // Guards: hasExternal=false hides 跨源统一 & Danbooru; showMediaFilter=false hides 媒体类型; omitting onOpenLocalPools hides 本地采集池
  await app.keyboard.press("x");
  expect(app.texts("id:scope_sheet_src_all_prisma")).toEqual([]);
  expect(app.texts("id:scope_sheet_src_danbooru")).toEqual([]);

  await app.keyboard.press("m");
  expect(app.texts("id:scope_sheet_media_section")).toEqual([]);

  await app.keyboard.press("l");
  expect(app.texts("id:scope_sheet_tool_local_pools")).toEqual([]);
});
