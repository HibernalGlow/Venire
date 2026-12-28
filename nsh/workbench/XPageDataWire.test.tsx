import { expect, open, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { Tree__PtiloXPageState_build } from "../packages/venire-ui/src/components/x/ptilo_x_page";

function resolveThemeSnapshot(
  preset: "ptiloSage" | "energy" | "system",
  appearance: "light" | "dark",
  amoledBlack = false,
  customSeedColor: string | null = null,
) {
  const opts = buildVenireM3ThemeOptions({
    preset,
    amoledBlack,
    customSeedColor,
  });
  const theme = resolveVenireM3ThemeSafe(opts);
  return resolveVenireThemeColors(theme, appearance);
}

test("NSH-29 R63 ptilo_x_page handles unwired, empty, loading, error, retry and body states", async () => {
  const app = await open("./XPageDataWireHarness.tsx", {
    platform: "macos",
    width: 960,
    height: 760,
  });

  // Unwired data source state (default)
  const unwiredTexts = app.texts();
  expect(unwiredTexts).toContain("待接入数据源");
  expect(unwiredTexts).toContain("主页未接入数据源");
  expect(unwiredTexts).toContain("刷新检查");

  await app.press("id:x_page_empty_retry_btn");
  expect(app.texts().join(" ")).toContain("event:retry|retry:1");

  // Switch section and verify unwired heading updates dynamically
  await app.press("id:x_section_chip_notifications");
  expect(app.texts()).toContain("通知未接入数据源");

  // Wired empty state (dataSourceReady=true, no bodySlot)
  await app.press("id:xpage-mode-empty");
  const emptyTexts = app.texts();
  expect(emptyTexts).toContain("空列表");
  expect(emptyTexts).toContain("通知暂无内容");
  expect(emptyTexts).toContain("重新加载");

  // Loading state
  await app.press("id:xpage-mode-loading");
  const loadingTexts = app.texts();
  expect(loadingTexts).toContain("通知正在加载");
  expect(loadingTexts).toContain("加载中…");

  // Error state & retry recovery to loaded bodySlot
  await app.press("id:xpage-mode-error");
  const errorTexts = app.texts();
  expect(errorTexts).toContain("通知加载失败");
  expect(errorTexts).toContain("请求 X 时间线超时，请检查网络后重试。");
  expect(errorTexts).toContain("重试");

  await app.press("id:x_page_retry_btn");
  const recoveredTexts = app.texts();
  expect(recoveredTexts).toContain("已接入真实时间线视图");
  expect(recoveredTexts.join(" ")).toContain("retry:2");

  // Theme toggles inside harness (Dark -> Light -> Energy)
  const darkProbe = app.texts().find((t) => t.startsWith("surface:")) ?? "";
  await app.press("id:xpage-toggle-theme");
  expect(app.texts()).toContain("亮");
  const lightProbe = app.texts().find((t) => t.startsWith("surface:")) ?? "";
  expect(lightProbe).not.toBe(darkProbe);

  await app.press("id:xpage-toggle-theme");
  await app.press("id:xpage-toggle-energy");
  expect(app.texts()).toContain("Energy");
  const energyProbe = app.texts().find((t) => t.startsWith("surface:")) ?? "";
  expect(energyProbe).not.toBe(darkProbe);
});

test("NSH-29 R63 useVenireExpressiveTheme dynamic color tokens for PtiloXPage", () => {
  const sageDark = resolveThemeSnapshot("ptiloSage", "dark", false);
  const sageLight = resolveThemeSnapshot("ptiloSage", "light", false);
  const energyDark = resolveThemeSnapshot("energy", "dark", false);
  const energyLight = resolveThemeSnapshot("energy", "light", false);
  const amoledDark = resolveThemeSnapshot("ptiloSage", "dark", true);
  const customSeed = resolveThemeSnapshot("system", "dark", false, "#3E5BA9");

  expect(sageDark.surface).not.toBe(sageLight.surface);
  expect(sageDark.onSurface).not.toBe(sageLight.onSurface);
  expect(sageDark.errorContainer).not.toBe(sageLight.errorContainer);

  expect(energyDark.surface).not.toBe(energyLight.surface);
  expect(energyDark.surfaceContainerLow).not.toBe(energyLight.surfaceContainerLow);

  expect(amoledDark.surface).toBe("#000000");
  expect(customSeed.primary).not.toBe(sageDark.primary);

  // Guard against hardcoded hex color literals in component source
  const fnSource = Tree__PtiloXPageState_build.toString();
  expect(fnSource).not.toMatch(/#[0-9a-fA-F]{3,8}/);
});
