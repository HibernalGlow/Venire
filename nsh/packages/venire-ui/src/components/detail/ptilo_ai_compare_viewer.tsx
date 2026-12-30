// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_ai_compare_viewer.dart

import { Each, Image, Pressable, Show, signal, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export const AI_COMPARE_SPLIT_MIN = 0.05;
export const AI_COMPARE_SPLIT_MAX = 0.95;
export const AI_COMPARE_SPLIT_DEFAULT = 0.5;
export const AI_COMPARE_SPLIT_PRESETS = [0.25, 0.5, 0.75] as const;
export const AI_COMPARE_PRESET_TOLERANCE = 0.03;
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

export interface PtiloAiCompareViewerProps {
  readonly title?: string;
  readonly originalUrl?: string;
  readonly enhancedUrl?: string;
  readonly initialSplit?: number;
  readonly persistedSplit?: number;
  readonly taskLabel?: string;
  readonly onSplitChanged?: (fraction: number) => void;
  readonly onPersistSplit?: (fraction: number) => void;
  readonly onReset?: () => void;
  readonly onClose?: () => void;
}

export function clampAiCompareSplit(fraction: number): number {
  if (!Number.isFinite(fraction)) {
    return AI_COMPARE_SPLIT_DEFAULT;
  }
  return Math.max(
    AI_COMPARE_SPLIT_MIN,
    Math.min(AI_COMPARE_SPLIT_MAX, fraction),
  );
}

export function computeAiCompareSplitFromDrag(
  startX: number,
  deltaX: number,
  width: number,
): number {
  if (
    !Number.isFinite(width) ||
    width <= 0 ||
    !Number.isFinite(startX) ||
    !Number.isFinite(deltaX)
  ) {
    return AI_COMPARE_SPLIT_DEFAULT;
  }
  return clampAiCompareSplit((startX + deltaX) / width);
}

export function computeAiCompareGeometry(
  splitFraction: number,
  containerWidth: number,
): AiCompareGeometry {
  const split = clampAiCompareSplit(splitFraction);
  const safeWidth =
    Number.isFinite(containerWidth) && containerWidth > 0 ? containerWidth : 0;
  const splitX = split * safeWidth;
  const dividerLeft = splitX - AI_COMPARE_DIVIDER_WIDTH / 2;
  const maxHandleLeft = Math.max(0, safeWidth - AI_COMPARE_HANDLE_SIZE);
  const handleLeft = Math.max(
    0,
    Math.min(maxHandleLeft, splitX - AI_COMPARE_HANDLE_SIZE / 2),
  );
  return {
    split,
    splitX,
    clipWidth: splitX,
    dividerLeft,
    handleLeft,
  };
}

export function matchActiveAiComparePreset(
  splitFraction: number,
): number | null {
  const split = clampAiCompareSplit(splitFraction);
  const matched = AI_COMPARE_SPLIT_PRESETS.find(
    (preset) => Math.abs(split - preset) < AI_COMPARE_PRESET_TOLERANCE,
  );
  return matched ?? null;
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
      style={() => ({
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: background(),
        opacity: props.tone ? 1 : 0.88,
      })}
    >
      <Text
        style={() => ({
          fontSize: 11,
          fontWeight: "700",
          color: foreground(),
        })}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function PtiloAiCompareViewer(props: PtiloAiCompareViewerProps) {
  const theme = useVenireExpressiveTheme();
  const split = signal<number>(
    clampAiCompareSplit(
      props.persistedSplit ?? props.initialSplit ?? AI_COMPARE_SPLIT_DEFAULT,
    ),
  );
  const stageWidth = signal<number>(0);
  const dragStartX = signal<number>(0);
  const dragStartPageX = signal<number>(0);

  const commitSplit = (next: number, persist: boolean) => {
    const clamped = clampAiCompareSplit(next);
    split.set(clamped);
    props.onSplitChanged?.(clamped);
    if (persist) {
      props.onPersistSplit?.(clamped);
    }
  };

  const handleReset = () => {
    commitSplit(AI_COMPARE_SPLIT_DEFAULT, true);
    props.onReset?.();
  };

  const handleNudge = (delta: number) => {
    commitSplit(split() + delta, true);
  };

  const percentage = () => Math.round(split() * 100);
  const enhancedPercentage = () => 100 - percentage();
  const geometry = () => computeAiCompareGeometry(split(), stageWidth());
  const activePreset = () => matchActiveAiComparePreset(split());
  const trimmedTaskLabel = () => props.taskLabel?.trim() ?? "";
  const originalSrc = () => props.originalUrl?.trim() ?? "";
  const enhancedSrc = () => props.enhancedUrl?.trim() ?? "";
  const hasOriginal = () => originalSrc().length > 0;
  const hasEnhanced = () => enhancedSrc().length > 0;
  const hasAnyImage = () => hasOriginal() || hasEnhanced();
  const hasBothImages = () => hasOriginal() && hasEnhanced();
  const isDefaultSplit = () =>
    Math.abs(split() - AI_COMPARE_SPLIT_DEFAULT) < AI_COMPARE_PRESET_TOLERANCE;
  const canNudgeLeft = () => split() > AI_COMPARE_SPLIT_MIN + 0.001;
  const canNudgeRight = () => split() < AI_COMPARE_SPLIT_MAX - 0.001;
  const stageAccessibilityLabel = () => {
    if (!hasAnyImage()) {
      return "AI 双图对比画布，暂无原图与 AI 增强图";
    }
    if (!hasOriginal()) {
      return `AI 双图对比画布，原图未加载，AI 增强占比 ${enhancedPercentage()}%`;
    }
    if (!hasEnhanced()) {
      return `AI 双图对比画布，AI 增强图未加载，原图占比 ${percentage()}%`;
    }
    return `AI 双图对比画布，原图占比 ${percentage()}%，AI 增强占比 ${enhancedPercentage()}%`;
  };
  const statusHint = () => {
    if (!hasAnyImage()) {
      return "等待原图与 AI 增强图加载完成后自动呈现";
    }
    if (!hasOriginal()) {
      return "原图待加载 · 当前仅展示 AI 增强图";
    }
    if (!hasEnhanced()) {
      return "AI 增强图待加载 · 当前仅展示原图";
    }
    return "拖动分割线或点击比例快捷对比细节";
  };

  return (
    <Card
      variant="filled"
      radius={24}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View
        testID="ai_compare_root"
        role="region"
        accessibilityLabel={`AI 增强分屏对比${props.title ? `：${props.title}` : ""}`}
        style={{ padding: 16, flexDirection: "column", gap: 12 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <DetailGlyph
            name="sparkle"
            size={18}
            color={() => theme().scheme.primary}
          />
          <Text
            role="header"
            accessibilityLevel={2}
            style={() => ({
              flex: 1,
              fontSize: 16,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            {`AI 增强分屏对比${props.title ? ` · ${props.title}` : ""}`}
          </Text>

          <Show when={() => trimmedTaskLabel().length > 0}>
            <CompareBadge
              testID="ai_compare_task_badge"
              tone="tertiary"
              label={trimmedTaskLabel()}
              accessibilityLabel={`当前 AI 增强任务：${trimmedTaskLabel()}`}
            />
          </Show>

          <Pressable
            testID="ai_compare_reset_button"
            role="button"
            accessibilityLabel={
              isDefaultSplit()
                ? "当前已是默认 50% 分屏比例"
                : `重置分屏比例为 50%（当前原图 ${percentage()}%）`
            }
            accessibilityState={{ selected: isDefaultSplit() }}
            onPress={handleReset}
            style={() => ({
              width: 32,
              height: 32,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: isDefaultSplit()
                ? theme().scheme.primaryContainer
                : theme().scheme.surfaceContainerHigh,
              borderWidth: 1,
              borderColor: isDefaultSplit()
                ? theme().scheme.primary
                : theme().scheme.outlineVariant,
            })}
          >
            <DetailGlyph
              name="refresh"
              size={15}
              color={() =>
                isDefaultSplit()
                  ? theme().scheme.onPrimaryContainer
                  : theme().scheme.onSurfaceVariant
              }
            />
          </Pressable>

          <Show when={() => Boolean(props.onClose)}>
            <Pressable
              testID="ai_compare_close_button"
              role="button"
              accessibilityLabel="关闭 AI 增强分屏对比"
              onPress={() => props.onClose?.()}
              style={() => ({
                width: 32,
                height: 32,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: theme().scheme.surfaceContainerHigh,
                borderWidth: 1,
                borderColor: theme().scheme.outlineVariant,
              })}
            >
              <DetailGlyph
                name="close"
                size={16}
                color={() => theme().scheme.onSurface}
              />
            </Pressable>
          </Show>
        </View>

        <View
          testID="ai_compare_stage"
          role="adjustable"
          accessibilityLabel={stageAccessibilityLabel()}
          accessibilityState={{ disabled: !hasAnyImage() }}
          accessibilityValue={{
            min: Math.round(AI_COMPARE_SPLIT_MIN * 100),
            max: Math.round(AI_COMPARE_SPLIT_MAX * 100),
            now: percentage(),
            text: `原图 ${percentage()}% / AI 增强 ${enhancedPercentage()}%`,
          }}
          onLayout={(e) => {
            if (e.bounds.size.width > 0) {
              stageWidth.set(e.bounds.size.width);
            }
          }}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={(_e, g) => Math.abs(g.dx) > 4}
          onResponderGrant={(e) => {
            const width = stageWidth();
            const localX = Number.isFinite(e.locationX)
              ? e.locationX
              : split() * width;
            dragStartX.set(localX);
            dragStartPageX.set(e.pageX);
            if (width > 0) {
              commitSplit(computeAiCompareSplitFromDrag(localX, 0, width), false);
            }
            return true;
          }}
          onResponderMove={(e) => {
            const width = stageWidth();
            if (width <= 0) return;
            const deltaX = e.pageX - dragStartPageX();
            commitSplit(
              computeAiCompareSplitFromDrag(dragStartX(), deltaX, width),
              false,
            );
          }}
          onResponderRelease={() => {
            props.onPersistSplit?.(split());
          }}
          style={() => ({
            position: "relative",
            height: 260,
            borderRadius: 20,
            overflow: "hidden",
            backgroundColor: theme().scheme.surfaceContainerHighest,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
          })}
        >
          {/* 底层：AI 增强图全幅 */}
          <View
            testID="ai_compare_enhanced_layer"
            style={() => ({
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: theme().scheme.primaryContainer,
            })}
          >
            <Show
              when={hasEnhanced}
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
                  <Show when={hasOriginal}>
                    <DetailGlyph
                      name="sparkle"
                      size={16}
                      color={() => theme().scheme.onPrimaryContainer}
                    />
                  </Show>
                  <Text
                    style={() => ({
                      fontSize: 11,
                      fontWeight: "600",
                      color: theme().scheme.onPrimaryContainer,
                    })}
                  >
                    {hasOriginal() ? "AI 增强图待加载…" : "AI 增强画布"}
                  </Text>
                </View>
              }
            >
              <Image
                testID="ai_compare_enhanced_image"
                src={enhancedSrc()}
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
            style={() => ({
              position: "absolute",
              top: 0,
              left: 0,
              bottom: 0,
              width: `${Math.round(split() * 1000) / 10}%`,
              overflow: "hidden",
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <Show
              when={hasOriginal}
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
                  <Show when={hasEnhanced}>
                    <DetailGlyph
                      name="layers"
                      size={16}
                      color={() => theme().scheme.onSurfaceVariant}
                    />
                  </Show>
                  <Text
                    style={() => ({
                      fontSize: 11,
                      fontWeight: "600",
                      color: theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {hasEnhanced() ? "原图待加载…" : "原图画布"}
                  </Text>
                </View>
              }
            >
              <Image
                testID="ai_compare_original_image"
                src={originalSrc()}
                accessible
                accessibilityLabel="增强前的原始图像"
                style={{
                  width: stageWidth() > 0 ? stageWidth() : "100%",
                  height: "100%",
                  objectFit: "contain",
                }}
              />
            </Show>
          </View>

          {/* 双图均为空时的居中中文空态提示 */}
          <Show when={() => !hasAnyImage()}>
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
                style={() => ({
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 16,
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: theme().scheme.surfaceContainerLow,
                  borderWidth: 1,
                  borderColor: theme().scheme.outlineVariant,
                })}
              >
                <DetailGlyph
                  name="sparkle"
                  size={18}
                  color={() => theme().scheme.primary}
                />
                <Text
                  style={() => ({
                    fontSize: 12,
                    fontWeight: "700",
                    color: theme().scheme.onSurface,
                  })}
                >
                  暂无可对比图片
                </Text>
                <Text
                  style={() => ({
                    fontSize: 11,
                    color: theme().scheme.onSurfaceVariant,
                  })}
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
                hasOriginal()
                  ? `原图 (${percentage()}%)`
                  : `原图待加载 (${percentage()}%)`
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
                hasEnhanced()
                  ? trimmedTaskLabel()
                    ? `AI · ${trimmedTaskLabel()}`
                    : "AI 增强"
                  : "AI 增强待加载"
              }
            />
          </View>

          {/* 中央 3px 分割线 */}
          <View
            testID="ai_compare_divider"
            style={() => ({
              position: "absolute",
              top: 0,
              bottom: 0,
              left:
                stageWidth() > 0
                  ? geometry().dividerLeft
                  : `${Math.round(split() * 1000) / 10}%`,
              width: AI_COMPARE_DIVIDER_WIDTH,
              backgroundColor: theme().scheme.primary,
              borderLeftWidth: 1,
              borderRightWidth: 1,
              borderColor: theme().scheme.surface,
              pointerEvents: "none",
            })}
          />

          {/* 36px 圆形拖拽手柄 */}
          <View
            testID="ai_compare_handle"
            style={() => ({
              position: "absolute",
              top: 112,
              left:
                stageWidth() > 0
                  ? geometry().handleLeft
                  : `${Math.round(split() * 1000) / 10}%`,
              width: AI_COMPARE_HANDLE_SIZE,
              height: AI_COMPARE_HANDLE_SIZE,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.primary,
              borderWidth: 2,
              borderColor: theme().scheme.surface,
              pointerEvents: "none",
            })}
          >
            <DetailGlyph
              name="layers"
              size={16}
              color={() => theme().scheme.onPrimary}
            />
          </View>
        </View>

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
              disabled={!canNudgeLeft()}
              accessibilityLabel={
                canNudgeLeft()
                  ? `向左微调分屏比例 5%（当前原图 ${percentage()}%）`
                  : "已达原图最小分屏比例 5%"
              }
              accessibilityState={{ disabled: !canNudgeLeft() }}
              onPress={() => handleNudge(-0.05)}
              style={() => ({
                width: 30,
                height: 30,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: canNudgeLeft()
                  ? theme().scheme.surfaceContainerHigh
                  : theme().scheme.surfaceContainerLow,
                borderWidth: 1,
                borderColor: theme().scheme.outlineVariant,
                opacity: canNudgeLeft() ? 1 : 0.45,
              })}
            >
              <DetailGlyph
                name="back"
                size={14}
                color={() => theme().scheme.onSurfaceVariant}
              />
            </Pressable>

            <Each of={AI_COMPARE_SPLIT_PRESETS} key={(preset) => String(preset)}>
              {(preset) => {
                const isSelected = () => activePreset() === preset;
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
                    onPress={() => commitSplit(preset, true)}
                    style={() => ({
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
                    })}
                  >
                    <Text
                      style={() => ({
                        fontSize: 12,
                        fontWeight: "700",
                        color: isSelected()
                          ? theme().scheme.onPrimaryContainer
                          : theme().scheme.onSurfaceVariant,
                      })}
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
              disabled={!canNudgeRight()}
              accessibilityLabel={
                canNudgeRight()
                  ? `向右微调分屏比例 5%（当前原图 ${percentage()}%）`
                  : "已达原图最大分屏比例 95%"
              }
              accessibilityState={{ disabled: !canNudgeRight() }}
              onPress={() => handleNudge(0.05)}
              style={() => ({
                width: 30,
                height: 30,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: canNudgeRight()
                  ? theme().scheme.surfaceContainerHigh
                  : theme().scheme.surfaceContainerLow,
                borderWidth: 1,
                borderColor: theme().scheme.outlineVariant,
                opacity: canNudgeRight() ? 1 : 0.45,
              })}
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
            accessibilityLabel={statusHint()}
            style={() => ({
              fontSize: 11,
              color: hasBothImages()
                ? theme().scheme.onSurfaceVariant
                : theme().scheme.onSurface,
            })}
          >
            {statusHint()}
          </Text>
        </View>
      </View>
    </Card>
  );
}

export function Tree_showPtiloAiCompareDialog(props: PtiloAiCompareViewerProps) {
  return <PtiloAiCompareViewer {...props} />;
}

export function Tree__PtiloAiCompareViewerState_build(
  props: PtiloAiCompareViewerProps,
) {
  return <PtiloAiCompareViewer {...props} />;
}

export function Tree__CompareBadge_build(props: { readonly label?: string }) {
  return <CompareBadge label={props.label ?? ""} />;
}
