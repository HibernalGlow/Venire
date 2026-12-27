import { expect, open, test } from "nsh/test";
import {
  extractXMediaEntries,
  formatXBatchTime,
  formatXCount,
  formatXMediaDuration,
  formatXPollSummary,
  xErrorForCode,
  xRowIdentity,
} from "../../../../packages/venire-ui/src/components/x/x_formatters";
import {
  clampTelegramAspectRatio,
  formatTelegramByteSize,
  formatTelegramDuration,
  formatTelegramMediaGroupBadge,
  formatTelegramMessageTime,
  telegramErrorForCode,
} from "../../../../packages/venire-ui/src/components/telegram/telegram_formatters";

const options = { platform: "macos", width: 720, height: 520 } as const;

test("formatters match Dart count, duration, byte-size, and time rules", () => {
  // X counts (x_post_card.dart:595-600)
  expect(formatXCount(null)).toBe("");
  expect(formatXCount(undefined)).toBe("");
  expect(formatXCount(0)).toBe("");
  expect(formatXCount(-5)).toBe("");
  expect(formatXCount(1)).toBe("1");
  expect(formatXCount(999)).toBe("999");
  expect(formatXCount(1000)).toBe("1.0K");
  expect(formatXCount(1250)).toBe("1.3K");
  expect(formatXCount(999999)).toBe("1000.0K");
  expect(formatXCount(1000000)).toBe("1.0M");
  expect(formatXCount(2450000)).toBe("2.5M");

  // X media duration rounds seconds (x_post_media_gallery.dart:270-275)
  expect(formatXMediaDuration(0)).toBe("0:00");
  expect(formatXMediaDuration(1400)).toBe("0:01");
  expect(formatXMediaDuration(1600)).toBe("0:02");
  expect(formatXMediaDuration(65400)).toBe("1:05");
  expect(formatXMediaDuration(3600000)).toBe("60:00");

  // Telegram video duration floors seconds and returns empty at 0s (telegram_video.dart:50-52)
  expect(formatTelegramDuration(0)).toBe("");
  expect(formatTelegramDuration(999)).toBe("");
  expect(formatTelegramDuration(1999)).toBe(" · 0:01");
  expect(formatTelegramDuration(65900)).toBe(" · 1:05");
  expect(formatTelegramDuration(null)).toBe("");

  // Telegram byte size (telegram_chat_adapters.dart:80-86)
  expect(formatTelegramByteSize(null)).toBeNull();
  expect(formatTelegramByteSize(0)).toBeNull();
  expect(formatTelegramByteSize(-1)).toBeNull();
  expect(formatTelegramByteSize(512)).toBe("512 B");
  expect(formatTelegramByteSize(1536)).toBe("2 KB");
  expect(formatTelegramByteSize(2 * 1024 * 1024 + 512 * 1024)).toBe("2.5 MB");

  // Telegram media group badge (telegram_thread.dart:445)
  expect(formatTelegramMediaGroupBadge(4)).toBe("4P");

  // Aspect ratio clamp (telegram_image.dart:169 / telegram_video.dart:56)
  expect(clampTelegramAspectRatio(100, 1000)).toBe(0.55);
  expect(clampTelegramAspectRatio(5000, 100)).toBe(2.5);
  expect(clampTelegramAspectRatio(1600, 900)).toBeCloseTo(16 / 9, 4);
  expect(clampTelegramAspectRatio(0, 100, 16 / 9)).toBeCloseTo(16 / 9, 4);
  expect(clampTelegramAspectRatio(100, 0, 1)).toBe(1);

  // Batch / message timestamp format MM-DD HH:mm
  const sampleMs = new Date(2026, 11, 27, 8, 5).getTime();
  expect(formatXBatchTime(sampleMs)).toBe("12-27 08:05");
  expect(formatTelegramMessageTime(sampleMs)).toBe("12-27 08:05");

  // Poll summary
  expect(formatXPollSummary(42, false)).toBe("42 票 · 进行中");
  expect(formatXPollSummary(120, true)).toBe("120 票 · 已结束");

  // Error mappings
  expect(xErrorForCode("X_AUTHENTICATION_REQUIRED", "zh")).toContain("X 会话");
  expect(xErrorForCode("X_RESULT_UNKNOWN", "en")).toContain("Automatic replay is blocked");
  expect(telegramErrorForCode("RATE_LIMITED", "zh")).toContain("频繁");
  expect(telegramErrorForCode("UNKNOWN", "en")).toContain("Unable to reach");

  // Media extraction & list identity
  expect(extractXMediaEntries({})).toEqual([]);
  expect(
    extractXMediaEntries({
      mediaUrls: ["  ", "https://offline.invalid/a.jpg"],
    }),
  ).toEqual([{ kind: "photo", previewUrl: "https://offline.invalid/a.jpg" }]);
  expect(
    extractXMediaEntries({
      media: [
        { kind: "video", playbackUrl: "https://offline.invalid/v.mp4", durationMs: 12000 },
        { kind: "photo", previewUrl: "   " },
      ],
    }),
  ).toHaveLength(1);
  expect(xRowIdentity("x_post_media_p1", "0", 0)).toBe("x_post_media_p1_0");
  expect(xRowIdentity("x_notif", "", 3)).toBe("x_notif_idx_3");
});

test("X view renders counts, placeholders, empty, error, retry, and DM identity", async () => {
  const app = await open("./App.tsx", options);

  // Normal X state shows formatted counts and GIF/duration media badges
  expect(app.shows("1.3K")).toBe(true);
  expect(app.shows("2.5M")).toBe(true);
  expect(app.shows("GIF")).toBe(true);
  expect(app.shows("1:05")).toBe(true);
  expect(app.shows("+1")).toBe(true);

  // Like button dispatches once per tap and updates count
  await app.press("id:x_like_btn_p1");
  expect(app.texts("id:x_action_count")).toEqual(["1"]);

  // DM row: delete button visible ONLY for own message
  expect(app.exists("id:x_dm_delete_m_self")).toBe(true);
  expect(app.exists("id:x_dm_delete_m_peer")).toBe(false);

  // Switch to empty scenario
  await app.press("id:scenario_empty");
  expect(app.shows("暂无通知")).toBe(true);
  expect(app.shows("暂无私信会话")).toBe(true);

  // Switch to error scenario and trigger single-shot retry
  await app.press("id:scenario_error");
  expect(app.shows("通知加载失败：X_RATE_LIMITED")).toBe(true);
  await app.press("id:x_notif_retry_btn");
  expect(app.texts("id:x_retry_count")).toEqual(["1"]);
});

test("Telegram view renders spoiler, duration, error retry, media group badge, and empty state", async () => {
  const app = await open("./App.tsx", options);
  await app.press("id:tab_telegram");

  // Normal Telegram state
  expect(app.shows("4P")).toBe(true);
  expect(app.shows("播放 · 1:05")).toBe(true);
  expect(app.exists("id:telegram-feed-card-101")).toBe(true);
  expect(app.exists("id:telegram-feed-card-102")).toBe(true);

  // Spoiler scenario
  await app.press("id:scenario_spoiler");
  expect(app.shows("剧透内容")).toBe(true);
  await app.press("id:tg_image_spoiler_btn");
  expect(app.texts("id:tg_reveal_count")).toEqual(["1"]);

  // Error scenario -> retry button fires once
  await app.press("id:scenario_error");
  expect(app.shows("图片加载失败 · 重试")).toBe(true);
  await app.press("id:tg_image_retry_btn");
  expect(app.texts("id:tg_retry_count")).toEqual(["1"]);

  // Empty scenario
  await app.press("id:scenario_empty");
  expect(app.shows("暂无消息")).toBe(true);
});

test("list identity remains stable when prepending items", async () => {
  const app = await open("./App.tsx", options);
  await app.press("id:tab_telegram");
  const before = app.layout("id:telegram-feed-card-101");
  await app.press("id:prepend_item");
  const after = app.layout("id:telegram-feed-card-101");
  expect(app.exists("id:telegram-feed-card-100")).toBe(true);
  expect(after?.y).toBeGreaterThan(before?.y ?? 0);
});

test("light and dark themes reactively update surface and text colors", async () => {
  const app = await open("./App.tsx", options);
  const lightText = app.spanStyle("text:1.3K").color;
  await app.keyboard.press("t");
  const darkText = app.spanStyle("text:1.3K").color;
  expect(darkText).not.toBe(lightText);
});
