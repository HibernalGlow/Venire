/**
 * Atomic 1:1 port of `PtiloOverlayArtworkCard` + `_PtiloArtworkCardMetadata`
 * (`ptilo_feed_cards.dart` & `ptilo_feed_card_metadata.dart`).
 *
 * Visual anatomy:
 * - Superellipse `16px` card container (`VenireShapes.cardRadius`), `surfaceContainerLow` base.
 * - Full-bleed cover `<Image>` with `objectFit: "cover"`.
 * - 3-stop bottom dark gradient scrim (`0.34 -> 0.74 -> 1.0`).
 * - Top-left `PtiloArtworkBadgeRow` (`inset: 8px` or `6px` tight).
 * - Bottom overlay row (`left: 10, right: 8, bottom: 8`):
 *   - Left column: Title (`12.5px w700 lh 1.25`), classified tag chips (`9.5px`),
 *     artist identity pill (`18px` avatar + name) + semantic favorite bookmark count.
 *   - Right column: `PtiloBookmarkHeartButton` (`32×32` compact, Spring pulse).
 * - Hover lift + press + enter stagger wired to unified `expressive_motion.tsx` / `nsh-m3@0.3.3`
 *   Motion tokens with `reducedMotion` degradation.
 */

import { PtiloArtworkCarousel, type PreviewResolver } from "../carousel/PtiloMediaCarousel";
import { PtiloArtworkScrim } from "./PtiloArtworkScrim";
import { Canvas, Image, signal, Text, View, type ImageAsset, type ViewRef } from "nsh";
import { LoadingIndicator } from "nsh-m3";
import {
  configureVenireLayoutSpring,
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { AppGlyphs, VenireGlyph } from "../icons/VenireGlyph";
import type { PtiloCardInfoStyle } from "../discover/PtiloMasonryGrid";
import { PtiloArtworkBadgeRow } from "./PtiloArtworkBadgeRow";
import { PtiloBookmarkHeartButton } from "./PtiloBookmarkHeartButton";
import {
  PTILO_CARD_NSH_SPRINGS,
  resolvePtiloCardEnterStyle,
  resolvePtiloCardMotionSpec,
  resolvePtiloCardProgress,
  resolvePtiloCardTransform,
} from "./PtiloCardMotion";

export type PtiloTagKind = "favorite" | "blocked" | "normal";
export type PtiloArtistRelation = "followed" | "bookmarked" | "neutral" | "blocked";

export interface PtiloArtworkTagChip {
  readonly name: string;
  readonly kind?: PtiloTagKind;
  /** Optional display alias. Keep name as the source search key. */
  readonly label?: string;
}

export interface PtiloOverlayArtworkData {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly artistRelation?: PtiloArtistRelation;
  readonly bookmarkCount: number;
  readonly cover: string | ImageAsset;
  /** Optional multi-page preview URLs/assets for `[8, 2]` right-side peek slice. Zero overhead when omitted or length <= 1. */
  readonly pagePreviewUrls?: readonly (string | ImageAsset)[];
  /** Legacy alias for `pagePreviewUrls`. */
  readonly carouselCovers?: readonly (string | ImageAsset)[];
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
  readonly onCoverLoad?: (event: { size: { width: number; height: number } }) => void;
  readonly bookmarked: () => boolean;
  readonly onOpenDetail?: (page?: number) => void;
  readonly resolvePreview?: PreviewResolver;
  readonly previewSource?: string;
  readonly onOpenReader?: (index?: number) => void | Promise<void>;
  /** Opt-in center hover quick-reader button (enabled only for Rossi contexts). */
  readonly showHoverReaderButton?: boolean;
  readonly onTagPress?: (tag: string) => void;
  readonly onToggleBookmark: () => void;
  readonly onOpenArtist?: () => void;
  readonly width?: number;
  readonly height?: number;
  /** Optional continuous corner radius override (defaults to `8` from `~/.freya/`). */
  readonly cornerRadius?: number;
  /** Info presentation style (`overlay` / `classic` / `below` / `pure` / `minimal`). */
  readonly infoStyle?: PtiloCardInfoStyle;
  /** Whether to show tag chips (`cards.cardShowTags`). */
  readonly showTags?: boolean;
  readonly showTitle?: boolean;
  readonly showAuthor?: boolean;
  readonly showAuthorAvatar?: boolean;
  readonly followCheck?: boolean;
  readonly followTint?: boolean;
  readonly showBookmarkCount?: boolean;
  readonly showBookmarkAction?: boolean;
  readonly showBadges?: boolean;
  readonly showPageBadge?: boolean;
  readonly authorAnchor?: { ref: (view: ViewRef | null) => void; measure: () => void };
  readonly metadataAnchor?: { ref: (view: ViewRef | null) => void; measure: () => void };
  /** Tag display policy (`cards.cardTagDisplayMode`, e.g. `FAVORITES_ONLY` / `ALL`). */
  readonly tagDisplayMode?: string;
  /** Whether to show AI badge (`cards.cardShowAiBadge`). */
  readonly showAiBadge?: boolean;
  /** Whether to compact bookmark counts (`cards.cardCompactBookmarkCount`). */
  readonly compactBookmarkCount?: boolean;
  /** Optional explicit width (px) for the right-side next-page peek slice; defaults to Flutter `[8, 2]` flex ratio. */
  readonly peekWidth?: number;
  /** Enables Flutter `[8, 2]` multi-page peek preview & `1/NP` badge format. */
  readonly enableMultiCarousel?: boolean;
  /** Optional controlled active page index for multi-page carousel preview. */
  readonly activePage?: number;
  readonly onPageChange?: (page: number) => void;
  readonly isDark: () => boolean;
  /** Optional controlled hover progress `[0..1]` for parity & motion filmstrips. */
  readonly hoverProgress?: () => number;
  /** Optional controlled enter progress `[0..1]` for waterfall stagger filmstrips. */
  readonly enterProgress?: () => number;
  /** Optional waterfall card index used for capped enter stagger delay. */
  readonly cardIndex?: number;
  /** Optional explicit motion tier override. */
  readonly motionTier?: () => VenireMotionTier;
  /** Optional explicit reducedMotion override for tests & a11y preview. */
  readonly reducedMotion?: () => boolean;
  /** Optional controlled bookmark heart scale for motion filmstrips. */
  readonly heartScaleOverride?: () => number;
  readonly borderWidth?: number;
  readonly elevation?: number;
  readonly testID?: string;
}

function formatBookmarkCount(count: number): string {
  if (count >= 10000) return `${(count / 10000).toFixed(1)}w`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha.toFixed(3)})`;
}

function MiniFilledHeart(props: { readonly color: () => string }) {
  return (
    <Canvas
      style={{ width: 10, height: 10 }}
      draw={(ctx, size) => {
        const u = Math.min(size.width, size.height) / 24;
        ctx.fillStyle = props.color();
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

function ResolvedCoverImage(props: {
  readonly cover: string | ImageAsset;
  readonly resolve?: PreviewResolver;
  readonly source?: string;
  readonly onLoad?: (event: { size: { width: number; height: number } }) => void;
}) {
  const src = props.cover;
  const isRemote = typeof src === "string" && /^https?:/.test(src) && Boolean(props.resolve);
  const resolved = signal<string | ImageAsset | null>(isRemote ? null : src);
  if (isRemote && typeof src === "string" && props.resolve) {
    void props.resolve(src, props.source).then(
      (uri) => {
        if (uri) resolved.set(uri);
      },
      () => {},
    );
  }
  const current = resolved();
  if (!current) return null;
  return <Image src={current} onLoad={props.onLoad} class="absolute inset-0 w-full h-full" style={{ objectFit: "cover" }} />;
}

export function PtiloOverlayArtworkCard(props: PtiloOverlayArtworkCardProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const colors = () => theme().colors;
  const internalHovered = signal(false);
  const internalPressed = signal(false);
  const readerBusy = signal(false);

  const hoverSpec = () => {
    const scope = motion();
    return resolvePtiloCardMotionSpec(
      "hover",
      props.motionTier ? props.motionTier() : scope.tier,
      scope.systemReducedMotion,
      props.reducedMotion ? props.reducedMotion() : false,
    );
  };
  const enterSpec = () => {
    const scope = motion();
    return resolvePtiloCardMotionSpec(
      "enter",
      props.motionTier ? props.motionTier() : scope.tier,
      scope.systemReducedMotion,
      props.reducedMotion ? props.reducedMotion() : false,
    );
  };
  const pressSpec = () => {
    const scope = motion();
    return resolvePtiloCardMotionSpec(
      "press",
      props.motionTier ? props.motionTier() : scope.tier,
      scope.systemReducedMotion,
      props.reducedMotion ? props.reducedMotion() : false,
    );
  };

  const hoverP = () => {
    const raw = props.hoverProgress ? props.hoverProgress() : internalHovered() ? 1 : 0;
    return resolvePtiloCardProgress(raw, raw > 0.5 ? 1 : 0, hoverSpec());
  };
  const enterStyle = () =>
    resolvePtiloCardEnterStyle(
      props.enterProgress ? props.enterProgress() : 1,
      props.cardIndex ?? 0,
      enterSpec(),
    );

  const width = props.width ?? 186;
  const height = props.height ?? 248;
  const isTight = height < 168 || width / height > 1.02;
  const badgeInset = isTight ? 6 : 8;
  const overlayTopStop = isTight ? 48 : 34;

  const art = props.artwork;
  const hasTopBadges = props.showBadges !== false && (
    art.rankBadge !== undefined ||
    Boolean(art.isAnimatedGif) ||
    (art.pageCount ?? 1) > 1 ||
    Boolean(art.hasSeries) ||
    Boolean(art.isAi) ||
    Boolean(art.isR18) ||
    Boolean(art.metaBadge));
  const topReservedHeight = hasTopBadges ? 30 : 0;
  const minSafeClearance = Math.max(44, height * 0.35);
  const maxOverlayHeight = Math.max(
    36,
    Math.min(
      Math.max(36, height * 0.50),
      height - topReservedHeight - minSafeClearance,
    ),
  );
  const overlayLeft = isTight ? 7 : 10;
  const overlayRight = isTight ? 6 : 8;
  const identityRowWidth = width - overlayLeft - overlayRight - 4 - 32;
  const showBookmarkCount = props.showBookmarkCount !== false && identityRowWidth >= 96;
  const rawStyle = props.infoStyle ?? "overlay";
  const normalizedInfoStyle =
    rawStyle === "classic" || rawStyle === "below"
      ? "classic"
      : rawStyle === "pure" || rawStyle === "minimal"
        ? "pure"
        : "overlay";
  const showTags = props.showTags !== false;
  const tagDisplayMode = (props.tagDisplayMode ?? "FAVORITES_ONLY").toUpperCase();
  const rawTags = art.tags ?? [];
  const filteredTags = !showTags
    ? []
    : tagDisplayMode === "FAVORITES_ONLY"
      ? rawTags.filter((t) => t.kind === "favorite")
      : rawTags;
  const tags = filteredTags;
  const cardRadius = props.cornerRadius ?? 8;
  const compactCount = props.compactBookmarkCount !== false;
  const formattedCount = compactCount
    ? formatBookmarkCount(art.bookmarkCount)
    : String(art.bookmarkCount);
  const previewUrls = art.pagePreviewUrls?.length ? art.pagePreviewUrls : art.carouselCovers ?? [];
  const pageCount = Math.max(art.pageCount ?? 1, previewUrls.length);
  const useCarousel = () => previewUrls.length > 1 && props.enableMultiCarousel !== false;
  const internalPage = signal(0);
  const activePage = () => useCarousel()
    ? Math.max(0, Math.min(previewUrls.length - 1, props.activePage ?? internalPage()))
    : 0;
  const openPage = (page: number) => props.onOpenDetail ? props.onOpenDetail(page) : props.onOpenReader?.(page);
  const maxVisibleTags = isTight ? 1 : (art.maxVisibleTags ?? 2);
  const visibleTags = tags.slice(0, maxVisibleTags);
  const extraTags = Math.max(0, tags.length - maxVisibleTags);
  const relation = art.artistRelation ?? "neutral";
  const tinted = relation === "bookmarked" || (relation === "followed" && props.followTint !== false);
  const checked = relation === "followed" && props.followCheck === true;
  const showIdentity = !!art.artistName && (props.showAuthor !== false || props.showAuthorAvatar === true);
  const artistInitial = art.artistName.length > 0 ? art.artistName.slice(0, 1) : "?";

  const surfaceColor = () => colors().surfaceContainerLow;
  const borderColor = () => {
    const p = hoverP();
    if (p > 0.05) {
      return hexWithAlpha(colors().primary, (props.isDark() ? 0.42 : 0.38) * p);
    }
    return "transparent";
  };

  const primaryContainer = () => hexWithAlpha(colors().primaryContainer, 0.85);
  const primaryContainerSolid = () => colors().primaryContainer;
  const onPrimaryContainer = () => colors().onPrimaryContainer;
  const errorContainer = () => hexWithAlpha(colors().error, 0.85);
  const onErrorContainer = () => colors().onError;
  const heartAccent = () => colors().error;

  return (
    <View
      role="button"
      testID={props.testID}
      accessibilityLabel={art.title}
      onPress={useCarousel() ? undefined : () => openPage(0)}
      onLongPress={!useCarousel() && props.onOpenDetail && props.onOpenReader ? () => props.onOpenReader?.(0) : undefined}
      onMouseEnter={() => {
        internalHovered.set(true);
        const s = pressSpec();
        if (!s.isInstant) configureVenireLayoutSpring("microEffect", s.tier, false);
      }}
      onMouseLeave={() => {
        internalHovered.set(false);
        internalPressed.set(false);
      }}
      style={{
        width,
        height,
        borderRadius: cardRadius,
        borderCurve: "continuous",
        backgroundColor: surfaceColor(),
        borderWidth: props.borderWidth ?? 1,
        borderColor: borderColor(),
        overflow: "hidden",
        cursor: "pointer",
        opacity: enterStyle().opacity,
        transform: resolvePtiloCardTransform(
          hoverP(),
          internalPressed(),
          hoverSpec(),
          { liftPx: 3, hoverScaleDelta: 0.012, pressScale: 0.985 },
        ),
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
            : props.elevation ? [{ x: 0, y: props.elevation, blur: props.elevation * 2,
                color: props.isDark() ? "rgba(0,0,0,0.36)" : "rgba(15,23,42,0.16)" }] : "none",
        transitionProperty:
          hoverSpec().isInstant || !hoverSpec().enableSpatialTransform
            ? "opacity, border-color"
            : "transform, opacity, border-color",
        transitionTimingFunction: PTILO_CARD_NSH_SPRINGS.fastSpatial,
      }}
    >
      {/* Layer 1: Cover Artwork (single full-bleed or Flutter [8, 2] multi-page peek) */}
      {useCarousel() ? (
        <View class="absolute inset-0">
          <PtiloArtworkCarousel
            testID={`artwork-carousel-${art.id}`}
            covers={previewUrls}
            resolve={props.resolvePreview}
            source={props.previewSource}
            peekWidth={props.peekWidth}
            active={activePage}
            select={i => {
              if (props.activePage === undefined) internalPage.set(i);
              props.onPageChange?.(i);
            }}
            open={openPage}
            read={props.onOpenReader}
          />
        </View>
      ) : (
        <ResolvedCoverImage
          cover={art.cover}
          resolve={props.resolvePreview}
          source={props.previewSource}
          onLoad={props.onCoverLoad}
        />
      )}

      {/* Layer 2: Bottom Dark Gradient Scrim (exact 3-stop Dart match) */}
      {normalizedInfoStyle === "overlay" ? (
        <PtiloArtworkScrim
          stops={`${hexWithAlpha(colors().scrim, 0)} ${overlayTopStop}%, ${hexWithAlpha(colors().scrim, 0.60)} 74%, ${hexWithAlpha(colors().scrim, 0.91)} 100%`}
        />
      ) : null}

      {/* Layer 3: Top-Left Badges */}
      {props.showBadges !== false ? <View
        style={{
          position: "absolute",
          top: badgeInset,
          left: badgeInset,
          right: badgeInset,
          pointerEvents: "none",
        }}
      >
        <PtiloArtworkBadgeRow
          followMark={checked && (!showIdentity || normalizedInfoStyle === "pure")}
          rankBadge={art.rankBadge}
          isAnimatedGif={art.isAnimatedGif}
          pageCount={pageCount}
          activePage={activePage()}
          useCarousel={useCarousel()}
          showMultiImageBadge={props.showPageBadge ?? (props.enableMultiCarousel !== false)}
          hasSeries={art.hasSeries}
          isAi={art.isAi}
          showAiBadge={props.showAiBadge !== false}
          isR18={art.isR18}
          metaBadge={art.metaBadge}
          compact={isTight}
          isDark={props.isDark}
        />
      </View> : null}

      {/* Layer 3.5: Center Hover Quick-Reader Button (1:1 Flutter ComicReadButton, Rossi-only opt-in) */}
      {props.showHoverReaderButton === true && props.onOpenReader && props.onOpenDetail && Math.min(width, height) >= 56 ? (() => {
        const shortSide = Math.min(width, height);
        const diameter = Math.round(Math.min(44, Math.max(26, shortSide * 0.32)));
        const hitSize = diameter < 24 ? diameter : Math.max(48, diameter);
        const busy = readerBusy();
        const revealed = busy || hoverP() > 0.05;
        const opacity = busy ? 1 : hoverP();
        const scale = busy ? 1 : 0.82 + 0.18 * hoverP();
        const handleQuickRead = () => {
          if (readerBusy()) return;
          const maybePromise = props.onOpenReader?.(activePage());
          if (maybePromise && typeof (maybePromise as Promise<void>).finally === "function") {
            readerBusy.set(true);
            void (maybePromise as Promise<void>).finally(() => readerBusy.set(false));
          }
        };
        return (
          <View
            class="absolute inset-0 items-center justify-center"
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "box-none",
            }}
          >
            <View
              role="button"
              testID={props.testID ? `${props.testID}-hover-reader` : undefined}
              accessibilityLabel="开始阅读"
              onPress={handleQuickRead}
              style={{
                width: hitSize,
                height: hitSize,
                borderRadius: hitSize,
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                pointerEvents: revealed ? "auto" : "none",
                opacity,
                transform: [{ scale }],
                transitionProperty:
                  hoverSpec().isInstant || !hoverSpec().enableSpatialTransform
                    ? "opacity"
                    : "opacity, transform",
                transitionTimingFunction: PTILO_CARD_NSH_SPRINGS.fastSpatial,
              }}
              activeStyle={{ transform: [{ scale: 0.94 }] }}
            >
              <View
                style={{
                  width: diameter,
                  height: diameter,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: hexWithAlpha(
                    colors().primaryContainer,
                    busy || internalHovered() ? 0.92 : 0.60,
                  ),
                }}
              >
                {busy ? (
                  <LoadingIndicator size={Math.round(Math.min(20, diameter * 0.52))} />
                ) : (
                  <VenireGlyph
                    name={AppGlyphs.play}
                    size={Math.round(diameter * 0.62)}
                    color={() => colors().onPrimaryContainer}
                  />
                )}
              </View>
            </View>
          </View>
        );
      })() : null}

      {/* Layer 4: Bottom Overlay Metadata + Bookmark Action */}
      {normalizedInfoStyle === "pure" ? null : (
      <View
        style={
          normalizedInfoStyle === "classic"
            ? {
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                paddingLeft: 10,
                paddingRight: 8,
                paddingTop: 8,
                paddingBottom: 9,
                backgroundColor: colors().surfaceContainerLow,
                flexDirection: "row",
                alignItems: "flex-end",
              }
            : {
                position: "absolute",
                left: overlayLeft,
                right: overlayRight,
                bottom: isTight ? 5 : 8,
                maxHeight: maxOverlayHeight,
                overflow: "hidden",
                flexDirection: "row",
                alignItems: "flex-end",
              }
        }
      >
        {/* Left Metadata Column */}
        <View style={{ flex: 1, minWidth: 0 }} onPress={useCarousel() ? () => openPage(activePage()) : undefined}>
          {/* Title */}
          {props.showTitle !== false ? <Text ref={props.metadataAnchor?.ref} onLayout={props.metadataAnchor?.measure}
            style={{
              color: normalizedInfoStyle === "classic" ? colors().onSurface : "rgba(255, 255, 255, 1)",
              fontSize: 12.5,
              fontWeight: "700",
              lineHeight: 15.6,
              textOverflow: "ellipsis",
            }}
          >
            {art.title}
          </Text> : null}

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
                    role={props.onTagPress ? "button" : undefined}
                    onPress={props.onTagPress ? () => props.onTagPress?.(tag.name) : undefined}
                    style={{
                      paddingHorizontal: 5,
                      paddingVertical: 1.5,
                      borderRadius: 5,
                      backgroundColor: isFav
                        ? primaryContainer()
                        : isBlk
                          ? errorContainer()
                          : hexWithAlpha(colors().scrim, 0.45),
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
                      }}
                    >
                      {`#${tag.label || tag.name}`}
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
            {showIdentity ? <View ref={props.authorAnchor?.ref} onLayout={props.authorAnchor?.measure}
              role="button"
              accessibilityLabel={art.artistName}
              onPress={() => props.onOpenArtist?.()}
              style={{
                flexDirection: "row",
                alignItems: "center",
                flexShrink: 1,
                minWidth: 0,
                overflow: "hidden",
                borderRadius: tinted ? 14 : 12,
                backgroundColor: tinted
                  ? primaryContainerSolid()
                  : "transparent",
                paddingLeft: tinted ? 2 : 0,
                paddingRight: tinted ? 6 : 2,
                paddingVertical: tinted ? 1.5 : 1,
                columnGap: 4,
              }}
            >
              {props.showAuthorAvatar !== false ? <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: colors().secondaryContainer,
                  borderWidth: 1.2,
                  borderColor: tinted
                    ? colors().primary
                    : "rgba(255, 255, 255, 0.35)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 8.5,
                    fontWeight: "600",
                    color: colors().onSecondaryContainer,
                  }}
                >
                  {artistInitial}
                </Text>
              </View> : null}
              {props.showAuthor !== false ? <Text
                style={{
                  flexShrink: 1,
                  minWidth: 0,
                  fontSize: 10.5,
                  fontWeight: tinted ? "600" : "400",
                  color: tinted
                    ? onPrimaryContainer()
                    : normalizedInfoStyle === "classic"
                      ? colors().onSurfaceVariant
                      : "rgba(255, 255, 255, 0.78)",
                  textOverflow: "ellipsis",
                }}
              >
                {art.artistName}
              </Text> : null}
              {checked ? <Text style={{ fontSize: 11, fontWeight: "700", flexShrink: 0,
                color: tinted ? onPrimaryContainer() : normalizedInfoStyle === "classic" ? colors().primary : "#FFFFFF" }}>✓</Text> : null}
            </View> : null}

            {/* Bookmark Count (hidden when identity row width < 96px, matching Flutter) */}
            {showBookmarkCount ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  flexShrink: 0,
                  columnGap: 2,
                }}
              >
                <MiniFilledHeart color={heartAccent} />
                <Text
                  style={{
                    color: heartAccent(),
                    fontSize: 10,
                    fontWeight: "600",
                    lineHeight: 13,
                  }}
                >
                  {formattedCount}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Right Quick Action: Bookmark Heart */}
        {props.showBookmarkAction !== false ? <View style={{ marginLeft: 4, flexShrink: 0 }}>
          <PtiloBookmarkHeartButton
            bookmarked={props.bookmarked}
            onToggle={props.onToggleBookmark}
            compact
            testID={props.testID ? `${props.testID}-bookmark` : undefined}
            scaleOverride={props.heartScaleOverride}
            motionTier={props.motionTier}
            reducedMotion={props.reducedMotion}
          />
        </View> : null}
      </View>
      )}
    </View>
  );
}
