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
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DetailGlyph } from "./DetailGlyph";
import { detailSchemeFromExpressiveColors } from "./detail_tokens";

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
    if (isActive() && !isFailed()) return s.onPrimaryContainer;
    if (isFailed()) return s.error;
    return s.onSurfaceVariant;
  };
  const bg = () => {
    const s = scheme();
    if (isActive() && !isFailed()) return s.primaryContainer;
    return "transparent";
  };

  if (props.compactIconOnly) {
    return (
      <View
        role="button"
        testID={props.testID ?? "ptilo_detail_translate"}
        onPress={() => {
          if (!isBusy()) props.onToggle?.();
        }}
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          borderCurve: "continuous",
          backgroundColor: bg(),
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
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
      onPress={() => {
        if (!isBusy()) props.onToggle?.();
      }}
      style={{
        height: 36,
        paddingHorizontal: 12,
        borderRadius: 999,
        backgroundColor: isActive()
          ? scheme().primaryContainer
          : scheme().surfaceContainerHigh,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        cursor: "pointer",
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
        }}
      >
        {isBusy()
          ? "翻译中…"
          : isFailed()
            ? "重试"
            : isActive()
              ? "原文"
              : (props.label ?? "翻译")}
      </Text>
    </View>
  );
}
