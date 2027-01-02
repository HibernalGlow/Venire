// vendor/ptilo/flutter/lib/ptilo_locale_host.dart
// Unified with `nsh/i18n` (`nsh-i18n`) in NSH-65.

import { context, signal, View, type Accessor } from "nsh";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  normalizeLocaleTag,
  registerVenireTranslations,
  setVenireLocale,
  tr,
} from "../../../packages/venire-ui/src/i18n/nsh_i18n";

export type PtiloLocaleCode = "zh-CN" | "en-US" | "ja-JP";

export const PTILO_SUPPORTED_LOCALES: readonly PtiloLocaleCode[] = [
  "zh-CN",
  "en-US",
  "ja-JP",
];

export interface PtiloLocaleContextValue {
  readonly locale: Accessor<PtiloLocaleCode>;
  readonly setLocale: (next: PtiloLocaleCode) => void;
}

const defaultLocaleSig = signal<PtiloLocaleCode>("zh-CN");

function syncNshLocale(next: PtiloLocaleCode | string): void {
  registerVenireTranslations();
  setVenireLocale(normalizeLocaleTag(next));
}

export const PtiloLocaleContext = context<PtiloLocaleContextValue>({
  locale: () => defaultLocaleSig(),
  setLocale: (next) => {
    defaultLocaleSig.set(next);
    syncNshLocale(next);
  },
});

export function usePtiloLocale(): PtiloLocaleContextValue {
  return PtiloLocaleContext();
}

export interface PtiloLocaleHostProps {
  /** Initial locale; defaults to `zh-CN` matching `LocaleSettings.setLocale(AppLocale.zhCn)`. */
  initialLocale?: PtiloLocaleCode;
  /** Controlled locale accessor when hosted by an outer settings store. */
  locale?: Accessor<PtiloLocaleCode>;
  /** Callback fired when locale changes. */
  onLocaleChange?: (next: PtiloLocaleCode) => void;
  /** Optional builder receiving the resolved effective locale. */
  builder?: (locale: PtiloLocaleCode) => unknown;
  /** Direct children rendered inside the locale scope. */
  children?: unknown;
}

/**
 * Exposes the effective Ptilo locale to the root shell and descendant widgets,
 * keeping `nsh/i18n` synchronized on mount and every locale change.
 */
export function Tree_PtiloLocaleHost_build(props: PtiloLocaleHostProps = {}) {
  const theme = useVenireExpressiveTheme();
  const initial = props.initialLocale ?? "zh-CN";
  const localLocale = signal<PtiloLocaleCode>(initial);
  syncNshLocale(props.locale ? props.locale() : initial);

  const effectiveLocale: Accessor<PtiloLocaleCode> = () =>
    props.locale ? props.locale() : localLocale();

  const setLocale = (next: PtiloLocaleCode) => {
    localLocale.set(next);
    defaultLocaleSig.set(next);
    syncNshLocale(next);
    props.onLocaleChange?.(next);
  };

  const ctxValue: PtiloLocaleContextValue = {
    locale: effectiveLocale,
    setLocale,
  };

  return (
    <PtiloLocaleContext.Provider value={ctxValue}>
      <View
        testID="ptilo-locale-host"
        accessibilityLabel={tr("locale.context_label", { locale: effectiveLocale() })}
        class="w-full h-full"
        style={{ backgroundColor: theme().colors.surface }}
      >
        {props.builder ? (props.builder(effectiveLocale()) as any) : (props.children as any)}
      </View>
    </PtiloLocaleContext.Provider>
  );
}

export const PtiloLocaleHost = Tree_PtiloLocaleHost_build;
