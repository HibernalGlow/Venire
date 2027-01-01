import { computed, effect, linkedSignal, List, Scroll, signal, untracked, View, type GestureResponderEvent, type JSX, type ListRef, type ScrollRef } from "nsh";
import { Carousel, CarouselItem } from "nsh-m3";
import { Carousel as Pager, CarouselContent, CarouselItem as Page } from "nsh/base";
import { useVenireMotion } from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { carouselBoundary, carouselPageWindow, centeredExtent, createHorizontalListMouseDrag, maxPreviewFraction, resolveCarouselMouseDragOffset, resolveCarouselMouseSnap, type VenireCarouselSwipeConfig } from "./venire_carousel_layout";

export type VenireCarouselVariant = "multiBrowse" | "hero" | "centerAlignedHero" |
  "uncontained" | "uncontainedMultiAspect" | "fullScreen";
export type VenireCarouselSize = "large" | "medium" | "small";

export interface VenireExpressiveCarouselProps {
  testID?: string;
  count: number;
  layout: VenireCarouselVariant;
  active?: () => number;
  select?: (index: number) => void;
  /** Uncontained card or focused centered photo width, excluding the gap. */
  itemExtent?: number;
  aspectRatio?: (index: number) => number;
  axis?: "horizontal" | "vertical";
  peekWidth?: number;
  gap?: number;
  radius?: number;
  /** Embedded media already has the padding supplied by its parent. */
  embedded?: boolean;
  disabled?: boolean;
  /** Mirrors Flutter `VenireCarouselSwipeConfig` (single-page vs continuous distance paging). */
  swipeConfig?: VenireCarouselSwipeConfig;
  label?: (index: number) => string;
  onItemPress?: (index: number) => void;
  onItemLongPress?: (index: number) => void;
  renderPage: (index: number) => JSX.Element;
  renderOverlay?: (index: number, size: () => VenireCarouselSize) => JSX.Element;
}

// Flutter OverflowBox. Moving the fixed canvas by half the change in the mask
// keeps the crop centered and moves the image more slowly than its leading edge.
export function VenireCarouselCanvas(props: {
  width: number;
  expanded: number;
  children: JSX.Element;
}) {
  return (
    <View class="absolute top-0 h-full"
      style={{ width: props.expanded, left: (props.width - props.expanded) / 2 }}>
      {props.children}
    </View>
  );
}

export function VenireExpressiveCarousel(p: VenireExpressiveCarouselProps) {
  const width = signal(0);
  const height = signal(0);
  const local = signal(0);
  const browseTarget = signal<number | null>(null);
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const shelf = () => p.layout === "uncontained" || p.layout === "uncontainedMultiAspect";
  const centered = () => p.layout === "centerAlignedHero";
  const full = () => p.layout === "fullScreen";
  const multi = () => p.layout === "multiBrowse";
  const weighted = () => !shelf() && !full() && !multi();
  const gap = () => Math.max(0, p.gap ?? (full() ? 16 : 8));
  const radius = () => p.radius ?? (full() ? 0 : 28);
  const clampIndex = (i: number) => Math.max(0, Math.min(p.count - 1, i));
  const index = () => clampIndex(p.active?.() ?? local());
  const select = (i: number) => {
    const next = clampIndex(i);
    if (p.disabled || next === index()) return;
    local.set(next);
    p.select?.(next);
  };
  const navigate = (i: number) => {
    if (multi() && !p.active) browseTarget.set(clampIndex(i));
    else select(i);
  };
  const extent = computed(() => {
    if (p.count <= 1 || !weighted()) return width();
    if (centered()) return centeredExtent(width(), p.count, gap(), p.itemExtent);
    if (width() < 112) return width();
    const peek = p.peekWidth ?? (p.embedded ? width() / 5 : Math.min(56, Math.max(40, width() / 5)));
    return width() - Math.min(Math.max(0, peek), width() * maxPreviewFraction);
  });
  const itemGap = () => extent() === width() ? 0 : Math.min(gap(), width() - extent());
  const offset = linkedSignal(() => extent() * untracked(index));
  const position = computed(() => offset() / (extent() || 1));
  const focus = computed(() => clampIndex(Math.round(position())));
  let scroll: ScrollRef | undefined;
  let lastExtent = 0;
  let pendingTarget: number | null = null;
  let pendingTargetAt = 0;
  effect(() => {
    if (!weighted() || !extent()) return;
    const target = index();
    const x = target * extent();
    const curOffset = untracked(offset);
    if (lastExtent === extent() && Math.abs(x - curOffset) < 1) {
      pendingTarget = null;
      return;
    }
    const animated = lastExtent === extent() && Math.abs(x - curOffset) < extent() * 2
      && !motion().systemReducedMotion && motion().tier !== "off";
    lastExtent = extent();
    pendingTarget = target;
    pendingTargetAt = Date.now();
    scroll?.scrollTo({ x, animated });
  });

  const content = (i: number, visible: () => number, expanded: () => number) => {
    // Clip the moving window, not the much wider photo behind a narrow peek.
    const corner = computed(() => Math.max(0, Math.min(radius(), visible() / 2, height() / 2)));
    const size = computed<VenireCarouselSize>(() =>
      visible() <= 56 ? "small" : visible() < expanded() * 0.8 ? "medium" : "large");
    return (
      <View class="relative h-full overflow-hidden"
        testID={p.testID ? `${p.testID}-page-${i}` : undefined}
        accessibilityLabel={p.label?.(i)} accessibilityState={{ selected: !shelf() && i === index(), disabled: p.disabled }}
        role={p.onItemPress ? "button" : undefined}
        disabled={p.disabled}
        onPress={p.onItemPress ? () => p.onItemPress?.(i) : undefined}
        onLongPress={p.onItemLongPress ? () => p.onItemLongPress?.(i) : undefined}
        style={{ width: visible(), borderRadius: corner(), borderCurve: "continuous",
          clipPath: centered() && corner() > 0 ? `inset(0px round ${corner()}px)` : undefined }}
        hoverStyle={p.onItemPress ? { opacity: 0.94 } : undefined}
        activeStyle={{ opacity: 0.82 }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: theme().colors.primary }}>
        {shelf() || full() || p.count === 1 ? p.renderPage(i) : (
          <VenireCarouselCanvas width={visible()} expanded={expanded()}>
            {p.renderPage(i)}
          </VenireCarouselCanvas>
        )}
        {p.renderOverlay?.(i, size)}
      </View>
    );
  };

  // NSH M3 owns keylines, pointer capture, clipping and spring settling.
  // Read the outer mask separately from its expanded child so captions never
  // move off the visible area as large, medium and small cards trade places.
  const browseItem = (i: number) => {
    const mask = signal(0);
    const canvas = signal(0);
    const left = signal(0);
    const nearby = computed(() => mask() > 0 && left() >= -2 * mask() && left() <= width() + mask());
    return (
      <CarouselItem accessibilityLabel={p.label?.(i)} onLayout={({ bounds }) => {
        left.set(bounds.origin.x);
        mask.set(bounds.size.width);
      }}>
        <View class="w-full h-full" onLayout={e => canvas.set(e.bounds.size.width)}>
          {nearby() ? content(i, mask, () => Math.max(canvas(), mask())) : null}
        </View>
      </CarouselItem>
    );
  };

  // Venire's 8:2 and 1:8:1 photo layouts need fractional widths even in small
  // masonry cells. Native Scroll owns drag, inertia and snapping.
  const edge = (i: number) => carouselBoundary(i, p.count, width(), extent(), position(), centered());
  const slide = (i: number) => {
    const left = computed(() => edge(i));
    const visible = computed(() => Math.max(0, edge(i + 1) - left() - itemGap()));
    const nearby = computed(() => Math.abs(i - focus()) <= 1 || visible() > 0);
    return (
      <View class="absolute top-0 h-full" style={{
        left: offset() + left() + (centered() ? itemGap() / 2 : 0), width: visible(),
      }}>
        {nearby() ? content(i, visible, () => Math.max(0, extent() - itemGap())) : null}
      </View>
    );
  };
  // Keep nearby pages mounted across a snap. A 200-page work has the same
  // per-frame cost as a short gallery. Only replace the range on a page turn.
  const pages = computed(() => carouselPageWindow(p.count, focus()));
  const rows = computed(() => ({ length: p.count, at: (i: number) => i }));
  const shelfWidth = (i: number) => {
    const ratio = p.layout === "uncontainedMultiAspect" ? p.aspectRatio?.(i) : 0;
    return ratio && Number.isFinite(ratio) && ratio > 0 && height() > 0 ? height() * ratio : p.itemExtent ?? 200;
  };

  let mouseDrag: {
    id: number;
    startX: number;
    startY: number;
    startOffset: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    active: boolean;
    rejected: boolean;
  } | null = null;

  let shelfScroll: ListRef | undefined;
  const shelfMouseDrag = createHorizontalListMouseDrag(() => shelfScroll, { disabled: () => Boolean(p.disabled) });

  const applyMouseDrag = (e: GestureResponderEvent) => {
    if (!mouseDrag || !mouseDrag.active) return;
    const dt = e.timestamp - mouseDrag.lastTime;
    const stepDx = e.pageX - mouseDrag.lastX;
    if (dt > 80) mouseDrag.velocity = 0;
    if (stepDx !== 0) {
      if (dt > 0 && dt <= 80) {
        mouseDrag.velocity = Math.max(-8000, Math.min(8000, (stepDx * 1000) / dt));
      }
      mouseDrag.lastX = e.pageX;
      mouseDrag.lastTime = e.timestamp;
    }
    const nextOffset = resolveCarouselMouseDragOffset(
      mouseDrag.startOffset, e.pageX - mouseDrag.startX, width(), extent(), p.count, p.swipeConfig,
    );
    offset.set(nextOffset);
    scroll?.scrollTo({ x: nextOffset, animated: false });
  };

  const finishMouseDrag = (e: GestureResponderEvent | null, cancelled: boolean) => {
    const drag = mouseDrag;
    mouseDrag = null;
    if (!drag || !drag.active) return;
    const ext = extent();
    if (!ext) return;
    const animated = !motion().systemReducedMotion && motion().tier !== "off";
    const curOffset = e
      ? resolveCarouselMouseDragOffset(
          drag.startOffset, e.pageX - drag.startX, width(), ext, p.count, p.swipeConfig,
        )
      : untracked(offset);
    const target = cancelled
      ? index()
      : resolveCarouselMouseSnap(drag.startOffset, curOffset, drag.velocity, ext, p.count, p.swipeConfig);
    const targetX = target * ext;
    lastExtent = ext;
    pendingTarget = target;
    pendingTargetAt = Date.now();
    scroll?.scrollTo({ x: targetX, animated });
    if (target !== index()) select(target);
  };

  return (
    <View class="flex-1 w-full overflow-hidden"
      accessibilityState={{ disabled: p.disabled }}
      style={{ paddingHorizontal: p.embedded || full() || shelf() ? 0 : 16,
        paddingVertical: p.embedded || full() || shelf() ? 0 : 8,
        opacity: p.disabled ? 0.38 : 1, pointerEvents: p.disabled ? "none" : "auto" }}>
      <View class="flex-1 w-full overflow-hidden" testID={p.testID}
        onLayout={e => { width.set(e.bounds.size.width); height.set(e.bounds.size.height); }}
        focusable={!shelf() && !full() && !p.disabled}
        onKeyDown={e => {
          if (shelf() || full() || p.disabled) return;
          if (e.key === "ArrowRight") navigate(index() + 1);
          if (e.key === "ArrowLeft") navigate(index() - 1);
          if (e.key === "Home") navigate(0);
          if (e.key === "End") navigate(p.count - 1);
        }}>
        {p.count <= 0 ? null : p.count === 1 && !shelf() ? content(0, width, width) : multi() ? (
          <Carousel variant="multiBrowse" gap={gap()} itemHeight={height()}
            activeIndex={p.active ? index() : browseTarget()}
            onChange={e => {
              // Native M3 reports rounded indices during a drag. Echoing those
              // back into activeIndex would start a spring before release.
              browseTarget.set(null);
              select(e.index);
            }}>
            {Array.from({ length: p.count }, (_, i) => browseItem(i))}
          </Carousel>
        ) : shelf() ? (
          <List<number> horizontal class="flex-1" each={rows()} estimatedItemSize={p.itemExtent ?? 200}
            ref={ref => { shelfScroll = ref; }}
            {...shelfMouseDrag}
            contentStyle={{ gap: gap(), paddingLeft: p.embedded ? 4 : 16 }}>
            {row => <View class="h-full">{content(row(), () => shelfWidth(row()), () => shelfWidth(row()))}</View>}
          </List>
        ) : full() ? (
          <Pager class="flex-1" axis={p.axis ?? "vertical"} index={index()} onChange={e => select(e.index)}>
            <CarouselContent class="flex-1" style={{ gap: gap() }}>
              {Array.from({ length: p.count }, (_, i) => (
                <Page class="w-full h-full" accessibilityLabel={p.label?.(i)}>
                  {Math.abs(i - index()) <= 1 ? content(i, width, width) : null}
                </Page>
              ))}
            </CarouselContent>
          </Pager>
        ) : (
          <Scroll horizontal scrollbar={false} class="flex-1" bounces={false}
            ref={ref => { scroll = ref; }}
            snapToInterval={extent()} disableIntervalMomentum={!p.swipeConfig?.distancePaging}
            onTouchStart={e => {
              if (p.disabled || e.pointerType !== "mouse" || e.touches.length > 1 || !extent()) {
                mouseDrag = null;
                return;
              }
              mouseDrag = {
                id: e.identifier,
                startX: e.pageX,
                startY: e.pageY,
                startOffset: untracked(offset),
                lastX: e.pageX,
                lastTime: e.timestamp,
                velocity: 0,
                active: false,
                rejected: false,
              };
            }}
            onMoveShouldSetResponderCapture={e => {
              if (!mouseDrag || mouseDrag.rejected || e.identifier !== mouseDrag.id) return false;
              if (!mouseDrag.active) {
                const dx = e.pageX - mouseDrag.startX;
                const dy = e.pageY - mouseDrag.startY;
                if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return false;
                if (Math.abs(dx) > Math.abs(dy) * 1.15) {
                  mouseDrag.active = true;
                  pendingTarget = null;
                  applyMouseDrag(e);
                } else {
                  mouseDrag.rejected = true;
                  return false;
                }
              }
              return mouseDrag.active;
            }}
            onResponderGrant={() => true}
            onResponderTerminationRequest={() => false}
            onResponderMove={e => applyMouseDrag(e)}
            onResponderRelease={e => finishMouseDrag(e, false)}
            onResponderTerminate={() => finishMouseDrag(null, true)}
            onTouchEnd={e => {
              if (mouseDrag && !mouseDrag.active) mouseDrag = null;
              else if (mouseDrag?.active) finishMouseDrag(e, false);
            }}
            onTouchCancel={() => finishMouseDrag(null, true)}
            onScroll={e => {
              if (!mouseDrag?.active) offset.set(e.offset.x);
            }}
            onScrollEnd={e => {
              if (mouseDrag?.active) return;
              const ext = extent();
              if (!ext) return;
              const landed = Math.round(e.offset.x / ext);
              if (pendingTarget !== null) {
                const expired = Date.now() - pendingTargetAt > 600;
                if (landed === pendingTarget) {
                  pendingTarget = null;
                  offset.set(e.offset.x);
                  return;
                }
                if (!expired) {
                  // Ignore stale onScrollEnd from a previous/interrupted programmatic jump
                  // so it cannot echo select(oldIndex) back and trigger a ping-pong loop.
                  return;
                }
                pendingTarget = null;
              }
              offset.set(e.offset.x);
              select(landed);
            }}>
            <View class="relative h-full" style={{ width: width() + (p.count - 1) * extent() }}>
              <Each of={pages()}>{i => slide(i())}</Each>
            </View>
          </Scroll>
        )}
      </View>
    </View>
  );
}
