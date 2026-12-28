/**
 * Backwards-compatible translation facade backed by `nsh/i18n` (`nsh-i18n`).
 *
 * Original Flutter source (read-only): `vendor/ptilo/flutter/lib/i18n/strings.g.dart`.
 * Do not add manual dictionary context state here; add keys to `nsh_i18n.ts` / `locales/`.
 */
import { type JSX } from "nsh";
import { addTranslations } from "nsh/i18n";
import {
  registerVenireTranslations,
  setVenireLocale,
  tr,
} from "./nsh_i18n";

export type PtiloLocale = "zh-CN" | "en";

export interface PtiloTranslations {
  readonly locale: PtiloLocale;
  readonly common: {
    readonly ok: string;
    readonly cancel: string;
    readonly retry: string;
    readonly refresh: string;
    readonly search: string;
    readonly settings: string;
    readonly back: string;
    readonly close: string;
    readonly loading: string;
    readonly empty: string;
  };
  readonly telegram: {
    readonly title: string;
    readonly chats: string;
    readonly messages: string;
    readonly account: string;
    readonly logout: string;
    readonly spoilerReveal: string;
    readonly retryMedia: string;
    readonly videoPreview: string;
    readonly openInReader: string;
  };
}

function buildTranslationsForLocale(locale?: PtiloLocale): PtiloTranslations {
  const opts = locale ? { locale } : undefined;
  const resolvedLocale: PtiloLocale =
    locale ?? (tr("common.ok") === "确定" ? "zh-CN" : "en");
  return {
    locale: resolvedLocale,
    common: {
      ok: tr("common.ok", opts),
      cancel: tr("common.cancel", opts),
      retry: tr("common.retry", opts),
      refresh: tr("common.refresh", opts),
      search: tr("common.search", opts),
      settings: tr("common.settings", opts),
      back: tr("common.back", opts),
      close: tr("common.close", opts),
      loading: tr("common.loading", opts),
      empty: tr("common.empty", opts),
    },
    telegram: {
      title: tr("telegram.title", opts),
      chats: tr("telegram.chats", opts),
      messages: tr("telegram.messages", opts),
      account: tr("telegram.account", opts),
      logout: tr("telegram.logout", opts),
      spoilerReveal: tr("telegram.spoiler_reveal", opts),
      retryMedia: tr("telegram.retry_media", opts),
      videoPreview: tr("telegram.video_preview", opts),
      openInReader: tr("telegram.open_in_reader", opts),
    },
  };
}

function flattenTranslations(value: PtiloTranslations): Record<string, string> {
  return {
    "common.ok": value.common.ok,
    "common.cancel": value.common.cancel,
    "common.retry": value.common.retry,
    "common.refresh": value.common.refresh,
    "common.search": value.common.search,
    "common.settings": value.common.settings,
    "common.back": value.common.back,
    "common.close": value.common.close,
    "common.loading": value.common.loading,
    "common.empty": value.common.empty,
    "telegram.title": value.telegram.title,
    "telegram.chats": value.telegram.chats,
    "telegram.messages": value.telegram.messages,
    "telegram.account": value.telegram.account,
    "telegram.logout": value.telegram.logout,
    "telegram.spoiler_reveal": value.telegram.spoilerReveal,
    "telegram.retry_media": value.telegram.retryMedia,
    "telegram.video_preview": value.telegram.videoPreview,
    "telegram.open_in_reader": value.telegram.openInReader,
  };
}

export const DEFAULT_EN_TRANSLATIONS: PtiloTranslations = buildTranslationsForLocale("en");

export interface TranslationProviderProps {
  readonly value: PtiloTranslations;
  readonly children?: JSX.Element;
}

/**
 * Syncs provided translations into `nsh/i18n` and switches the active locale.
 */
export function TranslationProvider(props: TranslationProviderProps) {
  registerVenireTranslations();
  addTranslations({
    [props.value.locale]: flattenTranslations(props.value),
  });
  setVenireLocale(props.value.locale);
  return <>{props.children}</>;
}

/**
 * Reads the active translations reactively from `nsh/i18n`.
 */
export function usePtiloTranslations(): PtiloTranslations {
  return buildTranslationsForLocale();
}

export interface TreeTranslationProps {
  readonly value?: PtiloTranslations;
  readonly children?: JSX.Element;
}

export function Tree_TranslationProvider_of(props: TreeTranslationProps = {}) {
  if (props.value) {
    return <TranslationProvider value={props.value}>{props.children}</TranslationProvider>;
  }
  registerVenireTranslations();
  return <>{props.children}</>;
}

export function Tree_BuildContextTranslationsExtension_t(props: TreeTranslationProps = {}) {
  if (props.value) {
    return <TranslationProvider value={props.value}>{props.children}</TranslationProvider>;
  }
  registerVenireTranslations();
  return <>{props.children}</>;
}

export {
  FREYA_LANGUAGE_ALIAS_KEYS,
  FREYA_LANGUAGE_PRIMARY_KEY,
  applyFreyaLanguagePreference,
  currentVenireLocale,
  getVenireAvailableLocales,
  isFreyaLanguageKey,
  normalizeLocaleTag,
  readFreyaLanguagePreference,
  registerVenireTranslations,
  setVenireLocale,
  toFreyaLanguageValue,
  toSettingsLanguageTag,
  tr,
  writeFreyaLanguagePreference,
  type FreyaLanguageStoreLike,
  type FreyaLanguageWritableStoreLike,
  type VenireLocaleTag,
} from "./nsh_i18n";
