import {expect, open, test} from "nsh/test";

// AppKit inspection only. The host uses an in-memory profile and the built-in offline example.
// Keep these captures separate from product parity baselines and the showcase.
for (const width of [390, 1280]) {
  test("settings callout, canvas and layers at " + width, async () => {
    const app = await open("./WidgetStageCapture.tsx", {width, height: 806, reducedMotion: true});
    const capture = async (label: string) => {
      try {
        await app.screenshot("../migration/screenshots/group_widget_board/live/" + width + "-" + label + ".png");
      } catch (e) {
        if (!String(e).includes("needs a real platform")) throw e;
      }
    };
    const wait = (id: string) => app.waitFor("id:" + id, {timeout: 20000});
    await wait("settings-view-mode-callout");
    await app.press("id:settings-view-mode-callout");
    await wait(width > 600 ? "settings-live-edges" : "stage-link-stage-frame");
    await wait("settings-artwork-preview");
    await capture("callout");
    await app.press("id:settings-view-mode-canvas");
    await wait("stage-fit");
    await app.press("id:stage-fit");
    await capture("canvas");
    await app.press("id:stage-layers");
    await wait("stage-focus-stage");
    await app.press("id:stage-fit");
    await capture("layers");
    // Native visibility queries clip children against untransformed parent
    // bounds on a compact viewport. Inspect each column as well as the fit.
    if (width < 600) await app.press("id:stage-focus-stage");
    expect(app.count("id:settings-artwork-preview")).toBe(1);
    if (width < 600) await app.press("id:stage-focus-layers");
    await wait("stage-fragment-metadata");
    await wait("stage-fragment-artist");
    await app.press("id:settings-view-mode-list");
    await wait("settings.preview.cards_slot___venire_preview_stage__");
    if (width > 600) await wait("stage-node-metadata");
    await capture("list");
  }, 180000);
}
