/**
 * Atomic 1:1 port of `PtiloHotTagClusterCard` (`ptilo_feed_tag_and_article_cards.dart`).
 *
 * Layout:
 * - Multi-preview (>=2): Row with `flex: 2` primary tile (`radius 14`) + `flex: 1` secondary
 *   tiles (`radius 12`), `4px` gap.
 * - Single/empty preview: full-bleed tile (`radius 14`) with Energy fallback gradient.
 * - `5px` gap -> `zh` (`12px`, `700`, 1 line ellipsis) -> `jp` (`10px`, `onSurfaceVariant`, 1 line).
 * - Desktop hover lift: `translateY: -2px` under unified `overlayPopover` / `fastSpatial`
 *   (critically damped), with tactile press (`0.985`) & `reducedMotion` degradation.
 */

import { Canvas, Image, signal, Text, View, type ImageAsset } from "nsh";
import {
  configureVenireLayoutSpring,
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  PTILO_CARD_NSH_SPRINGS,
  resolvePtiloCardEnterStyle,
  resolvePtiloCardMotionSpec,
  resolvePtiloCardProgress,
  resolvePtiloCardTransform,
} from "./PtiloCardMotion";

export type PtiloTagAccentFamily = "blue" | "red" | "yellow" | "green";

export interface PtiloTrendingTagCardProps {
  readonly zh: string;
  readonly jp: string;
  readonly previews: readonly (string | ImageAsset)[];
  readonly accentFamily?: PtiloTagAccentFamily;
  readonly width?: number;
  readonly height?: number;
  readonly isDark: () => boolean;
  /** Optional controlled hover progress `[0..1]` for parity / filmstrip testing. */
  readonly hoverProgress?: () => number;
  /** Optional controlled enter progress `[0..1]` for waterfall stagger testing. */
  readonly enterProgress?: () => number;
  /** Optional waterfall card index used for capped enter stagger delay. */
  readonly cardIndex?: number;
  /** Optional explicit motion tier override. */
  readonly motionTier?: () => VenireMotionTier;
  /** Optional explicit reducedMotion override for tests & a11y preview. */
  readonly reducedMotion?: () => boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

const ACCENT_FALLBACKS: Record<PtiloTagAccentFamily, readonly [string, string]> = {
  blue: ["#3186FF", "#5CC8FF"],
  red: ["#FF443B", "#FF5E99"],
  yellow: ["#FFCA00", "#FFC4F0"],
  green: ["#00B853", "#6CD4FF"],
};

function PreviewTile(props: {
  source?: string | ImageAsset;
  radius: number;
  flex: number;
  fallback: readonly [string, string];
}) {
  return (
    <View
      style={{
        flex: props.flex,
        height: "100%",
        borderRadius: props.radius,
        borderCurve: "continuous",
        overflow: "hidden",
      }}
    >
      {props.source ? (
        <Image
          src={props.source}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : (
        <Canvas
          style={{ width: "100%", height: "100%" }}
          draw={(ctx, size) => {
            const g = ctx.createLinearGradient(0, 0, 0, size.height);
            g.addColorStop(0, props.fallback[0]);
            g.addColorStop(1, props.fallback[1]);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size.width, size.height);
          }}
        />
      )}
    </View>
  );
}

export function PtiloTrendingTagCard(props: PtiloTrendingTagCardProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const internalHovered = signal(false);
  const internalPressed = signal(false);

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

  const fallback = ACCENT_FALLBACKS[props.accentFamily ?? "blue"];
  const items = props.previews.slice(0, 3);
  const width = props.width ?? 168;
  const height = props.height ?? 116;

  return (
    <View
      role="button"
      testID={props.testID}
      accessibilityLabel={`${props.zh} ${props.jp}`}
      onPress={() => props.onPress?.()}
      onPressIn={() => {
        internalPressed.set(true);
        const s = pressSpec();
        if (!s.isInstant) configureVenireLayoutSpring("microEffect", s.tier, false);
      }}
      onPressOut={() => internalPressed.set(false)}
      onMouseEnter={() => internalHovered.set(true)}
      onMouseLeave={() => {
        internalHovered.set(false);
        internalPressed.set(false);
      }}
      style={{
        width,
        height,
        flexDirection: "column",
        cursor: "pointer",
        opacity: enterStyle().opacity,
        transform: resolvePtiloCardTransform(
          hoverP(),
          internalPressed(),
          hoverSpec(),
          { liftPx: 2, hoverScaleDelta: 0.008, pressScale: 0.985 },
        ),
        transitionProperty: hoverSpec().isInstant || !hoverSpec().enableSpatialTransform ? "opacity" : "transform, opacity",
        transitionTimingFunction: PTILO_CARD_NSH_SPRINGS.fastSpatial,
      }}
    >
      {/* Collage / Single Cover Area */}
      <View
        style={{
          flex: 1,
          minHeight: 0,
          flexDirection: "row",
          columnGap: 4,
          borderRadius: 14,
          borderCurve: "continuous",
          boxShadow:
            hoverP() > 0.01
              ? [
                  {
                    x: 0,
                    y: Math.round(3 * hoverP()),
                    blur: Math.round(8 * hoverP()),
                    color: props.isDark()
                      ? `rgba(0, 0, 0, ${(0.30 * hoverP()).toFixed(3)})`
                      : `rgba(15, 23, 42, ${(0.12 * hoverP()).toFixed(3)})`,
                  },
                ]
              : "none",
        }}
      >
        {items.length >= 2 ? (
          items.map((src, idx) => (
            <PreviewTile
              source={src}
              radius={idx === 0 ? 14 : 12}
              flex={idx === 0 ? 2 : 1}
              fallback={fallback}
            />
          ))
        ) : (
          <PreviewTile
            source={items[0]}
            radius={14}
            flex={1}
            fallback={fallback}
          />
        )}
      </View>

      {/* 5px gap + zh/jp labels (aligned to Flutter 4-Panel baseline) */}
      <View style={{ height: 5 }} />
      <Text
        style={{
          fontSize: 12,
          fontWeight: "700",
          lineHeight: 14,
          color: theme().colors.onSurface,
          textOverflow: "ellipsis",
        }}
      >
        {props.zh}
      </Text>
      <Text
        style={{
          fontSize: 10,
          fontWeight: "400",
          lineHeight: 12,
          color: theme().colors.onSurfaceVariant,
          textOverflow: "ellipsis",
        }}
      >
        {props.jp}
      </Text>
    </View>
  );
}
