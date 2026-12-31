/**
 * Card primitives for `PtiloFollowingPage`:
 * - `ArtistAvatarCircle`
 * - `FollowingArtworkCard`
 * - `FollowingStreamBentoCard`
 */

import { Image, type ImageAsset, signal, Text, View } from "nsh";
import { Avatar, Badge, IconButton } from "nsh-m3";
import { VenireCoverTintedBentoCard } from "../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { artworkPreviewCovers } from "../src/ptiloBackendCodec";
import { PtiloArtworkCarousel } from "../../packages/venire-ui/src/components/carousel/PtiloMediaCarousel";
import { resolveCachedImageUrl, type LivePtiloArtwork } from "../src/ptiloBackend";
import { hasUsableImage } from "./ptilo_following_page_shared";

export function ArtistAvatarCircle(props: {
  source?: string | ImageAsset;
  name: string;
  size: number;
  tone?: "primary" | "secondary" | "tertiary" | "surface";
}) {
  return (
    <Avatar
      src={hasUsableImage(props.source) ? props.source : null}
      name={props.name}
      size={props.size}
      tone={props.tone ?? "primary"}
      shape="full"
    />
  );
}

export function FollowingArtworkCard(props: {
  artwork: LivePtiloArtwork;
  bookmarked: boolean;
  cardWidth: number;
  cardHeight: number;
  isDark: boolean;
  artistAvatar?: string | ImageAsset;
  onOpenDetail?: () => void;
  onToggleBookmark?: () => void;
  onOpenArtist?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const art = props.artwork;
  const tags = (art.tags ?? []).slice(0, 2);
  const safeTitle = art.title?.trim() || tr("following.untitled_work");
  const safeArtist = art.artistName?.trim() || tr("following.unknown_author");
  const safeSourceLabel = art.sourceLabel?.trim() || tr("following.no_cover");
  const hasCover = hasUsableImage(art.cover);
  const scrimHeartColor = () =>
    props.isDark ? theme().colors.error : theme().colors.onError;
  const scrimTextColor = () =>
    props.isDark ? theme().colors.onSurface : theme().colors.inverseOnSurface;

  return (
    <View
      role="button"
      testID={`following-card-${art.id}`}
      accessibilityLabel={tr("following.open_detail_a11y", {
        title: safeTitle,
        artist: safeArtist,
      })}
      onPress={props.onOpenDetail}
      style={{
        width: props.cardWidth,
        height: props.cardHeight,
      }}
    >
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.large}
        fillColor={theme().colors.surfaceContainerHigh}
        borderColor={theme().colors.outlineVariant}
        borderWidth={props.isDark ? 0 : 1}
        class="w-full h-full overflow-hidden"
        style={{ width: props.cardWidth, height: props.cardHeight }}
      >
        <View class="w-full h-full relative overflow-hidden">
          {hasCover ? (
            <Image
              src={art.cover}
              class="w-full h-full"
              style={{ objectFit: "cover" }}
            />
          ) : (
            <View
              class="w-full h-full items-center justify-center px-[10px] pb-[68px] gap-[4px]"
              style={{ backgroundColor: theme().colors.surfaceContainerHighest }}
            >
              <Text
                class="text-[11px] font-bold text-center"
                style={{ color: theme().colors.onSurfaceVariant }}
              >
                {safeSourceLabel}
              </Text>
              {art.sourceLabel?.trim() ? (
                <Text
                  class="text-[10px] text-center"
                  style={{ color: theme().colors.onSurfaceVariant }}
                >
                  {tr("following.no_preview")}
                </Text>
              ) : null}
            </View>
          )}

          {/* Top-left badges (1/NP, R-18, 系列) */}
          <View class="absolute top-[8px] left-[8px] right-[8px] flex-row flex-wrap items-center gap-[5px]">
            {art.pageCount && art.pageCount > 1 ? (
              <Badge
                inline={true}
                label={`1/${art.pageCount}P`}
                containerColor="inverseSurface"
                contentColor="inverseOnSurface"
              />
            ) : null}
            {art.isR18 ? (
              <Badge
                inline={true}
                label="R-18"
                containerColor="error"
                contentColor="onError"
              />
            ) : null}
            {art.hasSeries ? (
              <Badge
                inline={true}
                label={tr("following.badge_series")}
                containerColor="primaryContainer"
                contentColor="onPrimaryContainer"
              />
            ) : null}
          </View>

          {/* Bottom gradient info scrim (mirrors PtiloOverlayArtworkCard) */}
          <View
            class="absolute left-0 right-0 bottom-0 p-[9px] gap-[4px] overflow-hidden"
            style={{
              backgroundColor: (() => {
                const raw = theme().colors.scrim;
                const hex = raw.replace("#", "").trim();
                const full =
                  hex.length === 3
                    ? hex
                        .split("")
                        .map((c) => c + c)
                        .join("")
                    : hex.slice(0, 6);
                const n = Number.parseInt(full, 16);
                const alpha = props.isDark ? 0.8 : 0.74;
                if (Number.isNaN(n)) return raw;
                return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
              })(),
            }}
          >
            <Text
              class="text-[12px] leading-[15px] font-extrabold truncate"
              style={{ color: scrimTextColor(), minWidth: 0, maxWidth: "100%" }}
            >
              {safeTitle}
            </Text>

            {tags.length > 0 ? (
              <View class="flex-row flex-wrap gap-[4px]" style={{ minWidth: 0 }}>
                {tags.map((tag) => (
                  <View
                    class="px-[6px] h-[16px] rounded-full items-center justify-center overflow-hidden"
                    style={{
                      backgroundColor: theme().colors.primaryContainer,
                      maxWidth: "100%",
                    }}
                  >
                    <Text
                      class="text-[9px] font-semibold truncate"
                      style={{
                        color: theme().colors.onPrimaryContainer,
                        maxWidth: "100%",
                      }}
                    >
                      {`#${tag.name}`}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View class="flex-row items-center justify-between gap-[6px]">
              <View
                role="button"
                accessibilityLabel={tr("following.view_artist_a11y", { artist: safeArtist })}
                onPress={props.onOpenArtist}
                class="flex-row items-center gap-[4px] pl-[3px] pr-[7px] h-[22px] rounded-full shrink overflow-hidden"
                style={{
                  backgroundColor: theme().colors.primaryContainer,
                  minWidth: 0,
                  flexShrink: 1,
                }}
              >
                <View style={{ flexShrink: 0 }}>
                  <ArtistAvatarCircle
                    source={props.artistAvatar}
                    name={safeArtist}
                    size={16}
                    tone="primary"
                  />
                </View>
                <Text
                  class="text-[10px] font-bold truncate"
                  style={{
                    color: theme().colors.onPrimaryContainer,
                    minWidth: 0,
                    flexShrink: 1,
                  }}
                >
                  {safeArtist}
                </Text>
              </View>

              <View
                class="flex-row items-center gap-[4px] shrink-0"
                style={{ flexShrink: 0 }}
                accessibilityState={{ selected: props.bookmarked }}
              >
                <Text class="text-[10px] font-bold" style={{ color: scrimHeartColor() }}>
                  {`♥ ${art.bookmarkCount ?? 0}`}
                </Text>
                <IconButton
                  accessibilityLabel={
                    props.bookmarked
                      ? tr("following.unbookmark_a11y", { title: safeTitle })
                      : tr("following.bookmark_a11y", { title: safeTitle })
                  }
                  variant={props.bookmarked ? "tonal" : "text"}
                  size={24}
                  selected={props.bookmarked}
                  onPress={props.onToggleBookmark}
                >
                  <VenireGlyph
                    name="heart"
                    size={12}
                    color={() =>
                      props.bookmarked ? theme().colors.error : scrimTextColor()
                    }
                  />
                </IconButton>
              </View>
            </View>
          </View>
        </View>
      </VenireSuperellipseSurface>
    </View>
  );
}

export function FollowingStreamBentoCard(props: {
  artwork: LivePtiloArtwork;
  bookmarked: boolean;
  bucketLabel: string;
  isDark: boolean;
  artistAvatar?: string | ImageAsset;
  onOpenDetail?: (page?: number) => void;
  onOpenReader?: (page?: number) => void;
  onToggleBookmark?: () => void;
  onOpenArtist?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const art = props.artwork;
  const covers = artworkPreviewCovers(art);
  const active = signal(0);
  const safeTitle = art.title?.trim() || tr("following.untitled_work");
  const safeArtist = art.artistName?.trim() || tr("following.unknown_author");
  const safeDateLabel =
    art.createDate?.trim() || props.bucketLabel?.trim() || tr("following.recent_update");
  const safeSourceLabel = art.sourceLabel?.trim() || tr("following.no_cover");
  return (
    <VenireCoverTintedBentoCard
      testID={`following-stream-bento-${art.id}`}
      variant="feedBentoCard"
      title={safeTitle}
      subtitle={
        (art.tags ?? [])
          .slice(0, 3)
          .map((t) => `#${t.name}`)
          .join("  ") || undefined
      }
      coverSeedColor={
        art.artistRelation === "followed" ? theme().colors.primary : theme().colors.secondary
      }
      coverHeight={220}
      durationBadgeText={art.pageCount && art.pageCount > 1 ? `${active() + 1}/${art.pageCount}P` : null}
      authorHeader={
        <View
          role="button"
          accessibilityLabel={tr("following.view_artist_a11y", { artist: safeArtist })}
          onPress={props.onOpenArtist}
          class="flex-row items-center gap-[8px]"
          style={{ minWidth: 0, flexShrink: 1 }}
        >
          <View style={{ flexShrink: 0 }}>
            <ArtistAvatarCircle
              source={props.artistAvatar}
              name={safeArtist}
              size={32}
              tone="primary"
            />
          </View>
          <View style={{ minWidth: 0, flexShrink: 1 }}>
            <Text
              class="text-[13px] font-extrabold truncate"
              style={{ color: theme().colors.onSurface, minWidth: 0, maxWidth: "100%" }}
            >
              {safeArtist}
            </Text>
            <Text
              class="text-[10px] truncate"
              style={{ color: theme().colors.onSurfaceVariant, minWidth: 0, maxWidth: "100%" }}
            >
              {safeDateLabel}
            </Text>
          </View>
        </View>
      }
      cover={
        covers.length > 1 ? (
          <PtiloArtworkCarousel testID={`stream-carousel-${art.id}`} covers={covers}
            active={active} select={i => active.set(i)} source={art.sourceLabel}
            resolve={resolveCachedImageUrl} contain={true}
            open={i => props.onOpenDetail?.(i)} read={props.onOpenReader} />
        ) : hasUsableImage(art.cover) ? (
          <Image src={art.cover} class="w-full h-full" style={{ objectFit: "cover" }} />
        ) : (
          <View
            class="w-full h-full items-center justify-center gap-[4px] px-[12px]"
            style={{ backgroundColor: theme().colors.surfaceContainerHighest }}
          >
            <Text
              class="text-[12px] font-bold text-center"
              style={{ color: theme().colors.onSurfaceVariant }}
            >
              {safeSourceLabel}
            </Text>
            {art.sourceLabel?.trim() ? (
              <Text
                class="text-[11px] text-center"
                style={{ color: theme().colors.onSurfaceVariant }}
              >
                {tr("following.no_preview")}
              </Text>
            ) : null}
          </View>
        )
      }
      metrics={[
        `♥ ${art.bookmarkCount ?? 0}`,
        tr("following.views_count", { count: art.totalViews ?? 0 }),
      ]}
      actions={[
        {
          label: tr("common.details"),
          testID: `following-stream-detail-${art.id}`,
          onPress: () => props.onOpenDetail?.(active()),
        },
        {
          label: props.bookmarked
            ? tr("following.action_bookmarked")
            : tr("following.action_bookmark"),
          selected: props.bookmarked,
          testID: `following-stream-bookmark-${art.id}`,
          onPress: props.onToggleBookmark,
        },
      ]}
    />
  );
}
