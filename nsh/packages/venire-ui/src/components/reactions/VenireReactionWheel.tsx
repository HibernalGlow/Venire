/**
 * `VenireReactionWheel` — Radial Emoji Wheel + Side-Docked Vertical Rating Bar.
 *
 * All radial geometry (inner ring, optional second ring, shortcut arc, inward-fan
 * edge adaptation, rating bar docking) is computed in Rust `core/venire_state_core`
 * via `controller.computeLayout(...)` (Crux 0.20).
 */

import { Canvas, createMotion, type CanvasRenderingContext2D, computed, signal, Text, View } from "nsh";
import { ReactionGlyph } from "./ReactionGlyph";
import { tr } from "../../i18n/nsh_i18n";
import { detailHexAlpha } from "../detail/detail_tokens";
import { useVenireMotionRole } from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type {
  ReactionController,
  ReactionEmoji,
  ReactionWheelConfig,
  WheelLayout,
  WheelPoint,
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
  readonly anchor?: WheelPoint;
  readonly bindPointer?: (handler: (pointer: WheelPoint, commit: boolean) => boolean) => void;
  readonly stageWidth?: number;
  readonly stageHeight?: number;
  readonly onSelectEmoji: (emojiId: string) => void;
  readonly onSelectRating: (rating: number | null) => void;
  readonly onOpenMore?: () => void;
  readonly onClose?: () => void;
}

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
  const motion = useVenireMotionRole("overlayPopover")();
  const entrance = createMotion(props.anchor && !motion.isInstant ? {enter:{
    keyframes: {opacity:[0,1],scale:[motion.enableSpatialTransform ? motion.enterScale : 1,1]},
    duration:motion.durationMs,
  }} : undefined);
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
  const shortcutItems = computed(() => (props.shortcutEmojiIds?.() ?? [])
    .map(id => catalogMap().get(id)).filter((item): item is ReactionEmoji => !!item));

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
        anchorX: props.anchor?.x ?? stageW() * (hasRating() ? 0.44 : 0.5),
        anchorY: props.anchor?.y ?? stageH() * 0.5,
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

  // One native hit test for both hold-drag and sticky selection. The original
  // trigger keeps touch ownership while the overlay is mounted.
  const pointAt = (pointer: WheelPoint, commit: boolean, dismissOutside = false) => {
    const hit = props.controller.hitTest(pointer, layout(), props.currentRating() !== null, cfg());
    hoveredKey.set(hit.kind === "slot" && !commit ? hit.ring + ":" + hit.index : null);
    previewRating.set(hit.kind === "rating_bar" && !commit ? hit.rating : null);
    if (!commit) return false;
    if (hit.kind === "rating_bar") props.onSelectRating(hit.rating);
    else if (hit.kind === "rating_clear") props.onSelectRating(null);
    else if (hit.kind === "slot") {
      const item = [innerItems(), outerItems(), shortcutItems()][hit.ring]?.[hit.index];
      if (item) props.onSelectEmoji(item.emojiId);
    } else {
      if (dismissOutside) props.onClose?.();
      return false;
    }
    return true;
  };
  props.bindPointer?.(pointAt);

  // Keep the drawing surface bounded to the wheel even on a 5K display.
  const paintBox = computed(() => {
    const l = layout();
    const r = (l.shortcutSlots[0] ?? l.outerSlots[0] ?? l.innerSlots[0])?.endRadius ?? l.hubRadius;
    const bar = l.ratingBarRect;
    const left = Math.floor(Math.min(l.origin.x - r, bar?.left ?? Infinity) - 14);
    const top = Math.floor(Math.min(l.origin.y - r, bar?.top ?? Infinity) - 14);
    const right = Math.max(l.origin.x + r, bar ? bar.left + bar.width : 0);
    const bottom = Math.max(l.origin.y + r, bar ? bar.top + bar.height : 0);
    return {left, top, width: Math.ceil(right - left + 14), height: Math.ceil(bottom - top + 14)};
  });

  const drawWheelBackdrop = (ctx: CanvasRenderingContext2D) => {
    const box = paintBox();
    const l = layout();
    const c = theme().colors;
    const activeSet = new Set(props.activeEmojiIds());
    const hovered = hoveredKey();

    ctx.clearRect(0, 0, box.width, box.height);
    ctx.save();
    ctx.translate(-box.left, -box.top);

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
    ctx.restore();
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
            hoveredKey.set(null);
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
          <ReactionGlyph item={item} size={showLabels ? 18 : 21} />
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
        ...entrance.style,
        transformOrigin: [layout().origin.x, layout().origin.y],
        width: stageW(),
        height: stageH(),
        borderRadius: props.anchor ? 0 : 22,
        backgroundColor: props.anchor ? "#00000033" : c().surfaceContainerLow,
      }}
    >
      <Canvas
        style={{ position: "absolute", ...paintBox() }}
        draw={drawWheelBackdrop}
      />

      <View class="absolute inset-0"
        onPress={e => pointAt(e.position, true, !!props.anchor)}
        onMouseMove={e => {
          const box = paintBox();
          const p = e.position;
          if (p.x >= box.left && p.x <= box.left + box.width &&
              p.y >= box.top && p.y <= box.top + box.height) pointAt(p, false);
          else { hoveredKey.set(null); previewRating.set(null); }
        }}
        onMouseLeave={() => { hoveredKey.set(null); previewRating.set(null); }}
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
          {props.onOpenMore ? tr("detail.more") : "轮盘"}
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
                {score !== null ? `★${score.toFixed(1)}` : tr("detail.rating")}
              </Text>
            </View>

            <View
              testID="reaction-wheel-rating-bar"
              accessibilityLabel={tr("detail.rating")}
              role="adjustable"
              accessibilityValue={{min: 0, max: 10, now: score ?? 0}}
              accessibilityActions={[{name:"increment"}, {name:"decrement"}]}
              onAccessibilityAction={e => props.onSelectRating(Math.max(0, Math.min(10,
                ((score ?? 0) * 10 + (e.actionName === "increment" ? 1 : -1)) / 10)))}
              class="absolute"
              style={{left: bar.left, top: bar.top, width: bar.width, height: bar.height, cursor: "pointer"}}
              onPress={e => pointAt({x: bar.left + e.position.x, y: bar.top + e.position.y}, true)}
              onTouchMove={e => pointAt({x: bar.left + e.locationX, y: bar.top + e.locationY}, false)}
              onTouchEnd={e => {
                if (previewRating() !== null) pointAt({x: bar.left + e.locationX, y: bar.top + e.locationY}, true);
              }}
              onTouchCancel={() => previewRating.set(null)}
            />

            {/* Clear rating button docked below bar */}
            {clear ? (
              <View
                testID="reaction-wheel-rating-clear"
                accessibilityLabel={tr("detail.rating_clear")}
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
                    score !== null ? detailHexAlpha(c().error, 0.16) : c().surfaceContainerHigh,
                  borderWidth: 1,
                  borderColor: detailHexAlpha(c().outlineVariant, 0.45),
                }}
              >
                <Text
                  class="text-[13px] font-bold"
                  style={{
                    color: score !== null ? c().error : c().onSurfaceVariant,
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
          accessibilityLabel={tr("detail.wheel_close")}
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
