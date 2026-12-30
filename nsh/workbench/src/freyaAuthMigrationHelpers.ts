/**
 * Shared constants, types, pure Base64/UTF-8 codecs, timestamp/redaction helpers,
 * and formatting utilities for Freya auth credential bundle migration.
 *
 * Security rule: Never print, log, or embed plaintext tokens/cookies in
 * validation errors, summaries, or debug strings.
 */

export const FREYA_AUTH_BUNDLE_SCHEMA = "freya.auth.bundle" as const;
export const FREYA_AUTH_BUNDLE_VERSION = 1 as const;

export type FreyaAuthPlatform = "android" | "macos" | "linux" | "windows" | "ios";
export type FreyaAuthProvider = "pixiv" | "danbooru" | "gelbooru" | "yandere" | "konachan" | "custom";

export interface FreyaCredentialSecret {
  readonly accessToken?: string;
  readonly refreshToken?: string;
  readonly cookie?: string;
  readonly apiKey?: string;
  readonly expiresAt?: string | null;
}

export interface FreyaAuthAccountRecord {
  readonly provider: FreyaAuthProvider;
  readonly accountId: string;
  readonly displayName: string;
  readonly userAccount?: string;
  readonly credentials: FreyaCredentialSecret;
  readonly updatedAt?: string;
}

export interface FreyaAuthBundleV1 {
  readonly schema: typeof FREYA_AUTH_BUNDLE_SCHEMA;
  readonly version: typeof FREYA_AUTH_BUNDLE_VERSION;
  readonly sourcePlatform: FreyaAuthPlatform;
  readonly exportedAt: string;
  readonly expiresAt?: string | null;
  readonly activeAccountId?: string | null;
  readonly accounts: readonly FreyaAuthAccountRecord[];
}

export const FREYA_AUTH_MAX_ID_LEN = 128 as const;
export const FREYA_AUTH_MAX_DISPLAY_NAME_LEN = 128 as const;
export const FREYA_AUTH_MAX_USER_ACCOUNT_LEN = 128 as const;
export const FREYA_AUTH_MAX_CREDENTIAL_LEN = 8192 as const;

export type FreyaAuthValidationErrorCode =
  | "EMPTY_INPUT"
  | "INVALID_BASE64"
  | "INVALID_JSON"
  | "INVALID_ROOT"
  | "UNSUPPORTED_SCHEMA"
  | "UNSUPPORTED_VERSION"
  | "MISSING_FIELD"
  | "INVALID_FIELD"
  | "FIELD_TOO_LONG"
  | "DUPLICATE_ACCOUNT"
  | "EMPTY_ACCOUNTS"
  | "MISSING_CREDENTIAL";

export interface FreyaAuthValidationError {
  readonly code: FreyaAuthValidationErrorCode;
  readonly field: string;
  readonly message: string;
}

export interface FreyaAuthRedactedAccountSummary {
  readonly provider: FreyaAuthProvider;
  readonly accountId: string;
  readonly displayName: string;
  readonly hasAccessToken: boolean;
  readonly hasRefreshToken: boolean;
  readonly hasCookie: boolean;
  readonly hasApiKey: boolean;
  readonly accessTokenMask: string | null;
  readonly refreshTokenMask: string | null;
  readonly cookieMask: string | null;
  readonly apiKeyMask: string | null;
  readonly expiresAt: string | null;
  readonly isExpired: boolean;
}

export interface FreyaAuthBundleSummary {
  readonly schema: typeof FREYA_AUTH_BUNDLE_SCHEMA;
  readonly version: typeof FREYA_AUTH_BUNDLE_VERSION;
  readonly sourcePlatform: FreyaAuthPlatform;
  readonly exportedAt: string;
  readonly expiresAt: string | null;
  readonly bundleExpired: boolean;
  readonly totalAccounts: number;
  readonly validAccountCount: number;
  readonly expiredAccountCount: number;
  readonly activeAccountId: string | null;
  readonly accounts: readonly FreyaAuthRedactedAccountSummary[];
}

export interface FreyaAuthImportResult {
  readonly ok: boolean;
  readonly bundle: FreyaAuthBundleV1 | null;
  readonly summary: FreyaAuthBundleSummary | null;
  readonly expired: boolean;
  readonly errors: readonly FreyaAuthValidationError[];
}

export interface ExportFreyaAuthBundleInput {
  readonly sourcePlatform: FreyaAuthPlatform;
  readonly accounts: readonly FreyaAuthAccountRecord[];
  readonly activeAccountId?: string | null;
  readonly exportedAt?: string;
  readonly expiresAt?: string | null;
}

export const VALID_PLATFORMS = new Set<string>(["android", "macos", "linux", "windows", "ios"]);
export const VALID_PROVIDERS = new Set<string>([
  "pixiv",
  "danbooru",
  "gelbooru",
  "yandere",
  "konachan",
  "custom",
]);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parseIsoTimestampMs(value: unknown): number | null {
  const str = asNonEmptyString(value);
  if (!str) return null;
  const ms = Date.parse(str);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Redacts a secret token/cookie so plaintext values are never leaked into logs or UI summaries.
 */
export function redactSecret(secret: string | undefined | null): string | null {
  const clean = asNonEmptyString(secret);
  if (!clean) return null;
  if (clean.length <= 6) {
    return "***";
  }
  const head = clean.slice(0, 2);
  const tail = clean.slice(-2);
  return `${head}***${tail} (len:${clean.length})`;
}

export function isTimestampExpired(
  isoTimestamp: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!isoTimestamp) return false;
  const parsed = parseIsoTimestampMs(isoTimestamp);
  if (parsed === null) return false;
  return parsed <= nowMs;
}

export function hasAnyCredential(credentials: FreyaCredentialSecret): boolean {
  return Boolean(
    asNonEmptyString(credentials.accessToken) ||
      asNonEmptyString(credentials.refreshToken) ||
      asNonEmptyString(credentials.cookie) ||
      asNonEmptyString(credentials.apiKey),
  );
}

const BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/**
 * Pure-JS UTF-8 Base64 encoder (works across NSH QuickJS/Node without `btoa`/`Buffer`).
 */
export function encodeFreyaAuthBase64(text: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(++i);
      const cp = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]!;
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1]! : 0;
    const b2 = has2 ? bytes[i + 2]! : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_CHARS[(triplet >> 18) & 0x3f];
    out += BASE64_CHARS[(triplet >> 12) & 0x3f];
    out += has1 ? BASE64_CHARS[(triplet >> 6) & 0x3f] : "=";
    out += has2 ? BASE64_CHARS[triplet & 0x3f] : "=";
  }
  return out;
}

/**
 * Pure-JS strict Base64 decoder (works across NSH QuickJS/Node without `atob`/`Buffer`).
 * Never echoes raw input in error messages.
 */
export function decodeFreyaAuthBase64(
  raw: string,
): { readonly ok: true; readonly text: string } | { readonly ok: false; readonly error: FreyaAuthValidationError } {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return {
      ok: false,
      error: {
        code: "EMPTY_INPUT",
        field: "$",
        message: "凭证包 Base64 内容为空，请重新选择文件或粘贴。",
      },
    };
  }
  const cleaned = raw.replace(/\s+/g, "");
  if (cleaned.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    return {
      ok: false,
      error: {
        code: "INVALID_BASE64",
        field: "$",
        message: "凭证包 Base64 编码已损坏或格式无效，请重新导出后再导入。",
      },
    };
  }
  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i += 4) {
    const c0 = BASE64_CHARS.indexOf(cleaned[i]!);
    const c1 = BASE64_CHARS.indexOf(cleaned[i + 1]!);
    const p2 = cleaned[i + 2] === "=";
    const p3 = cleaned[i + 3] === "=";
    const c2 = p2 ? 0 : BASE64_CHARS.indexOf(cleaned[i + 2]!);
    const c3 = p3 ? 0 : BASE64_CHARS.indexOf(cleaned[i + 3]!);
    if (c0 < 0 || c1 < 0 || (!p2 && c2 < 0) || (!p3 && c3 < 0)) {
      return {
        ok: false,
        error: {
          code: "INVALID_BASE64",
          field: "$",
          message: "凭证包 Base64 包含非法字符，无法解码。",
        },
      };
    }
    const triplet = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    bytes.push((triplet >> 16) & 0xff);
    if (!p2) bytes.push((triplet >> 8) & 0xff);
    if (!p3) bytes.push(triplet & 0xff);
  }
  let text = "";
  for (let i = 0; i < bytes.length; ) {
    const b0 = bytes[i++]!;
    if (b0 < 0x80) {
      text += String.fromCharCode(b0);
    } else if ((b0 & 0xe0) === 0xc0 && i < bytes.length) {
      const b1 = bytes[i++]!;
      if ((b1 & 0xc0) !== 0x80) {
        return {
          ok: false,
          error: {
            code: "INVALID_BASE64",
            field: "$",
            message: "凭证包 Base64 解码后的 UTF-8 字节序列已损坏。",
          },
        };
      }
      text += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else if ((b0 & 0xf0) === 0xe0 && i + 1 < bytes.length) {
      const b1 = bytes[i++]!;
      const b2 = bytes[i++]!;
      if ((b1 & 0xc0) !== 0x80 || (b2 & 0xc0) !== 0x80) {
        return {
          ok: false,
          error: {
            code: "INVALID_BASE64",
            field: "$",
            message: "凭证包 Base64 解码后的 UTF-8 字节序列已损坏。",
          },
        };
      }
      text += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
    } else {
      return {
        ok: false,
        error: {
          code: "INVALID_BASE64",
          field: "$",
          message: "凭证包 Base64 解码后的内容不是有效的 UTF-8 文本。",
        },
      };
    }
  }
  return { ok: true, text };
}

export function formatFreyaAuthValidationErrorZh(error: FreyaAuthValidationError): string {
  switch (error.code) {
    case "EMPTY_INPUT":
      return "凭证包内容为空，请重新选择文件或粘贴。";
    case "INVALID_BASE64":
      return "凭证包 Base64 编码已损坏，请重新导出后导入。";
    case "INVALID_JSON":
      return "凭证包 JSON 格式损坏，无法解析。";
    case "INVALID_ROOT":
      return "凭证包根节点必须是 JSON 对象。";
    case "UNSUPPORTED_SCHEMA":
      return `不支持的凭证包协议（字段：${error.field}）。`;
    case "UNSUPPORTED_VERSION":
      return `不支持的凭证包版本（字段：${error.field}）。`;
    case "MISSING_FIELD":
      return `缺少必填字段：${error.field}。`;
    case "INVALID_FIELD":
      return `字段格式无效：${error.field}。`;
    case "FIELD_TOO_LONG":
      return `字段长度超出安全上限：${error.field}。`;
    case "DUPLICATE_ACCOUNT":
      return `检测到重复账号记录：${error.field}。`;
    case "EMPTY_ACCOUNTS":
      return "凭证包内不包含任何账号记录。";
    case "MISSING_CREDENTIAL":
      return `账号缺少有效凭证字段：${error.field}。`;
  }
}

/**
 * Produces a single-line redacted log summary suitable for Android logcat/diagnostics.
 * Strictly excludes plaintext tokens, cookies, and API keys.
 */
export function formatFreyaAuthRedactedLogLine(result: FreyaAuthImportResult): string {
  if (!result.ok || !result.summary) {
    const codes = result.errors.map((e) => `${e.code}@${e.field}`).join(",");
    return `[freya-auth] import=failed errors=${codes || "UNKNOWN"}`;
  }
  const s = result.summary;
  return `[freya-auth] import=ok source=${s.sourcePlatform} total=${s.totalAccounts} valid=${s.validAccountCount} expired=${s.expiredAccountCount} bundleExpired=${String(s.bundleExpired)}`;
}
