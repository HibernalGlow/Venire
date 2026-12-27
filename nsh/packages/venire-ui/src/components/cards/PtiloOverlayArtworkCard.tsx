/**
 * Atomic 1:1 port of `PtiloOverlayArtworkCard` + `_PtiloArtworkCardMetadata`
 * (`ptilo_feed_cards.dart` & `ptilo_feed_card_metadata.dart`).
 *
 * Visual anatomy:
 * - Superellipse `16px` card container (`VenireShapes.cardRadius`), `surfaceContainerLow` base.
 * - Full-bleed cover `<Image>` with `objectFit: "cover"`.
 * - 3-stop bottom dark gradient scrim (`0.34 -> 0.74 -> 1.0`, `transparent -> 0x990C0F0B -> 0xE80A0D09`).
 * - Top-left `PtiloArtworkBadgeRow` (`inset: 8px` or `6px` tight).
 * - Bottom overlay row (`left: 10, right: 8, bottom: 8`):
 *   - Left column: Title (`12.5px w700 lh 1.25`), classified tag chips (`9.5px`),
 *     artist identity pill (`18px` avatar + name) + `#FF8A80` bookmark count.
 *   - Right column: `PtiloBookmarkHeartButton` (`32×32` compact, Spring pulse).
 * - Hover lift: `translateY(-3px)` + `scale(1.012)` + soft elevation shadow (`VenireMotion.fastSpatial`).
 */

import { Canvas, Image, signal, Text, View, type ImageAsset } from "nsh";
import { PtiloArtworkBadgeRow } from "./PtiloArtworkBadgeRow";
import { PtiloBookmarkHeartButton } from "./PtiloBookmarkHeartButton";
import { PTILO_CARD_NSH_SPRINGS } from "./PtiloCardMotion";

export type PtiloTagKind = "favorite" | "blocked" | "normal";
export type PtiloArtistRelation = "followed" | "bookmarked" | "neutral" | "blocked";

export interface PtiloArtworkTagChip {
  readonly name: string;
  readonly kind?: PtiloTagKind;
}

export interface PtiloOverlayArtworkData {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly artistRelation?: PtiloArtistRelation;
  readonly bookmarkCount: number;
  readonly cover: string | ImageAsset;
  readonly pageCount?: number;
  readonly isAnimatedGif?: boolean;
  readonly isR18?: boolean;
  readonly isAi?: boolean;
  readonly hasSeries?: boolean;
  readonly rankBadge?: number;
  readonly metaBadge?: string;
  readonly tags?: readonly PtiloArtworkTagChip[];
  readonly maxVisibleTags?: number;
}

export interface PtiloOverlayArtworkCardProps {
  readonly artwork: PtiloOverlayArtworkData;
  readonly bookmarked: () => boolean;
  readonly onOpenDetail?: () => void;
  readonly onToggleBookmark: () => void;
  readonly onOpenArtist?: () => void;
  readonly width?: number;
  readonly height?: number;
  readonly isDark: () => boolean;
  /** Optional controlled hover progress `[0..1]` for parity & motion filmstrips. */
  readonly hoverProgress?: () => number;
  /** Optional controlled bookmark heart scale for motion filmstrips. */
  readonly heartScaleOverride?: () => number;
  readonly testID?: string;
}

function formatBookmarkCount(count: number): string {
  if (count >= 10000) return `${(count / 10000).toFixed(1)}w`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

function MiniFilledHeart() {
  return (
    <Canvas
      style={{ width: 10, height: 10 }}
      draw={(ctx, size) => {
        const u = Math.min(size.width, size.height) / 24;
        ctx.fillStyle = "#FF8A80";
        ctx.beginPath();
        ctx.moveTo(12 * u, 20.5 * u);
        ctx.bezierCurveTo(4.5 * u, 14.8 * u, 3.0 * u, 9.2 * u, 6.8 * u, 6.0 * u);
        ctx.bezierCurveTo(9.1 * u, 4.0 * u, 11.3 * u, 5.6 * u, 12 * u, 7.5 * u);
        ctx.bezierCurveTo(12.7 * u, 5.6 * u, 14.9 * u, 4.0 * u, 17.2 * u, 6.0 * u);
        ctx.bezierCurveTo(21.0 * u, 9.2 * u, 19.5 * u, 14.8 * u, 12 * u, 20.5 * u);
        ctx.closePath();
        ctx.fill();
      }}
    />
  );
}

export function PtiloOverlayArtworkCard(props: PtiloOverlayArtworkCardProps) {
  const internalHovered = signal(false);
  const hoverP = () =>
    props.hoverProgress ? props.hoverProgress() : internalHovered() ? 1 : 0;

  const width = props.width ?? 186;
  const height = props.height ?? 248;
  const isTight = height < 168 || width / height > 1.02;
  const badgeInset = isTight ? 6 : 8;
  const overlayTopStop = isTight ? 0.48 : 0.34;

  const art = props.artwork;
  const tags = art.tags ?? [];
  const maxVisibleTags = isTight ? 1 : (art.maxVisibleTags ?? 2);
  const visibleTags = tags.slice(0, maxVisibleTags);
  const extraTags = Math.max(0, tags.length - maxVisibleTags);
  const relation = art.artistRelation ?? "neutral";
  const isFollowed = relation === "followed";
  const artistInitial = art.artistName.length > 0 ? art.artistName.slice(0, 1) : "?";

  const surfaceColor = () => (props.isDark() ? "#0D0E10" : "#F7F8FA");
  const borderColor = () => {
    const p = hoverP();
    if (p > 0.05) {
      return props.isDark()
        ? `rgba(168, 199, 250, ${(0.42 * p).toFixed(3)})`
        : `rgba(26, 115, 232, ${(0.38 * p).toFixed(3)})`;
    }
    return "transparent";
  };

  const primaryContainer = () =>
    props.isDark() ? "rgba(30, 58, 95, 0.85)" : "rgba(211, 227, 253, 0.85)";
  const primaryContainerSolid = () => (props.isDark() ? "#1E3A5F" : "#D3E3FD");
  const onPrimaryContainer = () => (props.isDark() ? "#D3E3FD" : "#041E49");
  const errorContainer = () =>
    props.isDark() ? "rgba(105, 0, 5, 0.85)" : "rgba(255, 218, 214, 0.85)";
  const onErrorContainer = () => (props.isDark() ? "#FFDAD6" : "#410002");

  return (
    <View
      role="button"
      testID={props.testID}
      accessibilityLabel={art.title}
      onPress={() => props.onOpenDetail?.()}
      onMouseEnter={() => internalHovered.set(true)}
      onMouseLeave={() => internalHovered.set(false)}
      style={{
        width,
        height,
        borderRadius: 16,
        borderCurve: "continuous",
        backgroundColor: surfaceColor(),
        borderWidth: 1,
        borderColor: borderColor(),
        overflow: "hidden",
        cursor: "pointer",
        transform: [
          { translateY: -3 * hoverP() },
          { scale: 1 + 0.012 * hoverP() },
        ],
        boxShadow:
          hoverP() > 0.01
            ? [
                {
                  x: 0,
                  y: Math.round(6 * hoverP()),
                  blur: Math.round(14 * hoverP()),
                  color: props.isDark()
                    ? `rgba(0, 0, 0, ${(0.38 * hoverP()).toFixed(3)})`
                    : `rgba(15, 23, 42, ${(0.16 * hoverP()).toFixed(3)})`,
                },
              ]
            : "none",
        transitionProperty: "transform, border-color",
        transitionTimingFunction: PTILO_CARD_NSH_SPRINGS.fastSpatial,
      }}
    >
      {/* Layer 1: Cover Artwork */}
      <Image
        src={art.cover}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />

      {/* Layer 2: Bottom Dark Gradient Scrim (exact 3-stop Dart match) */}
      <Canvas
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: "none",
        }}
        draw={(ctx, size) => {
          const grad = ctx.createLinearGradient(0, 0, 0, size.height);
          grad.addColorStop(overlayTopStop, "rgba(12, 15, 11, 0)");
          grad.addColorStop(0.74, "rgba(12, 15, 11, 0.60)");
          grad.addColorStop(1.0, "rgba(10, 13, 9, 0.91)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, size.width, size.height);
        }}
      />

      {/* Layer 3: Top-Left Badges */}
      <View
        style={{
          position: "absolute",
          top: badgeInset,
          left: badgeInset,
          right: badgeInset,
          pointerEvents: "none",
        }}
      >
        <PtiloArtworkBadgeRow
          rankBadge={art.rankBadge}
          isAnimatedGif={art.isAnimatedGif}
          pageCount={art.pageCount}
          hasSeries={art.hasSeries}
          isAi={art.isAi}
          isR18={art.isR18}
          metaBadge={art.metaBadge}
          compact={isTight}
          isDark={props.isDark}
        />
      </View>

      {/* Layer 4: Bottom Overlay Metadata + Bookmark Action */}
      <View
        style={{
          position: "absolute",
          left: isTight ? 7 : 10,
          right: isTight ? 6 : 8,
          bottom: isTight ? 5 : 8,
          flexDirection: "row",
          alignItems: "flex-end",
        }}
      >
        {/* Left Metadata Column */}
        <View style={{ flex: 1, minWidth: 0 }}>
          {/* Title */}
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 12.5,
              fontWeight: "700",
              lineHeight: 15.6,
              numberOfLines: 1,
              textOverflow: "ellipsis",
            }}
          >
            {art.title}
          </Text>

          {/* Tag Chip Row */}
          {visibleTags.length > 0 ? (
            <View
              style={{
                marginTop: isTight ? 3 : 5,
                flexDirection: "row",
                flexWrap: "wrap",
                columnGap: 4,
                rowGap: 3,
              }}
            >
              {visibleTags.map((tag) => {
                const isFav = tag.kind === "favorite";
                const isBlk = tag.kind === "blocked";
                return (
                  <View
                    style={{
                      paddingHorizontal: 5,
                      paddingVertical: 1.5,
                      borderRadius: 5,
                      backgroundColor: isFav
                        ? primaryContainer()
                        : isBlk
                          ? errorContainer()
                          : "rgba(0, 0, 0, 0.45)",
                    }}
                  >
                    <Text
                      style={{
                        color: isFav
                          ? onPrimaryContainer()
                          : isBlk
                            ? onErrorContainer()
                            : "rgba(255, 255, 255, 0.72)",
                        fontSize: 9.5,
                        fontWeight: isFav || isBlk ? "700" : "500",
                        lineHeight: 12,
                        numberOfLines: 1,
                      }}
                    >
                      {`#${tag.name}`}
                    </Text>
                  </View>
                );
              })}

              {extraTags > 0 ? (
                <View
                  style={{
                    paddingHorizontal: 5,
                    paddingVertical: 1.5,
                    borderRadius: 999,
                    backgroundColor: "rgba(255, 255, 255, 0.14)",
                  }}
                >
                  <Text
                    style={{
                      color: "rgba(255, 255, 255, 0.72)",
                      fontSize: 9.5,
                      lineHeight: 12,
                    }}
                  >
                    {`+${extraTags}`}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Artist Identity + Bookmark Count Row */}
          <View
            style={{
              marginTop: isTight ? 2 : 3,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
            }}
          >
            {/* Artist Pill */}
            <View
              role="button"
              onPress={() => props.onOpenArtist?.()}
              style={{
                flexDirection: "row",
                alignItems: "center",
                flexShrink: 1,
                minWidth: 0,
                overflow: "hidden",
                borderRadius: isFollowed ? 14 : 12,
                backgroundColor: isFollowed
                  ? primaryContainerSolid()
                  : "transparent",
                paddingLeft: isFollowed ? 2 : 0,
                paddingRight: isFollowed ? 6 : 2,
                paddingVertical: isFollowed ? 1.5 : 1,
                columnGap: 4,
              }}
            >
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: props.isDark() ? "#23262C" : "#E7E9EF",
                  borderWidth: 1.2,
                  borderColor: isFollowed
                    ? props.isDark()
                      ? "#A8C7FA"
                      : "#1A73E8"
                    : "rgba(255, 255, 255, 0.35)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 8.5,
                    fontWeight: "600",
                    color: props.isDark() ? "#E3E6EC" : "#181A1F",
                  }}
                >
                  {artistInitial}
                </Text>
              </View>
              <Text
                style={{
                  flexShrink: 1,
                  minWidth: 0,
                  fontSize: 10.5,
                  fontWeight: isFollowed ? "600" : "400",
                  color: isFollowed
                    ? onPrimaryContainer()
                    : "rgba(255, 255, 255, 0.78)",
                  numberOfLines: 1,
                  textOverflow: "ellipsis",
                }}
              >
                {art.artistName}
              </Text>
            </View>

            {/* Bookmark Count */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                flexShrink: 0,
                columnGap: 2,
              }}
            >
              <MiniFilledHeart />
              <Text
                style={{
                  color: "#FF8A80",
                  fontSize: 10,
                  fontWeight: "600",
                  lineHeight: 12,
                }}
              >
                {formatBookmarkCount(art.bookmarkCount)}
              </Text>
            </View>
          </View>
        </View>

        {/* Right Quick Action: Bookmark Heart */}
        <View style={{ marginLeft: 4, flexShrink: 0 }}>
          <PtiloBookmarkHeartButton
            bookmarked={props.bookmarked}
            onToggle={props.onToggleBookmark}
            compact
            testID={props.testID ? `${props.testID}-bookmark` : undefined}
            scaleOverride={props.heartScaleOverride}
          />
        </View>
      </View>
    </View>
  );
}
