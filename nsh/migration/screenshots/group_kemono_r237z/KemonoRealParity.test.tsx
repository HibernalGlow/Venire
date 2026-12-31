import { expect, open, test } from "nsh/test";
import { KEMONO_ISOLATED_PRESET } from "./KemonoRealParity";

test("NSH-16 Kemono site home parity (Desktop 1920x1209 & Mobile 585x1209, Dark/Light, Tabs)", async () => {
  expect(KEMONO_ISOLATED_PRESET.canonicalKey).toBe("kemono");
  expect(KEMONO_ISOLATED_PRESET.archetype).toBe("creator_archive");
  expect(KEMONO_ISOLATED_PRESET.homeFeeds).toEqual(["latest", "day", "week", "month"]);

  // 1. Desktop Dark (960x604 logical -> 1920x1208 @2x Retina)
  const desktop = await open("./KemonoRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Kemono");
  expect(texts).toContain("归档");
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).not.toContain("随机");
  expect(texts).toContain("Winter Sketchbook & PSD Pack");
  expect(texts).toContain("2026-12 Character Sheet (3P)");

  await desktop.screenshot("nsh/kemono_desktop_dark_latest.png");

  // Switch to Day ranking tab -> date action + rank badges appear
  await desktop.press("id:site-home-tab-day");
  expect(desktop.texts()).toContain("日期");
  expect(desktop.texts()).toContain("#1");
  await desktop.press("id:site-action-date");
  expect(desktop.texts()).toContain("2026-12-27 ×");
  await desktop.screenshot("nsh/kemono_desktop_dark_day_dated.png");

  // Clear date & switch to Light theme
  await desktop.press("id:site-date-chip-clear");
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/kemono_desktop_light_day.png");

  // 2. Mobile Dark & Light (293x604 logical -> 586x1208 @2x Retina)
  const mobile = await open("./KemonoRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Kemono");
  expect(mobileTexts).toContain("首页");
  await mobile.screenshot("nsh/kemono_mobile_dark_latest.png");

  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/kemono_mobile_light_latest.png");
});
