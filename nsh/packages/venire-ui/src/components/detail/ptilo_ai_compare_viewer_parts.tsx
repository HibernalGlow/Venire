// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_ai_compare_viewer.dart
// AI 对比查看器的独立 UI 面板与控制组件（由 ptilo_ai_compare_viewer.tsx 拆分并再导出）。

import { Each, Image, Pressable, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export const AI_COMPARE_SPLIT_PRESETS = [0.25, 0.5, 0.75] as const;
export const AI_COMPARE_DIVIDER_WIDTH = 3;
export const AI_COMPARE_HANDLE_SIZE = 36;

export interface AiCompareGeometry {
  readonly split: number;
  readonly splitX: number;
  readonly clipWidth: number;
  readonly dividerLeft: number;
  readonly handleLeft: number;
}

export interface CompareBadgeProps {
  readonly label: string;
  readonly tone?: "inverse" | "primary" | "tertiary";
  readonly testID?: string;
  readonly accessibilityLabel?: string;
}

export interface AiCompareHeaderProps {
  readonly title?: string;
  readonly trimmedTaskLabel: () => string;
  readonly isDefaultSplit: () => boolean;
  readonly percentage: () => number;
  readonly hasClose: () => boolean;
  readonly onReset: () => void;
  readonly onClose?: () => void;
}

export interface AiCompareStageContentProps {
  readonly split: () => number;
  readonly stageWidth: () => number;
  readonly percentage: () => number;
  readonly geometry: () => AiCompareGeometry;
  readonly trimmedTaskLabel: () => string;
  readonly originalSrc: () => string;
  readonly enhancedSrc: () => string;
  readonly hasOriginal: () => boolean;
  readonly hasEnhanced: () => boolean;
  readonly hasAnyImage: () => boolean;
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

export function CompareBadge(props: CompareBadgeProps) {
  const theme = useVenireExpressiveTheme();
  const background = () => {
    if (props.tone === "primary") return theme().scheme.primaryContainer;
    if (props.tone === "tertiary") return theme().scheme.tertiaryContainer;
    return theme().scheme.inverseSurface;
  };
  const foreground = () => {
    if (props.tone === "primary") return theme().scheme.onPrimaryContainer;
    if (props.tone === "tertiary") return theme().scheme.onTertiaryContainer;
    return theme().scheme.inverseOnSurface;
  };
  return (
    <View
      testID={props.testID}
      accessible
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: background(),
        opacity: props.tone ? 1 : 0.88,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: foreground(),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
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

      <Pressable
        testID="ai_compare_reset_button"
        role="button"
        accessibilityLabel={
          props.isDefaultSplit()
            ? "当前已是默认 50% 分屏比例"
            : `重置分屏比例为 50%（当前原图 ${props.percentage()}%）`
        }
        accessibilityState={{ selected: props.isDefaultSplit() }}
        onPress={props.onReset}
        style={{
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
      </Pressable>

      <Show when={props.hasClose}>
        <Pressable
          testID="ai_compare_close_button"
          role="button"
          accessibilityLabel="关闭 AI 增强分屏对比"
          onPress={() => props.onClose?.()}
          style={{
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
        </Pressable>
      </Show>
    </View>
  );
}

export function AiCompareStageContent(props: AiCompareStageContentProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <>
      {/* 底层：AI 增强图全幅 */}
      <View
        testID="ai_compare_enhanced_layer"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: theme().scheme.primaryContainer,
        }}
      >
        <Show
          when={props.hasEnhanced}
          fallback={
            <View
              style={{
                flex: 1,
                alignItems: "flex-end",
                justifyContent: "flex-end",
                gap: 4,
                padding: 12,
              }}
            >
              <Show when={props.hasOriginal}>
                <DetailGlyph
                  name="sparkle"
                  size={16}
                  color={() => theme().scheme.onPrimaryContainer}
                />
              </Show>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: theme().scheme.onPrimaryContainer,
                }}
              >
                {props.hasOriginal() ? "AI 增强图待加载…" : "AI 增强画布"}
              </Text>
            </View>
          }
        >
          <Image
            testID="ai_compare_enhanced_image"
            src={props.enhancedSrc()}
            accessible
            accessibilityLabel="AI 增强后的图像"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
            }}
          />
        </Show>
      </View>

      {/* 顶层：原图按分屏比例裁切 */}
      <View
        testID="ai_compare_original_layer"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          bottom: 0,
          width: `${Math.round(props.split() * 1000) / 10}%`,
          overflow: "hidden",
          backgroundColor: theme().scheme.surfaceContainerHigh,
        }}
      >
        <Show
          when={props.hasOriginal}
          fallback={
            <View
              style={{
                flex: 1,
                alignItems: "flex-start",
                justifyContent: "flex-end",
                gap: 4,
                padding: 12,
              }}
            >
              <Show when={props.hasEnhanced}>
                <DetailGlyph
                  name="layers"
                  size={16}
                  color={() => theme().scheme.onSurfaceVariant}
                />
              </Show>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: theme().scheme.onSurfaceVariant,
                }}
              >
                {props.hasEnhanced() ? "原图待加载…" : "原图画布"}
              </Text>
            </View>
          }
        >
          <Image
            testID="ai_compare_original_image"
            src={props.originalSrc()}
            accessible
            accessibilityLabel="增强前的原始图像"
            style={{
              width: props.stageWidth() > 0 ? props.stageWidth() : "100%",
              height: "100%",
              objectFit: "contain",
            }}
          />
        </Show>
      </View>

      {/* 双图均为空时的居中中文空态提示 */}
      <Show when={() => !props.hasAnyImage()}>
        <View
          testID="ai_compare_empty_state"
          accessible
          accessibilityLabel="暂无可对比图片，等待原图与 AI 增强图加载"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <View
            style={{
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderRadius: 16,
              alignItems: "center",
              gap: 4,
              backgroundColor: theme().scheme.surfaceContainerLow,
              borderWidth: 1,
              borderColor: theme().scheme.outlineVariant,
            }}
          >
            <DetailGlyph
              name="sparkle"
              size={18}
              color={() => theme().scheme.primary}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: theme().scheme.onSurface,
              }}
            >
              暂无可对比图片
            </Text>
            <Text
              style={{
                fontSize: 11,
                color: theme().scheme.onSurfaceVariant,
              }}
            >
              等待原图与 AI 增强图加载
            </Text>
          </View>
        </View>
      </Show>

      {/* 左右角落语义徽章 */}
      <View
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          pointerEvents: "none",
        }}
      >
        <CompareBadge
          testID="ai_compare_original_badge"
          label={
            props.hasOriginal()
              ? `原图 (${props.percentage()}%)`
              : `原图待加载 (${props.percentage()}%)`
          }
        />
      </View>
      <View
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          pointerEvents: "none",
        }}
      >
        <CompareBadge
          testID="ai_compare_enhanced_badge"
          label={
            props.hasEnhanced()
              ? props.trimmedTaskLabel()
                ? `AI · ${props.trimmedTaskLabel()}`
                : "AI 增强"
              : "AI 增强待加载"
          }
        />
      </View>

      {/* 中央 3px 分割线 */}
      <View
        testID="ai_compare_divider"
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left:
            props.stageWidth() > 0
              ? props.geometry().dividerLeft
              : `${Math.round(props.split() * 1000) / 10}%`,
          width: AI_COMPARE_DIVIDER_WIDTH,
          backgroundColor: theme().scheme.primary,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: theme().scheme.surface,
          pointerEvents: "none",
        }}
      />

      {/* 36px 圆形拖拽手柄 */}
      <View
        testID="ai_compare_handle"
        style={{
          position: "absolute",
          top: 112,
          left:
            props.stageWidth() > 0
              ? props.geometry().handleLeft
              : `${Math.round(props.split() * 1000) / 10}%`,
          width: AI_COMPARE_HANDLE_SIZE,
          height: AI_COMPARE_HANDLE_SIZE,
          borderRadius: 999,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().scheme.primary,
          borderWidth: 2,
          borderColor: theme().scheme.surface,
          pointerEvents: "none",
        }}
      >
        <DetailGlyph
          name="layers"
          size={16}
          color={() => theme().scheme.onPrimary}
        />
      </View>
    </>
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
        <Pressable
          testID="ai_compare_nudge_left"
          role="button"
          disabled={!props.canNudgeLeft()}
          accessibilityLabel={
            props.canNudgeLeft()
              ? `向左微调分屏比例 5%（当前原图 ${props.percentage()}%）`
              : "已达原图最小分屏比例 5%"
          }
          accessibilityState={{ disabled: !props.canNudgeLeft() }}
          onPress={() => props.onNudge(-0.05)}
          style={{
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
        </Pressable>

        <Each of={AI_COMPARE_SPLIT_PRESETS} key={(preset) => String(preset)}>
          {(preset) => {
            const isSelected = () => props.activePreset() === preset;
            const percent = Math.round(preset * 100);
            const label = `${percent}%`;
            return (
              <Pressable
                testID={`ai_compare_preset_${percent}`}
                role="button"
                accessibilityLabel={
                  isSelected()
                    ? `当前分屏比例 ${label}（原图 ${label} / AI 增强 ${100 - percent}%）`
                    : `切换分屏比例为 ${label}（原图 ${label} / AI 增强 ${100 - percent}%）`
                }
                accessibilityState={{ selected: isSelected() }}
                onPress={() => props.onSelectPreset(preset)}
                style={{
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
              </Pressable>
            );
          }}
        </Each>

        <Pressable
          testID="ai_compare_nudge_right"
          role="button"
          disabled={!props.canNudgeRight()}
          accessibilityLabel={
            props.canNudgeRight()
              ? `向右微调分屏比例 5%（当前原图 ${props.percentage()}%）`
              : "已达原图最大分屏比例 95%"
          }
          accessibilityState={{ disabled: !props.canNudgeRight() }}
          onPress={() => props.onNudge(0.05)}
          style={{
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
        </Pressable>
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
