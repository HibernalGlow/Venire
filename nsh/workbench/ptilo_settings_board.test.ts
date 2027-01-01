import { expect, open, test } from "nsh/test";
import { sidebarOrder } from "./pages/ptilo_settings_navigation";
import { PTILO_SETTINGS_SECTIONS } from "./pages/ptilo_settings_page_shared";

test("stored Flutter sidebar order preserves new destinations and ignores stale IDs", () => {
  const ids = PTILO_SETTINGS_SECTIONS.map(s => s.id);
  expect(sidebarOrder("malformed")).toEqual(ids);
  const custom = sidebarOrder('["diagnostics","retired","diagnostics","reader"]');
  expect(custom.slice(0, 3)).toEqual(["diagnostics", "reader", "cards"]);
  expect(custom.length).toBe(20);
  expect(new Set(custom).size).toBe(ids.length);
});

for (const width of [390, 900, 1280]) {
  test("settings home preserves Flutter mosaic and navigation at " + width, async () => {
    const app = await open("./SettingsBentoCapture.tsx", { width, height: 1600, reducedMotion: true });
    const wait = (id: string) => app.waitFor("id:" + id, {timeout: 10000});
    await wait("settings-nav-cards");
    const tile = (name: string) => app.layout("id:settings-nav-" + name)!;
    expect(tile("cards").height).toBe(254);
    expect(tile("theme").height).toBe(121);
    expect(tile("reader").y - tile("theme").y).toBe(133);
    expect(tile("cards").width > tile("theme").width).toBe(true);
    expect(tile("navigation").height).toBe(136);
    expect(tile("quickReview").height).toBe(132);
    expect(tile("pulseHub").height).toBe(118);
    expect(tile("diagnostics").y).toBe(tile("permissions").y);
    expect(tile("diagnostics").height).toBe(108);
    expect(tile("fushiMedia").height).toBe(86);
    expect(tile("about").height).toBe(78);
    for (const { id } of PTILO_SETTINGS_SECTIONS) expect(app.count("id:settings-nav-" + id)).toBe(1);
    for (const id of ["edit-top-settings.home", "settings-home-diagnostics-toggle", "settings-header-diagnostics-toggle"]) {
      expect(app.count("id:" + id)).toBe(0);
    }
    expect(app.accessibility("id:settings-nav-cards")?.selected).toBe(width >= 640);
    if (width < 640) {
      expect(app.count("id:settings-home-profile")).toBe(0);
      for (const [button, target] of [["settings-home-back", "back"],
        ["ptilo-topbar-action-customize", "customize"], ["settings-home-workspaces", "workspaces"]]) {
        await app.press("id:" + button);
        await wait("fixture-" + target);
        await app.press("id:fixture-" + target);
        await wait("settings-bento-home");
      }
      await app.press("id:settings-nav-diagnostics");
      await wait("diag_back_btn");
      expect(app.count("id:settings-bento-home")).toBe(0);
      await app.press("id:diag_back_btn");
      await wait("settings-bento-home");
      await app.type("id:settings-search-input", "theme");
      await wait("settings-search-results-0");
      await app.press("id:settings-search-results-0");
      await wait("settings-stage-callout-theme");
      await app.press("id:settings-detail-back");
      await wait("settings-search-input-clear");
      await app.press("id:settings-search-input-clear");
      await wait("settings-nav-theme");
      await app.press("id:settings-nav-theme");
      await wait("settings-detail-back");
      await app.press("id:settings-detail-back");
      await wait("settings-nav-theme");
      return;
    }
    await app.press("id:card-radius-inc");
    await app.waitUntil(() => app.texts("id:settings-nav-cards").join(" ").includes("圆角 10dp"), {timeout: 10000});
    expect(app.layout("id:settings-category-pane")?.width).toBe(width < 1080 ? 316 : 372);
    await app.press("id:settings-nav-theme");
    await wait("settings-stage-callout-theme");
    expect(app.accessibility("id:settings-nav-theme")?.selected).toBe(true);
    await app.press("id:settings-bento-collapse");
    await wait("settings-rail-theme");
    expect(app.count("id:venire-sidebar")).toBe(2);
    expect(app.layout("id:settings-category-pane")?.width).toBe(76);
    expect(app.accessibility("id:settings-rail-theme")?.selected).toBe(true);
    expect(app.layout("id:settings-bento-expand")!.y < app.layout("id:settings-rail-cards")!.y).toBe(true);
    await app.press("id:settings-rail-customize");
    await wait("nav-up-theme");
    await app.press("id:nav-up-theme");
    await app.press("id:nav-order-save");
    await app.waitUntil(() => app.count("id:settings-sidebar-order") === 0, {timeout: 10000});
    expect(app.layout("id:settings-rail-theme")!.y < app.layout("id:settings-rail-cards")!.y).toBe(true);
    await app.press("id:settings-rail-diagnostics");
    await wait("venire_diagnostics_center_view");
    expect(app.count("id:settings-stage-callout-theme")).toBe(0);
    expect(app.count("id:diag_back_btn")).toBe(0);
    await app.press("id:settings-bento-expand");
    await wait("settings-nav-diagnostics");
    expect(app.accessibility("id:settings-nav-diagnostics")?.selected).toBe(true);
    await app.press("id:diag-open-network");
    await wait("ptilo_direct_test_pane");
    await app.press("id:diag-direct-run");
    await app.waitUntil(() => app.texts().includes("17 ms"), { timeout: 10000 });
    await app.press("id:diag-direct-back");
    await wait("diag_center_tab_switcher");
    await app.press("id:diag-tab-1");
    await app.waitUntil(() => app.texts().includes("Sample log"), {timeout: 10000});
  }, 90000);
}
