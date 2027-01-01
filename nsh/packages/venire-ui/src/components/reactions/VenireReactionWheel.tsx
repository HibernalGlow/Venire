/**
 * `VenireReactionWheel` — Radial Emoji Wheel + Side-Docked Vertical Rating Bar.
 *
 * All radial geometry (inner ring, optional second ring, shortcut arc, inward-fan
 * edge adaptation, rating bar docking) is computed in Rust `core/venire_state_core`
 * via `controller.computeLayout(...)` (Crux 0.20).
 */

import { Canvas, createMotion, type CanvasRenderingContext2D, computed, signal, Text, View } from "nsh";
import { Haptics } from "nsh/mobile";
import { Icon, IconButton } from "nsh-m3";
import { CLOSE, MORE_HORIZ } from "nsh-m3/icons/rounded";
import { ReactionScoreColumn } from "./ReactionScoreColumn";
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
  const clearPreview = signal(false);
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
  const feedback = (kind:"selection"|"light"|"medium") => {
    if (!cfg().hapticsEnabled || props.previewMode) return;
    if (kind==="selection") Haptics.selection();
    else Haptics.impact(kind);
  };
  const pointAt = (pointer: WheelPoint, commit: boolean, dismissOutside = false, drag = false) => {
    const hit = props.controller.hitTest(pointer, layout(), effectiveRating() !== null, cfg(), drag ? props.anchor : undefined);
    const overClear = !commit && hit.kind === "rating_clear";
    if (drag && overClear && !clearPreview()) feedback("medium");
    clearPreview.set(overClear);
    if (drag && !commit && hit.kind==="slot") {
      const last=hoveredKey();
      if (last!==hit.ring+":"+hit.index) feedback(last && !last.startsWith(hit.ring+":") ? "medium" : "selection");
    }
    if (drag && !commit && hit.kind==="rating_bar" && previewRating()!==hit.rating) feedback("selection");
    if (commit && hit.kind!=="none") feedback(hit.kind==="rating_clear" ? "medium" : drag ? "light" : "selection");
    hoveredKey.set(hit.kind === "slot" && !commit ? hit.ring + ":" + hit.index : null);
    if (!overClear) previewRating.set(hit.kind === "rating_bar" && !commit ? hit.rating : null);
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
  props.bindPointer?.((pointer,commit)=>pointAt(pointer,commit,false,true));

  // Keep the drawing surface bounded to the wheel even on a 5K display.
  const paintBox = computed(() => {
    const l = layout();
    const r = (l.shortcutSlots[0] ?? l.outerSlots[0] ?? l.innerSlots[0])?.endRadius ?? l.hubRadius;
    const left = Math.floor(l.origin.x - r - 14);
    const top = Math.floor(l.origin.y - r - 14);
    const right = l.origin.x + r;
    const bottom = l.origin.y + r;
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

    const paintRing = (slots: readonly WheelSlotLayout[], items: readonly ReactionEmoji[], ring: number) => {
      slots.forEach((slot, idx) => {
        const item = items[idx];
        const key = `${ring}:${idx}`;
        const isActive = Boolean(item && activeSet.has(item.emojiId));
        const isHover = hovered === key;
        const fill = isHover ? c.primary : isActive ? c.primaryContainer
          : ring===2 ? c.secondaryContainer : c.surfaceContainerHigh;
        const stroke = isHover || isActive ? c.primary : c.outlineVariant;
        drawAnnularSector(ctx, l.origin.x, l.origin.y, slot, fill, stroke, isHover || isActive ? 2 : 1);
      });
    };

    paintRing(l.innerSlots, innerItems(), 0);
    paintRing(l.outerSlots, outerItems(), 1);
    paintRing(l.shortcutSlots, shortcutItems(), 2);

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
    const nodeSize = 44;

    return slots.map((slot, idx) => {
      const item = items[idx];
      if (!item) return null;
      const key = `${ring}:${idx}`;
      const isActive = activeSet.has(item.emojiId);
      const isHover = () => hoveredKey() === key;
      return (
        <View
          testID={`reaction-wheel-slot-${ring}-${idx}`}
          role="button" tooltip={item.label} accessibilityLabel={item.label}
          onMouseEnter={()=>hoveredKey.set(key)} onMouseLeave={()=>hoveredKey.set(null)}
          accessibilityState={{ selected: isActive }}
          onPress={() => {
            hoveredKey.set(null);
            feedback("selection");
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
          <ReactionGlyph controller={props.controller} twemoji={cfg().useTwitterEmojiFont} item={item} size={showLabels ? 20 : 24} />
          {showLabels ? (
            <Text
              class="text-[11px] leading-[13px] truncate"
              style={{
                width:36, height:15, textAlign:"center", fontWeight:isActive?"700":"500",
                color:isHover() ? c.onPrimary : isActive ? c.onPrimaryContainer
                  : ring===2 ? c.onSecondaryContainer : c.onSurface,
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
        backgroundColor: props.anchor ? detailHexAlpha(c().scrim,0.2) : c().surfaceContainerLow,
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
          else { hoveredKey.set(null); clearPreview.set(false); previewRating.set(null); }
        }}
        onMouseLeave={() => { hoveredKey.set(null); clearPreview.set(false); previewRating.set(null); }}
      />
      {renderSlotNodes(layout().innerSlots, innerItems(), 0)}
      {renderSlotNodes(layout().outerSlots, outerItems(), 1)}
      {renderSlotNodes(layout().shortcutSlots, shortcutItems(), 2)}

      <IconButton testID="reaction-wheel-hub" variant="tonal"
        accessibilityLabel={tr(props.onOpenMore ? "detail.more" : "detail.wheel_close")}
        onPress={()=>props.onOpenMore ? props.onOpenMore() : props.onClose?.()}
        style={{position:"absolute",left:layout().origin.x-24,top:layout().origin.y-24,width:48,height:48}}>
        <Icon source={props.onOpenMore ? MORE_HORIZ : CLOSE} size={24} color="onSecondaryContainer"/>
      </IconButton>

      {layout().ratingBarRect ? <ReactionScoreColumn
        controller={props.controller} dock={layout().ratingBarRect!}
        clearSize={layout().ratingClearRect?.width ?? 40}
        rating={effectiveRating} clearPreview={clearPreview()}
        hapticsEnabled={cfg().hapticsEnabled && !props.previewMode}
        commit={props.onSelectRating} clear={() => props.onSelectRating(null)}
      /> : null}

      {/* Top-right close pill when non-preview */}
      {!props.previewMode && !props.anchor && props.onClose ? (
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
