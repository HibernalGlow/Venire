import { expect, open, test } from "nsh/test";
import {
  ptiloGroupSearchItemsByCategory,
  ptiloGroupSearchItemsByTimeline,
  ptiloHasCategorizedSearchGroups,
  ptiloSortTagCategories,
} from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters";
import {
  chipsFromSearchQuery,
  commitDraftIntoChips,
  parsePtiloSmartRoute,
  resolvePtiloSmartSuggestions,
  searchTypePlaceholderForMode,
  searchTypeSupportsTagChips,
} from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter";
import { ptiloFormatSearchTimelineTime } from "../../../../packages/venire-ui/src/components/search_workspace/SearchGroupingAdapters";

const desktop = { platform: "macos", width: 960, height: 1200 } as const;

test("pure smart router helpers match Dart ptilo_search_smart_router.dart", () => {
  expect(searchTypeSupportsTagChips("smart")).toBe(true);
  expect(searchTypeSupportsTagChips("keyword")).toBe(true);
  expect(searchTypeSupportsTagChips("illustId")).toBe(false);
  expect(searchTypeSupportsTagChips("artistId")).toBe(false);
  expect(searchTypeSupportsTagChips("novelId")).toBe(false);
  expect(searchTypeSupportsTagChips("urlJump")).toBe(false);

  expect(searchTypePlaceholderForMode("smart", 0)).toContain("搜索标签");
  expect(searchTypePlaceholderForMode("smart", 1)).toContain("画师昵称");
  expect(searchTypePlaceholderForMode("smart", 2)).toContain("小说标题");

  expect(parsePtiloSmartRoute("https://www.pixiv.net/artworks/12345678")).toEqual({
    kind: "artwork",
    id: "12345678",
  });
  expect(parsePtiloSmartRoute("https://www.pixiv.net/users/98765")).toEqual({
    kind: "artist",
    id: "98765",
  });
  expect(parsePtiloSmartRoute("https://www.pixiv.net/novel/series/555")).toEqual({
    kind: "novelSeries",
    id: "555",
  });
  expect(parsePtiloSmartRoute("uid:424242")).toEqual({ kind: "artist", id: "424242" });
  expect(parsePtiloSmartRoute("#蔚蓝档案")).toEqual({ kind: "tag", id: "蔚蓝档案" });

  const digitSuggestions = resolvePtiloSmartSuggestions("123456");
  expect(digitSuggestions.map((s) => s.kind)).toEqual([
    "artwork",
    "artist",
    "novel",
    "keyword",
  ]);
  expect(digitSuggestions[0].label).toBe("插画 #123456");

  expect(chipsFromSearchQuery("  星空  赛博朋克 星空 ")).toEqual(["星空", "赛博朋克"]);
  expect(commitDraftIntoChips(["星空"], "赛博朋克 星空 原创")).toEqual([
    "星空",
    "赛博朋克",
    "原创",
  ]);
});

test("pure category and timeline grouping helpers match Dart ptilo_search_grouping_widgets.dart", () => {
  expect(ptiloSortTagCategories(["general", "character", "game", "character"])).toEqual([
    "character",
    "game",
    "general",
  ]);

  const items = [
    { name: "t1", cats: ["general"] },
    { name: "t2", cats: ["character"] },
    { name: "t3", cats: [] },
    { name: "t4", cats: ["game"] },
  ];
  const groups = ptiloGroupSearchItemsByCategory(items, (x) => x.cats);
  expect(groups.map((g) => g.token)).toEqual(["character", "game", "general", null]);
  expect(ptiloHasCategorizedSearchGroups(groups)).toBe(true);
  expect(
    ptiloHasCategorizedSearchGroups([{ token: null, items: [items[2]] }]),
  ).toBe(false);

  const now = new Date(2026, 11, 27, 21, 0, 0);
  const buckets = ptiloGroupSearchItemsByTimeline(
    [
      { id: "unknown", ts: 0 },
      { id: "earlier", ts: new Date(2026, 9, 10, 8, 0, 0).getTime() },
      { id: "today", ts: new Date(2026, 11, 27, 19, 35, 0).getTime() },
      { id: "yesterday", ts: new Date(2026, 11, 26, 14, 20, 0).getTime() },
      { id: "last7", ts: new Date(2026, 11, 23, 10, 0, 0).getTime() },
      { id: "month", ts: new Date(2026, 11, 5, 9, 0, 0).getTime() },
    ],
    (x) => x.ts,
    now,
  );
  expect(buckets.map((b) => b.key)).toEqual([
    "today",
    "yesterday",
    "last_7_days",
    "this_month",
    "earlier",
    "unknown",
  ]);
  expect(
    ptiloFormatSearchTimelineTime(new Date(2026, 11, 27, 19, 35, 0).getTime(), now),
  ).toBe("19:35");
  expect(
    ptiloFormatSearchTimelineTime(new Date(2026, 11, 26, 14, 20, 0).getTime(), now),
  ).toBe("昨天 14:20");
});

test("history grouping header reuses generated pills, enforces mutual exclusion, tooltip, and pin/remove isolation", async () => {
  const app = await open("./App.tsx", desktop);

  // Initial state: grouped by category via generated PtiloSearchCategoryGroupedWrap + PtiloSearchCategoryGroupHeader
  expect(app.texts("id:search_history_category_toggle")).toEqual(["分类中"]);
  expect(app.texts("id:search_history_timeline_toggle")).toEqual(["时间线"]);
  expect(app.texts("id:search_history_pinned_badge")).toEqual(["1 置顶"]);
  expect(app.shows("角色")).toBe(true);
  expect(app.shows("动画")).toBe(true);
  expect(app.shows("游戏")).toBe(true);
  expect(app.shows("未分类")).toBe(true);

  // Verify generated PtiloSearchHeaderTogglePill Tooltip on hover
  await app.hover("id:search_history_category_toggle");
  await app.waitFor("按词典分类折叠搜索历史");
  expect(app.shows("按词典分类折叠搜索历史")).toBe(true);
  await app.hover("id:search_history_visibility_btn");

  // Toggle Timeline -> turns off Category active state, shows timeline buckets via generated PtiloSearchTimelineView
  await app.press("id:search_history_timeline_toggle");
  expect(app.texts("id:search_history_category_toggle")).toEqual(["按分类"]);
  expect(app.shows("今天")).toBe(true);
  expect(app.shows("昨天")).toBe(true);
  expect(app.shows("近 7 天")).toBe(true);
  expect(app.shows("本月")).toBe(true);
  expect(app.shows("更早")).toBe(true);
  expect(app.shows("未记录时间")).toBe(true);
  expect(app.shows("19:35")).toBe(true);
  expect(app.shows("昨天 14:20")).toBe(true);

  // Mutual exclusion: clicking Category while Timeline is active turns off Timeline and activates Category
  await app.press("id:search_history_category_toggle");
  expect(app.texts("id:search_history_category_toggle")).toEqual(["分类中"]);
  expect(app.shows("今天")).toBe(false);
  expect(app.shows("角色")).toBe(true);

  // Clicking Category again turns off grouping -> flat wrap
  await app.press("id:search_history_category_toggle");
  expect(app.texts("id:search_history_category_toggle")).toEqual(["按分类"]);
  expect(app.shows("未分类")).toBe(false);
  expect(app.shows("魔卡少女樱")).toBe(true);

  // Pin toggle & remove isolation: pressing pin or remove must NOT fire onSearchTerm
  await app.press("id:search_history_pill_魔卡少女樱_pin");
  expect(app.texts("id:tel-pinned")).toEqual(["魔卡少女樱,阿慈谷日富美"]);
  expect(app.texts("id:tel-history-term")).toEqual(["none"]);

  await app.press("id:search_history_pill_阿什莉_remove");
  expect(app.texts("id:tel-history")[0]).not.toContain("阿什莉");
  expect(app.texts("id:tel-history-term")).toEqual(["none"]);

  // Pressing the term body itself fires onSearchTerm and reveals "置顶当前词" / "已置顶" mini dock pill
  await app.press("id:search_history_pill_蔚蓝档案_tap");
  expect(app.texts("id:tel-history-term")).toEqual(["蔚蓝档案"]);
  expect(app.texts("id:search_history_pin_current_btn")).toEqual(["置顶当前词"]);

  await app.press("id:search_history_pin_current_btn");
  expect(app.texts("id:search_history_pin_current_btn")).toEqual(["已置顶"]);

  // Visibility & clear dock pills
  await app.press("id:search_history_visibility_btn");
  expect(app.texts("id:tel-visibility")).toEqual(["1"]);

  await app.press("id:search_history_clear_btn");
  expect(app.shows("太阳龙树")).toBe(false);
  expect(app.shows("阿慈谷日富美（蔚蓝档案）")).toBe(true);

  // Empty history state
  await app.keyboard.press("e");
  expect(app.shows("暂无历史记录，搜索过的标签或关键词会自动按当前站点保存在这里。")).toBe(true);
});

test("reused generated PtiloSearchArtistScopeBar removes single artist and clears when >=2", async () => {
  const app = await open("./App.tsx", desktop);
  expect(app.shows("サインこす")).toBe(true);
  expect(app.shows("ゲンツキ")).toBe(true);
  expect(app.shows("清空画师")).toBe(true);

  await app.press("id:artist-101");
  expect(app.shows("サインこす")).toBe(false);
  expect(app.shows("ゲンツキ")).toBe(true);
  // With only 1 filter left, "清空画师" hides
  expect(app.shows("清空画师")).toBe(false);

  await app.press("id:artist-202");
  expect(app.shows("ゲンツキ")).toBe(false);
});

test("PtiloSearchBar wires draft, clear, smart suggestions, loading guard, chip cap, autocomplete, and type switcher", async () => {
  const app = await open("./App.tsx", desktop);

  // Type pure digits -> fires onDraftChanged & onQueryChange AND renders 4 smart suggestion capsules
  await app.type("id:ptilo_search_input", "123456");
  expect(app.texts("id:tel-draft")).toEqual(["123456"]);
  expect(app.texts("id:tel-query-change")).toEqual(["123456"]);
  expect(app.shows("插画 #123456")).toBe(true);
  expect(app.shows("画师 #123456")).toBe(true);
  expect(app.shows("小说 #123456")).toBe(true);

  // Press smart suggestion capsule -> fires onSelectSmartSuggestion
  await app.press("id:ptilo_smart_suggestion_artist_123456");
  expect(app.texts("id:tel-smart")).toEqual(["artist:123456"]);

  // Clear button invokes onClear
  await app.press("id:ptilo_search_clear_btn");
  expect(app.texts("id:tel-clear")).toEqual(["1"]);
  expect(app.value("id:ptilo_search_input")).toBe("");
  expect(app.shows("插画 #123456")).toBe(false);

  // Typing then clearing input via app.clear invokes onClear (not onDraftChanged(""))
  await app.type("id:ptilo_search_input", "blue");
  expect(app.texts("id:tel-draft")).toEqual(["blue"]);
  await app.clear("id:ptilo_search_input");
  expect(app.texts("id:tel-clear")).toEqual(["2"]);
  expect(app.texts("id:tel-draft")).toEqual(["blue"]);

  // Submit works when not loading, disabled when loading
  await app.press("id:ptilo_search_submit_btn");
  expect(app.texts("id:tel-submit")).toEqual(["1"]);
  await app.keyboard.press("l");
  await expect(app.press("id:ptilo_search_submit_btn")).rejects.toMatchObject({
    code: "ERR_NSH_TEST_DISABLED",
  });
  expect(app.texts("id:tel-submit")).toEqual(["1"]);
  await app.keyboard.press("l");

  // Type switcher menu & iconOnlyWhenDefault in compact mode
  expect(app.texts("id:ptilo_search_type_switcher_label")).toEqual(["智能"]);
  await app.keyboard.press("c");
  // Compact mode hides label for smart/keyword
  expect(app.texts("id:ptilo_search_type_switcher_label")).toEqual([]);
  await app.press("id:ptilo_search_type_switcher");
  await app.press("id:ptilo_search_type_option_illustId");
  expect(app.texts("id:tel-type-alias")).toEqual(["illustId"]);
  // Non-default type (illustId) STILL shows label even in compact mode
  expect(app.texts("id:ptilo_search_type_switcher_label")).toEqual(["插画ID"]);
  // And illustId hides tag chips ("星空"), while keeping "存为预设"
  expect(app.shows("星空")).toBe(false);
  expect(app.shows("存为预设")).toBe(true);

  // Switch to urlJump -> submit button copy changes to "前往"
  await app.press("id:ptilo_search_type_switcher");
  await app.press("id:ptilo_search_type_option_urlJump");
  expect(app.texts("id:ptilo_search_submit_btn")).toEqual(["前往"]);

  // Switch back to smart & non-compact -> autocomplete dropdown opens on focus + draft
  await app.press("id:ptilo_search_type_switcher");
  await app.press("id:ptilo_search_type_option_smart");
  await app.keyboard.press("c");
  await app.press("id:toggle-autocomplete-btn");
  await app.type("id:ptilo_search_input", "blue");
  expect(app.shows("搜索 “blue”")).toBe(true);
  expect(app.shows("blue_archive")).toBe(true);
  await app.press("id:ptilo_autocomplete_append_blue_eyes");
  expect(app.texts("id:tel-ac-append")).toEqual(["blue_eyes"]);
  // Append keeps dropdown open; select closes dropdown after firing callback
  await app.press("id:ptilo_autocomplete_item_blue_archive");
  expect(app.texts("id:tel-ac-select")).toEqual(["blue_archive"]);
  expect(app.texts("id:ptilo_search_autocomplete_dropdown")).toEqual([]);
});

test("source scope strip dropdown, external/MD5/media guards, scope tools callbacks, warnings banner, and mode tabs", async () => {
  const app = await open("./App.tsx", desktop);

  // Default Pixiv -> no MD5 dedupe chip
  expect(app.texts("id:ptilo_active_source_label")).toEqual(["Pixiv"]);
  expect(app.shows("MD5 去重")).toBe(false);

  // Open source dropdown -> select all_prisma -> MD5 dedupe appears
  await app.press("id:ptilo_source_selector_dropdown");
  await app.press("id:ptilo_src_all_prisma");
  expect(app.texts("id:tel-source")).toEqual(["all_prisma"]);
  expect(app.texts("id:ptilo_active_source_label")).toEqual(["跨源统一"]);
  expect(app.shows("MD5 去重")).toBe(true);
  await app.press("id:ptilo_search_md5_dedupe_chip");
  expect(app.texts("id:tel-md5")).toEqual(["false"]);

  // Select Danbooru (Booru source) -> reveals Booru 胶囊/语法 toggle on search bar
  await app.press("id:ptilo_source_selector_dropdown");
  await app.press("id:ptilo_src_danbooru");
  expect(app.texts("id:ptilo_active_source_label")).toEqual(["Danbooru"]);
  expect(app.shows("MD5 去重")).toBe(false);
  expect(app.texts("id:ptilo_booru_input_mode_toggle")).toEqual(["胶囊"]);
  await app.press("id:ptilo_booru_input_mode_toggle");
  expect(app.texts("id:ptilo_booru_input_mode_toggle")).toEqual(["语法"]);

  // hasExternal === false hides external sources in menu & hides MD5 dedupe even on all_prisma
  await app.press("id:ptilo_source_selector_dropdown");
  await app.press("id:ptilo_src_all_prisma");
  expect(app.shows("MD5 去重")).toBe(true);
  await app.keyboard.press("x");
  expect(app.shows("MD5 去重")).toBe(false);
  await app.press("id:ptilo_source_selector_dropdown");
  expect(app.shows("跨源统一（全部启用）")).toBe(false);
  await app.press("id:ptilo_src_pixiv");

  // Media lens selection & showMediaFilter toggle
  await app.press("id:ptilo_search_media_illust");
  expect(app.texts("id:tel-lens")).toEqual(["illust"]);
  await app.keyboard.press("f");
  expect(app.shows("插画")).toBe(false);
  await app.keyboard.press("f");
  expect(app.shows("插画")).toBe(true);

  // Scope tools sheet wires all 4 reviewCallbacks
  await app.press("id:ptilo_source_scope_expand_btn");
  await app.press("id:ptilo_scope_tool_local_pools");
  expect(app.texts("id:tel-scope-tool")).toEqual(["local_pools"]);

  await app.press("id:ptilo_source_scope_expand_btn");
  await app.press("id:ptilo_scope_tool_visibility");
  expect(app.texts("id:tel-scope-tool")).toEqual(["visibility"]);

  await app.press("id:ptilo_source_scope_expand_btn");
  await app.press("id:ptilo_scope_tool_tag_workspace");
  expect(app.texts("id:tel-scope-tool")).toEqual(["tag_workspace"]);

  await app.press("id:ptilo_source_scope_expand_btn");
  await app.press("id:ptilo_scope_tool_subscriptions");
  expect(app.texts("id:tel-scope-tool")).toEqual(["subscriptions"]);

  // Warnings banner: hidden when empty, caps at 3 when 4 provided
  expect(app.texts("id:ptilo_search_warnings_banner")).toEqual([]);
  await app.keyboard.press("w");
  expect(app.shows("Danbooru 不支持按收藏数排序，已回退为默认排序")).toBe(true);
  expect(app.shows("Gelbooru 单次查询最多支持 6 个标签")).toBe(true);
  expect(app.shows("第四条警告应被截断隐藏")).toBe(false);

  // Search mode tabs
  await app.press("id:ptilo_search_mode_tab_2");
  expect(app.texts("id:tel-mode")).toEqual(["2"]);
  expect(Boolean(app.accessibility("id:ptilo_search_mode_tab_2")?.selected)).toBe(true);
});

test("dark and light theme toggle updates colors reactively and fits 390px mobile viewport", async () => {
  const app = await open("./App.tsx", desktop);
  const darkColor = app.spanStyle("text:搜索历史与置顶").color;
  await app.keyboard.press("t");
  const lightColor = app.spanStyle("text:搜索历史与置顶").color;
  expect(lightColor).not.toBe(darkColor);

  const mobile = await open("./App.tsx", { platform: "macos", width: 390, height: 844 });
  const bar = mobile.layout("id:ptilo_search_bar_face");
  const histCard = mobile.layout("id:search_widget_search_history_pinned");
  expect(bar).not.toBeNull();
  expect(histCard).not.toBeNull();
  expect(bar!.x + bar!.width).toBeLessThanOrEqual(390);
  expect(histCard!.x + histCard!.width).toBeLessThanOrEqual(390);
});
