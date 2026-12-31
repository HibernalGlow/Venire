/**
 * `PtiloDetailLivePreviewStage` — 1:1 NSH port of Flutter's
 * `_LiveDetailToolbarPreview` (`ptilo_detail_toolbar_preview.dart` & `detail-customize.png`).
 *
 * Displays:
 * - Top artwork preview canvas with `[← 返回]` pill, optional loading border,
 *   optional danmaku overlay, and live 68% `PtiloImageLoadProgressBadge`
 * - Bottom Quick-Strip toolbar replica (`[👤 作者·推荐 >]` + `[⊞ | ◫]` + `[📖 阅读 | 更多 ∧]` + `[⋮]`)
 * - Centered `↺ 恢复跟随默认` / `↺ 重置全局默认` action
 */

import { Canvas, Text, View } from "nsh";
import { Icon } from "nsh-m3";
import {
  ARROW_BACK,
  CHEVRON_RIGHT,
  PERSON,
  REFRESH,
} from "nsh-m3/icons/rounded";
import {
  type PtiloImageLoadFrameConfig,
} from "./detail_customizer_contract";
import { detailAlphaBlend, detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";
import { DetailGlyph } from "./DetailGlyph";
import { PtiloImageLoadProgressBadge } from "./PtiloDetailImageLoadProgressCard";

export interface PtiloDetailLivePreviewStageProps {
  readonly scheme: () => VenireDetailScheme;
  readonly imageLoadFrame: () => PtiloImageLoadFrameConfig;
  readonly danmakuEnabled: () => boolean;
  readonly isGlobalScope: () => boolean;
  readonly hasSceneOverride: () => boolean;
  readonly onReset: () => void;
}

function drawPreviewGridDots(ctx: CanvasRenderingContext2D, color: string) {
  ctx.clearRect(0, 0, 14, 14);
  ctx.fillStyle = color;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(3 + c * 4, 3 + r * 4, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPreviewDockIcon(ctx: CanvasRenderingContext2D, color: string) {
  ctx.clearRect(0, 0, 14, 14);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(1.5, 2.5, 11, 9, 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(8.5, 3.8, 2.6, 6.4);
}

function drawPreviewMoreVert(ctx: CanvasRenderingContext2D, color: string) {
  ctx.clearRect(0, 0, 14, 14);
  ctx.fillStyle = color;
  for (const cy of [3.5, 7, 10.5]) {
    ctx.beginPath();
    ctx.arc(7, cy, 1.15, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function PtiloDetailLivePreviewStage(props: PtiloDetailLivePreviewStageProps) {
  const s = () => props.scheme();
  const frame = () => props.imageLoadFrame();
  const stageBg = () =>
    detailAlphaBlend(s().primary, s().isDark ? 0.32 : 0.2, s().surfaceContainerHigh);

  return (
    <View testID="detail-live-settings-preview" class="flex-col gap-[8px]">
      {/* Live Canvas Preview Frame */}
      <View
        class="w-full relative overflow-hidden"
        style={{
          height: 108,
          borderRadius: 16,
          backgroundColor: stageBg(),
          borderWidth: frame().enabled ? 2 : 1,
          borderColor: frame().enabled
            ? s().primary
            : detailHexAlpha(s().outlineVariant, 0.35),
        }}
      >
        {/* Top-left [← 返回] pill */}
        <View
          class="absolute top-[8px] left-[8px] flex-row items-center gap-[3px] px-[8px] py-[3px]"
          style={{
            borderRadius: 999,
            backgroundColor: detailHexAlpha(s().surfaceContainerLowest, 0.78),
          }}
        >
          <Icon source={ARROW_BACK} size={11} color={s().onSurface} />
          <Text class="text-[10px] font-bold" style={{ color: s().onSurface }}>
            返回
          </Text>
        </View>

        {/* Optional Danmaku Preview Overlay */}
        {props.danmakuEnabled() ? (
          <View class="absolute top-[10px] right-[10px] flex-col items-end gap-[4px]">
            <View
              class="px-[8px] py-[2px]"
              style={{
                borderRadius: 999,
                backgroundColor: detailHexAlpha(s().surfaceContainerLowest, 0.72),
              }}
            >
              <Text class="text-[10px] font-semibold" style={{ color: s().primary }}>
                #白面鸮
              </Text>
            </View>
            <View
              class="px-[8px] py-[2px]"
              style={{
                borderRadius: 999,
                backgroundColor: detailHexAlpha(s().surfaceContainerLowest, 0.72),
              }}
            >
              <Text class="text-[10px] font-medium" style={{ color: s().onSurface }}>
                构图好棒
              </Text>
            </View>
          </View>
        ) : null}

        {/* Bottom-right Live 68% Image Load Progress Indicator */}
        <View class="absolute right-[8px] bottom-[8px]">
          <PtiloImageLoadProgressBadge
            indicatorStyle={frame().indicatorStyle}
            progress={0.68}
            showPercentage={frame().showPercentage}
            scheme={props.scheme}
          />
        </View>
      </View>

      {/* Live Quick-Strip Replica Bar */}
      <View
        class="flex-col px-[8px] pt-[5px] pb-[7px] gap-[5px]"
        style={{
          borderRadius: 14,
          backgroundColor: s().surfaceContainerHigh,
          borderWidth: 1,
          borderColor: detailHexAlpha(s().outlineVariant, 0.28),
        }}
      >
        <View class="w-full items-center">
          <View
            style={{
              width: 28,
              height: 3,
              borderRadius: 999,
              backgroundColor: detailHexAlpha(s().outlineVariant, 0.55),
            }}
          />
        </View>
        <View class="flex-row items-center justify-between gap-[4px]">
          {/* Left Author Pill */}
          <View
            class="flex-row items-center gap-[4px] px-[8px] h-[28px]"
            style={{
              borderRadius: 14,
              backgroundColor: s().surfaceContainer,
              borderWidth: 1,
              borderColor: detailHexAlpha(s().outlineVariant, 0.3),
            }}
          >
            <Icon source={PERSON} size={12} color={s().primary} />
            <Text class="text-[10.5px] font-semibold" style={{ color: s().onSurface }}>
              作者·推荐
            </Text>
            <Icon source={CHEVRON_RIGHT} size={11} color={s().onSurfaceVariant} />
          </View>

          {/* Right Connected Groups + Circular More */}
          <View class="flex-row items-center gap-[4px]">
            <View class="flex-row items-center" style={{ gap: 2 }}>
              <View
                class="w-[24px] h-[26px] items-center justify-center"
                style={{
                  backgroundColor: s().surfaceContainer,
                  borderTopLeftRadius: 13,
                  borderBottomLeftRadius: 13,
                  borderTopRightRadius: 4,
                  borderBottomRightRadius: 4,
                }}
              >
                <Canvas
                  width={14}
                  height={14}
                  onDraw={(ctx) => drawPreviewGridDots(ctx, s().onSurfaceVariant)}
                />
              </View>
              <View
                class="w-[24px] h-[26px] items-center justify-center"
                style={{
                  backgroundColor: s().surfaceContainer,
                  borderTopLeftRadius: 4,
                  borderBottomLeftRadius: 4,
                  borderTopRightRadius: 13,
                  borderBottomRightRadius: 13,
                }}
              >
                <Canvas
                  width={14}
                  height={14}
                  onDraw={(ctx) => drawPreviewDockIcon(ctx, s().onSurfaceVariant)}
                />
              </View>
            </View>

            <View class="flex-row items-center" style={{ gap: 2 }}>
              <View
                class="flex-row items-center gap-[3px] px-[7px] h-[26px]"
                style={{
                  backgroundColor: s().primaryContainer,
                  borderTopLeftRadius: 13,
                  borderBottomLeftRadius: 13,
                  borderTopRightRadius: 4,
                  borderBottomRightRadius: 4,
                }}
              >
                <DetailGlyph name="openBook" size={12} color={() => s().onPrimaryContainer} />
                <Text class="text-[10.5px] font-bold" style={{ color: s().onPrimaryContainer }}>
                  阅读
                </Text>
              </View>
              <View
                class="flex-row items-center gap-[2px] px-[7px] h-[26px]"
                style={{
                  backgroundColor: s().surfaceContainer,
                  borderTopLeftRadius: 4,
                  borderBottomLeftRadius: 4,
                  borderTopRightRadius: 13,
                  borderBottomRightRadius: 13,
                }}
              >
                <Text class="text-[10.5px] font-semibold" style={{ color: s().onSurface }}>
                  更多
                </Text>
                <DetailGlyph name="chevronUp" size={11} color={() => s().onSurfaceVariant} />
              </View>
            </View>

            <View
              class="w-[26px] h-[26px] items-center justify-center"
              style={{
                borderRadius: 13,
                backgroundColor: s().surfaceContainer,
              }}
            >
              <Canvas
                width={14}
                height={14}
                onDraw={(ctx) => drawPreviewMoreVert(ctx, s().onSurfaceVariant)}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Centered Reset / Follow Default Action */}
      <View class="w-full items-center pt-[2px]">
        <View
          testID="detail-customizer-reset-scope"
          accessibilityLabel={
            props.isGlobalScope() ? "重置全局默认" : "恢复跟随默认"
          }
          class="flex-row items-center gap-[5px] px-[12px] py-[6px]"
          style={{
            cursor: "pointer",
            borderRadius: 999,
          }}
          onPress={props.onReset}
        >
          <Icon source={REFRESH} size={13} color={s().primary} />
          <Text class="text-[12px] font-semibold" style={{ color: s().onSurface }}>
            {props.isGlobalScope()
              ? "重置全局默认"
              : props.hasSceneOverride()
                ? "恢复跟随默认"
                : "恢复跟随默认"}
          </Text>
        </View>
      </View>
    </View>
  );
}
