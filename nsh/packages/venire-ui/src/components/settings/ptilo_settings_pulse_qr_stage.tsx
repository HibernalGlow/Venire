/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_pulse_qr_stage.dart`.
 *
 * Pulse notification, Quick Review batch layout, dim overlay, and QR layout preview stages.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloPulseNotificationStageState_build(
  props: {
    readonly statusText?: string;
    readonly chips?: readonly string[];
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const chips = props.chips ?? ["顶部微胶囊", "自动轮播"];

  return (
    <View
      accessibilityLabel="脉搏通知实时预览区域"
      style={{ flexDirection: "column", alignItems: "flex-start", rowGap: 10 }}
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {chips.length > 0 ? (
          chips.map((label) => (
            <View
              key={label}
              style={{
                maxWidth: "100%",
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: theme().colors.secondaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  flexShrink: 1,
                  color: theme().colors.onSecondaryContainer,
                }}
              >
                {label}
              </Text>
            </View>
          ))
        ) : (
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            暂无通知胶囊
          </Text>
        )}
      </View>
      <View
        style={{
          width: "100%",
          height: 118,
          borderRadius: 14,
          backgroundColor: theme().colors.surfaceContainerHigh,
          padding: 10,
          justifyContent: "space-between",
        }}
      >
        <View
          style={{
            height: 14,
            borderRadius: 7,
            backgroundColor: theme().colors.primaryContainer,
          }}
        />
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          {props.statusText ?? "通知预览区域"}
        </Text>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <View style={{ flex: 1, minWidth: 0, height: 42, borderRadius: 8, backgroundColor: theme().colors.surfaceContainerHighest }} />
          <View style={{ flex: 1, minWidth: 0, height: 42, borderRadius: 8, backgroundColor: theme().colors.surfaceContainerHighest }} />
        </View>
      </View>
    </View>
  );
}

export function Tree_PtiloQuickReviewBatchStage_build(
  props: {
    readonly batchLabel?: string;
    readonly count?: number;
  } = {},
): JSX.Element {
  return <Tree_PtiloQuickReviewBatchStage__buildLayout {...props} />;
}

export function Tree_PtiloQuickReviewBatchStage__buildLayout(
  props: {
    readonly batchLabel?: string;
    readonly count?: number;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const count = Math.max(1, Math.min(4, props.count ?? 3));
  const indices = Array.from({ length: count }, (_, i) => i);
  const label = props.batchLabel ?? `快速回顾批次预览（${count} 张）`;

  return (
    <View
      accessibilityLabel={label}
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface, flexShrink: 1 }}>
        {label}
      </Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {indices.map((idx) => (
          <View
            key={`batch-${idx}`}
            style={{
              flex: 1,
              minWidth: 0,
              height: 54,
              borderRadius: 10,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          />
        ))}
      </View>
    </View>
  );
}

export function Tree__ReadDimOverlay_build(
  props: {
    readonly opacity?: number;
    readonly label?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const label = props.label ?? "已读变暗遮罩";

  return (
    <View
      accessibilityLabel={label}
      style={{
        maxWidth: "100%",
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: theme().colors.surfaceContainerHighest,
        opacity: props.opacity ?? 0.65,
      }}
    >
      <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        {label}
      </Text>
    </View>
  );
}

export function Tree__QrLayoutPreview_build(
  props: {
    readonly modeLabel?: string;
    readonly columns?: number;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const cols = Math.max(1, Math.min(3, props.columns ?? 2));
  const items = Array.from({ length: cols }, (_, i) => i);
  const label = props.modeLabel ?? `布局预览（${cols} 列）`;

  return (
    <View
      accessibilityLabel={label}
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface, flexShrink: 1 }}>
        {label}
      </Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {items.map((idx) => (
          <View
            key={`qr-col-${idx}`}
            style={{
              flex: 1,
              minWidth: 0,
              height: 60,
              borderRadius: 10,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          />
        ))}
      </View>
    </View>
  );
}
