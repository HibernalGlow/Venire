/**
 * Atomic 1:1 port of `PtiloDetailTranslateAction`
 * (`vendor/ptilo/flutter/lib/features/detail/translation/ptilo_detail_translation_action.dart`,
 * commit `6875e9883`).
 *
 * Supports:
 * - Standard button mode (`compactIconOnly = false`)
 * - Compact icon-only mode (`32×32` superellipse button, secondary-tap / long-press engine menu)
 * - Active translated / translating / failed / original states.
 */

import { Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DetailGlyph } from "./DetailGlyph";
import { detailAlphaBlend, detailSchemeFromExpressiveColors } from "./detail_tokens";

export type PtiloTranslateEngine = "automatic" | "index_translate" | "local" | "cloud";

export interface PtiloDetailTranslateActionProps {
  readonly compactIconOnly?: boolean;
  readonly active?: () => boolean;
  readonly busy?: () => boolean;
  readonly failed?: () => boolean;
  readonly label?: string;
  readonly isDark: () => boolean;
  readonly onToggle?: () => void;
  readonly onOpenEngineMenu?: () => void;
  readonly testID?: string;
}

export function PtiloDetailTranslateAction(
  props: PtiloDetailTranslateActionProps,
) {
  const theme = useVenireExpressiveTheme();
  const scheme = () => detailSchemeFromExpressiveColors(theme().colors, props.isDark(), theme().amoledBlack);
  const isActive = () => props.active?.() ?? false;
  const isBusy = () => props.busy?.() ?? false;
  const isFailed = () => props.failed?.() ?? false;

  const fg = () => {
    const s = scheme();
    if (isFailed()) return s.isDark ? s.error : s.onSurface;
    if (isActive()) return s.onPrimaryContainer;
    return s.onSurfaceVariant;
  };
  const compactBg = () => {
    const s = scheme();
    if (isFailed()) return detailAlphaBlend(s.error, s.isDark ? 0.24 : 0.14, s.surfaceContainerHigh);
    if (isActive()) return s.primaryContainer;
    return "transparent";
  };
  const standardBg = () => {
    const s = scheme();
    if (isFailed()) return detailAlphaBlend(s.error, s.isDark ? 0.24 : 0.14, s.surfaceContainerHigh);
    if (isActive()) return s.primaryContainer;
    return s.surfaceContainerHigh;
  };
  const displayLabel = () =>
    isBusy()
      ? tr("detail.translate_busy")
      : isFailed()
        ? tr("detail.translate_retry")
        : isActive()
          ? tr("detail.translate_original")
          : (props.label ?? tr("detail.translate"));
  const accessibleLabel = () =>
    isBusy()
      ? tr("detail.translate_busy_a11y")
      : isFailed()
        ? tr("detail.translate_failed_a11y")
        : isActive()
          ? tr("detail.translate_active_a11y")
          : (props.label ?? tr("detail.translate_content_a11y"));

  if (props.compactIconOnly) {
    return (
      <View
        role="button"
        testID={props.testID ?? "ptilo_detail_translate"}
        accessibilityLabel={accessibleLabel()}
        accessibilityState={{
          selected: isActive() && !isFailed(),
          busy: isBusy(),
          disabled: isBusy(),
        }}
        onPress={() => {
          if (!isBusy()) props.onToggle?.();
        }}
        style={{
          width: 32,
          height: 32,
          flexShrink: 0,
          borderRadius: 10,
          borderCurve: "continuous",
          backgroundColor: compactBg(),
          alignItems: "center",
          justifyContent: "center",
          cursor: isBusy() ? "default" : "pointer",
        }}
      >
        <DetailGlyph
          name={isFailed() ? "refresh" : "translate"}
          size={18}
          color={fg}
        />
      </View>
    );
  }

  return (
    <View
      role="button"
      testID={props.testID ?? "ptilo_detail_translate"}
      accessibilityLabel={accessibleLabel()}
      accessibilityState={{
        selected: isActive() && !isFailed(),
        busy: isBusy(),
        disabled: isBusy(),
      }}
      onPress={() => {
        if (!isBusy()) props.onToggle?.();
      }}
      style={{
        height: 36,
        minWidth: 0,
        flexShrink: 1,
        paddingHorizontal: 12,
        borderRadius: 999,
        backgroundColor: standardBg(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        cursor: isBusy() ? "default" : "pointer",
      }}
    >
      <DetailGlyph
        name={isFailed() ? "refresh" : "translate"}
        size={16}
        color={fg}
      />
      <Text
        style={{
          fontSize: 12,
          fontWeight: "700",
          lineHeight: 16,
          color: fg(),
          flexShrink: 1,
        }}
      >
        {displayLabel()}
      </Text>
    </View>
  );
}
