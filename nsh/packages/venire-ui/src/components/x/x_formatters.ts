// Pure formatting and identity helpers for Ptilo X external source adapters.
// Grounded 1:1 in:
// - vendor/ptilo/flutter/lib/features/x/ui/x_post_card.dart (_fmtCount, poll summary)
// - vendor/ptilo/flutter/lib/features/x/ui/x_post_media_gallery.dart (extractMediaEntries, _fmtDuration)
// - vendor/ptilo/flutter/lib/features/x/ptilo_x_feed.dart (_formatBatchTime)
// - vendor/ptilo/flutter/lib/features/x/x_strings.dart (errorForCode)

export interface XMediaEntry {
  readonly kind?: string;
  readonly type?: string;
  readonly previewUrl?: string;
  readonly url?: string;
  readonly playbackUrl?: string;
  readonly width?: number;
  readonly height?: number;
  readonly durationMs?: number;
}

export interface XPostLike {
  readonly id?: string | number;
  readonly media?: ReadonlyArray<Record<string, unknown>>;
  readonly mediaUrls?: ReadonlyArray<unknown>;
}

/**
 * Mirrors `XPostCard._fmtCount` (`x_post_card.dart:595-600`).
 * Returns empty string for null, undefined, zero, or negative counts.
 */
export function formatXCount(count: number | null | undefined): string {
  if (count == null || !Number.isFinite(count) || count <= 0) return "";
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return `${Math.trunc(count)}`;
}

/**
 * Mirrors `XPostMediaGallery._fmtDuration` (`x_post_media_gallery.dart:270-275`).
 * Note: X rounds milliseconds to the nearest second (unlike Telegram which floors).
 */
export function formatXMediaDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return "0:00";
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Mirrors `_PtiloXFeedViews._formatBatchTime` (`ptilo_x_feed.dart:19-23`).
 * Formats local timestamp as `MM-DD HH:mm`.
 */
export function formatXBatchTime(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return "";
  const dt = new Date(ms);
  const two = (v: number) => String(v).padStart(2, "0");
  return `${two(dt.getMonth() + 1)}-${two(dt.getDate())} ${two(dt.getHours())}:${two(dt.getMinutes())}`;
}

/**
 * Mirrors `XPostCard._buildPollCard` summary line (`x_post_card.dart:439`).
 */
export function formatXPollSummary(totalVotes: number, votingEnded: boolean): string {
  const safeTotal = Number.isFinite(totalVotes) && totalVotes > 0 ? Math.trunc(totalVotes) : 0;
  return `${safeTotal} 票 · ${votingEnded ? "已结束" : "进行中"}`;
}

/**
 * Mirrors `XPostMediaGallery.extractMediaEntries` (`x_post_media_gallery.dart:24-47`).
 */
export function extractXMediaEntries(post: XPostLike): XMediaEntry[] {
  if (Array.isArray(post.media)) {
    const entries: XMediaEntry[] = [];
    for (const raw of post.media) {
      if (!raw || typeof raw !== "object") continue;
      const preview = String(raw.previewUrl ?? raw.url ?? "").trim();
      const playback = String(raw.playbackUrl ?? "").trim();
      if (preview.length === 0 && playback.length === 0) continue;
      entries.push({
        kind: typeof raw.kind === "string" ? raw.kind : undefined,
        type: typeof raw.type === "string" ? raw.type : undefined,
        previewUrl: typeof raw.previewUrl === "string" ? raw.previewUrl : undefined,
        url: typeof raw.url === "string" ? raw.url : undefined,
        playbackUrl: typeof raw.playbackUrl === "string" ? raw.playbackUrl : undefined,
        width: typeof raw.width === "number" ? raw.width : undefined,
        height: typeof raw.height === "number" ? raw.height : undefined,
        durationMs: typeof raw.durationMs === "number" ? raw.durationMs : undefined,
      });
    }
    if (entries.length > 0) return entries;
  }
  if (Array.isArray(post.mediaUrls)) {
    const entries: XMediaEntry[] = [];
    for (const raw of post.mediaUrls) {
      if (typeof raw !== "string") continue;
      const trimmed = raw.trim();
      if (trimmed.length === 0) continue;
      entries.push({ kind: "photo", previewUrl: trimmed });
    }
    return entries;
  }
  return [];
}

/**
 * Builds a deterministic list identity key so prepending/reordering preserves row identity.
 */
export function xRowIdentity(
  prefix: string,
  id: string | number | null | undefined,
  fallbackIndex: number,
): string {
  const normalized = id == null ? "" : String(id).trim();
  return normalized.length > 0 ? `${prefix}_${normalized}` : `${prefix}_idx_${fallbackIndex}`;
}

export type XLocale = "zh" | "en";

const X_ERRORS_ZH: Record<string, string> = {
  X_AUTHENTICATION_REQUIRED: "当前没有有效 X 会话或未在所选浏览器找到已登录 X 会话，请先登录后重试。",
  X_UNAVAILABLE: "X 在线后端当前不可用，请检查网络或能力状态后重试。",
  X_INVALID_ARGUMENT: "输入格式无效：导入需包含 auth_token 与 ct0，用户动态需填写数字用户 ID。",
  X_SYNC_FAILED: "加密同步或安全存储操作失败，请确认已配置 HTTPS WebDAV 密码与本机安全存储权限后重试。",
  X_RATE_LIMITED: "请求触发 X 频率限制，请稍后再试。",
  X_PERMISSION_DENIED: "当前账号无权执行该操作，请检查账号权限或目标状态。",
  X_RESULT_UNKNOWN: "写操作结果未能确认（连接中断或超时），已禁止自动重放，请先手动核对 X 状态后再决定是否重试。",
  X_CANCELLED: "请求已取消。",
  X_UNSUPPORTED: "当前平台或阶段不支持该 X 操作。",
};

const X_ERRORS_EN: Record<string, string> = {
  X_AUTHENTICATION_REQUIRED: "No valid X session is active or found in the selected browser. Sign in and try again.",
  X_UNAVAILABLE: "The X online backend is currently unavailable. Check network or capability status before retrying.",
  X_INVALID_ARGUMENT: "Invalid input: import requires auth_token and ct0, and timeline queries require a numeric user ID.",
  X_SYNC_FAILED: "Encrypted sync or secure storage failed. Verify HTTPS WebDAV credentials and secure storage access, then try again.",
  X_RATE_LIMITED: "X rate limit reached. Wait a moment and try again.",
  X_PERMISSION_DENIED: "This account does not have permission for that action.",
  X_RESULT_UNKNOWN: "The write action outcome could not be confirmed. Automatic replay is blocked; check X before trying again.",
  X_CANCELLED: "Request cancelled.",
  X_UNSUPPORTED: "This X operation is not supported on this platform.",
};

/**
 * Mirrors `PtiloXStrings.errorForCode` (`x_strings.dart:196-207`).
 */
export function xErrorForCode(code: string, lang: XLocale = "zh"): string {
  if (lang === "en") {
    return X_ERRORS_EN[code] ?? "The X request could not be completed. Check status and try again.";
  }
  return X_ERRORS_ZH[code] ?? "X 请求未能完成，请检查当前能力与会话状态后重试。";
}
