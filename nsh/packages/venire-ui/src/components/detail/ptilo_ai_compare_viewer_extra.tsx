// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_ai_compare_viewer.dart
// AI 对比查看器的分屏画布与语义徽章子组件（由 ptilo_ai_compare_viewer_parts.tsx 拆分并在原文件完整再导出）。

import { Image, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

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
