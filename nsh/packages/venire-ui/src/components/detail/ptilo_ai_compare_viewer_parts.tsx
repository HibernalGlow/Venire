// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_ai_compare_viewer.dart
// AI 对比查看器的独立 UI 面板与控制组件（由 ptilo_ai_compare_viewer.tsx 拆分并再导出）。

import { Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { CompareBadge } from "./ptilo_ai_compare_viewer_extra";

export {
  AI_COMPARE_DIVIDER_WIDTH,
  AI_COMPARE_HANDLE_SIZE,
  AiCompareStageContent,
  CompareBadge,
} from "./ptilo_ai_compare_viewer_extra";
export type {
  AiCompareGeometry,
  AiCompareStageContentProps,
  CompareBadgeProps,
} from "./ptilo_ai_compare_viewer_extra";

export const AI_COMPARE_SPLIT_PRESETS = [0.25, 0.5, 0.75] as const;

export interface AiCompareHeaderProps {
  readonly title?: string;
  readonly trimmedTaskLabel: () => string;
  readonly isDefaultSplit: () => boolean;
  readonly percentage: () => number;
  readonly hasClose: () => boolean;
  readonly onReset: () => void;
  readonly onClose?: () => void;
}

export interface AiCompareToolbarProps {
  readonly percentage: () => number;
  readonly activePreset: () => number | null;
  readonly canNudgeLeft: () => boolean;
  readonly canNudgeRight: () => boolean;
  readonly hasBothImages: () => boolean;
  readonly statusHint: () => string;
  readonly onNudge: (delta: number) => void;
  readonly onSelectPreset: (preset: number) => void;
}

export function AiCompareHeader(props: AiCompareHeaderProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <DetailGlyph
        name="sparkle"
        size={18}
        color={() => theme().scheme.primary}
      />
      <Text
        role="header"
        accessibilityLevel={2}
        style={{
          flex: 1,
          fontSize: 16,
          fontWeight: "800",
          color: theme().scheme.onSurface,
        }}
      >
        {`AI 增强分屏对比${props.title ? ` · ${props.title}` : ""}`}
      </Text>

      <Show when={() => props.trimmedTaskLabel().length > 0}>
        <CompareBadge
          testID="ai_compare_task_badge"
          tone="tertiary"
          label={props.trimmedTaskLabel()}
          accessibilityLabel={`当前 AI 增强任务：${props.trimmedTaskLabel()}`}
        />
      </Show>

      <View
        testID="ai_compare_reset_button"
        role="button"
        accessibilityLabel={
          props.isDefaultSplit()
            ? "当前已是默认 50% 分屏比例"
            : `重置分屏比例为 50%（当前原图 ${props.percentage()}%）`
        }
        accessibilityState={{ selected: props.isDefaultSplit() }}
        onClick={props.onReset}
        style={{
          cursor: "pointer",
          width: 32,
          height: 32,
          borderRadius: 999,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: props.isDefaultSplit()
            ? theme().scheme.primaryContainer
            : theme().scheme.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: props.isDefaultSplit()
            ? theme().scheme.primary
            : theme().scheme.outlineVariant,
        }}
      >
        <DetailGlyph
          name="refresh"
          size={15}
          color={() =>
            props.isDefaultSplit()
              ? theme().scheme.onPrimaryContainer
              : theme().scheme.onSurfaceVariant
          }
        />
      </View>

      <Show when={props.hasClose}>
        <View
          testID="ai_compare_close_button"
          role="button"
          accessibilityLabel="关闭 AI 增强分屏对比"
          onClick={() => props.onClose?.()}
          style={{
            cursor: "pointer",
            width: 32,
            height: 32,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHigh,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
          }}
        >
          <DetailGlyph
            name="close"
            size={16}
            color={() => theme().scheme.onSurface}
          />
        </View>
      </Show>
    </View>
  );
}

export function AiCompareToolbar(props: AiCompareToolbarProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="toolbar"
      accessibilityLabel="分屏比例快捷控制"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View
          testID="ai_compare_nudge_left"
          role="button"
          accessibilityLabel={
            props.canNudgeLeft()
              ? `向左微调分屏比例 5%（当前原图 ${props.percentage()}%）`
              : "已达原图最小分屏比例 5%"
          }
          accessibilityState={{ disabled: !props.canNudgeLeft() }}
          onClick={() => { if (props.canNudgeLeft()) props.onNudge(-0.05); }}
          style={{
            cursor: props.canNudgeLeft() ? "pointer" : "default",
            width: 30,
            height: 30,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: props.canNudgeLeft()
              ? theme().scheme.surfaceContainerHigh
              : theme().scheme.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
            opacity: props.canNudgeLeft() ? 1 : 0.45,
          }}
        >
          <DetailGlyph
            name="back"
            size={14}
            color={() => theme().scheme.onSurfaceVariant}
          />
        </View>

        {AI_COMPARE_SPLIT_PRESETS.map((preset) => {
          const isSelected = () => props.activePreset() === preset;
          const percent = Math.round(preset * 100);
          const label = `${percent}%`;
          return (
            <View
              testID={`ai_compare_preset_${percent}`}
              role="button"
              accessibilityLabel={
                isSelected()
                  ? `当前分屏比例 ${label}（原图 ${label} / AI 增强 ${100 - percent}%）`
                  : `切换分屏比例为 ${label}（原图 ${label} / AI 增强 ${100 - percent}%）`
              }
              accessibilityState={{ selected: isSelected() }}
              onClick={() => props.onSelectPreset(preset)}
              style={{
                cursor: "pointer",
                paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: isSelected()
                    ? theme().scheme.primaryContainer
                    : theme().scheme.surfaceContainerHigh,
                  borderWidth: 1,
                  borderColor: isSelected()
                    ? theme().scheme.primary
                    : theme().scheme.outlineVariant,
                }}
              >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: isSelected()
                    ? theme().scheme.onPrimaryContainer
                    : theme().scheme.onSurfaceVariant,
                }}
              >
                {label}
              </Text>
            </View>
          );
        })}

        <View
          testID="ai_compare_nudge_right"
          role="button"
          accessibilityLabel={
            props.canNudgeRight()
              ? `向右微调分屏比例 5%（当前原图 ${props.percentage()}%）`
              : "已达原图最大分屏比例 95%"
          }
          accessibilityState={{ disabled: !props.canNudgeRight() }}
          onClick={() => { if (props.canNudgeRight()) props.onNudge(0.05); }}
          style={{
            cursor: props.canNudgeRight() ? "pointer" : "default",
            width: 30,
            height: 30,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: props.canNudgeRight()
              ? theme().scheme.surfaceContainerHigh
              : theme().scheme.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
            opacity: props.canNudgeRight() ? 1 : 0.45,
          }}
        >
          <DetailGlyph
            name="chevronRight"
            size={14}
            color={() => theme().scheme.onSurfaceVariant}
          />
        </View>
      </View>

      <Text
        testID="ai_compare_status_hint"
        accessible
        accessibilityLabel={props.statusHint()}
        style={{
          fontSize: 11,
          color: props.hasBothImages()
            ? theme().scheme.onSurfaceVariant
            : theme().scheme.onSurface,
        }}
      >
        {props.statusHint()}
      </Text>
    </View>
  );
}
