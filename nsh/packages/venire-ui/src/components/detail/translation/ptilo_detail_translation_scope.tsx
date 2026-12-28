// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/translation/ptilo_detail_translation_scope.dart

import { Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../../expressive";
import { DetailGlyph } from "../DetailGlyph";

export type TagTranslationOrigin = "official" | "dictionary" | "machine" | "original";

export interface PtiloTagOriginBadgeProps {
  readonly origin?: TagTranslationOrigin;
  readonly size?: number;
}

export function PtiloTagOriginBadge(props: PtiloTagOriginBadgeProps) {
  const theme = useVenireExpressiveTheme();
  const origin = () => props.origin ?? "original";
  const label = () => {
    switch (origin()) {
      case "official":
        return "官方";
      case "dictionary":
        return "词典";
      case "machine":
        return "机翻";
      default:
        return "原文";
    }
  };
  const tint = () => {
    switch (origin()) {
      case "official":
        return theme().colors.primary;
      case "dictionary":
        return theme().colors.tertiary;
      case "machine":
        return theme().colors.secondary;
      default:
        return theme().colors.onSurfaceVariant;
    }
  };

  return (
    <Show when={() => origin() !== "original"}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 3,
          paddingHorizontal: 5,
          paddingVertical: 1,
          borderRadius: 999,
        }}
      >
        <DetailGlyph
          name={origin() === "dictionary" ? "book" : "sparkle"}
          size={props.size ?? 11}
          color={tint}
        />
        <Text style={() => ({ fontSize: 10, fontWeight: "600", color: tint() })}>
          {label()}
        </Text>
      </View>
    </Show>
  );
}

export interface PtiloDetailTranslationScopeProps {
  readonly children?: unknown;
}

export function PtiloDetailTranslationScope(
  props: PtiloDetailTranslationScopeProps,
) {
  return <View style={{ flex: 1 }}>{props.children as any}</View>;
}

export function Tree_PtiloTagOriginBadge_build(
  props: PtiloTagOriginBadgeProps,
) {
  return <PtiloTagOriginBadge {...props} />;
}

export function Tree_PtiloDetailTranslationScope_categoryTokens(props: {
  children?: unknown;
}) {
  return <View>{props.children as any}</View>;
}

export function Tree_PtiloDetailTranslationScope_originOf(props: {
  origin?: TagTranslationOrigin;
}) {
  return <PtiloTagOriginBadge origin={props.origin} />;
}

export function Tree_PtiloDetailTranslationScope_display(props: {
  text?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Text style={() => ({ fontSize: 12, color: theme().colors.onSurface })}>
      {props.text ?? ""}
    </Text>
  );
}

export function Tree_PtiloDetailTranslationScope_translatedTextOf(props: {
  text?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Text style={() => ({ fontSize: 12, color: theme().colors.onSurface })}>
      {props.text ?? ""}
    </Text>
  );
}

export function Tree__PtiloDetailTranslationState__openSettings(props: {
  children?: unknown;
}) {
  return <View>{props.children as any}</View>;
}

export function Tree__PtiloDetailTranslationState__choose(props: {
  children?: unknown;
}) {
  return <View>{props.children as any}</View>;
}

export function Tree__PtiloDetailTranslationState_build(
  props: PtiloDetailTranslationScopeProps,
) {
  return <PtiloDetailTranslationScope {...props} />;
}
