import { expect, open, test } from "nsh/test";
import {
  foundationSettingsEntries,
  readFoundationSettingsDraft,
} from "../../../packages/venire-ui/src/components/settings/PtiloFoundationSettingsPanel";
import { createMockPersistentStore } from "./MockPersistentStore";

test("settings panel writes a single source of truth and survives restart", () => {
  const original = createMockPersistentStore();
  const draft = { ...readFoundationSettingsDraft(original.binding), cardGridSpacingDp: 18, cardMinWidthDp: 160 };
  expect(foundationSettingsEntries(draft).length).toBe(5);

  const editor = createMockPersistentStore();
  void editor.binding.setValues(foundationSettingsEntries(draft));
  const restored = editor.restart();
  const after = readFoundationSettingsDraft(restored.binding);
  expect(after.cardGridSpacingDp).toBe(18);
  expect(after.cardMinWidthDp).toBe(160);
  expect(restored.snapshot()["cards.cardAspectMode"]).toBe("MASONRY");
  expect(original.snapshot()["cards.cardGridSpacingDp"]).toBe(12);
});

test("settings save takes effect immediately and persists across restart", async () => {
  const desktop = await open("./App.tsx", { platform: "macos", width: 960, height: 900 });
  expect(desktop.texts()).toContain("实时生效 · 列宽 210 dp · 间距 12 dp · 画幅 MASONRY · 布局 masonry · 主题 dark");
  expect(desktop.texts()).toContain("585dp 视口列数 2 · 持久化写入 0 次");

  await desktop.press("id:settings-min-width-dec");
  await desktop.press("id:settings-min-width-dec");
  await desktop.press("id:settings-min-width-dec");
  await desktop.press("id:settings-spacing-inc");
  await desktop.press("id:settings-spacing-inc");
  await desktop.press("id:settings-aspect-square");
  await desktop.press("id:settings-theme-light");
  await desktop.press("id:settings-save");
  await desktop.waitUntil(() =>
    desktop.texts().some((t) => t.includes("实时生效 · 列宽 180 dp · 间距 16 dp · 画幅 SQUARE · 布局 masonry · 主题 light")),
  );
  expect(desktop.texts()).toContain("585dp 视口列数 3 · 持久化写入 1 次");
  await desktop.screenshot("nsh/settings_desktop.png");

  await desktop.press("id:settings-restart");
  await desktop.waitUntil(() => desktop.texts().some((t) => t.includes("持久化写入 0 次")));
  expect(desktop.texts()).toContain("实时生效 · 列宽 180 dp · 间距 16 dp · 画幅 SQUARE · 布局 masonry · 主题 light");
  expect(desktop.texts()).toContain("585dp 视口列数 3 · 持久化写入 0 次");

  const mobile = await open("./App.tsx", { platform: "macos", width: 390, height: 844 });
  await mobile.screenshot("nsh/settings_mobile.png");
});
