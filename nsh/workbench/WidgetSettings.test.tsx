import { expect, open, test } from "nsh/test";
import { discoverWidgetSources } from "./src/discoverWidgetSources";
import { PTILO_SETTINGS_SECTIONS } from "./pages/ptilo_settings_page_shared";

test("production settings preserves manual camera across mode and section changes", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", { width: 1280, height: 960 });
  await app.press("id:settings-view-mode-callout");
  await app.waitFor("id:settings-artwork-preview");
  await app.waitFor("id:settings-live-edges");
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:stage-fit");
  await app.press("id:stage-layers");
  await app.waitFor("id:stage-node-layer-metadata");
  await app.press("id:stage-zoom-out");
  const zoom = app.texts("id:stage-scale");
  await app.press("id:settings-nav-theme");
  await app.waitFor("id:settings-stage-canvas-theme");
  expect(app.count("id:stage-node-layer-metadata")).toBe(0);
  await app.press("id:settings-nav-cards");
  await app.waitFor("id:stage-node-layer-metadata");
  expect(app.texts("id:stage-scale")).toEqual(zoom);
  await app.press("id:settings-view-mode-list");
  await app.waitFor("id:settings-stage-list-cards");
  await app.waitFor("id:settings.preview.cards_slot___venire_preview_stage__");
  await app.waitFor("id:stage-node-metadata");
  await app.press("id:settings-view-mode-canvas");
  expect(app.texts("id:stage-scale")).toEqual(zoom);
});

test("production settings mounts each section by its own stage key", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", { width: 1400, height: 6400 });
  await app.press("id:settings-view-mode-callout");
  for (const {id} of PTILO_SETTINGS_SECTIONS) {
    await app.press("id:settings-nav-" + id);
    await app.waitFor("id:settings-stage-callout-" + id);
    expect(app.count("id:settings-live-edges")).toBe(1);
  }
});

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

test("live switches change the rendered card and long press shows tag details", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", {width: 1280, height: 960});
  await app.press("id:settings-view-mode-callout");
  const title = () => app.texts("id:settings-artwork-preview").some(t => t.includes("Blueberries"));
  await app.waitUntil(title);
  await app.press("id:preview-show-title");
  await app.waitUntil(() => !title());
  await app.press("id:preview-show-title");
  await app.waitUntil(title);
  await app.longPress("id:widget-tag-mode");
  await app.waitFor("id:widget-tag-limit");
  await app.press("id:settings-nav-theme");
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:settings-stage-canvas-theme");
  expect(app.count("id:settings-artwork-preview")).toBe(0);
});

test("compact settings can move from paired targets to canvas and back", async () => {
  const app = await open("./WidgetSettingsHarness.tsx", {width: 390, height: 844});
  await app.press("id:settings-view-mode-callout");
  await app.waitFor("id:stage-link-stage-metadata");
  expect(app.count("id:settings-live-edges")).toBe(0);
  await app.press("id:settings-view-mode-canvas");
  await app.waitFor("id:stage-fit");
  expect(app.count("id:settings-live-edges")).toBe(1);
  await app.press("id:settings-view-mode-callout");
  await app.waitFor("id:stage-link-stage-frame");
});
