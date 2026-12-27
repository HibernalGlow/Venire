/**
 * Atomic 1:1 port of `_buildCardBadges` & `_CornerBadge`
 * (`ptilo_feed_card_metadata.dart` & `ptilo_feed_cards.dart`).
 *
 * Renders top-left corner badges in exact Dart precedence order:
 * Rank (`#N`) -> Animated GIF (`▶ GIF`) -> Page Count (`NP` / `1/NP`) ->
 * Series (`系列`) -> AI (`AI`) -> R-18 (`R-18`) -> Custom `metaBadge`.
 */

import { Canvas, Text, View } from "nsh";

export interface PtiloArtworkBadgeRowProps {
  readonly rankBadge?: number;
  readonly isAnimatedGif?: boolean;
  readonly pageCount?: number;
  readonly activePage?: number;
  readonly useCarousel?: boolean;
  readonly hasSeries?: boolean;
  readonly isAi?: boolean;
  readonly isR18?: boolean;
  readonly metaBadge?: string;
  readonly compact?: boolean;
  readonly isDark: () => boolean;
}

interface BadgeColors {
  readonly primary: string;
  readonly onPrimary: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiaryContainer: string;
  readonly onTertiaryContainer: string;
  readonly errorContainer: string;
  readonly onErrorContainer: string;
}

function resolveBadgeColors(dark: boolean): BadgeColors {
  if (dark) {
    return {
      primary: "#A8C7FA",
      onPrimary: "#062E6F",
      secondaryContainer: "#23262C",
      onSecondaryContainer: "#E3E6EC",
      tertiaryContainer: "#382B4C",
      onTertiaryContainer: "#E8DAFF",
      errorContainer: "#690005",
      onErrorContainer: "#FFDAD6",
    };
  }
  return {
    primary: "#1A73E8",
    onPrimary: "#FFFFFF",
    secondaryContainer: "#E7E9EF",
    onSecondaryContainer: "#181A1F",
    tertiaryContainer: "#EDE2FF",
    onTertiaryContainer: "#2B1848",
    errorContainer: "#FFDAD6",
    onErrorContainer: "#410002",
  };
}

function GifPlayGlyph() {
  return (
    <Canvas
      style={{ width: 11, height: 11 }}
      draw={(ctx, size) => {
        const s = Math.min(size.width, size.height);
        const u = s / 11;
        ctx.fillStyle = "#FFFFFF";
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
        <View style={{ marginRight: 2.5 }}>
          <GifPlayGlyph />
        </View>
      ) : null}
      <Text
        style={{
          color: props.foreground(),
          fontSize: 10.5,
          fontWeight: "700",
          lineHeight: 13,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function PtiloArtworkBadgeRow(props: PtiloArtworkBadgeRowProps) {
  const colors = () => resolveBadgeColors(props.isDark());
  const pageCount = props.pageCount ?? 1;
  const showPage = pageCount > 1;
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
        columnGap: props.compact ? 3 : 4,
        rowGap: 3,
      }}
    >
      {props.rankBadge !== undefined ? (
        <CornerBadge
          label={`#${props.rankBadge}`}
          background={() => colors().primary}
          foreground={() => colors().onPrimary}
        />
      ) : null}

      {props.isAnimatedGif ? (
        <CornerBadge
          label="GIF"
          showPlayIcon
          background={() => "rgba(0, 0, 0, 0.72)"}
          foreground={() => "#FFFFFF"}
        />
      ) : null}

      {showPage ? (
        <CornerBadge
          label={pageLabel()}
          background={() => "rgba(0, 0, 0, 0.62)"}
          foreground={() => "#FFFFFF"}
        />
      ) : null}

      {props.hasSeries ? (
        <CornerBadge
          label="系列"
          background={() => colors().secondaryContainer}
          foreground={() => colors().onSecondaryContainer}
        />
      ) : null}

      {props.isAi ? (
        <CornerBadge
          label="AI"
          background={() => colors().tertiaryContainer}
          foreground={() => colors().onTertiaryContainer}
        />
      ) : null}

      {props.isR18 ? (
        <CornerBadge
          label="R-18"
          background={() => colors().errorContainer}
          foreground={() => colors().onErrorContainer}
        />
      ) : null}

      {props.metaBadge ? (
        <CornerBadge
          label={props.metaBadge}
          background={() =>
            props.isDark()
              ? "rgba(35, 38, 44, 0.94)"
              : "rgba(231, 233, 239, 0.94)"
          }
          foreground={() => colors().onSecondaryContainer}
        />
      ) : null}
    </View>
  );
}
