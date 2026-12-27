import { expect, open, test } from "nsh/test";

const desktop = { platform: "macos", width: 960, height: 1400 } as const;

test("PtiloFollowingQuickFilterStripAdapter covers group/artist re-tap clear, restrict tabs, quick toggles, and none mode", async () => {
  const app = await open("./LibraryApp.tsx", desktop);

  // Select artist -> sets artistId; re-tap clears to null
  expect(app.texts("id:following_quick_artist_count_artist:101")).toEqual(["3"]);
  await app.press("id:following_quick_artist_artist:101");
  expect(app.texts("id:lib-telemetry")).toEqual(["artistFilter:artist:101"]);
  await app.press("id:following_quick_artist_artist:101");
  expect(app.texts("id:lib-telemetry")).toEqual(["artistFilter:null"]);

  // Group by artist & customize
  await app.press("id:following_quick_group_by_artist_chip");
  expect(app.texts("id:lib-telemetry")).toEqual(["groupBy:true"]);
  await app.press("id:following_quick_bar_customize_btn");
  expect(app.texts("id:lib-telemetry")).toEqual(["quick:customize"]);

  // Restrict tabs mode
  await app.press("id:lib-mode-restrict");
  await app.press("id:following_quick_restrict_private");
  expect(app.texts("id:lib-telemetry")).toEqual(["restrict:private"]);

  // Quick toggles mode
  await app.press("id:lib-mode-toggles");
  await app.press("id:following_quick_hide_bookmarked_chip");
  expect(app.texts("id:lib-telemetry")).toEqual(["hideBm:true"]);
  await app.press("id:following_quick_hide_ai_chip");
  expect(app.texts("id:lib-telemetry")).toEqual(["hideAi:true"]);

  // None mode hides strip completely
  await app.press("id:lib-mode-none");
  expect(app.texts("id:quick-strip-host")).toEqual([]);
});

test("PtiloWatchLaterTriageListAdapter handles bulk/row actions, sort/view switches, and filtered vs true empty states", async () => {
  const app = await open("./LibraryApp.tsx", desktop);

  expect(app.texts("id:watch_later_pending_badge")).toEqual(["1 待处理"]);
  await app.press("id:watch_later_open_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:detail:w-901"]);
  await app.press("id:watch_later_artist_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:artist:artist:101:白夜画师"]);
  await app.press("id:watch_later_bm_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:bm:w-901"]);
  await app.press("id:watch_later_keep_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:keep:w-901"]);
  await app.press("id:watch_later_dl_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:dl:w-901"]);
  await app.press("id:watch_later_done_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:done:w-901"]);

  // Bulk actions & sort/view
  await app.press("id:watch_later_keep_all_btn");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:keepAll:1"]);
  await app.press("id:watch_later_sort_bookmarks");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:sort:bookmarks"]);
  await app.press("id:watch_later_view_1");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:view:1"]);

  // True empty state
  await app.press("id:lib-toggle-empty");
  expect(app.shows("收件箱已清空")).toBe(true);

  // Filtered empty state with clear-search CTA
  await app.press("id:lib-toggle-search");
  expect(app.shows("收件中无匹配作品")).toBe(true);
  await app.press("id:watch_later_clear_search_btn");
  expect(app.texts("id:lib-telemetry")).toEqual(["wl:clearSearch"]);
});

test("PtiloLibraryKeepHeaderAdapter and PtiloLibraryHistoryListAdapter cover callbacks, sort/lock switches, and empty states", async () => {
  const app = await open("./LibraryApp.tsx", desktop);

  expect(app.texts("id:library_keep_count_badge")).toEqual(["11"]);
  await app.press("id:library_keep_filter_btn");
  expect(app.texts("id:lib-telemetry")).toEqual(["keep:filter"]);
  await app.press("id:library_keep_sort_oldest");
  expect(app.texts("id:lib-telemetry")).toEqual(["keep:sort:oldest"]);

  // History actions
  await app.press("id:library_history_site_lock_btn");
  expect(app.texts("id:lib-telemetry")).toEqual(["hist:lock:true"]);
  await app.press("id:library_history_refresh_btn");
  expect(app.texts("id:lib-telemetry")).toEqual(["hist:refresh"]);
  await app.press("id:library_history_clear_btn");
  expect(app.texts("id:lib-telemetry")).toEqual(["hist:clear"]);
  await app.press("id:library_history_open_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["hist:detail:w-901"]);
  await app.press("id:library_history_artist_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["hist:artist:artist:101:白夜画师"]);
  await app.press("id:library_history_wl_w-901");
  expect(app.texts("id:lib-telemetry")).toEqual(["hist:wl:w-901"]);

  // Empty states for keep & history
  await app.press("id:lib-toggle-empty");
  expect(app.shows("暂无本地留存作品，可在任意作品详情点击「留存」加入。")).toBe(true);
  expect(app.shows("暂无浏览历史")).toBe(true);
});
