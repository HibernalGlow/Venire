/**
 * Main feed stream renderer for `PtiloFollowingPage`:
 * loading / error / empty / artist-grouped / time-bucketed masonry & stream views.
 *
 * All conditional branches stay inside JSX ternary expressions so NSH 0.11's fine-grained
 * signal reactivity updates live whenever loading/error/filter/layout signals change.
 */

import { type ImageAsset, Scroll, Text, View } from "nsh";
import { Badge, Button, Divider, LoadingIndicator } from "nsh-m3";
import {
  PTILO_MASONRY_MIN_CARD_HEIGHT,
  PtiloMasonryGrid,
  computePtiloAspectRatio,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import {
  ArtistAvatarCircle,
  FollowingArtworkCard,
  FollowingStreamBentoCard,
} from "./ptilo_following_page_cards";
import { RecommendArtworkCard } from "./ptilo_recommend_page_cards";
import { mapThemeColorsToPalette } from "./ptilo_recommend_page_shared";
import {
  artistKeyOf,
  type FollowingPalette,
  type PtiloFollowingLayoutMode,
} from "./ptilo_following_page_shared";

export function FollowingFeedStream(props: {
  readonly pal: () => FollowingPalette;
  readonly isDark: () => boolean;
  readonly isCompact: () => boolean;
  readonly width: () => number;
  readonly hPad: () => number;
  readonly gap: () => number;
  readonly gridSpacing: () => number;
  readonly cornerRadius: () => number;
  readonly cardMinWidth: () => number;
  readonly densityOffset: () => number;
  readonly aspectMode: () => PtiloCardAspectMode;
  readonly infoStyle: () => PtiloCardInfoStyle;
  readonly showTags: () => boolean;
  readonly showAiBadge: () => boolean;
  readonly enableMultiCarousel: () => boolean;
  readonly isLoading: () => boolean;
  readonly errorMessage: () => string | null;
  readonly filteredItems: () => readonly LivePtiloArtwork[];
  readonly authenticated?: boolean;
  readonly hasActiveFilters: () => boolean;
  readonly groupByArtist: () => boolean;
  readonly layoutMode: () => PtiloFollowingLayoutMode;
  readonly bookmarkedSet: () => ReadonlySet<string>;
  readonly artistAvatars?: Readonly<Record<string, string | ImageAsset>>;
  readonly groupedByArtistEntries: () => ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly works: readonly LivePtiloArtwork[];
  }>;
  readonly timeBuckets: () => ReadonlyArray<{
    readonly key: string;
    readonly label: string;
    readonly items: readonly LivePtiloArtwork[];
  }>;
  readonly onRetry: () => void;
  readonly onResetFilters: () => void;
  readonly onOpenDetail?: (artwork: LivePtiloArtwork) => void;
  readonly onToggleBookmark?: (artworkId: string) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
}) {
  const { pal } = props;
  const themeState = useVenireExpressiveTheme();
  const cardPalette = () => mapThemeColorsToPalette(themeState().colors, props.isDark());
  const contentWidth = () => Math.max(240, props.width() - props.hPad() * 2);
  const resolvedSpacing = () => resolvePtiloGridSpacing(props.gridSpacing());
  const resolvedColumns = () =>
    resolvePtiloWaterfallColumns({
      width: contentWidth(),
      layoutMode: "masonry",
      densityOffset: props.densityOffset(),
      cardMinWidthDp: props.cardMinWidth(),
      spacing: resolvedSpacing(),
    });

  return (
    <>
      {props.isLoading() && props.filteredItems().length === 0 ? (
        <VenireSuperellipseSurface
          testID="following-loading-state"
          radius={VENIRE_SHAPE_TOKENS.extraLarge}
          fillColor={pal().surfaceContainer}
          borderWidth={0}
          class="items-center justify-center px-[24px] py-[44px] gap-[12px]"
          style={{ minHeight: 240 }}
        >
          <View
            accessibilityLabel={tr("following.syncing_feed_a11y")}
            accessibilityState={{ busy: true }}
            class="items-center justify-center gap-[12px]"
          >
            <LoadingIndicator size={40} accessibilityLabel={tr("following.loading_feed_a11y")} />
            <Text class="text-[12px] leading-[17px]" style={{ color: pal().onSurfaceVariant }}>
              {tr("following.syncing_feed")}
            </Text>
          </View>
        </VenireSuperellipseSurface>
      ) : props.errorMessage() ? (
        <VenireSuperellipseSurface
          testID="following-error-state"
          radius={VENIRE_SHAPE_TOKENS.extraLarge}
          fillColor={pal().surfaceContainer}
          borderWidth={0}
          class="items-center justify-center px-[24px] py-[44px]"
          style={{ minHeight: 240 }}
        >
          <View
            accessibilityLabel={tr("following.load_failed")}
            class="items-center justify-center gap-[12px]"
            style={{ maxWidth: 340 }}
          >
            <View
              class="w-[52px] h-[52px] rounded-[18px] items-center justify-center"
              style={{ backgroundColor: pal().surfaceHigh }}
            >
              <VenireGlyph name="refresh" size={22} color={() => pal().error} />
            </View>
            <Text class="text-[16px] leading-[22px] font-extrabold text-center" style={{ color: pal().error }}>
              {tr("following.load_failed")}
            </Text>
            <Text class="text-[12px] leading-[18px] text-center" style={{ color: pal().onSurfaceVariant }}>
              {props.errorMessage() || tr("following.load_error_hint")}
            </Text>
            <View class="pt-[2px]">
              <Button
                testID="following-error-retry-btn"
                variant="tonal"
                size="small"
                accessibilityLabel={tr("following.retry_load_a11y")}
                label={tr("common.retry")}
                onPress={props.onRetry}
              />
            </View>
          </View>
        </VenireSuperellipseSurface>
      ) : props.filteredItems().length === 0 ? (
        <VenireSuperellipseSurface
          testID="following-empty-state"
          radius={VENIRE_SHAPE_TOKENS.extraLarge}
          fillColor={pal().surfaceContainer}
          borderWidth={0}
          class="items-center justify-center px-[24px] py-[44px]"
          style={{ minHeight: 240 }}
        >
          <View
            accessibilityLabel={
              props.authenticated === false
                ? tr("following.empty_guest_title")
                : tr("following.empty_filtered_title")
            }
            class="items-center justify-center gap-[12px]"
            style={{ maxWidth: 340 }}
          >
            <View
              class="w-[52px] h-[52px] rounded-[18px] items-center justify-center"
              style={{ backgroundColor: pal().primaryContainer }}
            >
              <VenireGlyph name="person" size={22} color={() => pal().onPrimaryContainer} />
            </View>
            <Text class="text-[16px] leading-[22px] font-extrabold text-center" style={{ color: pal().onSurface }}>
              {props.authenticated === false
                ? tr("following.empty_guest_title")
                : tr("following.empty_filtered_title")}
            </Text>
            <Text class="text-[12px] leading-[18px] text-center" style={{ color: pal().onSurfaceVariant }}>
              {props.authenticated === false
                ? tr("following.empty_guest_desc")
                : tr("following.empty_filtered_desc")}
            </Text>
            <View class="flex-row items-center flex-wrap justify-center pt-[2px]" style={{ gap: 8 }}>
              {props.hasActiveFilters() ? (
                <Button
                  variant="tonal"
                  size="small"
                  accessibilityLabel={tr("following.reset_filters_a11y")}
                  label={tr("following.reset_filters")}
                  onPress={props.onResetFilters}
                />
              ) : null}
              <Button
                variant="tonal"
                size="small"
                accessibilityLabel={tr("following.refresh_a11y")}
                label={tr("following.refresh_feed")}
                onPress={props.onRetry}
              />
            </View>
          </View>
        </VenireSuperellipseSurface>
      ) : props.groupByArtist() ? (
        <View class="gap-[12px]">
          {props.groupedByArtistEntries().map((group) => (
            <VenireSuperellipseSurface
              testID={`following-grouped-artist-${group.id}`}
              radius={VENIRE_SHAPE_TOKENS.extraLarge}
              fillColor={pal().surfaceContainer}
              borderColor={pal().outlineHairline}
              borderWidth={1}
              class="p-[14px] gap-[12px]"
            >
              <View
                role="button"
                accessibilityLabel={tr("following.open_artist_home_a11y", { name: group.name, count: group.works.length })}
                onPress={() => props.onOpenArtist?.(group.id, group.name)}
                class="flex-row items-center justify-between gap-[10px]"
              >
                <View class="flex-row items-center gap-[10px]" style={{ minWidth: 0, flex: 1 }}>
                  <View style={{ flexShrink: 0 }}>
                    <ArtistAvatarCircle
                      source={props.artistAvatars?.[group.id]}
                      name={group.name}
                      size={36}
                      tone="primary"
                    />
                  </View>
                  <View class="gap-[2px]" style={{ minWidth: 0, flex: 1 }}>
                    <Text class="text-[14px] font-extrabold" style={{ color: pal().onSurface, minWidth: 0 }}>
                      {group.name}
                    </Text>
                    <Text class="text-[11px]" style={{ color: pal().onSurfaceVariant, minWidth: 0 }}>
                      {tr("following.artist_latest_works_hint", { count: group.works.length })}
                    </Text>
                  </View>
                </View>
                <View style={{ flexShrink: 0 }}>
                  <VenireGlyph
                    name="chevronRight"
                    size={16}
                    color={() => pal().onSurfaceVariant}
                  />
                </View>
              </View>

              <Divider />

              <Scroll horizontal={true}>
                <View class="flex-row gap-[10px]">
                  {group.works.map((art) => (
                    <FollowingArtworkCard
                      artwork={art}
                      bookmarked={props.bookmarkedSet().has(art.id)}
                      cardWidth={154}
                      cardHeight={184}
                      isDark={props.isDark()}
                      artistAvatar={props.artistAvatars?.[group.id]}
                      onOpenDetail={() => props.onOpenDetail?.(art)}
                      onToggleBookmark={() => props.onToggleBookmark?.(art.id)}
                      onOpenArtist={() => props.onOpenArtist?.(group.id, group.name)}
                    />
                  ))}
                </View>
              </Scroll>
            </VenireSuperellipseSurface>
          ))}
        </View>
      ) : (
        <View class="gap-[18px]">
          {props.timeBuckets().map((bucket) => (
            <View testID={`following-time-bucket-${bucket.key}`} class="gap-[10px]">
              <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
                <View class="flex-row items-center gap-[8px]" style={{ minWidth: 0, flexShrink: 1 }}>
                  <View
                    class="w-[4px] h-[16px] rounded-full"
                    style={{ backgroundColor: pal().primary, flexShrink: 0 }}
                  />
                  <Text
                    class="text-[15px] font-extrabold"
                    style={{ color: pal().onSurface, minWidth: 0 }}
                  >
                    {bucket.label}
                  </Text>
                  <View style={{ flexShrink: 0 }}>
                    <Badge
                      inline={true}
                      count={bucket.items.length}
                      containerColor="surfaceContainerHigh"
                      contentColor="onSurfaceVariant"
                    />
                  </View>
                </View>
                <Text
                  class="text-[11px]"
                  style={{ color: pal().onSurfaceVariant, flexShrink: 0 }}
                >
                  {props.layoutMode() === "stream" ? tr("following.layout_social_stream") : tr("following.layout_masonry")}
                </Text>
              </View>

              {props.layoutMode() === "stream" ? (
                <View class="flex-row flex-wrap" style={{ gap: props.gap() }}>
                  {bucket.items.map((art) => {
                    const streamCardW = props.isCompact()
                      ? props.width() - props.hPad() * 2
                      : Math.floor((props.width() - props.hPad() * 2 - props.gap()) / 2);
                    const isBm = props.bookmarkedSet().has(art.id);
                    return (
                      <View style={{ width: streamCardW }}>
                        <FollowingStreamBentoCard
                          artwork={art}
                          bookmarked={isBm}
                          bucketLabel={bucket.label}
                          isDark={props.isDark()}
                          artistAvatar={props.artistAvatars?.[artistKeyOf(art)]}
                          onOpenDetail={() => props.onOpenDetail?.(art)}
                          onToggleBookmark={() => props.onToggleBookmark?.(art.id)}
                          onOpenArtist={() =>
                            props.onOpenArtist?.(artistKeyOf(art), art.artistName)
                          }
                        />
                      </View>
                    );
                  })}
                </View>
              ) : (
                <PtiloMasonryGrid<LivePtiloArtwork>
                  testID={`following-masonry-grid-${bucket.key}`}
                  items={bucket.items}
                  viewportWidth={contentWidth()}
                  columnCount={resolvedColumns()}
                  layoutMode="masonry"
                  densityOffset={props.densityOffset()}
                  cardMinWidthDp={props.cardMinWidth()}
                  spacing={resolvedSpacing()}
                  aspectMode={props.aspectMode()}
                  getItemSize={(art) => ({ width: art.width, height: art.height })}
                  renderItem={(art, geometry) => {
                    const ratio = computePtiloAspectRatio({
                      width: art.width,
                      height: art.height,
                      mode: props.aspectMode(),
                    });
                    const imgH = Math.max(
                      PTILO_MASONRY_MIN_CARD_HEIGHT,
                      Math.round(geometry.width / ratio),
                    );
                    return (
                      <RecommendArtworkCard
                        artwork={art}
                        width={geometry.width}
                        imageHeight={imgH}
                        cornerRadius={props.cornerRadius()}
                        infoStyle={props.infoStyle()}
                        showTags={props.showTags()}
                        showAiBadge={props.showAiBadge()}
                        enableMultiCarousel={props.enableMultiCarousel()}
                        scrimColor={themeState().colors.scrim}
                        palette={cardPalette()}
                        bookmarked={() => props.bookmarkedSet().has(art.id)}
                        onOpenDetail={() => props.onOpenDetail?.(art)}
                        onToggleBookmark={() => props.onToggleBookmark?.(art.id)}
                        onOpenArtist={() =>
                          props.onOpenArtist?.(artistKeyOf(art), art.artistName)
                        }
                        onTagPress={() => props.onOpenDetail?.(art)}
                      />
                    );
                  }}
                />
              )}
            </View>
          ))}
        </View>
      )}
    </>
  );
}
