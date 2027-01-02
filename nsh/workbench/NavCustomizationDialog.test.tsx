import { expect, open, test } from "nsh/test";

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

test("AppNavCustomizationHost replicates Flutter navigation customization dialog & persists settings", async () => {
  const app = await open("./NavCustomizationShowcase.tsx", {
    platform: "macos",
    width: 640,
    height: 820,
  });

  const texts = app.texts();
  expect(texts).toContain("导航定制");
  expect(texts).toContain("图标叠色");
  expect(texts).toContain("桌面侧栏");
  expect(texts).toContain("移动端 Dock");
  expect(texts).toContain("主导航区");
  expect(texts).toContain("底部快捷区");
  expect(texts).toContain("待添加");
  expect(texts).toContain("切换移动端 UI");
  expect(texts).toContain("定制");
  expect(texts).toContain("侧栏系统材质");
  expect(texts).toContain("重置默认");
  expect(texts).toContain("取消");
  expect(texts).toContain("保存");

  await shot(app, "../migration/screenshots/nsh_latest/nav_customization_dialog_dark.png");

  // Toggle layered icons switch
  await app.press("id:nav-layered-icons-switch");

  // Toggle sidebar system material switch and confirm opacity slider appears
  await app.press("id:nav-sidebar-material-switch");
  expect(app.texts()).toContain("背景不透明度");

  // Reorder discover up above recommend
  await app.press("id:nav-up-discover");

  // Add browser from Available pool
  await app.press("id:nav-available-browser");

  // Open layer shape picker for recommend
  await app.press("id:nav-layers-recommend");
  expect(app.texts()).toContain("换形");
  expect(app.texts()).toContain("单形");
  expect(app.texts()).toContain("叠形");
  await app.press("id:layers-double");
  await shot(app, "../migration/screenshots/nsh_latest/nav_layer_picker_dark.png");
  await app.press("id:layers-done");

  // Switch to Mobile Dock tab and back
  await app.press("id:nav-tab-mobile");
  await app.press("id:nav-tab-desktop");

  // Save and verify persistence into FreyaSharedStore
  await app.press("id:nav-order-save");
  const statusText = app.texts().find((t) => t.startsWith("open=")) ?? "";
  expect(statusText).toContain("open=false");
  expect(statusText).toContain("closed=1");
  expect(statusText).toContain("layered=true");
  expect(statusText).toContain("material=true");
  expect(statusText).toContain("order=discover,recommend");
  expect(statusText).toContain("browser");
});

test("desktop group editor moves a newly added page and survives switching dock tabs", async () => {
  const app = await open("./NavCustomizationShowcase.tsx", { platform: "macos", width: 640, height: 820 });
  await app.press("id:nav-available-downloads");
  await app.press("id:nav-groups-toggle");
  await app.press("id:nav-group-new");
  await app.type("id:nav-group-name", "日常");
  await app.press("id:nav-group-apply");
  await app.press("id:nav-member-downloads");
  await app.press("id:nav-member-search");
  await app.press("id:nav-tab-mobile");
  expect(app.texts()).not.toContain("侧栏分组");
  await app.press("id:nav-tab-desktop");
  await app.press("id:nav-order-save");
  const groups = app.texts().find(text => text.includes("downloads=")) ?? "";
  expect(groups).toContain("downloads=日常");
  expect(groups).toContain("search=日常");
  expect(groups).toContain("settings=工具");
});

test("cancel discards a new desktop group and its membership", async () => {
  const app = await open("./NavCustomizationShowcase.tsx", { platform: "macos", width: 640, height: 820 });
  await app.press("id:nav-groups-toggle");
  await app.press("id:nav-group-new");
  await app.type("id:nav-group-name", "草稿");
  await app.press("id:nav-group-apply");
  await app.press("id:nav-member-search");
  await app.press("id:nav-order-cancel");
  expect(app.texts().some(text => text.includes("search=探索"))).toBe(true);
  expect(app.texts().some(text => text.includes("草稿"))).toBe(false);
});
