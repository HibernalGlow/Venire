/**
 * Atomic 1:1 port of `_buildCardBadges` & `_CornerBadge`
 * (`ptilo_feed_card_metadata.dart` & `ptilo_feed_cards.dart`).
 *
 * Renders top-left corner badges in exact Dart precedence order:
 * Rank (`#N`) -> Animated GIF (`▶ GIF`) -> Page Count (`NP` / `1/NP`) ->
 * Series (`系列`) -> AI (`AI`) -> R-18 (`R-18`) -> Custom `metaBadge`.
 * Reads semantic M3E colors directly from `VenireExpressiveThemeProvider`.
 */

import { Canvas, Text, View } from "nsh";
import { Shape } from "nsh-m3";
import { VENIRE_ENTITY_SHAPES } from "../expressive/expressive_shapes";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloArtworkBadgeRowProps {
  readonly followMark?: boolean;
  readonly rankBadge?: number;
  readonly isAnimatedGif?: boolean;
  readonly pageCount?: number;
  readonly activePage?: number;
  readonly useCarousel?: boolean;
  readonly showMultiImageBadge?: boolean;
  readonly hasSeries?: boolean;
  readonly isAi?: boolean;
  readonly showAiBadge?: boolean;
  readonly isR18?: boolean;
  readonly metaBadge?: string;
  readonly compact?: boolean;
  readonly isDark: () => boolean;
}

function parseHexRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(35, 38, 44, ${alpha.toFixed(2)})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha.toFixed(2)})`;
}

function GifPlayGlyph(props: { readonly color: () => string }) {
  return (
    <Canvas
      style={{ width: 11, height: 11 }}
      draw={(ctx, size) => {
        const s = Math.min(size.width, size.height);
        const u = s / 11;
        ctx.fillStyle = props.color();
        ctx.beginPath();
        ctx.moveTo(2.4 * u, 1.8 * u);
        ctx.lineTo(9.2 * u, 5.5 * u);
        ctx.lineTo(2.4 * u, 9.2 * u);
        ctx.closePath();
        ctx.fill();
      }}
    />
  );
}

function CornerBadge(props: {
  label: string;
  background: () => string;
  foreground: () => string;
  showPlayIcon?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 8,
        borderCurve: "continuous",
        backgroundColor: props.background(),
      }}
    >
      {props.showPlayIcon ? (
        <View style={{ marginRight: 3 }}>
          <GifPlayGlyph color={props.foreground} />
        </View>
      ) : null}
      <Text
        style={{
          color: props.foreground(),
          fontSize: 10.5,
          fontWeight: "700",
          lineHeight: 12.5,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

function TopRankCookieBadge(props: {
  readonly rank: number;
  readonly compact?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const size = () => (props.compact ? 30 : 38);
  const containerRole = (): "primary" | "secondary" | "tertiary" =>
    props.rank === 1 ? "primary" : props.rank === 2 ? "secondary" : "tertiary";
  const contentRole = (): "onPrimary" | "onSecondary" | "onTertiary" =>
    props.rank === 1 ? "onPrimary" : props.rank === 2 ? "onSecondary" : "onTertiary";
  const textColor = () =>
    props.rank === 1
      ? colors().onPrimary
      : props.rank === 2
        ? colors().onSecondary
        : colors().onTertiary;

  return (
    <Shape
      shape={VENIRE_ENTITY_SHAPES.honorScoreSelected}
      size={size()}
      containerColor={containerRole()}
      contentColor={contentRole()}
    >
      <Text
        style={{
          color: textColor(),
          fontSize: props.compact ? 12 : 14,
          fontWeight: "800",
          lineHeight: props.compact ? 14 : 16,
        }}
      >
        {String(props.rank)}
      </Text>
    </Shape>
  );
}

export function PtiloArtworkBadgeRow(props: PtiloArtworkBadgeRowProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const pageCount = props.pageCount ?? 1;
  const showPage = pageCount > 1 && props.showMultiImageBadge !== false;
  const showAi = Boolean(props.isAi) && props.showAiBadge !== false;
  const pageLabel = () => {
    const active = Math.max(1, Math.min(pageCount, (props.activePage ?? 0) + 1));
    return props.useCarousel ? `${active}/${pageCount}P` : `${pageCount}P`;
  };

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: props.compact ? 3 : 5,
        rowGap: 3,
      }}
    >
      {props.followMark ? <CornerBadge label="✓" background={() => colors().primaryContainer}
        foreground={() => colors().onPrimaryContainer} /> : null}
      {props.rankBadge !== undefined ? (
        props.rankBadge >= 1 && props.rankBadge <= 3 ? (
          <TopRankCookieBadge rank={props.rankBadge} compact={props.compact} />
        ) : (
          <CornerBadge
            label={`#${props.rankBadge}`}
            background={() => parseHexRgba(colors().scrim, 0.68)}
            foreground={() => colors().inverseOnSurface}
          />
        )
      ) : null}

      {props.isAnimatedGif ? (
        <CornerBadge
          label="GIF"
          showPlayIcon
          background={() => parseHexRgba(colors().scrim, 0.72)}
          foreground={() => colors().inverseOnSurface}
        />
      ) : null}

      {showPage ? (
        <CornerBadge
          label={pageLabel()}
          background={() => parseHexRgba(colors().scrim, 0.62)}
          foreground={() => colors().inverseOnSurface}
        />
      ) : null}

      {props.hasSeries ? (
        <CornerBadge
          label="系列"
          background={() => colors().secondaryContainer}
          foreground={() => colors().onSecondaryContainer}
        />
      ) : null}

      {showAi ? (
        <CornerBadge
          label="AI"
          background={() => colors().tertiaryContainer}
          foreground={() => colors().onTertiaryContainer}
        />
      ) : null}

      {props.isR18 ? (
        <CornerBadge
          label="R-18"
          background={() => colors().error}
          foreground={() => colors().onError}
        />
      ) : null}

      {props.metaBadge ? (
        <CornerBadge
          label={props.metaBadge}
          background={() => parseHexRgba(colors().secondaryContainer, 0.94)}
          foreground={() => colors().onSecondaryContainer}
        />
      ) : null}
    </View>
  );
}
