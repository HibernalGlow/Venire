/**
 * Unified Venire Widget Card Shell (ADR-0027 Content-first Spatial Widgets).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_widget_grid/lib/src/venire_widget_card_shell.dart`
 *
 * Layer 1 · Content Surface: `card` / `tinted` / `borderless` / `transparent` / `expressiveShape`,
 * plus `ambient` / `minimal` / `header` chrome modes.
 * Layer 2 · Interaction Overlay: floating edit pill for `ambient` mode so edit chrome never
 * shifts or reflows live card content.
 */

import { computed, context, Scroll, Text, View, type Accessor, type JSX } from "nsh";
import { Button as BaseButton } from "nsh/base";
import { Icon, IconButton, Shape, type ColorRole, type MaterialShape } from "nsh-m3";
import {
  CHEVRON_RIGHT,
  MORE_VERT as DRAG_HANDLE,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  resolveExpressiveShape,
  useVenireExpressiveTheme,
  VenireSuperellipseSurface,
  type VenireResolvedColors,
} from "../expressive";
import type { WidgetAccentRole, WidgetChromeMode, WidgetSurfaceStyle } from "./widget_contract";

export const VenireWidgetInspectContext = context<(() => void) | null>(null);

export const VenireWidgetShapeSeedContext = context<Accessor<number>>(() => 0);

export interface WidgetAccentColors {
  readonly bg: string;
  readonly fg: string;
}

export interface WidgetAccentColorRoles {
  readonly container: ColorRole;
  readonly content: ColorRole;
}

export function resolveWidgetAccentColors(
  colors: VenireResolvedColors,
  role: WidgetAccentRole,
): WidgetAccentColors {
  switch (role) {
    case "primary":
      return { bg: colors.primaryContainer, fg: colors.onPrimaryContainer };
    case "secondary":
      return { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer };
    case "tertiary":
      return { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer };
    case "neutral":
      return { bg: colors.surfaceContainerHighest, fg: colors.onSurfaceVariant };
  }
}

export function resolveWidgetAccentColorRoles(role: WidgetAccentRole): WidgetAccentColorRoles {
  switch (role) {
    case "primary":
      return { container: "primaryContainer", content: "onPrimaryContainer" };
    case "secondary":
      return { container: "secondaryContainer", content: "onSecondaryContainer" };
    case "tertiary":
      return { container: "tertiaryContainer", content: "onTertiaryContainer" };
    case "neutral":
      return { container: "surfaceContainerHighest", content: "onSurfaceVariant" };
  }
}

function appendHexAlpha(color: string, alpha: number): string {
  const trimmed = color.trim();
  if (!trimmed.startsWith("#")) return trimmed;
  const hex = trimmed.slice(1);
  if (hex.length !== 6) return trimmed;
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `#${hex}${a}`;
}

export interface VenireWidgetCardShellProps {
  readonly icon?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly badgeText?: string;
  readonly accentRole?: WidgetAccentRole;
  readonly iconShape?: MaterialShape | null;
  readonly surfaceStyle?: WidgetSurfaceStyle;
  readonly chromeMode?: WidgetChromeMode;
  readonly surfaceShape?: MaterialShape | null;
  readonly shapeToken?: string;
  readonly seedKey?: string;
  readonly widthDp?: number;
  readonly heightDp?: number;
  readonly isEditing?: boolean;
  readonly onCardTap?: () => void;
  readonly trailing?: JSX.Element;
  readonly onOpenFullView?: () => void;
  readonly openFullViewTooltip?: string;
  readonly extraTrailing?: JSX.Element;
  readonly editControls?: JSX.Element;
  readonly onInspect?: () => void;
  readonly badgeUsesAccent?: boolean;
  readonly hideBadgeWhenEditing?: boolean;
  readonly expandBody?: boolean;
  readonly padding?: number;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

export function VenireWidgetCardShell(props: VenireWidgetCardShellProps) {
  const theme = useVenireExpressiveTheme();
  const inheritedInspect = VenireWidgetInspectContext();
  const inheritedShuffleSeed = VenireWidgetShapeSeedContext();

  const surfaceStyle = computed<WidgetSurfaceStyle>(() => props.surfaceStyle ?? "card");
  const chromeMode = computed<WidgetChromeMode>(() => props.chromeMode ?? "header");
  const accentRole = computed<WidgetAccentRole>(() => props.accentRole ?? "neutral");
  const isEditing = computed<boolean>(() => Boolean(props.isEditing));
  const isAmbient = computed<boolean>(() => chromeMode() === "ambient");
  const isMinimal = computed<boolean>(() => chromeMode() === "minimal");
  const isFrameless = computed<boolean>(
    () => surfaceStyle() === "borderless" || surfaceStyle() === "transparent",
  );
  const expandBody = computed<boolean>(() => props.expandBody !== false);

  const accentColors = computed(() => resolveWidgetAccentColors(theme().colors, accentRole()));
  const accentRoles = computed(() => resolveWidgetAccentColorRoles(accentRole()));

  const effectiveShape = computed<MaterialShape | null>(() => {
    if (props.surfaceShape) return props.surfaceShape;
    const resolved = resolveExpressiveShape(props.shapeToken, {
      seedKey: props.seedKey ?? props.title,
      shuffleSeed: inheritedShuffleSeed(),
    });
    if (resolved) return resolved;
    return props.iconShape === undefined ? "cookie7Sided" : props.iconShape;
  });

  const surfaceColor = computed<string>(() => {
    const c = theme().colors;
    switch (surfaceStyle()) {
      case "card":
        return c.surfaceContainerLow;
      case "tinted":
        return appendHexAlpha(accentColors().bg, 0.92);
      case "borderless":
        return isEditing() ? appendHexAlpha(c.primaryContainer, 0.14) : "transparent";
      case "transparent":
        return isEditing() ? appendHexAlpha(c.primaryContainer, 0.1) : "transparent";
      case "expressiveShape":
        return accentColors().bg;
    }
  });

  const borderColor = computed<string>(() => {
    const c = theme().colors;
    if (isEditing()) return appendHexAlpha(c.primary, 0.72);
    if (surfaceStyle() === "card") return appendHexAlpha(c.outlineVariant, 0.3);
    return "transparent";
  });

  const borderWidth = computed<number>(() => {
    if (isEditing()) return 1.5;
    return surfaceStyle() === "card" ? 1 : 0;
  });

  const bodyPadding = computed<number>(() => {
    if (isFrameless()) return isEditing() ? 10 : 2;
    return props.padding ?? 14;
  });

  const squareSide = computed<number>(() => {
    const w = props.widthDp && props.widthDp > 0 ? props.widthDp : 160;
    const h = props.heightDp && props.heightDp > 0 ? props.heightDp : 160;
    return Math.max(72, Math.min(w, h));
  });

  const inspectHandler = () => {
    const fn = props.onInspect ?? inheritedInspect;
    if (fn) fn();
  };

  const hasInspect = () => Boolean(props.onInspect ?? inheritedInspect);

  const showBadge = () =>
    Boolean(props.badgeText) && (props.hideBadgeWhenEditing === false || !isEditing());

  const renderTrailing = () => {
    if (isEditing() && props.editControls) {
      return (
        <View style={{ flexShrink: 1, maxWidth: "100%" }}>
          {props.editControls}
        </View>
      );
    }
    if (props.trailing) return props.trailing;
    if (!props.extraTrailing && !props.onOpenFullView) return null;
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 }}>
        {props.extraTrailing}
        {props.onOpenFullView ? (
          <IconButton
            accessibilityLabel={props.openFullViewTooltip ?? `打开${props.title}`}
            variant="tonal"
            size="extraSmall"
            onPress={props.onOpenFullView}
          >
            <Icon source={CHEVRON_RIGHT} size={16} />
          </IconButton>
        ) : null}
      </View>
    );
  };

  const renderHeader = () => {
    const iconSrc = props.icon ?? TUNE;
    const isTinted = surfaceStyle() === "tinted";
    if (isMinimal()) {
      const minimalShape = effectiveShape() ?? "clover4Leaf";
      return (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 7,
            marginBottom: 8,
          }}
        >
          <View style={{ width: 22, height: 22, alignItems: "center", justifyContent: "center" }}>
            <Shape
              shape={minimalShape}
              size={22}
              containerColor={isTinted ? "surface" : accentRoles().container}
              contentColor={accentRoles().content}
            >
              <Icon source={iconSrc} size={13} color={accentColors().fg} />
            </Shape>
          </View>
          <Text
            class="line-clamp-1"
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 13,
              fontWeight: "800",
              color: isTinted ? accentColors().fg : theme().colors.onSurface,
            }}
          >
            {props.title}
          </Text>
          {showBadge() ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: isTinted
                  ? appendHexAlpha(theme().colors.surface, 0.65)
                  : accentColors().bg,
              }}
            >
              <Text
                class="line-clamp-1"
                style={{
                  fontSize: 11,
                  fontWeight: "800",
                  color: accentColors().fg,
                }}
              >
                {props.badgeText}
              </Text>
            </View>
          ) : null}
          {renderTrailing()}
        </View>
      );
    }

    const headerShape = effectiveShape();
    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          marginBottom: 10,
        }}
      >
        {headerShape ? (
          <View style={{ width: 32, height: 32, alignItems: "center", justifyContent: "center" }}>
            <Shape
              shape={headerShape}
              size={32}
              containerColor={accentRoles().container}
              contentColor={accentRoles().content}
            >
              <Icon source={iconSrc} size={16} color={accentColors().fg} />
            </Shape>
          </View>
        ) : (
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 10,
              backgroundColor: accentColors().bg,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={iconSrc} size={16} color={accentColors().fg} />
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            class="line-clamp-1"
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: theme().colors.onSurface,
            }}
          >
            {props.title}
          </Text>
          {props.subtitle ? (
            <Text
              class="line-clamp-1"
              style={{
                fontSize: 11,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>
        {showBadge() ? (
          <View
            style={{
              paddingHorizontal: 9,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: props.badgeUsesAccent
                ? accentColors().bg
                : theme().colors.surfaceContainerHigh,
            }}
          >
            <Text
              class="line-clamp-1"
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: props.badgeUsesAccent
                  ? accentColors().fg
                  : theme().colors.onSurfaceVariant,
              }}
            >
              {props.badgeText}
            </Text>
          </View>
        ) : null}
        {renderTrailing()}
      </View>
    );
  };

  const renderContent = () => (
    <View
      style={{
        position: "relative",
        flex: expandBody() ? 1 : undefined,
      }}
    >
      <View
        style={{
          flex: expandBody() ? 1 : undefined,
          opacity: isEditing() ? 0.92 : 1,
          pointerEvents: isEditing() ? "none" : "auto",
        }}
      >
        {props.children}
      </View>
      {isEditing() && hasInspect() ? (
        <BaseButton
          accessibilityLabel={`检查 ${props.title}`}
          onPress={inspectHandler}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "transparent",
          }}
        />
      ) : null}
    </View>
  );

  const renderBody = () => (
    <View
      style={{
        flex: expandBody() ? 1 : undefined,
        padding: bodyPadding(),
      }}
    >
      {
        isAmbient() ? (
          renderContent()
        ) : (
          <View style={{ flex: expandBody() ? 1 : undefined }}>
            {renderHeader()}
            {renderContent()}
          </View>
        )
      }
    </View>
  );

  const renderAmbientOverlay = () => {
    if (!isEditing() || !isAmbient()) return null;
    // Keep all actions on a single line even on a phone's half-width slot.
    if (props.editControls && (props.widthDp ?? 0) < 330) {
      return <View testID={"widget-compact-tools-" + props.seedKey} accessibilityLabel={props.title}
        style={{ position: "absolute", top: 5, left: 5, right: 5, height: 36, borderRadius: 18,
          overflow: "hidden", backgroundColor: appendHexAlpha(theme().colors.surfaceContainerHighest, 0.94) }}>
        <Scroll horizontal style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: 4, alignItems: "center", flexDirection: "row" }}>{props.editControls}</View>
        </Scroll>
      </View>;
    }
    return (
      <View
        style={{
          position: "absolute",
          left: 6,
          right: 6,
          top: 6,
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "flex-start",
        }}
      >
        <View
          style={{
            maxWidth: "100%",
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 2,
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 999,
            backgroundColor: appendHexAlpha(theme().colors.surfaceContainerHighest, 0.94),
          }}
        >
          <Icon source={DRAG_HANDLE} size={13} color={theme().colors.primary} />
          <Text
            class="line-clamp-1"
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            {props.title}
          </Text>
          {props.editControls}
        </View>
      </View>
    );
  };

  const renderNonShapeSurface = () => (
    <VenireSuperellipseSurface
      radius={24}
      fillColor={surfaceColor()}
      borderColor={borderColor()}
      borderWidth={borderWidth()}
      style={{
        flex: expandBody() ? 1 : undefined,
        overflow: isFrameless() && !isEditing() ? "visible" : "hidden",
        borderRadius: 24,
      }}
    >
      { (
        <View
          style={{
            position: "relative",
            flex: expandBody() ? 1 : undefined,
          }}
        >
          {surfaceStyle() === "tinted" && effectiveShape() ? (
            <View
              accessibilityElementsHidden={true}
              style={{
                position: "absolute",
                right: -22,
                bottom: -24,
                opacity: 0.08,
                pointerEvents: "none",
              }}
            >
              <Shape
                shape={effectiveShape()!}
                size={108}
                containerColor={accentRoles().content}
                contentColor={accentRoles().container}
              />
            </View>
          ) : null}
          {renderBody()}
        </View>
      )}
    </VenireSuperellipseSurface>
  );

  const renderExpressiveSurface = () => {
    const shapeKind = effectiveShape() ?? "clover4Leaf";
    const side = squareSide();
    return (
      <View
        style={{
          flex: expandBody() ? 1 : undefined,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 24,
          backgroundColor: isEditing()
            ? appendHexAlpha(theme().colors.primaryContainer, 0.08)
            : "transparent",
          borderWidth: isEditing() ? 1.5 : 0,
          borderColor: isEditing() ? borderColor() : "transparent",
        }}
      >
        <View style={{ position: "relative", width: side, height: side, alignItems: "center", justifyContent: "center" }}>
          <Shape
            shape={shapeKind}
            size={side}
            containerColor={accentRoles().container}
            contentColor={accentRoles().content}
          />
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: "center",
              justifyContent: "center",
              padding: 12,
            }}
          >
            {renderBody()}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View
      testID={props.testID}
      onContextMenu={hasInspect() ? inspectHandler : undefined}
      style={{
        position: "relative",
        flex: expandBody() ? 1 : undefined,
        width: "100%",
        height: expandBody() ? "100%" : undefined,
      }}
    >
      {
        surfaceStyle() === "expressiveShape" ? renderExpressiveSurface() : renderNonShapeSurface()
      }
      {
        !isEditing() && props.onCardTap && isAmbient() ? (
          <BaseButton
            accessibilityLabel={props.title}
            onPress={props.onCardTap}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "transparent",
            }}
          />
        ) : null
      }
      { renderAmbientOverlay()}
    </View>
  );
}
