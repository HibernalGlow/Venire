/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_l10n.dart`.
 *
 * Settings localization helper, surface palette helpers, and labeled slider row.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Slider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph, type SettingsGlyphName } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export type PtiloSettingsLocale = "zh" | "en";

export function ptiloL10nText(
  locale: PtiloSettingsLocale,
  zh: string,
  en: string,
): string {
  return locale === "en" ? en : zh;
}

export function ptiloSettingsPaneBackground(isDark: boolean, surface: string, surfaceContainerLow: string): string {
  return isDark ? surface : surfaceContainerLow;
}

export function ptiloSettingsCardBackground(isDark: boolean, surfaceContainerHigh: string, surfaceBright: string): string {
  return isDark ? surfaceContainerHigh : surfaceBright;
}

export function Tree_ptiloSettingTranslations(props: {
  readonly scope?: Scope;
  readonly locale?: PtiloSettingsLocale;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const locale = props.locale ?? "zh";
  const localeLabel = locale === "en" ? "English" : "中文";
  return (
    <View
      testID={props.testID ?? "ptilo_settings_l10n_scope"}
      accessibilityLabel={locale === "en" ? "当前语言：英文" : "当前语言：简体中文"}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: theme().colors.surfaceContainerHighest,
        flexShrink: 0,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
        {localeLabel}
      </Text>
    </View>
  );
}

export interface PtiloLabeledSliderRowProps {
  readonly scope?: Scope;
  readonly label?: string;
  readonly valueText?: string;
  readonly value?: number;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly divisions?: number;
  readonly onChanged?: (value: number) => void;
  readonly trailingGlyph?: SettingsGlyphName;
  readonly minLabel?: string;
  readonly midLabel?: string;
  readonly maxLabel?: string;
  readonly testID?: string;
}

export function Tree_PtiloLabeledSliderRow_build(
  props: PtiloLabeledSliderRowProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const min = props.min ?? 0;
  const max = props.max ?? 100;
  const initial = Math.min(max, Math.max(min, props.value ?? min));
  const current = signal(initial);

  const label = props.label ?? props.scope?.n4?.text?.() ?? "数值调节";
  const displayValue = props.valueText ?? props.scope?.n5?.text?.() ?? `${Math.round(current())}`;
  const hasTicks = Boolean(props.minLabel || props.midLabel || props.maxLabel);
  const trailingGlyph = props.trailingGlyph;

  return (
    <View
      testID={props.testID ?? "ptilo_labeled_slider_row"}
      accessibilityLabel={`${label}，当前值 ${displayValue}`}
      style={{ flexDirection: "column", alignItems: "stretch", rowGap: 4, minWidth: 0 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
            {label}
          </Text>
        </View>
        <Text
          style={{
            fontSize: 13,
            fontWeight: "800",
            color: theme().colors.primary,
            flexShrink: 0,
          }}
        >
          {displayValue}
        </Text>
        {trailingGlyph ? (
          <View style={{ marginLeft: 2, flexShrink: 0 }}>
            <SettingsGlyph
              name={() => trailingGlyph}
              size={18}
              color={() => theme().colors.onSurfaceVariant}
            />
          </View>
        ) : null}
      </View>

      <Slider
        value={current()}
        min={min}
        max={max}
        onValueChange={(next: number) => {
          const clamped = Math.min(max, Math.max(min, next));
          current.set(clamped);
          props.onChanged?.(clamped);
        }}
      />

      {hasTicks ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            minWidth: 0,
          }}
        >
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            {props.minLabel ?? ""}
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            {props.midLabel ?? ""}
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            {props.maxLabel ?? ""}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
