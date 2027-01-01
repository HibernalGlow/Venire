/**
 * Cover-tinted Bento card (`components.cover_tinted_bento_card`).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_cover_tinted_bento_card.dart`
 *
 * Combines three core contracts:
 * 1. `0.30` cover-seed surface tinting with dark calm & WCAG contrast guardrails (`VenireSurfaceTint`);
 * 2. Continuous-corner superellipse card/cover contours (`VenireSuperellipseSurface`);
 * 3. `nsh-m3@0.3.3` `<Shape shape="cookie12Sided">` rank badge and `<ButtonGroup variant="connected">` actions.
 */

import { computed, signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { ButtonGroup, ButtonGroupItem, Icon, Shape } from "nsh-m3";
import { useVenireMotion } from "./expressive_motion";
import { VENIRE_ENTITY_SHAPES } from "./expressive_shapes";
import { useVenireExpressiveTheme } from "./expressive_theme";
import { VENIRE_SHAPE_TOKENS, VenireSuperellipseSurface } from "./VenireSuperellipse";
import {
  deriveCoverTintedSurface,
  VENIRE_SURFACE_TINT_TOKENS,
  withHexAlpha,
  type VenireTintedSurfacePalette,
} from "./VenireSurfaceTint";

export type VenireCoverTintedBentoVariant = "rankHero" | "rankSubCard" | "feedBentoCard";

export interface VenireCoverTintedBentoAction {
  readonly label?: string;
  readonly iconSource?: string;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

export interface VenireCoverTintedBentoCardProps {
  readonly cover: JSX.Element;
  readonly title: string;
  readonly coverSeedColor?: string | null;
  readonly tintFraction?: number;
  readonly variant?: VenireCoverTintedBentoVariant;
  readonly rankBadgeText?: string | null;
  readonly durationBadgeText?: string | null;
  readonly authorHeader?: JSX.Element;
  readonly subtitle?: string | null;
  readonly metrics?: readonly string[];
  readonly actions?: readonly VenireCoverTintedBentoAction[];
  readonly selected?: boolean;
  readonly onPress?: () => void;
  readonly coverHeight?: number;
  readonly padding?: number;
  readonly testID?: string;
}

export function VenireCoverTintedBentoCard(props: VenireCoverTintedBentoCardProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const pressed = signal(false);

  const variant = () => props.variant ?? "rankHero";
  const isCompact = () => variant() === "rankSubCard";

  const palette = computed<VenireTintedSurfacePalette>(() => {
    const t = theme();
    return deriveCoverTintedSurface({
      baseScheme: t.colors,
      coverSeed: props.coverSeedColor ?? t.colors.primary,
      isDark: t.isDark,
      washFraction: props.tintFraction ?? VENIRE_SURFACE_TINT_TOKENS.coverWashFraction,
    });
  });

  const resolvedPadding = () => props.padding ?? (isCompact() ? 10 : 12);
  const resolvedCoverHeight = () => {
    if (props.coverHeight != null) return props.coverHeight;
    return isCompact() ? 108 : 156;
  };
  const badgeSize = () => (isCompact() ? 36 : 48);
  const coverRadius = () => (isCompact() ? VENIRE_SHAPE_TOKENS.medium : VENIRE_SHAPE_TOKENS.large);

  const cardInner = (
    <VenireSuperellipseSurface
      testID={props.testID}
      radius={VENIRE_SHAPE_TOKENS.extraLarge}
      fillColor={palette().surface}
      borderColor={props.selected ? theme().colors.primary : palette().borderColor}
      borderWidth={props.selected ? 1.8 : 1.0}
      style={{
        padding: resolvedPadding(),
        transform:
          pressed() && motion().tier !== "off" && motion().tier !== "reduced"
            ? [{ scale: 0.99 }]
            : undefined,
      }}
    >
      <View style={{ gap: isCompact() ? 6 : 8 }}>
        {props.authorHeader ? <View style={{ minWidth: 0, flexShrink: 1 }}>{props.authorHeader}</View> : null}

        <VenireSuperellipseSurface
          radius={coverRadius()}
          fillColor={theme().colors.surfaceContainerHighest}
          style={{
            height: resolvedCoverHeight(),
            overflow: "hidden",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <View style={{ width: "100%", height: "100%" }}>{props.cover}</View>

          {props.rankBadgeText ? (
            <View
              style={{
                position: "absolute",
                top: isCompact() ? 6 : 10,
                left: isCompact() ? 6 : 10,
              }}
            >
              <Shape
                shape={VENIRE_ENTITY_SHAPES.honorScoreSelected}
                size={badgeSize()}
                containerColor={theme().isDark ? "primary" : "primaryContainer"}
                contentColor={theme().isDark ? "onPrimary" : "onPrimaryContainer"}
              >
                <Text
                  style={{
                    color: palette().rankBadgeForeground,
                    fontSize: Math.round(badgeSize() * 0.42),
                    fontWeight: "800",
                    lineHeight: Math.round(badgeSize() * 0.46),
                  }}
                >
                  {props.rankBadgeText}
                </Text>
              </Shape>
            </View>
          ) : null}

          {props.durationBadgeText ? (
            <View
              style={{
                position: "absolute",
                right: 8,
                bottom: 8,
                paddingHorizontal: 7,
                paddingVertical: 3,
                borderRadius: VENIRE_SHAPE_TOKENS.small,
                backgroundColor: withHexAlpha(
                  theme().isDark ? theme().colors.surfaceContainerLow : theme().colors.onSurface,
                  0.84,
                ),
              }}
            >
              <Text
                style={{
                  color: theme().isDark ? theme().colors.onSurface : theme().colors.surfaceContainerLow,
                  fontSize: 11,
                  fontWeight: "600",
                }}
              >
                {props.durationBadgeText}
              </Text>
            </View>
          ) : null}
        </VenireSuperellipseSurface>

        <View style={{ gap: 3, minWidth: 0, flexShrink: 1 }}>
          <Text
            class={isCompact() ? "line-clamp-2" : "line-clamp-1"}
            style={{
              color: palette().onSurface,
              fontSize: isCompact() ? 13.5 : 16,
              fontWeight: "700",
              lineHeight: isCompact() ? 17 : 22,
              flexShrink: 1,
            }}
          >
            {props.title}
          </Text>

          {props.subtitle ? (
            <Text
              class="line-clamp-1"
              style={{
                color: palette().onSurfaceVariant,
                fontSize: 12,
                fontWeight: "500",
                lineHeight: 15,
                flexShrink: 1,
              }}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>

        {props.metrics && props.metrics.length > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, minWidth: 0 }}>
            {props.metrics.map((m) => (
              <Text
                style={{
                  color: palette().bandLabelColor,
                  fontSize: 11,
                  fontWeight: "600",
                  flexShrink: 1,
                }}
              >
                {m}
              </Text>
            ))}
          </View>
        ) : null}

        {props.actions && props.actions.length > 0 ? (
          <ButtonGroup variant="connected" size="small" spacing={2} style={{ width: "100%" }}>
            {props.actions.map((action) => (
              <ButtonGroupItem
                label={action.label ?? ""}
                leadingIcon={
                  action.iconSource ? <Icon source={action.iconSource} size={15} /> : undefined
                }
                selected={Boolean(action.selected)}
                disabled={Boolean(action.disabled)}
                onPress={action.onPress}
                style={{ flex: 1 }}
              />
            ))}
          </ButtonGroup>
        ) : null}
      </View>
    </VenireSuperellipseSurface>
  );

  if (!props.onPress) return cardInner;

  return (
    <Button
      onPress={() => {
        if (pressed()) return;
        pressed.set(true);
        try {
          props.onPress?.();
        } finally {
          pressed.set(false);
        }
      }}
      accessibilityLabel={`${props.title}${props.selected ? "（已选中）" : ""}`}
      accessibilityState={{ selected: props.selected === true }}
      style={{ padding: 0, backgroundColor: "transparent", borderWidth: 0 }}
    >
      {cardInner}
    </Button>
  );
}
