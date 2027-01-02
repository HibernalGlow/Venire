import { expect, open, test } from "nsh/test";
import { inspectorGeometry } from "../packages/venire-ui/src/components/detail/PtiloDetailSpatialLayout";

test("portrait uses the side panel, a landscape series stacks above two columns", () => {
  expect(inspectorGeometry(1250, 800, "600×1300", 1).leftWingPanelRect.width).toBeGreaterThan(0);
  expect(inspectorGeometry(1100, 800, "3000×1379", 3).isSideFirstLayout).toBe(false);
  expect(inspectorGeometry(390, 844, "600×1300", 1).isSideFirstLayout).toBe(false);
});

test("live narrow inspector selects pages with thumbnails and overview, zooms, closes", async () => {
  const app = await open("./ImageInspectorShowcase.tsx", {platform:"macos", width:390, height:806});
  await app.screenshot("/tmp/venire-inspector-narrow.png");
  expect(app.texts()).toContain("红之森");
  await app.press("venire_side_detail_thumb_1");
  expect(app.texts()).toContain("2/3");
  await app.press("venire_side_detail_strip_indicator");
  await app.press("detail-grid-2");
  expect(app.texts()).toContain("3/3");
  await app.press("detail-tag-chip-原创");
  expect(app.count("detail-tags-selection-bar")).toBe(1);
  await app.press("detail-tags-clear-btn");
  expect(app.count("detail-tags-selection-bar")).toBe(0);
  expect(app.count("id:detail-image-tools")).toBe(0);
  expect(app.count("id:detail-zoom-controls")).toBe(0);
  await app.longPress("id:ptilo_detail_image_2");
  await app.press("detail-zoom-in-btn");
  expect(app.texts()).toContain("125%");
  await app.press("detail-rotate-btn");
  await app.press("id:detail-close-image-tools");
  expect(app.count("id:detail-zoom-controls")).toBe(0);
  await app.press("detail-back");
  expect(app.texts()).toContain("closed");
});

test("Each selected photo fills its mask at its original ratio, including the last portrait", async () => {
  const app = await open("./ImageInspectorShowcase.tsx", {platform:"macos", width:445, height:806});
  for (const [i, ratio] of [360 / 440, 240 / 160, 120 / 160].entries()) {
    await app.waitFor(`id:venire_side_detail_thumb_${i}`);
    if (i) await app.press(`id:venire_side_detail_thumb_${i}`);
    await app.waitUntil(() => {
      const mask = app.layout(`id:ptilo_detail_media_pager-page-${i}`);
      const canvas = app.layout(`id:ptilo_detail_image_${i}`);
      return !!mask && !!canvas && mask.height > 0 && Math.abs(mask.width - canvas.width) < 1 &&
        Math.abs(mask.width - mask.height * ratio) < 1.5;
    });
    const frame = app.layout("id:detail-media-frame")!;
    const stage = app.layout("id:detail-spatial-media")!;
    expect(Math.abs(stage.width - frame.width)).toBeLessThan(1);
  }
});

test("wide inspector uses overlay tabs and independent module columns", async () => {
  const app = await open("./ImageInspectorShowcase.tsx", {platform:"macos", width:1100, height:800});
  await app.screenshot("/tmp/venire-inspector-wide.png");
  expect(app.count("detail-column-first")).toBe(1);
  expect(app.count("detail-column-last")).toBe(1);
  await app.press("detail_tab_2");
  await app.press("detail-customize-toggle");
  await app.screenshot("/tmp/venire-inspector-custom.png");
  expect(app.count("detail-inspector-content")).toBe(1);
});

test("phone customization opens over the current page and closes independently", async () => {
  const app = await open("./ImageInspectorShowcase.tsx", {platform:"ios", width:390, height:806});
  await app.press("id:venire_side_detail_thumb_1");
  await app.waitFor("id:ptilo_detail_image_1");
  const before = app.layout("id:detail-spatial-media");
  expect(app.count("id:detail-customizer-panel")).toBe(0);
  await app.press("id:detail-customize-toggle");
  await app.waitFor("id:detail-customizer-close-btn");
  await app.screenshot("/tmp/venire-inspector-phone-settings.png");
  expect(app.count("id:detail-customizer-panel")).toBe(1);
  await app.press("id:detail-customizer-close-btn");
  await app.waitUntil(() => app.count("id:detail-customizer-panel") === 0);
  expect(app.layout("id:detail-spatial-media")).toEqual(before);
  expect(app.texts()).toContain("2/3");
});

test("desktop customization overlays a narrow dock and module order uses its own sheet", async () => {
  const app = await open("./ImageInspectorShowcase.tsx", {platform:"macos", width:1280, height:800});
  await app.screenshot("/tmp/venire-inspector-dock.png");
  expect(app.layout("desktop_detail_sidebar_dockedRight")?.width).toBe(470);
  await app.press("id:venire_side_detail_thumb_1");
  await app.waitFor("id:ptilo_detail_image_1");
  const before = app.layout("id:detail-spatial-media");
  await app.press("id:detail-quick-strip-overflow");
  await app.press("id:detail-more-customize-btn");
  await app.waitFor("id:detail-customizer-panel");
  expect(app.count("id:detail-customizer-close-btn")).toBe(0);
  await app.screenshot("/tmp/venire-inspector-dock-settings.png");
  await app.back();
  await app.waitUntil(() => app.count("id:detail-customizer-panel") === 0);
  expect(app.layout("id:detail-spatial-media")).toEqual(before);
  expect(app.texts()).toContain("2/3");
  for (const action of ["detail-module-label-identity", "detail-module-order-reset"]) {
    await app.press("id:detail-quick-strip-overflow");
    await app.press("id:detail-more-module-order-btn");
    await app.waitFor("id:ptilo-detail-module-order-list");
    await app.press("id:" + action);
    await app.back();
    await app.waitUntil(() => app.count("id:ptilo-detail-module-order-list") === 0);
    expect(app.count("id:detail-action-keep-btn")).toBe(action.endsWith("reset") ? 1 : 0);
  }
  await app.press("id:detail-quick-strip-layout-btn");
  await app.press("id:detail-position-floatingCenter");
  await app.waitFor("id:desktop_detail_sidebar_floatingCenter");
  await app.press("id:detail-quick-strip-overflow");
  await app.press("id:detail-more-close-btn");
  expect(app.texts()).toContain("closed");
});

test("a related work opens a new tab and both tabs retain their artwork", async () => {
  const app = await open("./ImageInspectorShowcase.tsx", {platform:"macos", width:1280, height:800});
  await app.scroll("detail-column-all", 600);
  await app.press("id:detail-shelf-item-illust:44");
  await app.waitFor("id:detail-sidebar-tab-illust:42");
  expect(app.count("id:detail-sidebar-tab-illust:42")).toBe(1);
  expect(app.count("id:detail-sidebar-tab-illust:44")).toBe(1);
  await app.press("id:detail-sidebar-tab-illust:42");
  expect(app.count("venire_side_detail_thumb_1")).toBe(1);
  await app.press("id:detail-sidebar-tab-close-illust:42");
  expect(app.count("venire_side_detail_thumb_1")).toBe(0);
  expect(app.texts()).toContain("朝霞");
});

test("production inspector separates canvas paging, fold, detail expansion and artist drawer", async () => {
  const app = await open("./ImageInspectorShowcase.tsx", { platform: "macos", width: 390, height: 806 });
  await app.waitFor("id:ptilo_detail_image_0");
  await app.wheel("id:ptilo_detail_image_0", { y: 120 });
  await app.waitUntil(() => app.texts().includes("2/3"));
  expect(app.count("id:detail-restore-image")).toBe(0);
  await app.drag("id:detail-spatial-media", { y: 140 });
  await app.waitFor("id:detail-restore-image");
  expect(app.texts()).toContain("展开主图");
  await app.press("展开主图");
  await app.drag("id:detail-gesture-strip", { y: -140 });
  await app.waitFor("id:detail-restore-image");
  await app.drag("id:detail-gesture-strip", { y: 140 });
  await app.waitUntil(() => app.count("id:detail-restore-image") === 0);
  await app.drag("id:detail-gesture-strip", { x: 160 });
  await app.waitFor("id:detail-artist-drawer-close");
  await app.press("id:detail-artist-drawer-close");
  await app.waitUntil(() => app.count("id:detail-artist-drawer") === 0);
  expect(app.texts()).toContain("2/3");
});
