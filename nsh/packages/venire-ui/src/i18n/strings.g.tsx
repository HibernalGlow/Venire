// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/i18n/strings.g.dart
import { context, type JSX } from "nsh";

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

export const DEFAULT_EN_TRANSLATIONS: PtiloTranslations = {
  locale: "en",
  common: {
    ok: "OK",
    cancel: "Cancel",
    retry: "Retry",
    refresh: "Refresh",
    search: "Search",
    settings: "Settings",
    back: "Back",
    close: "Close",
    loading: "Loading…",
    empty: "No items",
  },
  telegram: {
    title: "Telegram",
    chats: "Chats",
    messages: "Messages",
    account: "Account",
    logout: "Log out",
    spoilerReveal: "Spoiler hidden, tap to reveal",
    retryMedia: "Media failed to load",
    videoPreview: "Video preview",
    openInReader: "Open in reader",
  },
};

export const PtiloTranslationContext = context<PtiloTranslations>(DEFAULT_EN_TRANSLATIONS);

export interface TranslationProviderProps {
  readonly value: PtiloTranslations;
  readonly children?: JSX.Element;
}

export function TranslationProvider(props: TranslationProviderProps) {
  return (
    <PtiloTranslationContext.Provider value={props.value}>
      {props.children}
    </PtiloTranslationContext.Provider>
  );
}

export function usePtiloTranslations(): PtiloTranslations {
  return PtiloTranslationContext();
}

export interface TreeTranslationProps {
  readonly value?: PtiloTranslations;
  readonly children?: JSX.Element;
}

export function Tree_TranslationProvider_of(props: TreeTranslationProps = {}) {
  const value = props.value ?? usePtiloTranslations();
  return <TranslationProvider value={value}>{props.children}</TranslationProvider>;
}

export function Tree_BuildContextTranslationsExtension_t(props: TreeTranslationProps = {}) {
  const value = props.value ?? usePtiloTranslations();
  return <TranslationProvider value={value}>{props.children}</TranslationProvider>;
}
