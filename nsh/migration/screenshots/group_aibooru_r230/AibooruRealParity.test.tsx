import { expect, open, test } from "nsh/test";

test("NSH-21 AIBooru desktop parity, model/rating filters, empty & 422 error states (R28)", async () => {
  // 1. Desktop Expressive Dark (960x604 logical @ 2x = 1920x1208)
  const desktop = await open("./AibooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("AIBooru");
  expect(texts).toContain("Booru");
  expect(texts).toContain("Danbooru2 · AI");
  expect(texts).toContain("模型标签");
  expect(texts).toContain("Illustrious XL");
  expect(texts).toContain("FLUX.1 Dev");
  expect(texts).toContain("NovelAI v3");
  expect(texts).toContain("Pony XL");

  // Exactly 5 declarative tabs from aibooruQjsManifest: latest + day + week + month + random
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).toContain("随机");
  expect(texts).not.toContain("最高分");
  expect(texts).not.toContain("最多收藏");
  expect(texts).not.toContain("日期");

  // Semantic Booru titles
  expect(texts).toContain("cyber portrait · original");
  expect(texts).toContain("twilight city · scenery");
  await desktop.screenshot("nsh/aibooru_desktop_dark_latest.png");

  // Switch to Day popular ranking tab -> rank badges & date button appear
  await desktop.press("id:site-home-tab-day");
  const dayTexts = desktop.texts();
  expect(dayTexts).toContain("#1");
  expect(dayTexts).toContain("日期");

  // Activate date filter chip
  await desktop.press("id:site-action-date");
  expect(desktop.texts()).toContain("2026-12-27 ×");
  await desktop.screenshot("nsh/aibooru_desktop_dark_day_dated.png");

  // Switch to Random tab -> date picker hidden
  await desktop.press("id:site-home-tab-random");
  expect(desktop.texts()).not.toContain("日期");
  await desktop.screenshot("nsh/aibooru_desktop_dark_random.png");

  // Rating filter (Q) narrows to concept art
  await desktop.press("id:site-home-tab-latest");
  await desktop.press("id:rating-filter-Q");
  expect(desktop.texts()).toContain("concept art");
  expect(desktop.texts()).not.toContain("cyber portrait · original");
  await desktop.press("id:rating-filter-Q");

  // Model filter (flux_dev) narrows to twilight city
  await desktop.press("id:model-filter-flux_dev");
  expect(desktop.texts()).toContain("twilight city · scenery");
  expect(desktop.texts()).not.toContain("pastel sky · landscape");
  expect(desktop.texts()).toContain("清空筛选");
  await desktop.press("id:clear-filters-inline");
  expect(desktop.texts()).toContain("pastel sky · landscape");

  // Empty state (rating E has no sample items) + reset button recovery
  await desktop.press("id:rating-filter-E");
  expect(desktop.texts()).toContain("暂无匹配作品");
  expect(desktop.texts()).toContain("重置筛选");
  await desktop.screenshot("nsh/aibooru_desktop_dark_empty.png");
  await desktop.press("id:clear-filters");
  expect(desktop.texts()).toContain("cyber portrait · original");

  // HTTP 422 tag_limit error state + dismiss recovery
  await desktop.press("id:toggle-tag-limit");
  expect(
    desktop.texts().some((t) => t.includes("HTTP 422 · tag_limit")),
  ).toBe(true);
  await desktop.screenshot("nsh/aibooru_desktop_dark_tag_limit.png");
  await desktop.press("id:dismiss-tag-limit");
  expect(
    desktop.texts().some((t) => t.includes("HTTP 422 · tag_limit")),
  ).toBe(false);
});

test("NSH-21 AIBooru Dark / Light / Energy themes & Mobile dual-size coverage (R28)", async () => {
  // Desktop Light + EnergyUI dual themes
  const desktop = await open("./AibooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  // Indigo Light
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("深色");
  await desktop.screenshot("nsh/aibooru_desktop_light_latest.png");

  // EnergyUI Light
  await desktop.press("id:toggle-energy");
  expect(desktop.texts()).toContain("EnergyUI");
  await desktop.screenshot("nsh/aibooru_desktop_energy_light_latest.png");

  // EnergyUI Dark
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("浅色");
  expect(desktop.texts()).toContain("EnergyUI");
  await desktop.screenshot("nsh/aibooru_desktop_energy_dark_latest.png");

  // Mobile Expressive Dark (293x604 logical @ 2x = 586x1208 -> 585x1209 ratio)
  const mobile = await open("./AibooruRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("AIBooru");
  expect(mobileTexts).toContain("最新");
  expect(mobileTexts).toContain("日榜");
  expect(mobileTexts).toContain("周榜");
  expect(mobileTexts).toContain("月榜");
  expect(mobileTexts).toContain("随机");
  expect(mobileTexts).toContain("Illustrious XL");
  await mobile.screenshot("nsh/aibooru_mobile_dark_latest.png");

  // Mobile empty state + Light Energy switch
  await mobile.press("id:rating-filter-E");
  expect(mobile.texts()).toContain("暂无匹配作品");
  await mobile.press("id:clear-filters");
  await mobile.press("id:toggle-energy");
  await mobile.press("id:toggle-theme");
  expect(mobile.texts()).toContain("EnergyUI");
  await mobile.screenshot("nsh/aibooru_mobile_energy_light_latest.png");
});
