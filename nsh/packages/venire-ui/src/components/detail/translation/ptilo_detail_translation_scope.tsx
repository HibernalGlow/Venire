// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/translation/ptilo_detail_translation_scope.dart

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../../expressive";
import { DetailGlyph } from "../DetailGlyph";

export type PtiloTagTranslationOrigin =
  | "original"
  | "official"
  | "dictionary"
  | "engine"
  | "ai";

export interface PtiloTagOriginBadgeProps {
  readonly origin?: PtiloTagTranslationOrigin;
  readonly label?: string;
}

const ORIGIN_LABELS: Record<PtiloTagTranslationOrigin, string> = {
  original: "原文",
  official: "官方",
  dictionary: "词典",
  engine: "机翻",
  ai: "AI",
};

export function PtiloTagOriginBadge(props: PtiloTagOriginBadgeProps) {
  const theme = useVenireExpressiveTheme();
  const origin = () => props.origin ?? "original";
  const text = () => props.label ?? ORIGIN_LABELS[origin()];

  const badgeColors = () => {
    const c = theme().colors;
    switch (origin()) {
      case "official":
      case "dictionary":
        return { bg: c.primaryContainer, fg: c.onPrimaryContainer };
      case "engine":
      case "ai":
        return { bg: c.secondaryContainer, fg: c.onSecondaryContainer };
      default:
        return { bg: c.surfaceContainerHighest, fg: c.onSurfaceVariant };
    }
  };

  return origin() !== "original" ? (
    <View
      accessibilityLabel={`翻译来源：${text()}`}
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 3,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: badgeColors().bg,
      })}
    >
      <DetailGlyph
        name="translate"
        size={10}
        color={() => badgeColors().fg}
      />
      <Text
        style={() => ({
          fontSize: 10,
          fontWeight: "600",
          color: badgeColors().fg,
        })}
      >
        {text()}
      </Text>
    </View>
  ) : null;
}

export interface PtiloDetailTranslationScopeProps {
  readonly children?: unknown;
}

export function PtiloDetailTranslationScope(
  props: PtiloDetailTranslationScopeProps,
) {
  return <View>{props.children as any}</View>;
}

export function Tree_PtiloTagOriginBadge_build(props: PtiloTagOriginBadgeProps) {
  return <PtiloTagOriginBadge {...props} />;
}

export function Tree_PtiloTagOriginBadge_build_origin_chip(
  props: PtiloTagOriginBadgeProps,
) {
  return <PtiloTagOriginBadge {...props} />;
}
