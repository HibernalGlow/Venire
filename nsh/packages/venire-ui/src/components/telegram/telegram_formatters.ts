// Pure formatting & layout helpers for Ptilo Telegram external source adapters.
// Grounded 1:1 in:
// - vendor/ptilo/flutter/lib/features/telegram/telegram_video.dart (duration label)
// - vendor/ptilo/flutter/lib/features/telegram/telegram_chat_adapters.dart (_formatByteSize)
// - vendor/ptilo/flutter/lib/features/telegram/telegram_image.dart (aspect ratio clamp)
// - vendor/ptilo/flutter/lib/features/telegram/telegram_thread.dart (media group badge)
// - vendor/ptilo/flutter/lib/features/telegram/ptilo_telegram_page.dart (_errorText)

/**
 * Mirrors `_VideoPreview.build` (`telegram_video.dart:50-52`).
 * Note: Telegram floors milliseconds to seconds (`~/ 1000`) and omits label at 0s.
 */
export function formatTelegramDuration(durationMs: number | null | undefined): string {
  if (durationMs == null || !Number.isFinite(durationMs) || durationMs <= 0) return "";
  const seconds = Math.floor(durationMs / 1000);
  if (seconds === 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return ` · ${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Mirrors `_formatByteSize` (`telegram_chat_adapters.dart:80-86`).
 */
export function formatTelegramByteSize(bytes: number | null | undefined): string | null {
  if (bytes == null || !Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${Math.trunc(bytes)} B`;
}

/**
 * Mirrors `_wrapGroupBadge` (`telegram_thread.dart:445`).
 */
export function formatTelegramMediaGroupBadge(count: number): string {
  const safe = Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0;
  return `${safe}P`;
}

/**
 * Safe code-point truncation replacing `numberOfLines` across NSH Telegram cards.
 */
export function truncateTelegramText(
  text: string | null | undefined,
  maxChars: number,
): string {
  if (!text) return "";
  const normalized = text.replace(/\s+/g, " ").trim();
  const limit = Number.isFinite(maxChars) && maxChars > 0 ? Math.trunc(maxChars) : 0;
  if (limit === 0) return "";
  const chars = Array.from(normalized);
  if (chars.length <= limit) return normalized;
  return `${chars.slice(0, Math.max(1, limit - 1)).join("").trimEnd()}…`;
}

/**
 * Computes responsive media grid column count & overflow counter for Telegram albums.
 */
export function computeTelegramMediaGridLayout(
  totalCount: number,
  maxVisible = 4,
): { readonly columns: 1 | 2; readonly visibleCount: number; readonly overflowCount: number } {
  const safeTotal = Number.isFinite(totalCount) && totalCount > 0 ? Math.trunc(totalCount) : 0;
  const safeMax = Number.isFinite(maxVisible) && maxVisible > 0 ? Math.trunc(maxVisible) : 4;
  if (safeTotal <= 1) {
    return { columns: 1, visibleCount: safeTotal, overflowCount: 0 };
  }
  const visibleCount = Math.min(safeTotal, safeMax);
  return {
    columns: 2,
    visibleCount,
    overflowCount: Math.max(0, safeTotal - visibleCount),
  };
}

/**
 * Mirrors `_MessageImage.build` (`telegram_image.dart:169`) and `_VideoPreview.build` (`telegram_video.dart:56`).
 */
export function clampTelegramAspectRatio(
  width: number | null | undefined,
  height: number | null | undefined,
  fallback = 16 / 9,
): number {
  if (
    width == null ||
    height == null ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return fallback;
  }
  const ratio = width / height;
  if (ratio < 0.55) return 0.55;
  if (ratio > 2.5) return 2.5;
  return ratio;
}

/**
 * Deterministic local `MM-DD HH:mm` fallback for NSH hosts without Flutter MaterialLocalizations.
 */
export function formatTelegramMessageTime(sentAtMs: number | null | undefined): string {
  if (sentAtMs == null || !Number.isFinite(sentAtMs) || sentAtMs <= 0) return "";
  const dt = new Date(sentAtMs);
  const two = (v: number) => String(v).padStart(2, "0");
  return `${two(dt.getMonth() + 1)}-${two(dt.getDate())} ${two(dt.getHours())}:${two(dt.getMinutes())}`;
}

export type TelegramLocale = "zh" | "en";

const TG_ERRORS_ZH: Record<string, string> = {
  LOGIN_CHALLENGE_REQUIRED: "登录已失效，请重新登录。",
  AUTHENTICATION_REQUIRED: "登录已失效，请重新登录。",
  INVALID_OR_EXPIRED_CODE: "验证码无效或已过期，请重试或重新获取。",
  INVALID_PASSWORD: "密码错误，请重新输入。",
  INVALID_ARGUMENT: "请检查国际区号和手机号，只输入数字和开头的加号。",
  STORAGE_UNAVAILABLE: "无法访问本机登录数据，请检查存储权限。",
  RATE_LIMITED: "请求过于频繁，请稍后重试。",
  CHAT_UNAVAILABLE: "无法访问该会话，请刷新会话列表。",
  TELEGRAM_REJECTED: "操作被拒绝，请检查输入及账号权限。",
  SEND_RESULT_UNKNOWN: "发送结果未知，请先刷新会话核对，避免重复发送。",
  LOGOUT_FAILED: "未能确认退出结果，请检查登录状态和 Telegram 的设备列表。",
  SEND_FAILED: "未能发送，请检查会话权限后重试。",
};

const TG_ERRORS_EN: Record<string, string> = {
  LOGIN_CHALLENGE_REQUIRED: "Session expired. Please sign in again.",
  AUTHENTICATION_REQUIRED: "Session expired. Please sign in again.",
  INVALID_OR_EXPIRED_CODE: "Invalid or expired verification code. Retry or request a new one.",
  INVALID_PASSWORD: "Incorrect password. Please try again.",
  INVALID_ARGUMENT: "Check country code and phone number using digits and a leading plus sign.",
  STORAGE_UNAVAILABLE: "Unable to access local login storage. Check permissions.",
  RATE_LIMITED: "Too many requests. Please try again later.",
  CHAT_UNAVAILABLE: "Unable to access this chat. Refresh the chat list.",
  TELEGRAM_REJECTED: "Action rejected. Check input and account permissions.",
  SEND_RESULT_UNKNOWN: "Send outcome unknown. Refresh the chat before sending again.",
  LOGOUT_FAILED: "Could not confirm logout. Check status and active Telegram devices.",
  SEND_FAILED: "Failed to send. Check chat permissions and retry.",
};

/**
 * Mirrors `_errorText` (`ptilo_telegram_page.dart:55-71`).
 */
export function telegramErrorForCode(code: string, lang: TelegramLocale = "zh"): string {
  if (lang === "en") {
    return TG_ERRORS_EN[code] ?? "Unable to reach Telegram. Check network and retry.";
  }
  return TG_ERRORS_ZH[code] ?? "无法连接 Telegram，请检查网络后重试。";
}
