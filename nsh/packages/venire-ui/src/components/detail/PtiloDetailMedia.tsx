import { SystemMaterial } from "../chrome/system_material";
// Rewritten NSH TSX media stage & thumbnail strip for `PtiloImageDetailPage`.
// Source: ptilo_detail_illust_modes.dart:574 + venire_detail_media_view.dart + venire_detail_thumbnail_strip.dart:239
import { Button } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { computed, effect, Image, List, Scroll, signal, Text, View, type ImageAsset, type ListRef, type ScrollRef } from "nsh";
import { createHorizontalListMouseDrag, fitDetailMediaFrame, imageRatio, type VenireCarouselSwipeConfig } from "../carousel/venire_carousel_layout";
import { VenireExpressiveCarousel } from "../carousel/VenireExpressiveCarousel";
import { VENIRE_SHAPE_TOKENS } from "../expressive/VenireSuperellipse";
import {
  PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME,
  type PtiloImageLoadFrameConfig,
} from "./detail_customizer_contract";
import { detailAlphaBlend, detailHexAlpha, detailPageLimit, type VenireDetailScheme } from "./detail_tokens";
import type { VenireMediaDescriptor } from "./media_playback_session";
import { PtiloImageLoadProgressBadge } from "./PtiloDetailImageLoadProgressCard";
import type { UgoiraResolvedGif } from "./ptilo_detail_ugoira_player_parts";
import { VenireUnifiedMediaSurface } from "./VenireUnifiedMediaSurface";

export { detailPageLimit };
const BASE_THUMB_SIZE = 40;
const THUMB_GAP = 6;
const ACTIVE_GROW = 4;

export interface DetailMediaProps {
  readonly onImageWheel?: (e: import("nsh").WheelEvent) => void;
  readonly onImageTools?: () => void;
  readonly count: number;
  readonly active: () => number;
  readonly scheme: () => VenireDetailScheme;
  readonly image: (index: number) => string | ImageAsset | undefined;
  readonly mediaAt?: (index: number) => VenireMediaDescriptor | undefined;
  readonly resolveUgoira?: (illustId: number) => Promise<UgoiraResolvedGif | null>;
  readonly select: (index: number) => void;
  readonly preloadThumbnails?: (indices: readonly number[]) => void;
  readonly open: () => void;
  readonly showGrid: () => void;
  readonly failed?: (index: number) => boolean;
  readonly retry?: (index: number) => void;
  /** Maximum available height, including when the inspector is docked. */
  readonly height: number;
  readonly resolution?: string;
  readonly reader?: boolean;
  readonly zoom?: () => number;
  readonly rotation?: () => number;
  readonly imageLoadFrame?: () => PtiloImageLoadFrameConfig;
  readonly carouselSwipeConfig?: () => VenireCarouselSwipeConfig;
  readonly onDoubleTap?: () => void;
}

export function VenireDetailThumbnailStrip(p: DetailMediaProps) {
  let scroll: ListRef | undefined;
  const stripMouseDrag = createHorizontalListMouseDrag(() => scroll);
  const count = Math.max(0, Math.min(detailPageLimit, p.count));
  const indices = Array.from({ length: count }, (_, i) => i);
  const dim = Math.max(BASE_THUMB_SIZE - 2, 32);
  const size = (i: number) => (p.active() === i ? BASE_THUMB_SIZE + ACTIVE_GROW : BASE_THUMB_SIZE);
  const left = () => Math.max(0, p.active() - 1) * (BASE_THUMB_SIZE + THUMB_GAP);

  effect(() => {
    const x = left();
    scroll?.scrollTo({ x, animated: true });
  });

  const thumbnail = (i: number) => {
    const isActive = () => p.active() === i;
    const isFailed = () => Boolean(p.failed?.(i));
    const hasImage = () => Boolean(p.image(i));
    return (
      <View
        testID={`venire_side_detail_thumb_${i}`}
        accessibilityLabel={tr("detail.switch_to_page_a11y", {page: i + 1})}
        accessibilityState={{ selected: isActive() }}
        onPress={() => p.select(i)}
        class="overflow-hidden items-center justify-center"
        style={{ cursor: "pointer",
          width: size(i),
          height: size(i),
          borderRadius: isActive() ? size(i) / 2 : size(i) * 0.3,
          backgroundColor: isActive()
            ? p.scheme().primaryContainer
            : isFailed()
              ? detailAlphaBlend(
                  p.scheme().error,
                  p.scheme().isDark ? 0.24 : 0.14,
                  p.scheme().surfaceContainerHigh,
                )
              : p.scheme().surfaceContainerHigh,
          borderColor: isActive()
            ? p.scheme().primary
            : isFailed()
              ? p.scheme().error
              : p.scheme().outlineVariant,
          borderWidth: isActive() ? 2 : 1,
        }}
      >
        {(() => {
          const url = p.image(i);
          return url ? (
            <View class="relative w-full h-full">
              <Image src={url} class="w-full h-full object-cover" />
              <View
                class="absolute left-[2px] right-[2px] bottom-[2px] items-center"
                style={{ pointerEvents: "none" }}
              >
                <View
                  style={{
                    paddingHorizontal: 4,
                    paddingVertical: 0.5,
                    borderRadius: 999,
                    backgroundColor: isActive()
                      ? p.scheme().primary
                      : detailHexAlpha(p.scheme().surfaceContainerLowest, 0.85),
                  }}
                >
                  <Text
                    style={{
                      fontSize: 9,
                      lineHeight: 11,
                      fontWeight: isActive() ? "bold" : "normal",
                      color: isActive()
                        ? p.scheme().onPrimary
                        : p.scheme().onSurface,
                    }}
                  >
                    {i + 1}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <Text
              style={{
                fontSize: 11,
                lineHeight: 16,
                fontWeight: isActive() ? "bold" : "normal",
                color: isActive()
                  ? p.scheme().onPrimaryContainer
                  : isFailed()
                    ? p.scheme().isDark
                      ? p.scheme().error
                      : p.scheme().onSurface
                    : p.scheme().onSurfaceVariant,
              }}
            >
              {i + 1}
            </Text>
          );
        })()}
      </View>
    );
  };

  return count > 1 ? (
      <View
        testID="venire_side_detail_thumbnail_strip"
        onTouchStart={e => e.stopPropagation()}
        class="flex-row items-center rounded-full overflow-hidden"
        style={{
          paddingHorizontal: 8,
          paddingVertical: 6,
          columnGap: 8,
          maxWidth: "100%",
          backgroundColor: p.scheme().surfaceContainer,
          borderWidth: 1,
          borderColor: detailHexAlpha(
            p.scheme().outlineVariant,
            p.scheme().isDark ? 0.3 : 0.22,
          ),
        }}
      >
        <List<number>
          each={indices}
          estimatedItemSize={BASE_THUMB_SIZE}
          onViewableItemsChange={p.preloadThumbnails
            ? ({viewableItems}) => p.preloadThumbnails?.(viewableItems.map(row => row.index))
            : undefined}
          contentStyle={{ gap: THUMB_GAP }}
          horizontal
          scrollbar={false}
          ref={(ref) => {
            scroll = ref;
          }}
          {...stripMouseDrag}
          onLayout={() => scroll?.scrollTo({ x: left(), animated: false })}
          style={{
            flexShrink: 1,
            height: BASE_THUMB_SIZE + ACTIVE_GROW,
            width: indices.length * (BASE_THUMB_SIZE + THUMB_GAP) + ACTIVE_GROW - THUMB_GAP,
          }}
        >
          {row => <View class="h-full justify-center">{thumbnail(row())}</View>}
        </List>
        <View
          testID="venire_side_detail_strip_indicator"
          accessibilityLabel={tr("detail.pages_open_grid_a11y", {total: count})}
          onPress={p.showGrid}
          class="rounded-full items-center justify-center overflow-hidden"
          style={{ cursor: "pointer",
            width: dim,
            height: dim,
            backgroundColor: p.scheme().primaryContainer,
            borderWidth: 1,
            borderColor: detailHexAlpha(
              p.scheme().primary,
              p.scheme().isDark ? 0.32 : 0.25,
            ),
          }}
        >
          <Text
            style={{
              fontSize: Math.floor(BASE_THUMB_SIZE * 0.28),
              lineHeight: 16,
              color: p.scheme().onPrimaryContainer,
            }}
          >
            {`${p.active() + 1}/${count}`}
          </Text>
        </View>
      </View>
  ) : null;
}

export function PtiloDetailMedia(p: DetailMediaProps) {
  const material = SystemMaterial();
  const width = signal(0);
  const count = Math.max(1, Math.min(detailPageLimit, p.count));
  const indices = Array.from({ length: count }, (_, i) => i);
  // A summary describes the first image only. Prefer each page's actual pixels
  // once decoded, and invalidate that measurement when its source changes.
  const decoded = indices.map(() => signal<{ src: string; ratio: number } | null>(null));
  const source = (src?: string | ImageAsset) => typeof src === "string" ? src : src?.url;
  const aspect = computed(() => {
    const i = p.active();
    const media = p.mediaAt?.(i);
    if (media && media.kind !== "image") return 0;
    const src = p.image(i);
    const known = decoded[i]?.();
    if (known && known.src === source(src)) return known.ratio;
    const natural = typeof src === "object" ? imageRatio(src.size) : 0;
    const [w, h] = (p.resolution ?? "").split(/[×x]/).map(Number);
    return natural || imageRatio(media) || (i === 0 ? imageRatio({ width: w, height: h }) : 0);
  });
  const frame = computed(() => fitDetailMediaFrame(
    width(), p.height, count, p.reader ? 0 : aspect(), p.rotation?.() ?? 0,
  ));
  const fit = (i: number) => p.reader || i === p.active() ? "contain" : "cover";
  // Multi-page images have a single rounded clip at the visible carousel
  // window. A second clip at the expanded canvas would override it on GPUI.
  const singleRadius = () => !p.reader && count === 1 ? VENIRE_SHAPE_TOKENS.extraLargeIncreased : 0;

  const select = (i: number) => {
    const next = Math.max(0, Math.min(count - 1, i));
    if (next !== p.active()) p.select(next);
  };

  const singleZoomRef = { current: undefined as ScrollRef | undefined };
  effect(() => {
    if (count !== 1) return;
    const targetScale = Math.max(1, Math.min(4, p.zoom?.() ?? 1));
    singleZoomRef.current?.zoomTo({ scale: targetScale, animated: true });
  });

  const tile = (i: number) => {
    const isActive = () => i === p.active();
    const isFailed = () => Boolean(p.failed?.(i));
    const hasImage = () => Boolean(p.image(i));
    const media = p.mediaAt?.(i);
    if (media?.needsProbe) {
      return <View class="relative flex-1 w-full items-center justify-center" onPress={() => isActive() ? p.open() : select(i)}>
        {media.posterUrl ? <Image src={media.posterUrl} class="absolute inset-0" style={{objectFit: fit(i)}}/> : null}
        {isActive() && isFailed() ? <Button variant="tonal" label={tr("common.retry")} onPress={()=>p.retry?.(i)}/> : null}
      </View>;
    }
    if (media && (media.kind === "video" || media.kind === "ugoira")) {
      const posterFromImage = p.image(i);
      const enrichedMedia: VenireMediaDescriptor =
        !media.posterUrl && typeof posterFromImage === "string"
          ? { ...media, posterUrl: posterFromImage }
          : media;
      return (
        <View
          testID={`ptilo_detail_media_${media.kind}_${i}`}
          class="flex-1 w-full h-full overflow-hidden"
          style={{ borderRadius: singleRadius(), borderCurve: "continuous" }}
        >
          {isActive() ? <VenireUnifiedMediaSurface
            media={enrichedMedia}
            surfaceRole="detail"
            scheme={p.scheme()}
            resolveUgoira={p.resolveUgoira}
            onOpenReader={p.open}
            fillContainer={true}
            compact={p.height < 300}
          /> : media.posterUrl ? <Image src={media.posterUrl} class="w-full h-full" style={{objectFit: fit(i)}}/> : null}
        </View>
      );
    }
    const useNativeScrollZoom = count === 1 && !p.reader;
    return (
      <View
        testID={`ptilo_detail_image_${i}`}
        onWheel={p.onImageWheel}
        onLongPress={isActive() ? p.onImageTools : undefined}
        onContextMenu={isActive() ? p.onImageTools : undefined}
        focusable={isActive()}
        onKeyDown={e => {
          if (isActive() && (e.key === "ContextMenu" || (e.key === "F10" && e.modifiers.shift))) {
            p.onImageTools?.();
          }
        }}
        accessibilityLabel={tr("detail.page_of_total_a11y", {page: i + 1, total: count})}
        accessibilityState={{ selected: isActive() }}
        onPress={(event) => {
          if (!isActive()) select(i);
          else if (isFailed() && p.retry) p.retry(i);
          else if (event.clickCount === 2 && p.onDoubleTap) {
            p.onDoubleTap();
            if (useNativeScrollZoom) {
              const nextScale = Math.max(1, Math.min(4, p.zoom?.() ?? 1));
              singleZoomRef.current?.zoomTo({ scale: nextScale, animated: true });
            }
          }
          else p.open();
        }}
        class="flex-1 w-full overflow-hidden items-center justify-center"
        style={{ cursor: "pointer",
          opacity: p.reader || isActive() ? 1 : 0.88,
          borderRadius: singleRadius(), borderCurve: "continuous",
          borderWidth: p.reader || hasImage() ? 0 : (!isFailed() && (p.imageLoadFrame?.().enabled ?? true) ? 2 : 1),
          borderColor: isFailed()
            ? detailHexAlpha(p.scheme().error, p.scheme().isDark ? 0.48 : 0.36)
            : !hasImage() && (p.imageLoadFrame?.().enabled ?? true)
              ? p.scheme().primary
              : detailHexAlpha(
                  p.scheme().outlineVariant,
                  isActive() && count > 1
                    ? p.scheme().isDark
                      ? 0.34
                      : 0.26
                    : p.scheme().isDark
                      ? 0.2
                      : 0.14,
                ),
          backgroundColor: p.reader
            ? p.scheme().surfaceContainerLowest
            : material.active("canvas") ? "transparent" : count > 1
              ? detailHexAlpha(p.scheme().surfaceContainer, p.scheme().isDark ? 0.84 : 0.78)
              : detailHexAlpha(
                  p.scheme().surfaceContainerHigh,
                  p.scheme().isDark ? 0.64 : 0.56,
                ),
        }}
      >
        {(() => {
          const url = p.image(i);
          if (!url) return null;
          const img = (
            <Image
              src={url}
              onLoad={({ size }) => {
                const ratio = imageRatio(size);
                const src = source(url);
                if (!ratio || !src || src !== source(p.image(i))) return;
                const last = decoded[i]();
                if (last?.src !== src || last.ratio !== ratio) decoded[i].set({ src, ratio });
              }}
              style={{
                width: isActive() && frame().rotated ? frame().height : "100%",
                height: isActive() && frame().rotated ? frame().imageWidth : "100%",
                flexShrink: 0,
                objectFit: fit(i),
                transform: [
                  { rotate: isActive() ? p.rotation?.() ?? 0 : 0 },
                  ...(useNativeScrollZoom ? [] : [{ scale: isActive() ? p.zoom?.() ?? 1 : 1 }]),
                ],
              }}
            />
          );
          return useNativeScrollZoom ? (
            <Scroll
              testID="ptilo_detail_native_zoom_scroll"
              class="w-full h-full"
              contentStyle={{ width: "100%", height: "100%", alignItems: "center", justifyContent: "center" }}
              minimumZoomScale={1}
              maximumZoomScale={4}
              scrollbar={false}
              ref={(ref) => {
                singleZoomRef.current = ref;
              }}
            >
              {img}
            </Scroll>
          ) : img;
        })()}
        {isFailed() && p.retry ? (
          <View
            class="absolute px-3 py-2 rounded-full"
            accessibilityLabel={tr("detail.retry_page_a11y", {page: i+1, total: count})}
            accessibilityState={{ disabled: false }}
            testID={`detail_retry_${i}`}
            onPress={() => p.retry?.(i)}
            style={{ cursor: "pointer",
              backgroundColor: detailAlphaBlend(
                p.scheme().error,
                p.scheme().isDark ? 0.24 : 0.14,
                p.scheme().surfaceContainerHigh,
              ),
              borderWidth: 1,
              borderColor: detailHexAlpha(p.scheme().error, p.scheme().isDark ? 0.42 : 0.3),
            }}
          >
            <Text
              style={{
                fontSize: 12,
                color: p.scheme().isDark ? p.scheme().error : p.scheme().onSurface,
              }}
            >
              {tr("detail.retry_page", {page: i+1})}
            </Text>
          </View>
        ) : !hasImage() ? (
          isFailed() ? (
            <View
              class="px-3 py-2 rounded-full items-center justify-center"
              style={{
                backgroundColor: detailAlphaBlend(
                  p.scheme().error,
                  p.scheme().isDark ? 0.24 : 0.14,
                  p.scheme().surfaceContainerHigh,
                ),
                borderWidth: 1,
                borderColor: detailHexAlpha(p.scheme().error, p.scheme().isDark ? 0.4 : 0.28),
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: p.scheme().isDark ? p.scheme().error : p.scheme().onSurface,
                }}
              >
                {tr("detail.page_load_failed", {page: i+1, total: count})}
              </Text>
            </View>
          ) : (
            <View class="items-center justify-center gap-[6px]">
              <PtiloImageLoadProgressBadge
                indicatorStyle={(p.imageLoadFrame?.() ?? PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME).indicatorStyle}
                progress={0.68}
                showPercentage={(p.imageLoadFrame?.() ?? PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME).showPercentage}
                scheme={p.scheme}
              />
              <Text style={{ fontSize: 11, color: p.scheme().onSurfaceVariant }}>
                {tr("detail.loading_image")}
              </Text>
            </View>
          )
        ) : null}
      </View>
    );
  };

  return (
    <View class="w-full" onLayout={(e) => width.set(e.bounds.size.width)}>
      <View testID="detail-media-frame" class="relative"
        style={{ alignSelf: "center", width: width() ? frame().width : "100%", height: frame().height }}>
        {count > 1 ? (
          <>
          <VenireExpressiveCarousel
            testID="ptilo_detail_media_pager"
            count={count}
            active={p.active}
            select={select}
            layout={p.reader ? "fullScreen" : "centerAlignedHero"}
            axis="horizontal"
            embedded
            swipeConfig={p.carouselSwipeConfig?.()}
            itemExtent={p.reader ? undefined : frame().imageWidth}
            gap={p.reader ? 0 : frame().gap}
            label={i => tr("detail.page_of_total_a11y", {page: i + 1, total: count})}
            radius={p.reader ? 0 : VENIRE_SHAPE_TOKENS.extraLargeIncreased}
            renderPage={tile}
          />
          </>
        ) : tile(0)}
      </View>
      {count > 1 ? (
        <View class="items-center mt-[8px]">
          <VenireDetailThumbnailStrip {...p} count={count} select={select} />
        </View>
      ) : null}
    </View>
  );
}
