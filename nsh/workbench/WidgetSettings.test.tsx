import { inspectBoardFile, translateStageExample } from "./src/settingsStageActions";
import { expect, open, test } from "nsh/test";
import { discoverWidgetSources, projectDiscoverFeed } from "./src/discoverWidgetSources";
import { PTILO_SETTINGS_SECTIONS } from "./pages/ptilo_settings_page_shared";

test("the shell can remount settings without resetting the selected pane, layers or scale", async () => {
  const app = await open("./WidgetSettingsHomeHarness.tsx", { width: 1280, height: 1100 });
  const wait = (id: string) => app.waitFor("id:" + id, { timeout: 20000 });
  await wait("settings-nav-cards");
  await app.press("id:settings-nav-cards");
  await app.press("id:settings-view-mode-canvas");
  await wait("settings-stage-canvas-cards");
  await app.press("id:stage-layers");
  await wait("stage-fragment-metadata");
  await app.press("id:stage-zoom-out");
  const scale = app.texts("id:stage-scale");
  await app.press("id:test-switch-page");
  await wait("edit-top-discover");
  expect(app.count("id:ptilo-settings-page")).toBe(0);
  await app.press("id:test-switch-page");
  await wait("settings-stage-canvas-cards");
  await wait("stage-fragment-metadata");
  expect(app.texts("id:stage-scale")).toEqual(scale);
  expect(app.count("id:settings-stage-canvas-appearance")).toBe(0);
}, 120000);

test("native pinned fields and live card share count format, independent author fields and badges", async () => {
  const app = await open("./WidgetSettingsHomeHarness.tsx", {width: 1280, height: 1400});
  const preview = () => app.texts("id:settings-artwork-preview").join(" ");
  const toggle = async (field: string) => {
    const key = "id:card-field-" + field;
    await app.waitFor(key, {timeout: 20000});
    await app.press(key);
  };
  await app.press("id:settings-nav-cards");
  await app.press("id:settings-view-mode-callout");
  await app.waitUntil(() => preview().includes("4.1k"), {timeout: 20000});
  expect(preview()).toContain("#1");
  expect(preview()).toContain("✓");
  await toggle("cardShowBadges");
  await app.waitUntil(() => !preview().includes("#1"), {timeout: 20000});
  await toggle("followTint");
  expect(preview()).toContain("✓");
  await toggle("followCheck");
  await app.waitUntil(() => !preview().includes("✓"), {timeout: 20000});
  await toggle("cardShowAuthor");
  await app.waitUntil(() => !preview().includes("Illustrator"), {timeout: 20000});
  await app.press("id:test-switch-page");
  await toggle("cardCompactBookmarkCount");
  await app.press("id:test-switch-page");
  await app.waitUntil(() => preview().includes("4100"), {timeout: 20000});
  expect(preview().includes("4.1k")).toBe(false);
}, 120000);

test("customizing a settings preview leaves its Bento destinations intact", async () => {
  const app = await open("./WidgetSettingsHomeHarness.tsx", { width: 1280, height: 1200 });
  const wait = (id: string) => app.waitFor("id:" + id, { timeout: 20000 });
  await wait("settings-live-edges");
  await app.press("id:settings-header-customize-layout");
  await wait("settings.preview.cards_slot___venire_preview_stage__");
  await wait("widget-board-toggle-edit");
  expect(app.count("id:settings-live-edges")).toBe(0);
  await app.press("id:widget-board-toggle-edit");
  await wait("settings-live-edges");
  for (const {id} of PTILO_SETTINGS_SECTIONS) expect(app.count("id:settings-nav-" + id)).toBe(1);
}, 90000);

test("production settings preserves manual camera across mode and section changes", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", { width: 1280, height: 960 });
  await app.press("id:settings-view-mode-callout");
  await app.waitFor("id:settings-artwork-preview", {timeout: 20000});
  await app.waitFor("id:settings-live-edges", {timeout: 20000});
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:stage-fit", {timeout: 20000});
  await app.press("id:stage-layers");
  await app.waitFor("id:stage-node-layer-metadata", {timeout: 20000});
  await app.waitFor("id:stage-fragment-metadata", {timeout: 20000});
  await app.waitFor("id:stage-fragment-artist", {timeout: 20000});
  expect(app.count("id:settings-artwork-preview")).toBe(1);
  await app.press("id:stage-zoom-out");
  const zoom = app.texts("id:stage-scale");
  await app.press("id:settings-nav-theme");
  await app.waitFor("id:settings-stage-canvas-theme", {timeout: 20000});
  expect(app.count("id:stage-node-layer-metadata")).toBe(0);
  await app.press("id:settings-nav-cards");
  await app.waitFor("id:stage-node-layer-metadata", {timeout: 20000});
  expect(app.texts("id:stage-scale")).toEqual(zoom);
  await app.press("id:settings-view-mode-list");
  await app.waitFor("id:settings-stage-list-cards", {timeout: 20000});
  await app.waitFor("id:settings.preview.cards_slot___venire_preview_stage__", {timeout: 20000});
  await app.waitFor("id:stage-node-metadata", {timeout: 20000});
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:stage-fit", {timeout: 20000});
  expect(app.texts("id:stage-scale")).toEqual(zoom);
}, 180000);

test("production settings gives diagnostics its own pane and keeps live previews separate", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", { width: 1400, height: 6400 });
  await app.press("id:settings-view-mode-callout");
  await app.waitFor("id:settings-stage-callout-cards", {timeout: 20000});
  for (const {id} of PTILO_SETTINGS_SECTIONS) {
    await app.press("id:settings-nav-" + id);
    if (id === "diagnostics") {
      await app.waitFor("id:venire_diagnostics_center_view", {timeout: 20000});
      expect(app.count("id:settings-live-edges")).toBe(0);
      expect(app.count("id:settings-view-mode-canvas")).toBe(0);
      continue;
    }
    expect(app.count("id:venire_diagnostics_center_view")).toBe(0);
    if (id === "about" || id === "fushiMedia") {
      await app.waitFor("id:settings-content-" + id, {timeout: 20000});
      expect(app.count("id:settings-view-mode-canvas")).toBe(0);
      expect(app.count("id:settings-live-edges")).toBe(0);
      continue;
    }
    await app.waitFor("id:settings-stage-callout-" + id, {timeout: 20000});
    expect(app.count("id:settings-live-edges")).toBe(1);
    if (id === "permissions") {
      await app.press("id:check-profile");
      await app.press("id:check-notifications");
      await app.waitUntil(() => app.texts("id:stage-node-stage").join("").includes("· 0"), {timeout: 20000});
    }
  }
}, 180000);

test("discover preserves ranking order and requests independent sources", async () => {
  const calls: string[] = [];
  const api = discoverWidgetSources(async <T,>(method: string, params?: Record<string, unknown>) => {
    calls.push(method + "." + (params?.mode ?? params?.category ?? params?.sort));
    if (method === "spotlight.articles") return { items: [{ id: 1, thumbnailUrl: "cover", subcategoryLabel: "Editorial" }] } as T;
    if (method === "shaft_discover.artists") return { items: [{ user: { id: 5 }, previews: [], totalBookmarks: 42 }] } as T;
    return { items: [{id: 21, totalBookmarks: 2}, {id: 14, totalBookmarks: 7}] } as T;
  }, async url => "local:" + url);
  for (const period of ["day", "month", "week", "original", "rookie"] as const) {
    expect((await api.ranking(period)).map(a => a.illustId)).toEqual([21, 14]);
  }
  expect((await api.articles())[0].thumbnail).toBe("local:cover");
  expect((await api.artists("artistAvg"))[0].metricLabel).toBe("42");
  expect(calls).toEqual(["ranking.feed.day", "ranking.feed.month", "ranking.feed.week", "ranking.feed.week_original",
    "ranking.feed.week_rookie", "spotlight.articles.all", "shaft_discover.artists.avg"]);
});

// M3 Switch claims the pointer on grant. A 1 dp motion releases as a tap.
test("live switches change the rendered card and long press shows tag details", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", {width: 1280, height: 960});
  await app.press("id:settings-view-mode-callout");
  const title = () => app.texts("id:settings-artwork-preview").some(t => t.includes("Blueberries"));
  await app.waitUntil(title, {timeout: 20000});
  await app.drag("id:preview-show-title", {x: 1, y: 0});
  await app.waitUntil(() => !title(), {timeout: 20000});
  await app.drag("id:preview-show-title", {x: 1, y: 0});
  await app.waitUntil(title, {timeout: 20000});
  await app.longPress("id:widget-tag-mode");
  await app.waitFor("id:widget-tag-limit", {timeout: 20000});
  await app.press("id:settings-nav-theme");
  await app.waitFor("id:settings-stage-callout-theme", {timeout: 20000});
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:settings-stage-canvas-theme", {timeout: 20000});
  expect(app.count("id:settings-artwork-preview")).toBe(0);
}, 180000);

test("compact settings can move from paired targets to canvas and back", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", {width: 390, height: 844});
  await app.press("id:settings-view-mode-callout");
  await app.waitFor("id:stage-link-stage-metadata", {timeout: 20000});
  expect(app.count("id:settings-live-edges")).toBe(0);
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:stage-fit", {timeout: 20000});
  expect(app.count("id:settings-live-edges")).toBe(1);
  await app.press("id:settings-view-mode-callout");
  await app.waitFor("id:stage-link-stage-frame", {timeout: 20000});
}, 180000);

test("Shaft work channels, series, years and translated tag keys keep Rust order", async () => {
  const calls: unknown[] = [];
  const api = discoverWidgetSources(async <T,>(method: string, params?: Record<string, unknown>) => {
    calls.push([method, params?.channel, params?.tag ?? params?.year]);
    if (method.endsWith(".years")) return {items: [{year: "2021"}]} as T;
    if (method.endsWith(".tags")) return {items: [{tag: "原文", displayName: "display"}]} as T;
    if (method.endsWith(".series")) return {items: [{rank: 3, coverUrl: "image", seriesId: 8}]} as T;
    return {items: [{id: 62}, {id: 12}]} as T;
  }, async url => "cache:" + url);
  expect((await api.series())[0].coverUrl).toBe("cache:image");
  const tags = await api.facets("tag"), years = await api.facets("era");
  expect(tags[0].label).toBe("display");
  expect(await api.works("tag")).toEqual([]);
  await api.works("tag", tags[0].value);
  await api.works("era", years[0].value);
  for (const kind of ["wallpaper", "ai", "ugoira", "mostBookmarked"] as const) {
    expect((await api.works(kind)).map(i => i.illustId)).toEqual([62, 12]);
  }
  expect(calls.slice(3)).toEqual([
    ["shaft_discover.works", "tag_rank", "原文"], ["shaft_discover.works", "year_rank", "2021"],
    ...["wallpaper_rank", "ai_rank", "ugoira_rank", "bookmark_rank"].map(op => ["shaft_discover.works", op, undefined]),
  ]);
});

test("card layers track visibility and keep spotlight and wheel controls editable", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", {width: 1280, height: 1600});
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:stage-fit", {timeout: 20000});
  await app.press("id:stage-layers");
  await app.waitFor("id:stage-fragment-metadata", {timeout: 20000});
  await app.drag("id:preview-show-title", {x: 1, y: 0});
  await app.waitUntil(() => app.count("id:stage-fragment-metadata") === 0, {timeout: 20000});
  await app.waitFor("id:stage-fragment-artist", {timeout: 20000});
  await app.drag("id:preview-show-title", {x: 1, y: 0});
  await app.waitFor("id:stage-fragment-metadata", {timeout: 20000});
  await app.press("id:stage-focus-spotlight");
  await app.waitFor("id:spotlight-LEFT", {timeout: 20000});
  await app.press("id:spotlight-LEFT");
  await app.press("id:stage-focus-reactions");
  await app.waitFor("id:wheel-secondRingEnabled", {timeout: 20000});
  await app.press("id:wheel-secondRingEnabled");
  await app.waitFor("id:wheel-count", {timeout: 20000});
  await app.press("id:stage-fit");
  await app.waitFor("id:stage-fragment-artist", {timeout: 20000});
  expect(app.count("id:settings-write-error-banner")).toBe(0);
}, 180000);

test("pin a setting into Discover, use the shared switch, remove it and remount", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", { width: 1280, height: 1500 });
  await app.press("id:settings-view-mode-callout");
  await app.waitFor("id:settings-stage-callout-cards", {timeout: 20000});
  await app.press("id:settings-pin-cards.title");
  await app.waitFor("id:pin-destination-discover", {timeout: 20000});
  await app.press("id:pin-destination-discover");
  await app.waitFor("id:pin-setting:cards.title", {timeout: 20000});
  await app.press("id:pin-setting:cards.title");
  await app.press("id:test-switch-page");
  await app.waitFor("id:setting-switch-cards.title", {timeout: 20000});
  await app.drag("id:setting-switch-cards.title", {x: -28, y: 0});
  await app.press("id:test-switch-page");
  await app.waitFor("id:settings-artwork-preview", {timeout: 20000});
  expect(app.texts("id:settings-artwork-preview").some(s => s.includes("Blueberries"))).toBe(false);
  await app.press("id:test-switch-page");
  await app.waitFor("id:setting-switch-cards.title", {timeout: 20000});
  await app.press("id:edit-top-discover");
  await app.press("id:widget-remove-setting:cards.title");
  await app.waitUntil(() => app.count("id:setting-switch-cards.title") === 0, {timeout: 20000});
  await app.press("id:test-switch-page");
  await app.waitFor("id:settings-artwork-preview", {timeout: 20000});
  await app.press("id:test-switch-page");
  await app.waitFor("id:edit-top-discover", {timeout: 20000});
  await app.press("id:edit-top-discover");
  await app.waitFor("id:pin-picker", {timeout: 20000});
  expect(app.count("id:setting-switch-cards.title")).toBe(0);
}, 180000);


test("snapshot preview validates all layouts without opening them", () => {
  expect(inspectBoardFile({ widgetBoards: {me: {items: [{id: "me_library"}]}, search: {items: []}} })).toBe(2);
  expect(() => inspectBoardFile({ widgetBoards: {bad: { items: "damaged" }} })).toThrow();
});

test("explicit translation preview sends only the sample to the selected model", async () => {
  let request: Record<string, unknown> | undefined;
  const translated = await translateStageExample("Index-Translate-9B", async <T,>(method: string, params?: Record<string, unknown>) => {
    expect(method).toBe("translation.translate");
    request = params;
    return {texts: ["result", "one", "two"]} as T;
  });
  expect(request?.model).toBe("Index-Translate-9B");
  expect(request?.provider).toBe("index_translate");
  expect(translated).toEqual(["result", "one", "two"]);
});

test("reader preview and its layer reflect the same reading direction", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", {width: 1280, height: 2400});
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:stage-fit", {timeout: 20000});
  await app.press("id:settings-nav-reader");
  await app.waitFor("id:settings-stage-canvas-reader", {timeout: 20000});
  await app.press("id:stage-layers");
  await app.waitFor("id:stage-fragment-controls", {timeout: 20000});
  const copy = () => app.texts("id:stage-fragment-controls").join("");
  const original = () => app.texts("id:reader-live-stage").join("");
  await app.waitUntil(() => copy().includes("左页"), {timeout: 20000});
  expect(app.count("id:reader-live-stage")).toBe(1);
  await app.press("id:stage-focus-controls");
  await app.waitFor("id:reader-dir-rtl");
  expect(app.count("id:reader-dir-rtl")).toBe(1);
  await app.press("id:reader-dir-rtl");
  // Focus clips the original out of the viewport. Fit both before comparing.
  await app.press("id:stage-fit");
  await app.waitUntil(() => copy().includes("右页") && original().includes("右页"), {timeout: 20000});
}, 120000);

test("Discover loads the selected feed and projects lenses without passing covers to Rust", async () => {
  const calls: string[] = [];
  const api = discoverWidgetSources(async <T,>(method: string) => {
    calls.push(method);
    return {items: [{id: 8, tags: ["小説"]}, {id: 4}, {id: 4}]} as T;
  }, async url => url);
  const feed = await api.channel("recommend");
  await api.channel("following");
  expect(calls).toEqual(["feed.home", "feed.following"]);
  expect(projectDiscoverFeed(feed, "all").map(i => i.illustId)).toEqual([8, 4]);
  expect(projectDiscoverFeed(feed, "novel")[0]).toBe(feed[0]);
  expect(projectDiscoverFeed(feed, "illust")[0]).toBe(feed[1]);
});
