/**
 * Sub-cards and shared primitives split from `ptilo_settings_bento_home.tsx`.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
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
          maxLines: 1,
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
  readonly icon?: string;
  readonly size?: number;
  readonly backgroundColor?: string;
  readonly color?: string;
  readonly selected?: boolean;
}

export function Tree__BadgeIcon_build(props: BadgeIconProps = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const size = props.size ?? 38;
  return (
    <View
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: props.selected ? Math.round(size * 0.34) : Math.round(size * 0.44),
        backgroundColor: props.backgroundColor ?? theme().colors.primaryContainer,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <SettingsGlyph
        name={props.icon ?? "settings"}
        size={Math.round(size * 0.48)}
        color={props.color ?? theme().colors.onPrimaryContainer}
      />
    </View>
  );
}

export interface CompactTrioTileProps {
  readonly scope?: Scope;
  readonly icon?: string;
  readonly title?: string;
  readonly caption?: string;
  readonly backgroundColor?: string;
  readonly color?: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree__CompactTrioTile_build(
  props: CompactTrioTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const selected = props.selected ?? false;
  const title = props.title ?? "";
  const caption = props.caption ?? "";
  const a11yLabel = caption ? `${title}，${caption}` : title;

  return (
    <View
      role="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 8,
        paddingVertical: 10,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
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
        selected={selected}
      />
      <Text
        style={{
          maxLines: 1,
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
          maxLines: 1,
          textOverflow: "ellipsis",
          fontSize: 10,
          flexShrink: 1,
          textAlign: "center",
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {caption}
      </Text>
    </View>
  );
}

export interface BentoStatusTileProps {
  readonly icon: string;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly pillText: string;
  readonly pillBg: string;
  readonly pillColor: string;
  readonly title: string;
  readonly subtitle: string;
  readonly accessibilityLabel: string;
  readonly selected: boolean;
  readonly onPress: () => void;
}

export function BentoStatusTile(props: BentoStatusTileProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: props.selected ? 2 : 1,
        borderColor: props.selected ? theme().colors.primary : theme().colors.outlineVariant,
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
            maxLines: 1,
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
            maxLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.subtitle}
        </Text>
      </View>
    </View>
  );
}

export interface BentoBannerTileProps {
  readonly icon: string;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly pillText: string;
  readonly pillBg: string;
  readonly pillColor: string;
  readonly title: string;
  readonly subtitle: string;
  readonly accessibilityLabel: string;
  readonly selected: boolean;
  readonly onPress: () => void;
}

export function BentoBannerTile(props: BentoBannerTileProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      style={{
        height: 86,
        minWidth: 0,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: props.selected ? 2 : 1,
        borderColor: props.selected ? theme().colors.primary : theme().colors.outlineVariant,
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
            maxLines: 1,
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
            maxLines: 1,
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
    </View>
  );
}

export interface BentoRowTileProps {
  readonly icon: string;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly title: string;
  readonly subtitle: string;
  readonly accessibilityLabel: string;
  readonly selected: boolean;
  readonly onPress: () => void;
}

export function BentoRowTile(props: BentoRowTileProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: props.selected ? 2 : 1,
        borderColor: props.selected ? theme().colors.primary : theme().colors.outlineVariant,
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
            maxLines: 1,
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
            maxLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.subtitle}
        </Text>
      </View>
    </View>
  );
}
