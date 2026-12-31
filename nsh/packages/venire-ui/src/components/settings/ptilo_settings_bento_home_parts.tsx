/**
 * Sub-cards and shared primitives split from `ptilo_settings_bento_home.tsx`.
 */

import { Shape, type MaterialShape, type ColorRole } from "nsh-m3";
import { Text, View, type JSX } from "nsh";
import { BentoTileSurface } from "../detail/bento_detail_surfaces_parity";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import type { Scope } from "../../ptiloBindings";

export interface MiniPillProps {
  readonly scope?: Scope;
  readonly text?: string;
  readonly backgroundColor?: string;
  readonly color?: string;
}

export function Tree__MiniPill_build(props: MiniPillProps = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        maxWidth: "100%",
        flexShrink: 1,
        backgroundColor: props.backgroundColor ?? theme().colors.primaryContainer,
      }}
    >
      <Text
        style={{
          numberOfLines: 1,
          textOverflow: "ellipsis",
          fontSize: 10,
          fontWeight: "700",
          flexShrink: 1,
          color: props.color ?? theme().colors.onPrimaryContainer,
        }}
      >
        {props.text ?? ""}
      </Text>
    </View>
  );
}

export interface BadgeIconProps {
  readonly scope?: Scope;
  readonly icon?: VenireGlyphName;
  readonly size?: number;
  readonly backgroundColor?: string;
  readonly color?: string;
  readonly selected?: boolean;
}

const badgeShapes: Partial<Record<VenireGlyphName, MaterialShape>> = {
  bookmark: "clover4Leaf", translate: "softBurst", gavel: "cookie7Sided",
  networkCheck: "cookie9Sided", download: "arch", apps: "clover4Leaf",
  shield: "sunny", bug: "softBurst", play: "cookie7Sided", cloudSync: "flower",
};

export function Tree__BadgeIcon_build(props: BadgeIconProps = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const size = props.size ?? 38;
  const icon = props.icon ?? "settings";
  const c = theme().colors;
  const tone: ColorRole = props.backgroundColor === c.secondaryContainer ? "secondaryContainer"
    : props.backgroundColor === c.tertiaryContainer ? "tertiaryContainer"
      : props.backgroundColor === c.error ? "error" : "primaryContainer";
  return (
    <Shape shape={badgeShapes[icon] ?? "cookie9Sided"} size={size} containerColor={tone}>
      <VenireGlyph name={icon} size={Math.round(size * 0.48)}
        color={() => props.color ?? c.onPrimaryContainer} />
    </Shape>
  );
}

export interface CompactTrioTileProps {
  readonly scope?: Scope;
  readonly icon?: VenireGlyphName;
  readonly title?: string;
  readonly caption?: string;
  readonly backgroundColor?: string;
  readonly color?: string;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree__CompactTrioTile_build(
  props: CompactTrioTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const title = props.title ?? "";
  const caption = props.caption ?? "";
  const a11yLabel = caption ? `${title}，${caption}` : title;

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={a11yLabel}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.surfaceContainerHigh}
      layout={{
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 8,
        paddingVertical: 10,
        alignItems: "center",
        justifyContent: "center",
        rowGap: 5,
      }}
    >
      <Tree__BadgeIcon_build
        icon={props.icon}
        size={38}
        backgroundColor={props.backgroundColor}
        color={props.color}
        selected={props.selected ?? false}
      />
      <Text
        style={{
          numberOfLines: 1,
          textOverflow: "ellipsis",
          fontSize: 12,
          fontWeight: "800",
          flexShrink: 1,
          textAlign: "center",
          color: theme().colors.onSurface,
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          numberOfLines: 1,
          textOverflow: "ellipsis",
          fontSize: 10,
          flexShrink: 1,
          textAlign: "center",
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {caption}
      </Text>
    </BentoTileSurface>
  );
}

export interface BentoStatusTileProps {
  readonly icon: VenireGlyphName;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly pillText: string;
  readonly pillBg: string;
  readonly pillColor: string;
  readonly title: string;
  readonly subtitle: string;
  readonly accessibilityLabel: string;
  readonly selected: boolean;
  readonly testID?: string;
  readonly onPress: () => void;
}

export function BentoStatusTile(props: BentoStatusTileProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={props.accessibilityLabel}
      onTap={props.onPress}
      selected={props.selected}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.surfaceContainerHigh}
      layout={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        justifyContent: "space-between",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 6,
        }}
      >
        <Tree__BadgeIcon_build
          icon={props.icon}
          size={36}
          backgroundColor={props.badgeBg}
          color={props.badgeColor}
          selected={props.selected}
        />
        <Tree__MiniPill_build
          text={props.pillText}
          backgroundColor={props.pillBg}
          color={props.pillColor}
        />
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          {props.title}
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.subtitle}
        </Text>
      </View>
    </BentoTileSurface>
  );
}

export interface BentoBannerTileProps {
  readonly icon: VenireGlyphName;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly pillText: string;
  readonly pillBg: string;
  readonly pillColor: string;
  readonly title: string;
  readonly subtitle: string;
  readonly accessibilityLabel: string;
  readonly selected: boolean;
  readonly testID?: string;
  readonly onPress: () => void;
}

export function BentoBannerTile(props: BentoBannerTileProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={props.accessibilityLabel}
      onTap={props.onPress}
      selected={props.selected}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.surfaceContainerHigh}
      layout={{
        height: 86,
        minWidth: 0,
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 12,
      }}
    >
      <Tree__BadgeIcon_build
        icon={props.icon}
        size={40}
        backgroundColor={props.badgeBg}
        color={props.badgeColor}
        selected={props.selected}
      />
      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 14,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          {props.title}
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.subtitle}
        </Text>
      </View>
      <Tree__MiniPill_build
        text={props.pillText}
        backgroundColor={props.pillBg}
        color={props.pillColor}
      />
    </BentoTileSurface>
  );
}

export interface BentoRowTileProps {
  readonly icon: VenireGlyphName;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly title: string;
  readonly subtitle: string;
  readonly accessibilityLabel: string;
  readonly selected: boolean;
  readonly testID?: string;
  readonly onPress: () => void;
}

export function BentoRowTile(props: BentoRowTileProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={props.accessibilityLabel}
      onTap={props.onPress}
      selected={props.selected}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.surfaceContainerHigh}
      layout={{
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
      }}
    >
      <Tree__BadgeIcon_build
        icon={props.icon}
        size={36}
        backgroundColor={props.badgeBg}
        color={props.badgeColor}
        selected={props.selected}
      />
      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 14,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          {props.title}
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.subtitle}
        </Text>
      </View>
    </BentoTileSurface>
  );
}
