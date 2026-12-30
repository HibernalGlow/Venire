// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_ai_compare_viewer.dart

import { signal, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import {
  AI_COMPARE_DIVIDER_WIDTH,
  AI_COMPARE_HANDLE_SIZE,
  AI_COMPARE_SPLIT_PRESETS,
  AiCompareHeader,
  AiCompareStageContent,
  AiCompareToolbar,
  CompareBadge,
  type AiCompareGeometry,
} from "./ptilo_ai_compare_viewer_parts";

export {
  AI_COMPARE_DIVIDER_WIDTH,
  AI_COMPARE_HANDLE_SIZE,
  AI_COMPARE_SPLIT_PRESETS,
  AiCompareHeader,
  AiCompareStageContent,
  AiCompareToolbar,
  CompareBadge,
  type AiCompareGeometry,
  type AiCompareHeaderProps,
  type AiCompareStageContentProps,
  type AiCompareToolbarProps,
  type CompareBadgeProps,
} from "./ptilo_ai_compare_viewer_parts";

export const AI_COMPARE_SPLIT_MIN = 0.05;
export const AI_COMPARE_SPLIT_MAX = 0.95;
export const AI_COMPARE_SPLIT_DEFAULT = 0.5;
export const AI_COMPARE_PRESET_TOLERANCE = 0.03;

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
  const hasClose = () => Boolean(props.onClose);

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
        <AiCompareHeader
          title={props.title}
          trimmedTaskLabel={trimmedTaskLabel}
          isDefaultSplit={isDefaultSplit}
          percentage={percentage}
          hasClose={hasClose}
          onReset={handleReset}
          onClose={props.onClose}
        />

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
          style={{
            position: "relative",
            height: 260,
            borderRadius: 20,
            overflow: "hidden",
            backgroundColor: theme().scheme.surfaceContainerHighest,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
          }}
        >
          <AiCompareStageContent
            split={split}
            stageWidth={stageWidth}
            percentage={percentage}
            geometry={geometry}
            trimmedTaskLabel={trimmedTaskLabel}
            originalSrc={originalSrc}
            enhancedSrc={enhancedSrc}
            hasOriginal={hasOriginal}
            hasEnhanced={hasEnhanced}
            hasAnyImage={hasAnyImage}
          />
        </View>

        <AiCompareToolbar
          percentage={percentage}
          activePreset={activePreset}
          canNudgeLeft={canNudgeLeft}
          canNudgeRight={canNudgeRight}
          hasBothImages={hasBothImages}
          statusHint={statusHint}
          onNudge={handleNudge}
          onSelectPreset={(preset) => commitSplit(preset, true)}
        />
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
