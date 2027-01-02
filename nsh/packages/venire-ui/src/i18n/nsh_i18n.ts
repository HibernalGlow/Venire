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
import { DICT_BROWSER_EN, DICT_BROWSER_ZH_CN } from "./dict_browser";
import { SIDEBAR_GROUPS_EN, SIDEBAR_GROUPS_ZH } from "./dict_sidebar_groups";
import { BUBBLES_EN, BUBBLES_ZH } from "./dict_bubbles";
import { DICT_CORE_EN, DICT_CORE_ZH_CN } from "./dict_core";
import { DICT_ROSSI_EN, DICT_ROSSI_ZH_CN } from "./dict_rossi";
import { DICT_DETAIL_TRANSLATION_EN, DICT_DETAIL_TRANSLATION_ZH_CN } from "./dict_detail_translation";
import { DICT_DETAIL_EN, DICT_DETAIL_ZH_CN } from "./dict_detail";
import { DICT_DISCOVER_EN, DICT_DISCOVER_ZH_CN } from "./dict_discover";
import { DICT_INGEST_EN, DICT_INGEST_ZH_CN } from "./dict_ingest";
import { DICT_MEDIA_EN, DICT_MEDIA_ZH_CN } from "./dict_media";
import { DICT_RECOMMEND_EN, DICT_RECOMMEND_ZH_CN } from "./dict_recommend";
import { DICT_SETTINGS_EN, DICT_SETTINGS_ZH_CN } from "./dict_settings";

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
 * Split into domain modules (`dict_core`, `dict_detail`, `dict_settings`, `dict_ingest`)
 * so every file stays well below the 1000-line limit.
 * Keys use `nsh-i18n` (`rust-i18n`) flat dotted format with `%{name}` interpolation.
 */
export const VENIRE_I18N_DICTIONARY: Readonly<
  Record<"en" | "zh-CN", Readonly<Record<string, string>>>
> = {
  en: {
    ...DICT_CORE_EN,
    ...DICT_BROWSER_EN,
    ...BUBBLES_EN,
    ...SIDEBAR_GROUPS_EN,
    ...DICT_DETAIL_EN,
    ...DICT_DETAIL_TRANSLATION_EN,
    ...DICT_ROSSI_EN,
    ...DICT_DISCOVER_EN,
    ...DICT_RECOMMEND_EN,
    ...DICT_SETTINGS_EN,
    ...DICT_INGEST_EN,
    ...DICT_MEDIA_EN,
  },
  "zh-CN": {
    ...DICT_CORE_ZH_CN,
    ...DICT_BROWSER_ZH_CN,
    ...BUBBLES_ZH,
    ...SIDEBAR_GROUPS_ZH,
    ...DICT_DETAIL_ZH_CN,
    ...DICT_DETAIL_TRANSLATION_ZH_CN,
    ...DICT_ROSSI_ZH_CN,
    ...DICT_DISCOVER_ZH_CN,
    ...DICT_RECOMMEND_ZH_CN,
    ...DICT_SETTINGS_ZH_CN,
    ...DICT_INGEST_ZH_CN,
    ...DICT_MEDIA_ZH_CN,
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
    zh: { ...VENIRE_I18N_DICTIONARY["zh-CN"] },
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
  const fromLocale = store.stringValue("appearance.locale", "").trim();
  if (fromLocale) return fromLocale;
  const fromLegacyApp = store.stringValue("settings.appLanguage", "").trim();
  if (fromLegacyApp) return fromLegacyApp;
  const fromLegacyShaft = store.stringValue("settings.appearance.legacyShaftAppLanguage", "").trim();
  if (fromLegacyShaft) return fromLegacyShaft;
  return store.stringValue("settings.ptiloExtensions.languageCode", "").trim();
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
