// Global reusable Material 3 Expressive Carousel component for Venire/Ptilo (NSH-53).
// 1:1 aligned with Flutter `VenireExpressiveCarousel` (`venire_carousel.dart`)
// and `CenteredMediaCarousel` (`centered_media_carousel.dart`):
// - Weighted multi-slot peeking geometry:
//   - `centered`: `[1, 8, 1]` interior dual superellipse peeks (`[8, 1]` / `[1, 8]` at boundaries)
//   - `hero`: `[7, 2, 1]` (>= 720px & count >= 3) or `[8, 2]`
//   - `multiBrowse`: `[5, 3, 2]` (>= 840px), `[6, 3, 1]` (>= 520px), `[7, 3]`
//   - `uncontained`: equal-width scrollable cards with edge peek
// - Expressive capsule thumbnail strip with active shape morphing + page badge.

import { Image, Scroll, Text, View, computed, effect, signal, type JSX } from "nsh";
import { Button, Card, Chip, IconButton, LinearProgressIndicator } from "nsh-m3";
import { VenireCarouselCanvas } from "./VenireExpressiveCarousel";
import { VenireGlyph } from "../icons/VenireGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  evaluateVenireSpringCurve,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireSpringSpec,
  type VenireTransitionStyle,
} from "../expressive/expressive_motion";

export type VenireCarouselIndicatorMode = "dots" | "counter" | "both" | "none";
export type VenireCarouselLayout = "centered" | "hero" | "multiBrowse" | "uncontained";

export interface VenireCarouselSlot {
  readonly index: number;
  readonly weight: number;
  readonly isFocused: boolean;
}

export interface VenireCarouselItem {
  id: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  accessibilityLabel?: string;
}

export interface VenireGlobalCarouselProps {
  items: readonly VenireCarouselItem[];
  layout?: VenireCarouselLayout;
  flexWeights?: readonly number[];
  itemExtent?: number;
  borderRadius?: number;
  focusBeforeOpen?: boolean;
  activeIndex?: number;
  initialIndex?: number;
  loop?: boolean;
  indicatorMode?: VenireCarouselIndicatorMode;
  showArrows?: boolean;
  showThumbnails?: boolean;
  thumbnailSize?: number;
  preloadRadius?: number;
  aspectHeight?: number;
  swipeThresholdPx?: number;
  loading?: boolean;
  loadingLabel?: string;
  error?: string | null;
  errorRetryLabel?: string;
  emptyLabel?: string;
  emptyActionLabel?: string;
  accessibilityLabel?: string;
  renderSlide?: (item: VenireCarouselItem, index: number, isActive: boolean) => unknown;
  onIndexChange?: (index: number, item: VenireCarouselItem) => void;
  onItemPress?: (index: number, item: VenireCarouselItem) => void;
  onPreloadIndices?: (indices: readonly number[]) => void;
  motionTier?: () => VenireMotionTier;
  reducedMotion?: () => boolean;
  onRetry?: () => void;
  onEmptyAction?: () => void;
}

export type VenireCarouselKeyAction = "prev" | "next" | "first" | "last" | "activate" | null;

export function clampCarouselIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(count - 1, Math.trunc(index)));
}

export function stepCarouselIndex(
  current: number,
  delta: number,
  count: number,
  loop: boolean,
): number {
  if (count <= 0) return 0;
  const safeCurrent = clampCarouselIndex(current, count);
  if (loop) {
    return (((safeCurrent + delta) % count) + count) % count;
  }
  return clampCarouselIndex(safeCurrent + delta, count);
}

/**
 * Mirrors Flutter `VenireExpressiveCarousel._resolveWeights` and `CenteredMediaCarousel._weights`.
 */
export function resolveVenireCarouselWeights(
  layout: VenireCarouselLayout,
  viewportWidth: number,
  count: number,
  activeIndex: number,
  customWeights?: readonly number[],
): readonly number[] {
  if (count <= 1) return [1];
  if (customWeights && customWeights.length > 0) {
    return customWeights;
  }
  const safeActive = clampCarouselIndex(activeIndex, count);
  switch (layout) {
    case "centered":
      if (count === 2) return safeActive === 0 ? [8, 1] : [1, 8];
      if (safeActive === 0) return [8, 1];
      if (safeActive === count - 1) return [1, 8];
      return [1, 8, 1];
    case "hero":
      return viewportWidth >= 720
        ? count >= 3
          ? [7, 2, 1]
          : [7, 3]
        : [8, 2];
    case "multiBrowse":
      if (viewportWidth >= 840 && count >= 3) return [5, 3, 2];
      if (viewportWidth >= 520 && count >= 3) return [6, 3, 1];
      return [7, 3];
    case "uncontained":
    default:
      return [1];
  }
}

/**
 * Projects visible weighted slots (focused item + M3 Expressive superellipse peek items).
 */
export function resolveVenireCarouselSlots(
  layout: VenireCarouselLayout,
  viewportWidth: number,
  count: number,
  activeIndex: number,
  loop: boolean,
  customWeights?: readonly number[],
): readonly VenireCarouselSlot[] {
  if (count <= 0) return [];
  const safeActive = clampCarouselIndex(activeIndex, count);
  if (count === 1 || layout === "uncontained") {
    return [{ index: safeActive, weight: 1, isFocused: true }];
  }

  const weights = resolveVenireCarouselWeights(
    layout,
    viewportWidth,
    count,
    safeActive,
    customWeights,
  );

  if (layout === "centered" && !customWeights) {
    const slots: VenireCarouselSlot[] = [];
    const prevIdx = loop
      ? (safeActive - 1 + count) % count
      : safeActive > 0
        ? safeActive - 1
        : -1;
    const nextIdx = loop
      ? (safeActive + 1) % count
      : safeActive < count - 1
        ? safeActive + 1
        : -1;
    if (prevIdx >= 0 && prevIdx !== safeActive) {
      slots.push({ index: prevIdx, weight: 1, isFocused: false });
    }
    slots.push({ index: safeActive, weight: 8, isFocused: true });
    if (nextIdx >= 0 && nextIdx !== safeActive && nextIdx !== prevIdx) {
      slots.push({ index: nextIdx, weight: 1, isFocused: false });
    }
    return slots;
  }

  // Hero / multiBrowse / custom weights: focused item occupies max-weight slot,
  // trailing slots show upcoming peeking items.
  const maxW = Math.max(...weights);
  const focusPos = weights.indexOf(maxW);
  const slots: VenireCarouselSlot[] = [];
  const seen = new Set<number>();

  for (let slotIdx = 0; slotIdx < weights.length; slotIdx++) {
    const delta = slotIdx - focusPos;
    const candidate = loop
      ? (((safeActive + delta) % count) + count) % count
      : safeActive + delta;
    if (candidate >= 0 && candidate < count && !seen.has(candidate)) {
      seen.add(candidate);
      slots.push({
        index: candidate,
        weight: weights[slotIdx],
        isFocused: candidate === safeActive,
      });
    }
  }
  return slots.length > 0 ? slots : [{ index: safeActive, weight: 1, isFocused: true }];
}

export function getPreloadNeighborIndices(
  current: number,
  count: number,
  radius = 1,
  loop = false,
): number[] {
  if (count <= 0 || radius <= 0) return [];
  const safeCurrent = clampCarouselIndex(current, count);
  const safeRadius = Math.max(0, Math.min(Math.trunc(radius), count));
  const result: number[] = [];
  const seen = new Set<number>();

  for (let offset = 1; offset <= safeRadius; offset++) {
    for (const raw of [safeCurrent + offset, safeCurrent - offset]) {
      const idx = loop
        ? ((raw % count) + count) % count
        : raw >= 0 && raw < count
          ? raw
          : -1;
      if (idx >= 0 && idx !== safeCurrent && !seen.has(idx)) {
        seen.add(idx);
        result.push(idx);
      }
    }
  }
  return result;
}

export function resolveCarouselIndicatorText(current: number, count: number): string {
  if (count <= 0) return "0 / 0";
  return `${clampCarouselIndex(current, count) + 1} / ${count}`;
}

export function resolveCarouselKeyAction(key: string): VenireCarouselKeyAction {
  switch (key) {
    case "ArrowLeft":
    case "Left":
      return "prev";
    case "ArrowRight":
    case "Right":
      return "next";
    case "Home":
      return "first";
    case "End":
      return "last";
    case "Enter":
    case " ":
    case "Spacebar":
      return "activate";
    default:
      return null;
  }
}

export interface VenireCarouselTransitionSpec {
  readonly role: "mediaStage";
  readonly m3Token: ReturnType<typeof resolveM3MotionToken>;
  readonly spring: VenireSpringSpec;
  readonly durationMs: number;
  readonly slideDistance: number;
  readonly enterScale: number;
  readonly exitScale: number;
  readonly enableSpatialTransform: boolean;
  readonly enableSharedFlight: boolean;
  readonly isInstant: boolean;
  readonly layoutSpring: ReturnType<typeof resolveBridgedM3LayoutSpring>;
}

export function resolveCarouselTransitionSpec(
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireCarouselTransitionSpec {
  const disable = systemReducedMotion || explicitReducedMotion;
  const spec = resolveVenireMotionSpec("mediaStage", tier, disable);
  return {
    role: "mediaStage",
    m3Token: resolveM3MotionToken("mediaStage"),
    spring: spec.spring,
    durationMs: spec.durationMs,
    slideDistance: spec.slideDistance,
    enterScale: spec.enterScale,
    exitScale: spec.exitScale,
    enableSpatialTransform: spec.enableSpatialTransform,
    enableSharedFlight: spec.enableSharedFlight,
    isInstant: spec.isInstant,
    layoutSpring: resolveBridgedM3LayoutSpring("mediaStage", tier, disable),
  };
}

export function resolveCarouselProgress(
  rawProgress: number,
  spec: VenireCarouselTransitionSpec,
): number {
  if (spec.isInstant) return rawProgress <= 0 ? 0 : 1;
  const clamped = Math.max(0, Math.min(1, rawProgress));
  if (!spec.enableSpatialTransform) return clamped;
  return evaluateVenireSpringCurve(spec.spring, clamped, Math.max(0.16, spec.durationMs / 1000));
}

export function resolveCarouselSlideStyle(
  direction: -1 | 0 | 1,
  rawProgress: number,
  spec: VenireCarouselTransitionSpec,
): VenireTransitionStyle & { readonly opacity: number; readonly transform?: string } {
  if (spec.isInstant) {
    return { opacity: 1 };
  }
  const eased = resolveCarouselProgress(rawProgress, spec);
  const fullSpec: VenireMotionSpec = {
    role: "mediaStage",
    tier: spec.enableSpatialTransform ? "rich" : "reduced",
    spring: spec.spring,
    durationMs: spec.durationMs,
    enableSpatialTransform: spec.enableSpatialTransform,
    enableSharedFlight: spec.enableSharedFlight,
    staggerStepMs: 0,
    slideDistance: spec.slideDistance,
    exitScale: spec.exitScale,
    enterScale: spec.enterScale,
    parallaxExitFactor: 0.35,
    isInstant: spec.isInstant,
  };
  const transition = buildVenireTransitionStyle(fullSpec, "opacity, transform", "opacity");
  if (!spec.enableSpatialTransform || direction === 0) {
    return { opacity: eased, ...transition };
  }
  const tx = Number((spec.slideDistance * (1 - eased) * direction).toFixed(2));
  const scale = Number((spec.enterScale + (1 - spec.enterScale) * eased).toFixed(4));
  return {
    opacity: eased,
    transform: `translateX(${tx}px) scale(${scale})`,
    ...transition,
  };
}

export function resolveCarouselDotTransitionStyle(
  spec: VenireCarouselTransitionSpec,
): VenireTransitionStyle {
  if (spec.isInstant) return {};
  const fullSpec: VenireMotionSpec = {
    role: "mediaStage",
    tier: spec.enableSpatialTransform ? "rich" : "reduced",
    spring: spec.spring,
    durationMs: spec.durationMs,
    enableSpatialTransform: spec.enableSpatialTransform,
    enableSharedFlight: false,
    staggerStepMs: 0,
    slideDistance: 0,
    exitScale: 1,
    enterScale: 1,
    parallaxExitFactor: 0.35,
    isInstant: spec.isInstant,
  };
  return buildVenireTransitionStyle(fullSpec, "opacity", "opacity");
}

export function VenireGlobalCarousel(props: VenireGlobalCarouselProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const internalIndex = signal(
    clampCarouselIndex(props.initialIndex ?? 0, props.items.length),
  );
  const stageWidth = signal(720);
  const dragStartX = signal<number | null>(null);

  const count = computed(() => props.items.length);
  const layout = computed<VenireCarouselLayout>(() => props.layout ?? "centered");
  const loop = computed(() => Boolean(props.loop));
  const indicatorMode = computed<VenireCarouselIndicatorMode>(() => props.indicatorMode ?? "both");
  const showArrows = computed(() => props.showArrows ?? true);
  const showThumbnails = computed(() => props.showThumbnails ?? false);
  const thumbnailSize = computed(() => Math.max(36, Math.min(96, props.thumbnailSize ?? 44)));
  const preloadRadius = computed(() => props.preloadRadius ?? 1);
  const slideHeight = computed(() => Math.max(120, props.aspectHeight ?? 240));
  const swipeThreshold = computed(() => Math.max(16, props.swipeThresholdPx ?? 48));
  const itemRadius = computed(() => props.borderRadius ?? 24);
  const focusBeforeOpen = computed(() => props.focusBeforeOpen ?? true);

  const currentIndex = computed(() => {
    const raw = props.activeIndex !== undefined ? props.activeIndex : internalIndex();
    return clampCarouselIndex(raw, count());
  });

  const activeItem = computed<VenireCarouselItem | undefined>(() => {
    const len = count();
    if (len <= 0) return undefined;
    return props.items[currentIndex()];
  });

  const visibleSlots = computed(() =>
    resolveVenireCarouselSlots(
      layout(),
      stageWidth(),
      count(),
      currentIndex(),
      loop(),
      props.flexWeights,
    ),
  );

  const canGoPrev = computed(() => count() > 1 && (loop() || currentIndex() > 0));
  const canGoNext = computed(() => count() > 1 && (loop() || currentIndex() < count() - 1));

  const effectiveTier = (): VenireMotionTier =>
    props.motionTier ? props.motionTier() : motion().tier;
  const isReducedMotion = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion?.());
  const carouselMotionSpec = () =>
    resolveCarouselTransitionSpec(effectiveTier(), isReducedMotion());

  const commitIndex = (nextRaw: number) => {
    const len = count();
    if (len <= 0) return;
    const next = clampCarouselIndex(nextRaw, len);
    if (!carouselMotionSpec().isInstant) {
      configureVenireLayoutSpring("mediaStage", effectiveTier(), isReducedMotion());
    }
    if (props.activeIndex === undefined) {
      internalIndex.set(next);
    }
    const item = props.items[next];
    if (item) {
      props.onIndexChange?.(next, item);
    }
  };

  const goBy = (delta: number) => {
    const next = stepCarouselIndex(currentIndex(), delta, count(), loop());
    if (next !== currentIndex()) {
      commitIndex(next);
    }
  };

  effect(() => {
    const len = count();
    const idx = currentIndex();
    if (len <= 1 || !props.onPreloadIndices) return;
    const neighbors = getPreloadNeighborIndices(idx, len, preloadRadius(), loop());
    if (neighbors.length > 0) {
      props.onPreloadIndices(neighbors);
    }
  });

  const handleKeyDown = (event: { key?: string; preventDefault?: () => void }) => {
    const action = resolveCarouselKeyAction(event.key ?? "");
    if (!action) return;
    event.preventDefault?.();
    if (action === "prev") goBy(-1);
    else if (action === "next") goBy(1);
    else if (action === "first") commitIndex(0);
    else if (action === "last") commitIndex(count() - 1);
    else if (action === "activate") {
      const item = activeItem();
      if (item) props.onItemPress?.(currentIndex(), item);
    }
  };

  let lastWheelAtMs = 0;
  const handleWheel = (event: { delta: { x: number; y: number } }) => {
    if (count() <= 1) return;
    const now = Date.now();
    if (now - lastWheelAtMs < 220) return;
    const { x: dx, y: dy } = event.delta;
    const primary = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    if (Math.abs(primary) < 8) return;
    lastWheelAtMs = now;
    goBy(primary > 0 ? 1 : -1);
  };

  const handleDragStart = (clientX: number) => {
    if (!Number.isFinite(clientX)) return;
    dragStartX.set(clientX);
  };

  const handleDragEnd = (clientX: number) => {
    const start = dragStartX();
    dragStartX.set(null);
    if (start === null || !Number.isFinite(clientX)) return;
    const delta = clientX - start;
    if (Math.abs(delta) >= swipeThreshold()) {
      goBy(delta < 0 ? 1 : -1);
    }
  };

  const handleDragCancel = () => {
    dragStartX.set(null);
  };

  const showDots = computed(() => {
    const mode = indicatorMode();
    return count() > 1 && (mode === "dots" || mode === "both");
  });

  const showCounter = computed(() => {
    const mode = indicatorMode();
    return count() > 0 && (mode === "counter" || mode === "both");
  });

  const renderSlotBody = (item: VenireCarouselItem, idx: number, isFocused: boolean) => {
    if (props.renderSlide) {
      return props.renderSlide(item, idx, isFocused) as JSX.Element;
    }
    const img = item.imageUrl ?? item.thumbnailUrl;
    const itemWidth = signal(0);
    const expandedWidth = () => {
      if (layout() === "uncontained") return itemWidth();
      const weights = resolveVenireCarouselWeights(layout(), stageWidth(), count(), currentIndex(), props.flexWeights);
      return (stageWidth() - 8 * (weights.length - 1)) * Math.max(...weights) / weights.reduce((a, b) => a + b, 0);
    };
    return (
      <View class="relative w-full h-full" onLayout={e => itemWidth.set(e.bounds.size.width)}>
        {img ? (
          <VenireCarouselCanvas width={itemWidth()} expanded={Math.max(itemWidth(), expandedWidth())}>
            <Image src={img} class="w-full h-full" style={{ objectFit: "cover" }} />
          </VenireCarouselCanvas>
        ) : (
          <View
            class="w-full h-full items-center justify-center p-[14px]"
            style={{
              backgroundColor: isFocused
                ? theme().colors.secondaryContainer
                : theme().colors.surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[14px] font-semibold"
              style={{
                color: isFocused
                  ? theme().colors.onSecondaryContainer
                  : theme().colors.onSurfaceVariant,
              }}
            >
              {isFocused ? (item.title ?? `第 ${idx + 1} 页`) : `${idx + 1}`}
            </Text>
          </View>
        )}

        {isFocused && (item.title || item.subtitle || item.badge) ? (
          <View
            class="absolute bottom-0 left-0 right-0 p-[14px] gap-[4px]"
            style={{ backgroundColor: theme().colors.scrim, opacity: 0.82 }}
          >
            <View class="flex-row items-center gap-[8px]">
              {item.badge ? <Chip label={item.badge ?? ""} selected={false} /> : null}
              {item.title ? (
                <Text
                  class="text-[14px] font-semibold flex-1"
                  style={{ color: theme().colors.surface }}
                >
                  {item.title}
                </Text>
              ) : null}
            </View>
            {item.subtitle ? (
              <Text
                class="text-[12px]"
                style={{ color: theme().colors.onSurfaceVariant }}
              >
                {item.subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View
      class="gap-[10px]"
      accessibilityLabel={props.accessibilityLabel ?? "全局轮播图"}
      onKeyDown={handleKeyDown}
      onLayout={(e) => {
        if (e.bounds.size.width > 0) stageWidth.set(e.bounds.size.width);
      }}
    >
      {props.loading ? (
        <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
          <View
            class="items-center justify-center p-[24px] gap-[12px]"
            style={{ minHeight: slideHeight() }}
            accessibilityLabel={props.loadingLabel ?? "轮播图加载中"}
          >
            <LinearProgressIndicator />
            <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {props.loadingLabel ?? "正在加载图片..."}
            </Text>
          </View>
        </Card>
      ) : null}

      {!props.loading && props.error ? (
        <Card variant="filled" radius={18} containerColor="errorContainer">
          <View
            class="items-center justify-center p-[24px] gap-[10px]"
            style={{ minHeight: slideHeight() }}
            accessibilityLabel={props.error ?? "轮播图加载失败"}
          >
            <Text class="text-[13px] font-medium" style={{ color: theme().colors.onError }}>
              {props.error ?? "加载失败"}
            </Text>
            {props.onRetry ? (
              <Button
                variant="tonal"
                label={props.errorRetryLabel ?? "重试"}
                onPress={() => props.onRetry?.()}
              />
            ) : null}
          </View>
        </Card>
      ) : null}

      {!props.loading && !props.error && count() === 0 ? (
        <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
          <View
            class="items-center justify-center p-[24px] gap-[10px]"
            style={{ minHeight: slideHeight() }}
            accessibilityLabel={props.emptyLabel ?? "暂无可展示的内容"}
          >
            <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {props.emptyLabel ?? "暂无图片或推荐内容"}
            </Text>
            {props.onEmptyAction ? (
              <Button
                variant="outlined"
                label={props.emptyActionLabel ?? "刷新"}
                onPress={() => props.onEmptyAction?.()}
              />
            ) : null}
          </View>
        </Card>
      ) : null}

      {!props.loading && !props.error && count() > 0 ? (
        <View class="gap-[10px]">
          {/* M3 Expressive stage: uncontained horizontal shelf OR weighted multi-slot peeking carousel */}
          {layout() === "uncontained" ? (
            <Scroll horizontal scrollbar={false} class="w-full">
              <View class="flex-row items-center gap-[8px] px-[4px]">
                {props.items.map((item, idx) => {
                  const isFocused = () => idx === currentIndex();
                  return (
                    <View
                      role="button"
                      accessibilityLabel={
                        item.accessibilityLabel ?? item.title ?? `第 ${idx + 1} 张，共 ${count()} 张`
                      }
                      onPress={() => {
                        if (!isFocused() && focusBeforeOpen()) commitIndex(idx);
                        else props.onItemPress?.(idx, item);
                      }}
                      class="overflow-hidden"
                      style={{
                        width: Math.max(120, props.itemExtent ?? 220),
                        height: slideHeight(),
                        borderRadius: itemRadius(),
                        backgroundColor: theme().colors.surfaceContainerHigh,
                        borderWidth: isFocused() ? 2 : 1,
                        borderColor: isFocused()
                          ? theme().colors.primary
                          : theme().colors.outlineVariant,
                      }}
                    >
                      {renderSlotBody(item, idx, isFocused())}
                    </View>
                  );
                })}
              </View>
            </Scroll>
          ) : (
            <View
              class="relative w-full"
              style={{ height: slideHeight() }}
              onWheel={handleWheel}
              onTouchStart={(e) => handleDragStart(e.pageX)}
              onTouchEnd={(e) => handleDragEnd(e.pageX)}
              onTouchCancel={() => handleDragCancel()}
              onPressDown={(e) => {
                if (dragStartX() === null) handleDragStart(e.pagePosition.x);
              }}
              onPressUp={(e) => {
                if (dragStartX() !== null) handleDragEnd(e.pagePosition.x);
              }}
            >
              <View class="w-full h-full flex-row items-stretch" style={{ gap: 8 }}>
                {visibleSlots().map((slot) => {
                  const item = props.items[slot.index];
                  if (!item) return null;
                  return (
                    <View
                      testID={
                        slot.isFocused
                          ? `venire-carousel-focused-${slot.index}`
                          : `venire-carousel-peek-${slot.index}`
                      }
                      role="button"
                      accessibilityLabel={
                        item.accessibilityLabel ??
                        item.title ??
                        `第 ${slot.index + 1} 张，共 ${count()} 张`
                      }
                      onPress={() => {
                        if (!slot.isFocused && focusBeforeOpen()) {
                          commitIndex(slot.index);
                        } else {
                          props.onItemPress?.(slot.index, item);
                        }
                      }}
                      class="relative overflow-hidden"
                      style={{
                        flex: slot.weight,
                        minWidth: 0,
                        height: "100%",
                        borderRadius: itemRadius(),
                        backgroundColor: theme().colors.surfaceContainerHigh,
                        borderWidth: 1,
                        borderColor: slot.isFocused
                          ? theme().colors.outlineVariant
                          : theme().colors.surfaceContainerHighest,
                        opacity: slot.isFocused ? 1 : 0.88,
                      }}
                    >
                      {renderSlotBody(item, slot.index, slot.isFocused)}
                    </View>
                  );
                })}
              </View>

              {showArrows() && count() > 1 ? (
                <>
                  <View class="absolute left-[10px] top-0 bottom-0 justify-center">
                    <IconButton
                      disabled={!canGoPrev()}
                      accessibilityLabel="上一张"
                      onPress={() => goBy(-1)}
                    >
                      <VenireGlyph name="back" size={18} color={() => theme().colors.onSurface} />
                    </IconButton>
                  </View>
                  <View class="absolute right-[10px] top-0 bottom-0 justify-center">
                    <IconButton
                      disabled={!canGoNext()}
                      accessibilityLabel="下一张"
                      onPress={() => goBy(1)}
                    >
                      <VenireGlyph name="chevronRight" size={18} color={() => theme().colors.onSurface} />
                    </IconButton>
                  </View>
                </>
              ) : null}

              {showCounter() ? (
                <View
                  class="absolute top-[10px] right-[12px] px-[10px] py-[4px] rounded-[999px]"
                  style={{ backgroundColor: theme().colors.surfaceContainerLowest, opacity: 0.86 }}
                  accessibilityLabel={`当前页码 ${resolveCarouselIndicatorText(currentIndex(), count())}`}
                >
                  <Text class="text-[11px] font-semibold" style={{ color: theme().colors.onSurface }}>
                    {resolveCarouselIndicatorText(currentIndex(), count())}
                  </Text>
                </View>
              ) : null}
            </View>
          )}

          {showDots() ? (
            <View class="flex-row items-center justify-center gap-[6px]">
              {props.items.map((item, idx) => {
                const isActive = () => idx === currentIndex();
                return (
                  <View
                    role="button"
                    accessibilityLabel={`切换到第 ${idx + 1} 张：${item.title ?? item.id}`}
                    onPress={() => commitIndex(idx)}
                  >
                    <View
                      style={{
                        width: isActive() ? 20 : 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: isActive()
                          ? theme().colors.primary
                          : theme().colors.outlineVariant,
                        ...resolveCarouselDotTransitionStyle(carouselMotionSpec()),
                      }}
                    />
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* Expressive capsule thumbnail strip matching Flutter `VenireDetailThumbnailStrip` / `CenteredMediaCarousel` */}
          {showThumbnails() && count() > 1 ? (
            <View class="w-full items-center">
              <View
                class="flex-row items-center overflow-hidden"
                style={{
                  maxWidth: "100%",
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 6,
                  columnGap: 8,
                  backgroundColor: theme().colors.surfaceContainer,
                  borderWidth: 1,
                  borderColor: theme().colors.outlineVariant,
                }}
              >
                <Scroll horizontal scrollbar={false} style={{ flexShrink: 1 }}>
                  <View class="flex-row items-center" style={{ columnGap: 6 }}>
                    {props.items.map((item, idx) => {
                      const isActive = () => idx === currentIndex();
                      const dim = () => (isActive() ? thumbnailSize() + 4 : thumbnailSize());
                      return (
                        <View
                          role="button"
                          accessibilityLabel={`缩略图 ${idx + 1}：${item.title ?? item.id}`}
                          onPress={() => commitIndex(idx)}
                          class="relative overflow-hidden items-center justify-center"
                          style={{
                            width: dim(),
                            height: dim(),
                            borderRadius: isActive() ? dim() / 2 : Math.round(dim() * 0.3),
                            borderWidth: isActive() ? 2 : 1,
                            borderColor: isActive()
                              ? theme().colors.primary
                              : theme().colors.outlineVariant,
                            backgroundColor: isActive()
                              ? theme().colors.primaryContainer
                              : theme().colors.surfaceContainerHigh,
                          }}
                        >
                          {item.thumbnailUrl || item.imageUrl ? (
                            <Image
                              src={item.thumbnailUrl ?? item.imageUrl ?? ""}
                              class="w-full h-full object-cover"
                            />
                          ) : (
                            <Text
                              class="text-[11px] font-semibold"
                              style={{
                                color: isActive()
                                  ? theme().colors.onPrimaryContainer
                                  : theme().colors.onSurfaceVariant,
                              }}
                            >
                              {`${idx + 1}`}
                            </Text>
                          )}
                          <View
                            class="absolute bottom-[2px] left-[2px] right-[2px] items-center"
                            style={{ pointerEvents: "none" }}
                          >
                            <View
                              style={{
                                paddingHorizontal: 4,
                                paddingVertical: 0.5,
                                borderRadius: 999,
                                backgroundColor: isActive()
                                  ? theme().colors.primary
                                  : theme().colors.surfaceContainerLowest,
                                opacity: isActive() ? 1 : 0.85,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 9,
                                  lineHeight: 11,
                                  fontWeight: isActive() ? "700" : "500",
                                  color: isActive()
                                    ? theme().colors.onPrimary
                                    : theme().colors.onSurface,
                                }}
                              >
                                {`${idx + 1}`}
                              </Text>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </Scroll>
                <View
                  class="items-center justify-center rounded-full"
                  style={{
                    width: Math.max(32, thumbnailSize() - 2),
                    height: Math.max(32, thumbnailSize() - 2),
                    backgroundColor: theme().colors.primaryContainer,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "600",
                      color: theme().colors.onPrimaryContainer,
                    }}
                  >
                    {`${currentIndex() + 1}/${count()}`}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
