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
  const displayLabel = props.label?.trim() || "内核";

  return (
    <View
      accessibilityLabel={`阅读内核：${displayLabel}`}
      accessibilityState={{ selected: Boolean(props.active) }}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        flexShrink: 1,
        backgroundColor: props.active
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "600",
          flexShrink: 1,
          color: props.active
            ? theme().colors.onPrimaryContainer
            : theme().colors.onSurface,
        }}
      >
        {displayLabel}
      </Text>
    </View>
  );
}

export function Tree__MiniPageFlowGlyph_build(
  props: { readonly label?: string; readonly active?: boolean } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const displayLabel = props.label?.trim() || "翻页";

  return (
    <View
      accessibilityLabel={`翻页方式：${displayLabel}`}
      accessibilityState={{ selected: Boolean(props.active) }}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        flexShrink: 1,
        backgroundColor: props.active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "600",
          flexShrink: 1,
          color: props.active
            ? theme().colors.onSecondaryContainer
            : theme().colors.onSurface,
        }}
      >
        {displayLabel}
      </Text>
    </View>
  );
}

export function Tree__MiniReadingDirGlyph_build(
  props: { readonly label?: string; readonly active?: boolean } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const displayLabel = props.label?.trim() || "方向";

  return (
    <View
      accessibilityLabel={`阅读方向：${displayLabel}`}
      accessibilityState={{ selected: Boolean(props.active) }}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        flexShrink: 1,
        backgroundColor: props.active
          ? theme().colors.tertiaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "600",
          flexShrink: 1,
          color: props.active
            ? theme().colors.onTertiaryContainer
            : theme().colors.onSurface,
        }}
      >
        {displayLabel}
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
      accessibilityLabel="阅读器实时预览舞台"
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
          accessibilityLabel="预览左页"
          style={{
            flex: 1,
            flexShrink: 1,
            height: 96,
            borderRadius: 12,
            backgroundColor: theme().colors.surfaceContainerHigh,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 6,
          }}
        >
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            左页
          </Text>
        </View>
        <View
          accessibilityLabel="预览右页"
          style={{
            flex: 1,
            flexShrink: 1,
            height: 96,
            borderRadius: 12,
            backgroundColor: theme().colors.surfaceContainerHigh,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 6,
          }}
        >
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            右页
          </Text>
        </View>
      </View>
    </View>
  );
}
