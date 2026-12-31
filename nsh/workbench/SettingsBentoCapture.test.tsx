import { expect, open, test } from "nsh/test";

for (const width of [390, 1280]) {
  test("Flutter settings navigation at " + width, async () => {
    const app = await open("./SettingsBentoCapture.tsx", { width, height: 806, reducedMotion: true });
    const wait = (id: string) => app.waitFor("id:" + id, { timeout: 15000 });
    const capture = async (state: string) => {
      try { await app.screenshot("../migration/screenshots/group_widget_board/live/" + width + "-" + state + ".png"); }
      catch (error) { if (!String(error).includes("needs a real platform")) throw error; }
    };
    await wait("settings-nav-cards");
    if (width > 600) await wait("settings-live-edges");
    await capture("bento");
    if (width > 600) {
      await app.press("id:settings-bento-collapse");
      await wait("settings-rail-cards");
      await capture("rail");
      await app.press("id:settings-rail-theme");
      await wait("settings-stage-callout-theme");
      await app.press("id:settings-rail-customize");
      await wait("nav-order-save");
      await capture("order");
      await app.press("id:nav-up-theme");
      await app.press("id:nav-order-save");
      await wait("settings-rail-theme");
      await app.press("id:settings-bento-expand");
      await wait("settings-nav-cards");
    }
    await app.scroll("id:settings-bento-home", 720);
    await wait("settings-nav-diagnostics");
    await capture("system");
    await app.press("id:settings-nav-diagnostics");
    await wait("diag_center_tab_switcher");
    await capture("diagnostics");
    expect(app.count("id:settings-view-mode-canvas")).toBe(0);
    if (width < 600) {
      await app.press("id:diag_back_btn");
      await wait("settings-bento-home");
    }
  }, 150000);
}
