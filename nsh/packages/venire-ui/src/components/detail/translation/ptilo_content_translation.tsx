// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/translation/ptilo_content_translation.dart

import { Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../../expressive";

export type TranslationDisplayMode = "original" | "translated" | "bilingual";

export interface PtiloTranslatedTextProps {
  readonly original: string;
  readonly translated?: string;
  readonly mode?: TranslationDisplayMode;
  readonly fontSize?: number;
  readonly fontWeight?: "400" | "500" | "600" | "700";
}

export function PtiloTranslatedText(props: PtiloTranslatedTextProps) {
  const theme = useVenireExpressiveTheme();
  const mode = () => props.mode ?? "original";
  const hasTranslation = () => Boolean(props.translated && props.translated !== props.original);
  const size = () => props.fontSize ?? 13;
  const weight = () => props.fontWeight ?? "400";

  return (
    <View style={{ flexDirection: "column", gap: 3 }}>
      <Show when={() => mode() === "translated" && hasTranslation()}>
        <Text
          style={() => ({
            fontSize: size(),
            fontWeight: weight(),
            color: theme().colors.onSurface,
          })}
        >
          {props.translated ?? props.original}
        </Text>
      </Show>

      <Show when={() => mode() === "bilingual" && hasTranslation()}>
        <View style={{ flexDirection: "column", gap: 2 }}>
          <Text
            style={() => ({
              fontSize: size(),
              fontWeight: weight(),
              color: theme().colors.onSurface,
            })}
          >
            {props.translated ?? ""}
          </Text>
          <Text
            style={() => ({
              fontSize: Math.max(11, size() - 1),
              color: theme().colors.onSurfaceVariant,
            })}
          >
            {props.original}
          </Text>
        </View>
      </Show>

      <Show when={() => mode() === "original" || !hasTranslation()}>
        <Text
          style={() => ({
            fontSize: size(),
            fontWeight: weight(),
            color: theme().colors.onSurface,
          })}
        >
          {props.original}
        </Text>
      </Show>
    </View>
  );
}

export function Tree_PtiloContentTranslationSettings_open(props: {
  children?: unknown;
}) {
  return <View>{props.children as any}</View>;
}

export function Tree_PtiloTranslatedText__render(
  props: PtiloTranslatedTextProps,
) {
  return <PtiloTranslatedText {...props} />;
}

export function Tree_PtiloTranslatedText__render_line(props: {
  text?: string;
  muted?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Text
      style={() => ({
        fontSize: props.muted ? 12 : 13,
        color: props.muted
          ? theme().colors.onSurfaceVariant
          : theme().colors.onSurface,
      })}
    >
      {props.text ?? ""}
    </Text>
  );
}

export function Tree_PtiloTranslatedText_build(
  props: PtiloTranslatedTextProps,
) {
  return <PtiloTranslatedText {...props} />;
}

export function Tree_PtiloTranslatedText_build_render(
  props: PtiloTranslatedTextProps,
) {
  return <PtiloTranslatedText {...props} />;
}

export function Tree__ContentFieldState_build(props: PtiloTranslatedTextProps) {
  return <PtiloTranslatedText {...props} />;
}
