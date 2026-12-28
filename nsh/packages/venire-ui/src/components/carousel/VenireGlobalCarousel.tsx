// Global reusable carousel component for Venire/Ptilo (NSH-53).
// Decoupled from detail views so detail pages, discovery banners, and multi-image cards can share one primitive.
// Reference Dart patterns (read-only):
// - vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_modes.dart
// - vendor/ptilo/flutter/lib/features/discover/ptilo_discover_shelf_list.dart

import { Each, If, Image, Pressable, ScrollView, Text, View, computed, effect, signal } from "nsh";
import { Button, Card, Chip, IconButton, LinearProgressIndicator } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  configureVenireLayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";

export type VenireCarouselIndicatorMode = "dots" | "counter" | "both" | "none";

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
  readonly durationMs: number;
  readonly enableSpatialTransform: boolean;
  readonly enableSharedFlight: boolean;
  readonly isInstant: boolean;
}

export function resolveCarouselTransitionSpec(
  tier: VenireMotionTier,
  systemReducedMotion = false,
): VenireCarouselTransitionSpec {
  const spec = resolveVenireMotionSpec("mediaStage", tier, systemReducedMotion);
  return {
    role: "mediaStage",
    m3Token: resolveM3MotionToken("mediaStage"),
    durationMs: spec.durationMs,
    enableSpatialTransform: spec.enableSpatialTransform,
    enableSharedFlight: spec.enableSharedFlight,
    isInstant: spec.isInstant,
  };
}

export function VenireGlobalCarousel(props: VenireGlobalCarouselProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const [internalIndex, setInternalIndex] = signal(
    clampCarouselIndex(props.initialIndex ?? 0, props.items.length),
  );
  const [dragStartX, setDragStartX] = signal<number | null>(null);

  const count = computed(() => props.items.length);
  const loop = computed(() => Boolean(props.loop));
  const indicatorMode = computed<VenireCarouselIndicatorMode>(() => props.indicatorMode ?? "both");
  const showArrows = computed(() => props.showArrows ?? true);
  const showThumbnails = computed(() => props.showThumbnails ?? false);
  const thumbnailSize = computed(() => Math.max(36, Math.min(96, props.thumbnailSize ?? 52)));
  const preloadRadius = computed(() => props.preloadRadius ?? 1);
  const slideHeight = computed(() => Math.max(120, props.aspectHeight ?? 240));
  const swipeThreshold = computed(() => Math.max(16, props.swipeThresholdPx ?? 48));

  const currentIndex = computed(() => {
    const raw = props.activeIndex !== undefined ? props.activeIndex : internalIndex();
    return clampCarouselIndex(raw, count());
  });

  const activeItem = computed<VenireCarouselItem | undefined>(() => {
    const len = count();
    if (len <= 0) return undefined;
    return props.items[currentIndex()];
  });

  const canGoPrev = computed(() => count() > 1 && (loop() || currentIndex() > 0));
  const canGoNext = computed(() => count() > 1 && (loop() || currentIndex() < count() - 1));

  const commitIndex = (nextRaw: number) => {
    const len = count();
    if (len <= 0) return;
    const next = clampCarouselIndex(nextRaw, len);
    configureVenireLayoutSpring("mediaStage", motion().tier, motion().systemReducedMotion);
    if (props.activeIndex === undefined) {
      setInternalIndex(next);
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

  const handleDragStart = (clientX: number) => {
    setDragStartX(clientX);
  };

  const handleDragEnd = (clientX: number) => {
    const start = dragStartX();
    setDragStartX(null);
    if (start === null) return;
    const delta = clientX - start;
    if (Math.abs(delta) >= swipeThreshold()) {
      goBy(delta < 0 ? 1 : -1);
    }
  };

  const showDots = computed(() => {
    const mode = indicatorMode();
    return count() > 1 && (mode === "dots" || mode === "both");
  });

  const showCounter = computed(() => {
    const mode = indicatorMode();
    return count() > 0 && (mode === "counter" || mode === "both");
  });

  return (
    <View
      class="gap-[10px]"
      accessibilityLabel={props.accessibilityLabel ?? "全局轮播图"}
      onKeyDown={handleKeyDown}
    >
      <If when={() => Boolean(props.loading)}>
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
      </If>

      <If when={() => !props.loading && Boolean(props.error)}>
        <Card variant="filled" radius={18} containerColor="errorContainer">
          <View
            class="items-center justify-center p-[24px] gap-[10px]"
            style={{ minHeight: slideHeight() }}
            accessibilityLabel={props.error ?? "轮播图加载失败"}
          >
            <Text
              class="text-[13px] font-medium"
              numberOfLines={3}
              style={{ color: theme().colors.onErrorContainer }}
            >
              {props.error ?? "加载失败"}
            </Text>
            <If when={() => Boolean(props.onRetry)}>
              <Button
                variant="tonal"
                label={props.errorRetryLabel ?? "重试"}
                onPress={() => props.onRetry?.()}
              />
            </If>
          </View>
        </Card>
      </If>

      <If when={() => !props.loading && !props.error && count() === 0}>
        <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
          <View
            class="items-center justify-center p-[24px] gap-[10px]"
            style={{ minHeight: slideHeight() }}
            accessibilityLabel={props.emptyLabel ?? "暂无可展示的内容"}
          >
            <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {props.emptyLabel ?? "暂无图片或推荐内容"}
            </Text>
            <If when={() => Boolean(props.onEmptyAction)}>
              <Button
                variant="outlined"
                label={props.emptyActionLabel ?? "刷新"}
                onPress={() => props.onEmptyAction?.()}
              />
            </If>
          </View>
        </Card>
      </If>

      <If when={() => !props.loading && !props.error && count() > 0}>
        <View class="gap-[10px]">
          <Card variant="outlined" radius={20} containerColor="surfaceContainerLow">
            <View
              class="relative overflow-hidden"
              style={{
                minHeight: slideHeight(),
                backgroundColor: theme().colors.surfaceContainerHigh,
              }}
              onPointerDown={(e: { clientX?: number }) => {
                if (typeof e.clientX === "number") handleDragStart(e.clientX);
              }}
              onPointerUp={(e: { clientX?: number }) => {
                if (typeof e.clientX === "number") handleDragEnd(e.clientX);
              }}
            >
              <If when={() => Boolean(activeItem())}>
                {() => {
                  const item = activeItem() as VenireCarouselItem;
                  const idx = currentIndex();
                  if (props.renderSlide) {
                    return props.renderSlide(item, idx, true);
                  }
                  return (
                    <Pressable
                      accessibilityLabel={
                        item.accessibilityLabel ??
                        item.title ??
                        `第 ${idx + 1} 张，共 ${count()} 张`
                      }
                      onPress={() => props.onItemPress?.(idx, item)}
                    >
                      <View class="relative w-full" style={{ height: slideHeight() }}>
                        <If when={() => Boolean(item.imageUrl)}>
                          <Image src={item.imageUrl ?? ""} class="w-full h-full" />
                        </If>
                        <If when={() => !item.imageUrl}>
                          <View
                            class="w-full h-full items-center justify-center p-[20px]"
                            style={{ backgroundColor: theme().colors.secondaryContainer }}
                          >
                            <Text
                              class="text-[15px] font-semibold"
                              numberOfLines={2}
                              style={{ color: theme().colors.onSecondaryContainer }}
                            >
                              {item.title ?? `第 ${idx + 1} 页`}
                            </Text>
                          </View>
                        </If>

                        <If when={() => Boolean(item.title || item.subtitle || item.badge)}>
                          <View
                            class="absolute bottom-0 left-0 right-0 p-[14px] gap-[4px]"
                            style={{ backgroundColor: theme().colors.scrim, opacity: 0.82 }}
                          >
                            <View class="flex-row items-center gap-[8px]">
                              <If when={() => Boolean(item.badge)}>
                                <Chip label={item.badge ?? ""} selected={false} />
                              </If>
                              <If when={() => Boolean(item.title)}>
                                <Text
                                  class="text-[14px] font-semibold flex-1"
                                  numberOfLines={1}
                                  style={{ color: theme().colors.surface }}
                                >
                                  {item.title}
                                </Text>
                              </If>
                            </View>
                            <If when={() => Boolean(item.subtitle)}>
                              <Text
                                class="text-[12px]"
                                numberOfLines={2}
                                style={{ color: theme().colors.surfaceVariant }}
                              >
                                {item.subtitle}
                              </Text>
                            </If>
                          </View>
                        </If>
                      </View>
                    </Pressable>
                  );
                }}
              </If>

              <If when={() => showArrows() && count() > 1}>
                <View class="absolute left-[8px] top-0 bottom-0 justify-center">
                  <IconButton
                    icon="chevron_left"
                    disabled={!canGoPrev()}
                    accessibilityLabel="上一张"
                    onPress={() => goBy(-1)}
                  />
                </View>
                <View class="absolute right-[8px] top-0 bottom-0 justify-center">
                  <IconButton
                    icon="chevron_right"
                    disabled={!canGoNext()}
                    accessibilityLabel="下一张"
                    onPress={() => goBy(1)}
                  />
                </View>
              </If>

              <If when={() => showCounter()}>
                <View
                  class="absolute top-[10px] right-[10px] px-[10px] py-[4px] rounded-[999px]"
                  style={{ backgroundColor: theme().colors.scrim, opacity: 0.78 }}
                  accessibilityLabel={`当前页码 ${resolveCarouselIndicatorText(currentIndex(), count())}`}
                >
                  <Text class="text-[11px] font-medium" style={{ color: theme().colors.surface }}>
                    {resolveCarouselIndicatorText(currentIndex(), count())}
                  </Text>
                </View>
              </If>
            </View>
          </Card>

          <If when={() => showDots()}>
            <View class="flex-row items-center justify-center gap-[6px]">
              <Each items={() => props.items} key={(item) => item.id}>
                {(item, idx) => {
                  const isActive = computed(() => idx() === currentIndex());
                  return (
                    <Pressable
                      accessibilityLabel={`切换到第 ${idx() + 1} 张：${item().title ?? item().id}`}
                      onPress={() => commitIndex(idx())}
                    >
                      <View
                        style={{
                          width: isActive() ? 20 : 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: isActive()
                            ? theme().colors.primary
                            : theme().colors.outlineVariant,
                        }}
                      />
                    </Pressable>
                  );
                }}
              </Each>
            </View>
          </If>

          <If when={() => showThumbnails() && count() > 1}>
            <ScrollView horizontal class="w-full">
              <View class="flex-row items-center gap-[8px] py-[2px]">
                <Each items={() => props.items} key={(item) => `thumb-${item.id}`}>
                  {(item, idx) => {
                    const isActive = computed(() => idx() === currentIndex());
                    return (
                      <Pressable
                        accessibilityLabel={`缩略图 ${idx() + 1}：${item().title ?? item().id}`}
                        onPress={() => commitIndex(idx())}
                      >
                        <View
                          class="overflow-hidden rounded-[10px]"
                          style={{
                            width: thumbnailSize(),
                            height: thumbnailSize(),
                            borderWidth: isActive() ? 2 : 1,
                            borderColor: isActive()
                              ? theme().colors.primary
                              : theme().colors.outlineVariant,
                            backgroundColor: theme().colors.surfaceContainerHigh,
                            opacity: isActive() ? 1 : 0.72,
                          }}
                        >
                          <If when={() => Boolean(item().thumbnailUrl || item().imageUrl)}>
                            <Image
                              src={item().thumbnailUrl ?? item().imageUrl ?? ""}
                              class="w-full h-full"
                            />
                          </If>
                          <If when={() => !(item().thumbnailUrl || item().imageUrl)}>
                            <View class="w-full h-full items-center justify-center">
                              <Text
                                class="text-[11px] font-medium"
                                style={{ color: theme().colors.onSurfaceVariant }}
                              >
                                {`${idx() + 1}`}
                              </Text>
                            </View>
                          </If>
                        </View>
                      </Pressable>
                    );
                  }}
                </Each>
              </View>
            </ScrollView>
          </If>
        </View>
      </If>
    </View>
  );
}
