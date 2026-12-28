import { expect, open, test } from "nsh/test";
import {
  clampTelegramAspectRatio,
  computeTelegramMediaGridLayout,
  formatTelegramByteSize,
  formatTelegramDuration,
  formatTelegramMediaGroupBadge,
  telegramErrorForCode,
  truncateTelegramText,
} from "../packages/venire-ui/src/components/telegram/telegram_formatters";

test("NSH-28 Telegram formatters, truncation & media grid layout contracts", () => {
  expect(formatTelegramDuration(0)).toBe("");
  expect(formatTelegramDuration(65900)).toBe(" · 1:05");
  expect(formatTelegramByteSize(1536)).toBe("2 KB");
  expect(formatTelegramMediaGroupBadge(6)).toBe("6P");
  expect(clampTelegramAspectRatio(100, 1000)).toBe(0.55);
  expect(telegramErrorForCode("RATE_LIMITED", "zh")).toContain("频繁");

  // Long text truncation replacing numberOfLines
  expect(truncateTelegramText("短文本", 10)).toBe("短文本");
  const truncated = truncateTelegramText("一二三四五六七八九十甲乙丙丁", 8);
  expect(truncated.endsWith("…")).toBe(true);
  expect(Array.from(truncated).length).toBeLessThanOrEqual(8);

  // Media grid layout boundaries (0, 1, 4, 6)
  expect(computeTelegramMediaGridLayout(0)).toEqual({
    columns: 1,
    visibleCount: 0,
    overflowCount: 0,
  });
  expect(computeTelegramMediaGridLayout(1)).toEqual({
    columns: 1,
    visibleCount: 1,
    overflowCount: 0,
  });
  expect(computeTelegramMediaGridLayout(4)).toEqual({
    columns: 2,
    visibleCount: 4,
    overflowCount: 0,
  });
  expect(computeTelegramMediaGridLayout(6)).toEqual({
    columns: 2,
    visibleCount: 4,
    overflowCount: 2,
  });
});

test("NSH-28 TelegramShowcase Desktop Dark/Light, channel switching, empty/error states & Mobile", async () => {
  const desktop = await open("./TelegramShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const initialTexts = desktop.texts();
  expect(initialTexts).toContain("Telegram");
  expect(initialTexts).toContain("Venire Design Lab");
  // Regression check: Each accessor in TelegramFeedStatePane renders real hashtag labels, not function source
  expect(initialTexts).toContain("#nsh");
  expect(initialTexts).toContain("#telegram");
  expect(initialTexts).toContain("转发自 Ptilo Release");

  // Switch theme Dark -> Light
  await desktop.press("id:tg_toggle_theme");
  expect(desktop.texts().join(" ")).toContain("亮色");

  // Switch to media grid view & assert 6P + overflow +2 + video duration + spoiler/error states
  await desktop.press("id:tg_mode_media");
  const mediaTexts = desktop.texts();
  expect(mediaTexts).toContain("6P");
  expect(mediaTexts).toContain("+2");
  expect(mediaTexts).toContain("播放 · 1:05");
  expect(mediaTexts).toContain("查看剧透内容");
  expect(mediaTexts).toContain("图片加载失败 · 重试");

  // Channel switching boundary: switch to empty Saved Messages (id: 1) -> empty state
  await desktop.press("id:tg_mode_feed");
  await desktop.press("id:telegram-channel-card-1");
  expect(desktop.texts()).toContain("暂无消息");

  // Error banner + retry flow
  await desktop.press("id:tg_toggle_error");
  expect(desktop.texts().join(" ")).toContain("频繁");
  await desktop.press("id:tg_feed_retry_btn");
  expect(desktop.texts()).toContain("已重试 1 次");

  // Filter chips boundary
  await desktop.press("id:tg_filter_channels");
  expect(desktop.texts()).toContain("Venire Design Lab");
  expect(desktop.texts()).not.toContain("Mika");

  // Mobile dual-size verification (390x806 logical -> 585x1209 ratio)
  const mobile = await open("./TelegramShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:tg_toggle_compact");
  expect(mobile.texts()).toContain("Telegram");
  expect(mobile.texts()).toContain("切换桌面");

  // R30: chat overview combined mode, filter boundaries, channel switching & dark/light round-trip
  await desktop.press("id:tg_filter_direct");
  expect(desktop.texts()).toContain("Mika");
  expect(desktop.texts()).not.toContain("Venire Design Lab");
  await desktop.press("id:tg_filter_groups");
  expect(desktop.texts()).toContain("Ptilo Core Dev");
  expect(desktop.texts()).not.toContain("Mika");
  await desktop.press("id:tg_filter_all");
  expect(desktop.texts()).toContain("Venire Design Lab");

  await desktop.press("id:tg_mode_chat");
  const chatTexts = desktop.texts();
  expect(chatTexts).toContain("6P");
  expect(chatTexts).toContain("+2");
  expect(chatTexts).toContain("播放 · 1:05");

  await desktop.press("id:telegram-channel-card--202");
  expect(desktop.texts().join(" ")).toContain("验证频道切换后信息流与媒体网格边界是否即时刷新");
  await desktop.press("id:telegram-channel-card-303");
  expect(desktop.texts().join(" ")).toContain("6 张图包已就绪");

  // Light -> Dark round-trip & mobile -> desktop round-trip
  await desktop.press("id:tg_toggle_theme");
  expect(desktop.texts().join(" ")).toContain("暗色");
  await mobile.press("id:tg_toggle_compact");
  expect(mobile.texts()).toContain("切换移动");
});

test("NSH-28 R30 Telegram formatter edge cases", () => {
  expect(formatTelegramByteSize(2 * 1024 * 1024)).toBe("2.0 MB");
  expect(formatTelegramByteSize(512)).toBe("512 B");
  expect(formatTelegramByteSize(0)).toBe(null);
  expect(clampTelegramAspectRatio(4000, 1000)).toBe(2.5);
  expect(clampTelegramAspectRatio(null, 1000)).toBe(16 / 9);
  expect(truncateTelegramText(null, 8)).toBe("");
  expect(truncateTelegramText("abc", 0)).toBe("");
});

test("NSH-28 R32 pagination, media fallback, whitespace truncation & Each key rendering", async () => {
  // Pagination / album overflow boundaries
  expect(computeTelegramMediaGridLayout(9, 4)).toEqual({
    columns: 2,
    visibleCount: 4,
    overflowCount: 5,
  });
  expect(computeTelegramMediaGridLayout(12, 6)).toEqual({
    columns: 2,
    visibleCount: 6,
    overflowCount: 6,
  });

  // Long text truncation with whitespace normalization & CJK code points
  const messy = "   你好世界\n\t测试超长文本内容\r\n继续   ";
  const normalized = truncateTelegramText(messy, 7);
  expect(normalized.includes("\n")).toBe(false);
  expect(normalized.endsWith("…")).toBe(true);
  expect(Array.from(normalized).length).toBeLessThanOrEqual(7);

  // Live UI: verify Each function-key labels, empty list, and media error fallback tile
  const win = await open("./TelegramShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });
  const texts = win.texts();
  expect(texts).toContain("全部");
  expect(texts).toContain("私聊");
  expect(texts).toContain("群组");
  expect(texts).toContain("频道");
  expect(texts).toContain("#m3");
  expect(texts.join(" ")).not.toContain("=>");

  await win.press("id:tg_mode_media");
  expect(win.texts()).toContain("图片加载失败 · 重试");
  await win.press("id:tg_grid_image_m4");
  expect(win.texts()).toContain("图片加载失败 · 重试");

  await win.press("id:tg_mode_feed");
  await win.press("id:telegram-channel-card-1");
  expect(win.texts()).toContain("暂无消息");
});
