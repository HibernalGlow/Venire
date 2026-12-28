/**
 * Unified NSH i18n adapter backed by `nsh/i18n` (`nsh-i18n`).
 *
 * Aligns read-only keys with Flutter slang sources:
 * - `vendor/ptilo/flutter/lib/i18n/en_US.i18n.json`
 * - `vendor/ptilo/flutter/lib/i18n/zh_CN.i18n.json`
 *
 * Reads and writes the user's `~/.freya/` language preference using the same
 * field names as legacy Flutter (`ui.language`: `"zh"` / `"en"` / `"ja"` / `"system"`)
 * and NSH workbench settings (`appearance.language`, `appearance.locale`).
 * Does NOT modify or delete Flutter slang files.
 */
import { signal } from "nsh";
import {
  addTranslations,
  availableLocales,
  setLocale as setNshLocale,
  t as nshT,
} from "nsh/i18n";

export type VenireLocaleTag = "zh-CN" | "en" | "ja-JP";

/** Canonical Flutter `~/.freya/` language key (`ptilo_settings_l10n.dart`). */
export const FREYA_LANGUAGE_PRIMARY_KEY = "ui.language" as const;

/** Secondary NSH settings aliases kept synchronized with `ui.language`. */
export const FREYA_LANGUAGE_ALIAS_KEYS = [
  "appearance.language",
  "appearance.locale",
] as const;

export function isFreyaLanguageKey(key: string): boolean {
  return (
    key === FREYA_LANGUAGE_PRIMARY_KEY ||
    key === "appearance.language" ||
    key === "appearance.locale"
  );
}

/** Minimal structural subset of `FreyaSharedStore` for reading language preference. */
export interface FreyaLanguageStoreLike {
  stringValue(key: string, fallback: string): string;
}

/** Structural subset of `FreyaSharedStore` supporting `~/.freya/` write-back. */
export interface FreyaLanguageWritableStoreLike extends FreyaLanguageStoreLike {
  setSettingValue(key: string, value: unknown): Promise<void>;
}

/**
 * Canonical dictionary aligned with Flutter slang (`en_US` / `zh_CN`).
 * Keys use `nsh-i18n` (`rust-i18n`) flat dotted format with `%{name}` interpolation.
 */
export const VENIRE_I18N_DICTIONARY: Readonly<Record<"en" | "zh-CN", Readonly<Record<string, string>>>> = {
  en: {
    "common.ok": "OK",
    "common.cancel": "Cancel",
    "common.retry": "Retry",
    "common.refresh": "Refresh",
    "common.search": "Search",
    "common.settings": "Settings",
    "common.back": "Back",
    "common.close": "Close",
    "common.loading": "Loading…",
    "common.empty": "No items",
    "common.confirm": "Confirm",
    "common.apply": "Apply",
    "common.reset": "Reset",
    "common.save": "Save",
    "common.follow_system": "Follow system",
    "common.greeting": "Hello, %{name}!",
    "common.en_only_fallback": "English fallback text",
    "telegram.title": "Telegram",
    "telegram.chats": "Chats",
    "telegram.messages": "Messages",
    "telegram.account": "Account",
    "telegram.logout": "Log out",
    "telegram.spoiler_reveal": "Spoiler hidden, tap to reveal",
    "telegram.retry_media": "Media failed to load",
    "telegram.video_preview": "Video preview",
    "telegram.open_in_reader": "Open in reader",
    "ptilo.tab_recommend": "Recommended",
    "ptilo.tab_discover": "Discover",
    "ptilo.tab_ranking": "Ranking",
    "ptilo.tab_following": "Feed",
    "ptilo.tab_search": "Search",
    "ptilo.tab_library": "Bookmark",
    "ptilo.tab_review": "Review",
    "ptilo.tab_data": "Data",
    "ptilo.tab_me": "Me",
    "ptilo.tab_downloads": "Downloads",
    "ptilo.tab_settings": "Settings",
    "ptilo.tab_browser": "Browser",
    "ptilo.interface_language": "Interface language (Language)",
    "ptilo.simplified_chinese": "Simplified Chinese",
    "ptilo.english": "English",
    "ptilo.japanese": "Japanese",
    "ptilo.theme_colors": "Theme colors",
    "ptilo.appearance_details": "Appearance & Details",
    "ptilo.dark_mode": "Dark mode",
    "ptilo.light": "Light",
    "ptilo.dark": "Dark",
    "ptilo.follow_system": "Follow system",
    "ptilo.download_config": "Download Config",
    "ptilo.sync_backup": "Sync & Backup",
    "ptilo.about_ptilo": "About Ptilo",
    "ptilo.not_signed_in": "Not signed in",
    "ptilo.sign_in_now": "Sign in now",
    "ptilo.load_failed": "Failed to load",
    "ptilo.selected_count": "%{count} selected",
  },
  "zh-CN": {
    "common.ok": "确定",
    "common.cancel": "取消",
    "common.retry": "重试",
    "common.refresh": "刷新",
    "common.search": "搜索",
    "common.settings": "设置",
    "common.back": "返回",
    "common.close": "关闭",
    "common.loading": "加载中…",
    "common.empty": "暂无内容",
    "common.confirm": "确定",
    "common.apply": "应用",
    "common.reset": "重置",
    "common.save": "保存",
    "common.follow_system": "跟随系统",
    "common.greeting": "你好，%{name}！",
    "telegram.title": "Telegram",
    "telegram.chats": "会话",
    "telegram.messages": "消息",
    "telegram.account": "账号",
    "telegram.logout": "退出登录",
    "telegram.spoiler_reveal": "剧透遮罩，点击查看",
    "telegram.retry_media": "媒体加载失败",
    "telegram.video_preview": "视频预览",
    "telegram.open_in_reader": "在阅读器打开",
    "ptilo.tab_recommend": "推荐",
    "ptilo.tab_discover": "发现",
    "ptilo.tab_ranking": "榜单",
    "ptilo.tab_following": "动态",
    "ptilo.tab_search": "搜索",
    "ptilo.tab_library": "收藏",
    "ptilo.tab_review": "回顾",
    "ptilo.tab_data": "数据",
    "ptilo.tab_me": "我的",
    "ptilo.tab_downloads": "下载",
    "ptilo.tab_settings": "设置",
    "ptilo.tab_browser": "浏览器",
    "ptilo.interface_language": "界面语言（Language）",
    "ptilo.simplified_chinese": "简体中文",
    "ptilo.english": "English",
    "ptilo.japanese": "日本語",
    "ptilo.theme_colors": "主题配色",
    "ptilo.appearance_details": "外观与详情",
    "ptilo.dark_mode": "深色模式",
    "ptilo.light": "浅色",
    "ptilo.dark": "深色",
    "ptilo.follow_system": "跟随系统",
    "ptilo.download_config": "下载配置",
    "ptilo.sync_backup": "同步与备份",
    "ptilo.about_ptilo": "关于 Ptilo",
    "ptilo.not_signed_in": "未登录",
    "ptilo.sign_in_now": "立即登录",
    "ptilo.load_failed": "加载失败",
    "ptilo.selected_count": "%{count} 项已选",
  },
};

let registered = false;
const activeLocaleSig = signal<string | null>(null);

/**
 * Normalizes a persisted Flutter/NSH language value into a BCP 47 tag for `nsh/i18n`.
 * Returns `null` for `"system"`, empty, or unset values so `nsh/i18n` follows the OS.
 */
export function normalizeLocaleTag(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/_/g, "-");
  if (!cleaned || cleaned.toLowerCase() === "system" || cleaned.toLowerCase() === "auto") {
    return null;
  }
  const lower = cleaned.toLowerCase();
  if (lower === "zh" || lower === "zh-cn" || lower === "zh-hans" || lower === "zh-sg") {
    return "zh-CN";
  }
  if (lower === "en" || lower === "en-us" || lower === "en-gb") {
    return "en";
  }
  if (lower === "ja" || lower === "ja-jp") {
    return "ja-JP";
  }
  return cleaned;
}

/**
 * Maps any locale input to legacy Flutter's `~/.freya/` canonical `ui.language` value
 * (`"zh"` | `"en"` | `"ja"` | `"system"`).
 */
export function toFreyaLanguageValue(raw?: string | null): "zh" | "en" | "ja" | "system" {
  const tag = normalizeLocaleTag(raw);
  if (tag === "zh-CN") return "zh";
  if (tag === "en") return "en";
  if (tag === "ja-JP") return "ja";
  return "system";
}

/**
 * Maps any locale input to the settings-page BCP 47 form (`"zh-CN"` | `"en-US"` | `"ja-JP"` | `"system"`).
 */
export function toSettingsLanguageTag(raw?: string | null): "zh-CN" | "en-US" | "ja-JP" | "system" {
  const tag = normalizeLocaleTag(raw);
  if (tag === "zh-CN") return "zh-CN";
  if (tag === "en") return "en-US";
  if (tag === "ja-JP") return "ja-JP";
  return "system";
}

/** Returns the reactive normalized locale currently applied to `nsh/i18n` (`null` = follow OS). */
export function currentVenireLocale(): string | null {
  return activeLocaleSig();
}

/**
 * Registers the aligned Venire dictionary into `nsh/i18n` once per surface.
 * Safe to call repeatedly (idempotent unless `force` is true).
 */
export function registerVenireTranslations(force = false): void {
  if (registered && !force) return;
  addTranslations({
    en: { ...VENIRE_I18N_DICTIONARY.en },
    "zh-CN": { ...VENIRE_I18N_DICTIONARY["zh-CN"] },
  });
  registered = true;
}

/**
 * Reads the persisted language preference from a `~/.freya/` store.
 * Priority matches Flutter canonical key (`ui.language`) before NSH aliases.
 */
export function readFreyaLanguagePreference(store: FreyaLanguageStoreLike): string {
  const fromFlutter = store.stringValue(FREYA_LANGUAGE_PRIMARY_KEY, "").trim();
  if (fromFlutter) return fromFlutter;
  const fromSettings = store.stringValue("appearance.language", "").trim();
  if (fromSettings) return fromSettings;
  return store.stringValue("appearance.locale", "").trim();
}

/**
 * Sets the active `nsh/i18n` locale (or `null` to follow system language).
 */
export function setVenireLocale(raw?: string | null): string | null {
  registerVenireTranslations();
  const tag = normalizeLocaleTag(raw);
  setNshLocale(tag);
  activeLocaleSig.set(tag);
  return tag;
}

/**
 * Applies the language preference stored in `~/.freya/` (or a raw preference string)
 * to `nsh/i18n` so all views reading `t()` update reactively.
 */
export function applyFreyaLanguagePreference(
  source: FreyaLanguageStoreLike | string | null | undefined,
): string | null {
  const raw =
    typeof source === "string" || source == null
      ? source
      : readFreyaLanguagePreference(source);
  return setVenireLocale(raw);
}

/**
 * Switches `nsh/i18n` immediately and persists the language preference to `~/.freya/`
 * under Flutter's canonical `ui.language` key plus NSH `appearance.language` / `appearance.locale`.
 */
export async function writeFreyaLanguagePreference(
  store: FreyaLanguageWritableStoreLike,
  raw?: string | null,
): Promise<string | null> {
  const tag = setVenireLocale(raw);
  const freyaVal = toFreyaLanguageValue(raw);
  const settingsTag = toSettingsLanguageTag(raw);
  const localeAlias = tag === "ja-JP" ? "ja" : (tag ?? "system");
  await Promise.all([
    store.setSettingValue(FREYA_LANGUAGE_PRIMARY_KEY, freyaVal),
    store.setSettingValue("appearance.language", settingsTag),
    store.setSettingValue("appearance.locale", localeAlias),
  ]);
  return tag;
}

/** Returns sorted BCP 47 locale tags currently loaded in `nsh/i18n`. */
export function getVenireAvailableLocales(): string[] {
  registerVenireTranslations();
  return availableLocales();
}

/**
 * Translates a key via `nsh/i18n`.
 * Falls back through subtags (`zh-CN` -> `zh` -> `en`), then `<locale>.<key>`.
 */
export function tr(
  key: string,
  options?: { readonly locale?: string; readonly [name: string]: unknown },
): string {
  registerVenireTranslations();
  return nshT(key, options as Parameters<typeof nshT>[1]);
}

// Register translations eagerly when the module is loaded so `t()` works immediately.
registerVenireTranslations();
