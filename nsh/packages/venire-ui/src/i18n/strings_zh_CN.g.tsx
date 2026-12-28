/**
 * Backwards-compatible `zh-CN` translation adapter backed by `nsh/i18n` (`nsh-i18n`).
 *
 * Original Flutter source (read-only): `vendor/ptilo/flutter/lib/i18n/strings_zh_CN.g.dart`.
 */
import { type JSX } from "nsh";
import {
  TranslationProvider,
  type PtiloTranslations,
} from "./strings.g";
import { tr } from "./nsh_i18n";

export const ZH_CN_TRANSLATIONS: PtiloTranslations = {
  locale: "zh-CN",
  common: {
    ok: tr("common.ok", { locale: "zh-CN" }),
    cancel: tr("common.cancel", { locale: "zh-CN" }),
    retry: tr("common.retry", { locale: "zh-CN" }),
    refresh: tr("common.refresh", { locale: "zh-CN" }),
    search: tr("common.search", { locale: "zh-CN" }),
    settings: tr("common.settings", { locale: "zh-CN" }),
    back: tr("common.back", { locale: "zh-CN" }),
    close: tr("common.close", { locale: "zh-CN" }),
    loading: tr("common.loading", { locale: "zh-CN" }),
    empty: tr("common.empty", { locale: "zh-CN" }),
  },
  telegram: {
    title: tr("telegram.title", { locale: "zh-CN" }),
    chats: tr("telegram.chats", { locale: "zh-CN" }),
    messages: tr("telegram.messages", { locale: "zh-CN" }),
    account: tr("telegram.account", { locale: "zh-CN" }),
    logout: tr("telegram.logout", { locale: "zh-CN" }),
    spoilerReveal: tr("telegram.spoiler_reveal", { locale: "zh-CN" }),
    retryMedia: tr("telegram.retry_media", { locale: "zh-CN" }),
    videoPreview: tr("telegram.video_preview", { locale: "zh-CN" }),
    openInReader: tr("telegram.open_in_reader", { locale: "zh-CN" }),
  },
};

export interface TreeZhCnTranslationsProps {
  readonly overrides?: Partial<PtiloTranslations>;
  readonly children?: JSX.Element;
}

export function Tree_Translations_of(props: TreeZhCnTranslationsProps = {}) {
  const merged: PtiloTranslations = {
    locale: props.overrides?.locale ?? ZH_CN_TRANSLATIONS.locale,
    common: { ...ZH_CN_TRANSLATIONS.common, ...props.overrides?.common },
    telegram: { ...ZH_CN_TRANSLATIONS.telegram, ...props.overrides?.telegram },
  };
  return <TranslationProvider value={merged}>{props.children}</TranslationProvider>;
}
