import { expect, open, test } from "nsh/test";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../../packages/venire-ui/src/tokens/venire_theme";

test("NSH-26 Rule34 site home parity (Desktop 1920x1209 & Mobile 585x1209, Tabs, Ranking, Empty/Error/Pagination, 3-Theme)", async () => {
  // 1. Desktop Expressive Dark (960x604 @2x -> 1920x1208, matching 1920x1209 target)
  const desktop = await open("./Rule34RealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Rule34");
  expect(texts).toContain("Booru");
  // Rule34 has exactly 2 declarative tabs: 最新 (latest) & 最高分 (score)
  expect(texts).toContain("最新");
  expect(texts).toContain("最高分");
  expect(texts).not.toContain("日榜");
  expect(texts).not.toContain("周榜");
  expect(texts).not.toContain("月榜");
  expect(texts).not.toContain("随机");
  expect(texts).not.toContain("日期");
  // Booru semantic titles
  expect(texts).toContain("frieren, fern · sousou no frieren");
  expect(texts).toContain("hatsune miku · vocaloid");
  expect(texts).toContain("第 1 / 3 页");

  await desktop.screenshot("nsh/rule34_desktop_dark_latest.png");

  // 2. Switch to Score ranking tab -> rank badges appear, still no date picker
  await desktop.press("id:site-home-tab-score");
  const scoreTexts = desktop.texts();
  expect(scoreTexts).toContain("#1");
  expect(scoreTexts).not.toContain("日期");
  await desktop.screenshot("nsh/rule34_desktop_dark_score.png");

  // 3. Pagination next/prev
  await desktop.press("id:rule34-page-next");
  expect(desktop.texts()).toContain("第 2 / 3 页");
  await desktop.press("id:rule34-page-prev");
  expect(desktop.texts()).toContain("第 1 / 3 页");

  // 4. Empty state & restore
  await desktop.press("id:rule34-show-empty");
  expect(desktop.texts()).toContain("暂无匹配作品");
  await desktop.press("id:rule34-restore-feed");
  expect(desktop.texts()).toContain("frieren, fern · sousou no frieren");

  // 5. Error state & retry
  await desktop.press("id:rule34-show-error");
  expect(desktop.texts()).toContain("加载失败");
  await desktop.press("id:rule34-retry-button");
  expect(desktop.texts()).toContain("frieren, fern · sousou no frieren");

  // 6. Light & Energy theme switches
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("浅色");
  await desktop.press("id:toggle-energy");
  expect(desktop.texts()).toContain("Energy");

  // 7. Mobile Expressive Dark (585x1209 ratio -> 390x806 logical)
  const mobile = await open("./Rule34RealParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Rule34");
  expect(mobileTexts).toContain("最新");
  expect(mobileTexts).toContain("最高分");
  expect(mobileTexts).toContain("第 1 / 3 页");
  await mobile.screenshot("nsh/rule34_mobile_dark_latest.png");
});

test("NSH-26 Rule34 Dark/Light/Energy theme tokens remain distinct", () => {
  expect(VENIRE_EXPRESSIVE_SURFACES.dark.canvas).not.toBe(
    VENIRE_EXPRESSIVE_SURFACES.light.canvas,
  );
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).not.toBe(
    VENIRE_ENERGY_SURFACES.light.canvas,
  );
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).not.toBe(
    VENIRE_EXPRESSIVE_SURFACES.dark.canvas,
  );
});
