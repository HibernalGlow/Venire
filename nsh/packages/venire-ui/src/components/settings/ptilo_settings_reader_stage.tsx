/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_reader_stage.dart`.
 *
 * Reader test stage previews: paged, half-paged, strip, direction, and novel typography.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloReaderTestStageState__buildPaged_half(
  props: { readonly label?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const displayLabel = props.label?.trim() || "半页";

  return (
    <View
      accessibilityLabel={`分页预览：${displayLabel}`}
      style={{
        height: 44,
        borderRadius: 10,
        backgroundColor: theme().colors.surfaceContainerHigh,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 6,
      }}
    >
      <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        {displayLabel}
      </Text>
    </View>
  );
}

export function Tree__PtiloReaderTestStageState__buildPaged(
  props: { readonly label?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const displayLabel = props.label?.trim() || "分页模式";

  return (
    <View
      accessibilityLabel={displayLabel}
      style={{
        padding: 10,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 6,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface, flexShrink: 1 }}>
        {displayLabel}
      </Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <View style={{ flex: 1, flexShrink: 1 }}>
          <Tree__PtiloReaderTestStageState__buildPaged_half label="左" />
        </View>
        <View style={{ flex: 1, flexShrink: 1 }}>
          <Tree__PtiloReaderTestStageState__buildPaged_half label="右" />
        </View>
      </View>
    </View>
  );
}

export function Tree__PtiloReaderTestStageState__buildStrip(
  props: { readonly label?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const displayLabel = props.label?.trim() || "条漫模式";

  return (
    <View
      accessibilityLabel={displayLabel}
      style={{
        padding: 10,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 6,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface, flexShrink: 1 }}>
        {displayLabel}
      </Text>
      <View style={{ height: 22, borderRadius: 6, backgroundColor: theme().colors.surfaceContainerHigh }} />
      <View style={{ height: 22, borderRadius: 6, backgroundColor: theme().colors.surfaceContainerHigh }} />
    </View>
  );
}

export function Tree__PagedModePreview_build(
  props: { readonly label?: string } = {},
): JSX.Element {
  return <Tree__PtiloReaderTestStageState__buildPaged label={props.label} />;
}

export function Tree__StripModePreview_build(
  props: { readonly label?: string } = {},
): JSX.Element {
  return <Tree__PtiloReaderTestStageState__buildStrip label={props.label} />;
}

export function Tree__DirectionPreview_build(
  props: { readonly directionLabel?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const displayLabel = props.directionLabel?.trim() || "阅读方向：从右向左";

  return (
    <View
      accessibilityLabel={displayLabel}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: theme().colors.secondaryContainer,
        flexShrink: 1,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSecondaryContainer, flexShrink: 1 }}>
        {displayLabel}
      </Text>
    </View>
  );
}

export function Tree_PtiloNovelTypographyStage_build(
  props: {
    readonly sampleText?: string;
    readonly fontSize?: number;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const displayText = props.sampleText?.trim() || "晨光穿过书页边缘，字距与行高保持舒适平衡。";

  return (
    <View
      accessibilityLabel="小说排版预览"
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 6,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        小说排版预览
      </Text>
      <Text style={{ fontSize: props.fontSize ?? 16, color: theme().colors.onSurface, flexShrink: 1 }}>
        {displayText}
      </Text>
    </View>
  );
}

export function Tree__PtiloReaderTestStageState_build(
  props: {
    readonly mode?: "paged" | "strip";
    readonly directionLabel?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      accessibilityLabel="阅读测试舞台"
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      {props.mode === "strip" ? (
        <Tree__StripModePreview_build />
      ) : (
        <Tree__PagedModePreview_build />
      )}
      <Tree__DirectionPreview_build directionLabel={props.directionLabel} />
      <Tree_PtiloNovelTypographyStage_build />
    </View>
  );
}
