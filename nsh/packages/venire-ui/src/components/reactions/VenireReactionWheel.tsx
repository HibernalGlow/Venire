/**
 * `VenireReactionWheel` — Radial Emoji Wheel + Side-Docked Vertical Rating Bar.
 *
 * All radial geometry (inner ring, optional second ring, shortcut arc, inward-fan
 * edge adaptation, rating bar docking) is computed in Rust `core/venire_state_core`
 * via `controller.computeLayout(...)` (Crux 0.20).
 */

import { Canvas, type CanvasRenderingContext2D, computed, signal, Text, View } from "nsh";
import { detailHexAlpha } from "../detail/detail_tokens";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type {
  ReactionController,
  ReactionEmoji,
  ReactionWheelConfig,
  WheelLayout,
  WheelSlotLayout,
} from "./types";

export interface VenireReactionWheelProps {
  readonly controller: ReactionController;
  readonly activeEmojiIds: () => readonly string[];
  readonly currentRating: () => number | null;
  readonly shortcutEmojiIds?: () => readonly string[];
  readonly configOverride?: () => ReactionWheelConfig;
  readonly hasRatingBar?: boolean;
  readonly previewMode?: boolean;
  readonly stageWidth?: number;
  readonly stageHeight?: number;
  readonly onSelectEmoji: (emojiId: string) => void;
  readonly onSelectRating: (rating: number | null) => void;
  readonly onOpenMore?: () => void;
  readonly onClose?: () => void;
}

const QUICK_RATING_STOPS: readonly number[] = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6, 5, 4, 2];

function drawAnnularSector(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  slot: WheelSlotLayout,
  fill: string,
  stroke: string,
  lineWidth: number,
) {
  const halfGap = 0.025;
  const startAngle = slot.angleRad - slot.sweepRad / 2 + halfGap;
  const endAngle = slot.angleRad + slot.sweepRad / 2 - halfGap;
  const r0 = Math.max(4, slot.startRadius + 2);
  const r1 = Math.max(r0 + 8, slot.endRadius - 2);

  ctx.beginPath();
  ctx.arc(ox, oy, r1, startAngle, endAngle, false);
  ctx.arc(ox, oy, r0, endAngle, startAngle, true);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function VenireReactionWheel(props: VenireReactionWheelProps) {
  const theme = useVenireExpressiveTheme();
  const hoveredKey = signal<string | null>(null);
  const previewRating = signal<number | null>(null);

  const cfg = () => props.configOverride?.() ?? props.controller.view().wheelConfig;
  const catalogMap = computed(() => {
    const map = new Map<string, ReactionEmoji>();
    for (const item of props.controller.view().catalog) {
      map.set(item.emojiId, item);
    }
    return map;
  });

  const innerItems = computed(() =>
    cfg()
      .innerSlotIds.map((id) => catalogMap().get(id))
      .filter((x): x is ReactionEmoji => Boolean(x)),
  );
  const outerItems = computed(() =>
    cfg().secondRingEnabled
      ? cfg()
          .outerSlotIds.map((id) => catalogMap().get(id))
          .filter((x): x is ReactionEmoji => Boolean(x))
      : [],
  );
  const shortcutItems = computed(() => {
    const ids = props.shortcutEmojiIds?.() ?? [];
    const used = new Set([
      ...innerItems().map((e) => e.emojiId),
      ...outerItems().map((e) => e.emojiId),
    ]);
    return ids
      .filter((id) => !used.has(id))
      .slice(0, 4)
      .map((id) => catalogMap().get(id))
      .filter((x): x is ReactionEmoji => Boolean(x));
  });

  const stageW = () =>
    props.stageWidth ??
    (cfg().secondRingEnabled ? 396 : 324);
  const stageH = () =>
    props.stageHeight ??
    (cfg().secondRingEnabled ? 356 : 272);

  const hasRating = () => props.hasRatingBar !== false;

  const layout = computed<WheelLayout>(() =>
    props.controller.computeLayout(
      {
        anchorX: hasRating() ? stageW() * 0.44 : stageW() * 0.5,
        anchorY: stageH() * 0.5,
        viewportWidth: stageW(),
        viewportHeight: stageH(),
        innerCount: innerItems().length,
        outerCount: outerItems().length,
        shortcutCount: shortcutItems().length,
        hasRatingBar: hasRating(),
        edgePadding: 10,
      },
      cfg(),
    ),
  );

  const effectiveRating = () => previewRating() ?? props.currentRating();

  const drawWheelBackdrop = (ctx: CanvasRenderingContext2D) => {
    const w = stageW();
    const h = stageH();
    const l = layout();
    const c = theme().colors;
    const activeSet = new Set(props.activeEmojiIds());
    const hovered = hoveredKey();

    ctx.clearRect(0, 0, w, h);

    // Subtle radial halo behind wheel
    const maxR =
      l.shortcutSlots[0]?.endRadius ??
      l.outerSlots[0]?.endRadius ??
      l.innerSlots[0]?.endRadius ??
      100;
    const halo = ctx.createRadialGradient(
      l.origin.x,
      l.origin.y,
      l.hubRadius * 0.5,
      l.origin.x,
      l.origin.y,
      maxR + 12,
    );
    halo.addColorStop(0, detailHexAlpha(c.primary, 0.14));
    halo.addColorStop(1, detailHexAlpha(c.surface, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(l.origin.x, l.origin.y, maxR + 12, 0, Math.PI * 2);
    ctx.fill();

    const paintRing = (slots: readonly WheelSlotLayout[], items: readonly ReactionEmoji[], ring: number) => {
      slots.forEach((slot, idx) => {
        const item = items[idx];
        const key = `${ring}:${idx}`;
        const isActive = Boolean(item && activeSet.has(item.emojiId));
        const isHover = hovered === key;
        const fill = isHover
          ? c.primaryContainer
          : isActive
            ? c.secondaryContainer
            : ring === 1
              ? detailHexAlpha(c.surfaceContainerHigh, 0.92)
              : c.surfaceContainer;
        const stroke = isHover
          ? c.primary
          : isActive
            ? detailHexAlpha(c.secondary, 0.7)
            : detailHexAlpha(c.outlineVariant, 0.45);
        drawAnnularSector(ctx, l.origin.x, l.origin.y, slot, fill, stroke, isHover || isActive ? 1.8 : 1);
      });
    };

    paintRing(l.innerSlots, innerItems(), 0);
    paintRing(l.outerSlots, outerItems(), 1);
    paintRing(l.shortcutSlots, shortcutItems(), 2);

    // Center hub ring
    ctx.beginPath();
    ctx.arc(l.origin.x, l.origin.y, l.hubRadius, 0, Math.PI * 2);
    ctx.fillStyle = c.surfaceContainerHighest;
    ctx.fill();
    ctx.strokeStyle = detailHexAlpha(c.outlineVariant, 0.65);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Side-docked vertical rating bar track + active fill
    if (l.ratingBarRect) {
      const r = l.ratingBarRect;
      const radius = Math.min(18, r.width / 2);
      ctx.beginPath();
      ctx.roundRect(r.left, r.top, r.width, r.height, radius);
      ctx.fillStyle = c.surfaceContainerHigh;
      ctx.fill();
      ctx.strokeStyle = detailHexAlpha(c.outlineVariant, 0.55);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const score = effectiveRating();
      if (score !== null && score > 0) {
        const ratio = Math.max(0, Math.min(1, score / 10));
        const fillH = Math.max(8, (r.height - 6) * ratio);
        const fillTop = r.top + r.height - 3 - fillH;
        const grad = ctx.createLinearGradient(r.left, r.top + r.height, r.left, r.top);
        grad.addColorStop(0, detailHexAlpha(c.tertiary, 0.55));
        grad.addColorStop(1, c.primary);
        ctx.beginPath();
        ctx.roundRect(r.left + 3, fillTop, r.width - 6, fillH, Math.max(6, radius - 3));
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Tick marks at 2.5 / 5.0 / 7.5
      ctx.strokeStyle = detailHexAlpha(c.onSurfaceVariant, 0.35);
      ctx.lineWidth = 1;
      for (const frac of [0.25, 0.5, 0.75]) {
        const ty = r.top + r.height * frac;
        ctx.beginPath();
        ctx.moveTo(r.left + 8, ty);
        ctx.lineTo(r.left + r.width - 8, ty);
        ctx.stroke();
      }
    }
  };

  const renderSlotNodes = (
    slots: readonly WheelSlotLayout[],
    items: readonly ReactionEmoji[],
    ring: number,
  ) => {
    const c = theme().colors;
    const activeSet = new Set(props.activeEmojiIds());
    const showLabels = cfg().showSlotLabels;
    const nodeSize = Math.max(38, Math.min(54, cfg().slotSize));

    return slots.map((slot, idx) => {
      const item = items[idx];
      if (!item) return null;
      const key = `${ring}:${idx}`;
      const isActive = activeSet.has(item.emojiId);
      const isHover = hoveredKey() === key;
      return (
        <View
          testID={`reaction-wheel-slot-${ring}-${idx}`}
          accessibilityLabel={`${item.glyph} ${item.label}${isActive ? "（已选）" : ""}`}
          accessibilityState={{ selected: isActive }}
          onPress={() => {
            hoveredKey.set(key);
            props.onSelectEmoji(item.emojiId);
          }}
          class="absolute items-center justify-center"
          style={{
            cursor: "pointer",
            left: Math.round(slot.center.x - nodeSize / 2),
            top: Math.round(slot.center.y - nodeSize / 2),
            width: nodeSize,
            height: nodeSize,
          }}
        >
          <Text
            style={{
              fontSize: showLabels ? 18 : 21,
              lineHeight: showLabels ? 21 : 24,
              color: isHover
                ? c.onPrimaryContainer
                : isActive
                  ? c.onSecondaryContainer
                  : c.onSurface,
            }}
          >
            {item.glyph || "★"}
          </Text>
          {showLabels ? (
            <Text
              class="text-[9px] leading-[11px] font-bold truncate"
              style={{
                maxWidth: nodeSize + 4,
                color: isHover
                  ? c.onPrimaryContainer
                  : isActive
                    ? c.onSecondaryContainer
                    : c.onSurfaceVariant,
              }}
            >
              {item.label}
            </Text>
          ) : null}
        </View>
      );
    });
  };

  const c = () => theme().colors;
  const hubSize = () => Math.max(44, Math.round(layout().hubRadius * 2));

  return (
    <View
      testID={props.previewMode ? "reaction-wheel-preview" : "reaction-wheel-stage"}
      class="relative overflow-hidden"
      style={{
        width: stageW(),
        height: stageH(),
        borderRadius: 22,
        backgroundColor: detailHexAlpha(c().surfaceContainerLow, 0.96),
        borderWidth: 1,
        borderColor: detailHexAlpha(c().outlineVariant, 0.45),
      }}
    >
      <Canvas
        style={{ width: stageW(), height: stageH() }}
        draw={drawWheelBackdrop}
      />

      {renderSlotNodes(layout().innerSlots, innerItems(), 0)}
      {renderSlotNodes(layout().outerSlots, outerItems(), 1)}
      {renderSlotNodes(layout().shortcutSlots, shortcutItems(), 2)}

      {/* Center Hub: More Picker (`…`) or Close */}
      <View
        testID="reaction-wheel-hub"
        accessibilityLabel={props.onOpenMore ? "打开完整表情选择器" : "中心枢纽"}
        onPress={() => {
          if (props.onOpenMore) props.onOpenMore();
          else props.onClose?.();
        }}
        class="absolute items-center justify-center rounded-full"
        style={{
          cursor: "pointer",
          left: Math.round(layout().origin.x - hubSize() / 2),
          top: Math.round(layout().origin.y - hubSize() / 2),
          width: hubSize(),
          height: hubSize(),
        }}
      >
        <Text class="text-[13px] font-extrabold" style={{ color: c().onSurface }}>
          {props.onOpenMore ? "更多" : "轮盘"}
        </Text>
      </View>

      {/* Side-Docked Vertical Rating Bar Interactive Zones */}
      {layout().ratingBarRect ? (() => {
        const bar = layout().ratingBarRect!;
        const clear = layout().ratingClearRect;
        const score = effectiveRating();
        return (
          <>
            {/* Floating score readout above rating bar */}
            <View
              class="absolute items-center justify-center px-[6px] py-[2px] rounded-full"
              style={{
                left: Math.round(bar.left - 4),
                top: Math.max(4, Math.round(bar.top - 22)),
                width: Math.round(bar.width + 8),
                backgroundColor:
                  score !== null ? c().primaryContainer : c().surfaceContainerHighest,
              }}
            >
              <Text
                testID="reaction-wheel-rating-readout"
                class="text-[10px] font-extrabold"
                style={{
                  color: score !== null ? c().onPrimaryContainer : c().onSurfaceVariant,
                }}
              >
                {score !== null ? `★${score.toFixed(1)}` : "评分"}
              </Text>
            </View>

            {/* Stepped interactive zones along the vertical bar (10.0 -> 2.0) */}
            <View
              testID="reaction-wheel-rating-bar"
              class="absolute flex-col"
              style={{
                left: Math.round(bar.left),
                top: Math.round(bar.top),
                width: Math.round(bar.width),
                height: Math.round(bar.height),
              }}
            >
              {QUICK_RATING_STOPS.map((stop) => (
                <View
                  testID={`reaction-wheel-rate-${stop}`}
                  accessibilityLabel={`评分 ${stop.toFixed(1)}`}
                  onPress={() => {
                    previewRating.set(null);
                    props.onSelectRating(stop);
                  }}
                  class="flex-1 w-full items-center justify-center"
                  style={{ cursor: "pointer" }}
                />
              ))}
            </View>

            {/* Clear rating button docked below bar */}
            {clear ? (
              <View
                testID="reaction-wheel-rating-clear"
                accessibilityLabel="清除评分"
                onPress={() => {
                  previewRating.set(null);
                  props.onSelectRating(null);
                }}
                class="absolute items-center justify-center rounded-full"
                style={{
                  cursor: "pointer",
                  left: Math.round(clear.left),
                  top: Math.round(clear.top),
                  width: Math.round(clear.width),
                  height: Math.round(clear.height),
                  backgroundColor:
                    score !== null ? c().errorContainer : c().surfaceContainerHigh,
                  borderWidth: 1,
                  borderColor: detailHexAlpha(c().outlineVariant, 0.45),
                }}
              >
                <Text
                  class="text-[13px] font-bold"
                  style={{
                    color: score !== null ? c().onErrorContainer : c().onSurfaceVariant,
                  }}
                >
                  ✕
                </Text>
              </View>
            ) : null}
          </>
        );
      })() : null}

      {/* Top-right close pill when non-preview */}
      {!props.previewMode && props.onClose ? (
        <View
          testID="reaction-wheel-close"
          accessibilityLabel="关闭轮盘"
          onPress={props.onClose}
          class="absolute right-[8px] top-[8px] w-[26px] h-[26px] rounded-full items-center justify-center"
          style={{
            cursor: "pointer",
            backgroundColor: c().surfaceContainerHighest,
          }}
        >
          <Text class="text-[12px] font-bold" style={{ color: c().onSurfaceVariant }}>
            ✕
          </Text>
        </View>
      ) : null}
    </View>
  );
}
