import { expect, open, test } from "nsh/test";
import {
  clampTelegramAspectRatio,
  formatTelegramByteSize,
  formatTelegramDuration,
  formatTelegramMediaGroupBadge,
  telegramErrorForCode,
} from "../../../packages/venire-ui/src/components/telegram/telegram_formatters";

test("NSH-28 Telegram formatters & standalone 4-tab contract", () => {
  expect(formatTelegramDuration(0)).toBe("");
  expect(formatTelegramDuration(65900)).toBe(" · 1:05");
  expect(formatTelegramByteSize(1536)).toBe("2 KB");
  expect(formatTelegramMediaGroupBadge(4)).toBe("4P");
  expect(clampTelegramAspectRatio(100, 1000)).toBe(0.55);
  expect(telegramErrorForCode("RATE_LIMITED", "zh")).toContain("频繁");
});

test("NSH-28 Telegram Desktop (1920x1209 ratio) & Mobile (585x1209 ratio) parity", async () => {
  // 1. Desktop Expressive Dark (960x604 logical -> 1920x1209 @ 2x Retina ratio)
  const desktop = await open("./TelegramRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Telegram");
  // Standalone 4-tab dock (zero Pixiv tabs)
  expect(texts).toContain("对话");
  expect(texts).toContain("搜索");
  expect(texts).toContain("我的");
  expect(texts).toContain("设置");
  expect(texts).not.toContain("推荐");
  expect(texts).not.toContain("榜单");
  // 4 chat filters
  expect(texts).toContain("全部");
  expect(texts).toContain("私聊");
  expect(texts).toContain("群组");
  expect(texts).toContain("频道");
  // 3 conversation view modes & 4P badge
  expect(texts).toContain("瀑布流");
  expect(texts).toContain("信息流");
  expect(texts).toContain("4P");
  expect(texts).toContain("播放 · 1:05");

  await desktop.screenshot("nsh/telegram_desktop_dark.png");

  // Switch to feed mode -> reuses TelegramFeedMessageRow
  await desktop.press("id:telegram_mode_feed");
  expect(desktop.texts()).toContain("转发自 Ptilo Release");
  expect(desktop.texts()).toContain("12-27 12:00");
  await desktop.screenshot("nsh/telegram_desktop_dark_feed.png");

  // Switch back to chat & verify channel filter
  await desktop.press("id:telegram_mode_chat");
  await desktop.press("id:telegram-filter-channels");
  expect(desktop.texts()).toContain("Venire Design Lab");
  expect(desktop.texts()).not.toContain("Mika");

  // 2. Mobile Expressive Dark (390x806 logical -> 585x1209 @ 1.5x ratio)
  const mobile = await open("./TelegramRealParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Telegram");
  expect(mobileTexts).toContain("对话");
  expect(mobileTexts).toContain("搜索");
  expect(mobileTexts).toContain("我的");
  expect(mobileTexts).toContain("设置");
  await mobile.screenshot("nsh/telegram_mobile_dark.png");
});
