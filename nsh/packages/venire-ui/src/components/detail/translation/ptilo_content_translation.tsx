// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/translation/ptilo_content_translation.dart

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../../expressive";

export type PtiloContentTranslationMode =
  | "original"
  | "translated"
  | "bilingual";

export interface PtiloTranslatedTextProps {
  readonly original: string;
  readonly translated?: string;
  readonly mode?: PtiloContentTranslationMode;
  readonly fontSize?: number;
  readonly lineHeight?: number;
}

export function PtiloTranslatedText(props: PtiloTranslatedTextProps) {
  const theme = useVenireExpressiveTheme();
  const mode = () => props.mode ?? "original";
  const hasTranslation = () =>
    Boolean(props.translated && props.translated.trim().length > 0);
  const size = () => props.fontSize ?? 14;
  const leading = () => props.lineHeight ?? Math.round(size() * 1.45);

  return (
    <View style={{ flexDirection: "column", gap: 4 }}>
      {mode() === "translated" && hasTranslation() ? (
        <Text
          style={() => ({
            fontSize: size(),
            lineHeight: leading(),
            color: theme().colors.onSurface,
          })}
        >
          {props.translated ?? ""}
        </Text>
      ) : null}

      {mode() === "bilingual" && hasTranslation() ? (
        <View style={{ flexDirection: "column", gap: 3 }}>
          <Text
            style={() => ({
              fontSize: size(),
              lineHeight: leading(),
              color: theme().colors.onSurface,
            })}
          >
            {props.translated ?? ""}
          </Text>
          <Text
            style={() => ({
              fontSize: Math.max(11, size() - 1),
              lineHeight: Math.max(16, leading() - 2),
              color: theme().colors.onSurfaceVariant,
            })}
          >
            {props.original}
          </Text>
        </View>
      ) : null}

      {mode() === "original" || !hasTranslation() ? (
        <Text
          style={() => ({
            fontSize: size(),
            lineHeight: leading(),
            color: theme().colors.onSurface,
          })}
        >
          {props.original}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree_PtiloTranslatedText__render_line(
  props: PtiloTranslatedTextProps,
) {
  return <PtiloTranslatedText {...props} />;
}
