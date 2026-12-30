// Rewritten NSH TSX media stage & thumbnail strip for `PtiloImageDetailPage`.
// Source: ptilo_detail_illust_modes.dart:574 + venire_detail_media_view.dart + venire_detail_thumbnail_strip.dart:239
import { effect, Image, Scroll, signal, Text, View, type ImageAsset, type ScrollRef } from "nsh";
import { Carousel, CarouselContent, CarouselItem } from "nsh/base";
import { detailAlphaBlend, detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";

export const detailPageLimit = 200;
const BASE_THUMB_SIZE = 40;
const THUMB_GAP = 6;
const ACTIVE_GROW = 4;

export interface DetailMediaProps {
  readonly count: number;
  readonly active: () => number;
  readonly scheme: () => VenireDetailScheme;
  readonly image: (index: number) => string | ImageAsset | undefined;
  readonly select: (index: number) => void;
  readonly open: () => void;
  readonly showGrid: () => void;
  readonly failed?: (index: number) => boolean;
  readonly retry?: (index: number) => void;
  readonly height: number;
  readonly reader?: boolean;
}

function pageLabel(i: number): string {
  return `第 ${i + 1} 页`;
}

export function VenireDetailThumbnailStrip(p: DetailMediaProps) {
  let scroll: ScrollRef | undefined;
  const count = Math.max(0, Math.min(detailPageLimit, p.count));
  const indices = Array.from({ length: count }, (_, i) => i);
  const dim = Math.max(BASE_THUMB_SIZE - 2, 32);
  const size = (i: number) => (p.active() === i ? BASE_THUMB_SIZE + ACTIVE_GROW : BASE_THUMB_SIZE);
  const left = () => Math.max(0, p.active() - 1) * (BASE_THUMB_SIZE + THUMB_GAP);

  effect(() => {
    const x = left();
    scroll?.scrollTo({ x, animated: true });
  });

  return count > 1 ? (
      <View
        testID="venire_side_detail_thumbnail_strip"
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
        <Scroll
          horizontal
          scrollbar={false}
          ref={(ref) => {
            scroll = ref;
          }}
          onLayout={() => scroll?.scrollTo({ x: left(), animated: false })}
          style={{
            flexShrink: 1,
            height: BASE_THUMB_SIZE + ACTIVE_GROW,
            width: indices.length * (BASE_THUMB_SIZE + THUMB_GAP) + ACTIVE_GROW - THUMB_GAP,
          }}
        >
          <View class="flex-row items-center" style={{ columnGap: THUMB_GAP }}>
            {indices.map((i) => {
              const isActive = () => p.active() === i;
              const isFailed = () => Boolean(p.failed?.(i));
              const hasImage = () => Boolean(p.image(i));
              return (
                <View
                  role="button"
                  testID={`venire_side_detail_thumb_${i}`}
                  accessibilityLabel={
                    `${pageLabel(i)}${isActive() ? "，当前页" : ""}${
                      isFailed() ? "，加载失败" : !hasImage() ? "，加载中" : ""
                    }`
                  }
                  accessibilityState={{ selected: isActive() }}
                  onPress={() => p.select(i)}
                  class="overflow-hidden items-center justify-center"
                  style={{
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
                      <Image src={url} class="w-full h-full object-cover" />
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
            })}
          </View>
        </Scroll>
        <View
          role="button"
          testID="venire_side_detail_strip_indicator"
          accessibilityLabel={`当前第 ${p.active() + 1} 页，共 ${count} 页，点击打开网格总览`}
          onPress={p.showGrid}
          class="rounded-full items-center justify-center overflow-hidden"
          style={{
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
  const width = signal(0);
  const tabs = () => !p.reader && width() >= 640;
  const count = Math.max(1, Math.min(detailPageLimit, p.count));
  const indices = Array.from({ length: count }, (_, i) => i);

  const select = (i: number) => {
    const next = Math.max(0, Math.min(count - 1, i));
    if (next !== p.active()) p.select(next);
  };

  const tile = (i: number) => {
    const isActive = () => i === p.active();
    const isFailed = () => Boolean(p.failed?.(i));
    const hasImage = () => Boolean(p.image(i));
    return (
      <View
        testID={`ptilo_detail_image_${i}`}
        role="button"
        accessibilityLabel={
          isFailed()
            ? `${pageLabel(i)}，加载失败${isActive() ? "，点击查看大图" : ""}`
            : !hasImage()
              ? `${pageLabel(i)}，图片加载中`
              : isActive()
                ? `${pageLabel(i)}，点击查看大图`
                : `${pageLabel(i)}，点击切换`
        }
        accessibilityState={{ selected: isActive() }}
        onPress={() => (isActive() ? p.open() : select(i))}
        class="flex-1 w-full overflow-hidden items-center justify-center"
        style={{
          borderRadius: p.reader ? 0 : 24,
          borderWidth: p.reader ? 0 : 1,
          borderColor: isFailed()
            ? detailHexAlpha(p.scheme().error, p.scheme().isDark ? 0.48 : 0.36)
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
            : count > 1
              ? detailHexAlpha(p.scheme().surfaceContainer, p.scheme().isDark ? 0.84 : 0.78)
              : detailHexAlpha(
                  p.scheme().surfaceContainerHigh,
                  p.scheme().isDark ? 0.64 : 0.56,
                ),
        }}
      >
        {(() => {
          const url = p.image(i);
          return url ? (
            <Image
              src={url}
              class={
                count > 1 && !p.reader
                  ? "w-full h-full object-cover"
                  : "w-full h-full object-contain"
              }
            />
          ) : null;
        })()}
        {isFailed() && p.retry ? (
          <View
            class="absolute px-3 py-2 rounded-full"
            role="button"
            accessibilityLabel={`重试加载${pageLabel(i)}`}
            accessibilityState={{ disabled: false }}
            testID={`detail_retry_${i}`}
            onPress={() => p.retry?.(i)}
            style={{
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
              {`${pageLabel(i)}加载失败，点击重试`}
            </Text>
          </View>
        ) : !hasImage() ? (
          <View
            class="px-3 py-2 rounded-full items-center justify-center"
            style={{
              backgroundColor: isFailed()
                ? detailAlphaBlend(
                    p.scheme().error,
                    p.scheme().isDark ? 0.24 : 0.14,
                    p.scheme().surfaceContainerHigh,
                  )
                : detailHexAlpha(
                    p.scheme().surfaceContainerHigh,
                    p.scheme().isDark ? 0.88 : 0.92,
                  ),
              borderWidth: 1,
              borderColor: isFailed()
                ? detailHexAlpha(p.scheme().error, p.scheme().isDark ? 0.4 : 0.28)
                : detailHexAlpha(
                    p.scheme().outlineVariant,
                    p.scheme().isDark ? 0.28 : 0.2,
                  ),
            }}
          >
            <Text
              style={{
                fontSize: 12,
                color: isFailed()
                  ? p.scheme().isDark
                    ? p.scheme().error
                    : p.scheme().onSurface
                  : p.scheme().onSurfaceVariant,
              }}
            >
              {isFailed() ? `${pageLabel(i)}加载失败` : `${pageLabel(i)} · 图片加载中…`}
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View class="w-full" onLayout={(e) => width.set(e.bounds.size.width)}>
      <View class="relative w-full" style={{ height: p.height }}>
        {count > 1 ? (
          <>
          <Carousel
            testID="ptilo_detail_media_pager"
            class="flex-1"
            index={p.active()}
            accessibilityLabel={`作品图片，共 ${count} 页，当前第 ${p.active() + 1} 页`}
            onChange={(event) => select(event.index)}
          >
            <CarouselContent
              class="flex-1"
              style={{ paddingHorizontal: p.reader ? 0 : width() * 0.1 }}
            >
              {indices.map((i) => (
                <CarouselItem
                  class="w-full h-full"
                  style={{ paddingHorizontal: p.reader ? 0 : 5 }}
                >
                  {tile(i)}
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
          {tabs() ? (
            <View
              class="absolute top-[8px] left-[12px] right-[12px] rounded-full overflow-hidden"
              style={{
                backgroundColor: detailHexAlpha(
                  p.scheme().surfaceContainerHigh,
                  p.scheme().isDark ? 0.88 : 0.9,
                ),
                borderWidth: 1,
                borderColor: detailHexAlpha(
                  p.scheme().outlineVariant,
                  p.scheme().isDark ? 0.28 : 0.2,
                ),
              }}
            >
              <Scroll horizontal scrollbar={false} testID="venire_side_detail_tabs">
                <View class="flex-row">
                  {indices.map((i) => {
                    const isActive = () => p.active() === i;
                    return (
                      <View
                        class="h-[34px] px-[12px] justify-center"
                        role="button"
                        onPress={() => select(i)}
                        testID={`detail_tab_${i}`}
                        accessibilityLabel={
                          isActive() ? `${pageLabel(i)}，当前页` : `切换到${pageLabel(i)}`
                        }
                        accessibilityState={{ selected: isActive() }}
                        style={{
                          borderBottomWidth: 2,
                          borderBottomColor: isActive() ? p.scheme().primary : "transparent",
                        }}
                      >
                        <Text
                          style={{
                            fontWeight: isActive() ? "bold" : "normal",
                            color: isActive()
                              ? p.scheme().primary
                              : p.scheme().onSurfaceVariant,
                          }}
                        >
                          {pageLabel(i)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </Scroll>
            </View>
          ) : null}
          </>
        ) : tile(0)}
      </View>
      {!tabs() && count > 1 ? (
        <View class="items-center mt-[8px]">
          <VenireDetailThumbnailStrip {...p} count={count} select={select} />
        </View>
      ) : null}
    </View>
  );
}
