/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_reader_live_stage.dart`.
 *
 * Reader live preview stage and mini glyphs for engine, page flow, and reading direction.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__MiniReaderEngineGlyph_build(
  props: { readonly label?: string; readonly active?: boolean } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: props.active
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
        {props.label ?? "内核"}
      </Text>
    </View>
  );
}

export function Tree__MiniPageFlowGlyph_build(
  props: { readonly label?: string; readonly active?: boolean } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: props.active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
        {props.label ?? "翻页"}
      </Text>
    </View>
  );
}

export function Tree__MiniReadingDirGlyph_build(
  props: { readonly label?: string; readonly active?: boolean } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: props.active
          ? theme().colors.tertiaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
        {props.label ?? "方向"}
      </Text>
    </View>
  );
}

export interface PtiloReaderLiveStageProps {
  readonly engineLabel?: string;
  readonly pageFlowLabel?: string;
  readonly directionLabel?: string;
}

export function Tree__PtiloReaderLiveStageState_build(
  props: PtiloReaderLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Tree__MiniReaderEngineGlyph_build label={props.engineLabel ?? "原生渲染"} active />
        <Tree__MiniPageFlowGlyph_build label={props.pageFlowLabel ?? "分页浏览"} active />
        <Tree__MiniReadingDirGlyph_build label={props.directionLabel ?? "从右向左"} active />
      </View>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <View
          style={{
            flex: 1,
            height: 96,
            borderRadius: 12,
            backgroundColor: theme().colors.surfaceContainerHigh,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            左页
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            height: 96,
            borderRadius: 12,
            backgroundColor: theme().colors.surfaceContainerHigh,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            右页
          </Text>
        </View>
      </View>
    </View>
  );
}
