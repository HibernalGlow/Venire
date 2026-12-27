/**
 * Atomic Bento detail surface primitives ported 1:1 from:
 * - `flutter/packages/venire_bento_detail/lib/src/bento_surfaces.dart`
 * - `flutter/packages/venire_bento_detail/lib/src/venire_bento_detail_surface.dart`
 */

import { Text, View } from "nsh";
import { DetailGlyph, type DetailGlyphName } from "./DetailGlyph";
import {
  detailHexAlpha,
  getDetailScheme,
  resolveDetailBentoStyle,
  type DetailBentoVariant,
} from "./detail_tokens";

export interface VenireDetailBentoSurfaceProps {
  readonly variant?: DetailBentoVariant;
  readonly padding?: number;
  readonly radius?: number;
  readonly isDark: () => boolean;
  readonly children?: JSX.Element | readonly JSX.Element[] | null;
}

export function VenireDetailBentoSurface(props: VenireDetailBentoSurfaceProps) {
  const variant = props.variant ?? "standard";
  const padding = props.padding ?? 14;
  const st = () =>
    resolveDetailBentoStyle(
      variant,
      getDetailScheme(props.isDark()),
      props.radius ?? 20,
    );

  return (
    <View
      class="flex-col overflow-hidden"
      style={{
        padding,
        backgroundColor: st().bg,
        borderWidth: 1,
        borderColor: st().borderColor,
        ...st().radii,
      }}
    >
      {props.children}
    </View>
  );
}

export interface VenireDetailMiniPillProps {
  readonly label: string;
  readonly highlighted?: () => boolean;
  readonly isDark: () => boolean;
  readonly onPress?: () => void;
}

export function VenireDetailMiniPill(props: VenireDetailMiniPillProps) {
  const hl = () => props.highlighted?.() ?? false;
  return (
    <View
      role="button"
      onPress={() => props.onPress?.()}
      class="px-[9px] py-[3px] rounded-full flex-row items-center"
      style={{
        backgroundColor: hl()
          ? getDetailScheme(props.isDark()).primaryContainer
          : getDetailScheme(props.isDark()).surfaceContainerHigh,
      }}
    >
      <Text
        class={`text-[11px] leading-[15px] ${hl() ? "font-bold" : "font-semibold"}`}
        style={{
          color: hl()
            ? getDetailScheme(props.isDark()).onPrimaryContainer
            : getDetailScheme(props.isDark()).onSurfaceVariant,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export interface VenireDetailBentoSectionHeaderProps {
  readonly title: string;
  readonly countText?: string;
  readonly accentColor?: string;
  readonly trailingLabel?: string;
  readonly trailingHighlighted?: () => boolean;
  readonly onTrailingPress?: () => void;
  readonly isDark: () => boolean;
}

export function VenireDetailBentoSectionHeader(
  props: VenireDetailBentoSectionHeaderProps,
) {
  const accent = () => props.accentColor ?? getDetailScheme(props.isDark()).primary;

  return (
    <View class="flex-row items-center justify-between gap-[6px]">
      <View class="flex-row items-center flex-1 min-w-0">
        <View
          style={{
            width: 4,
            height: 14,
            borderRadius: 999,
            backgroundColor: accent(),
          }}
        />
        <Text
          class="ml-[7px] text-[14px] leading-[19px] font-extrabold truncate"
          style={{ color: getDetailScheme(props.isDark()).onSurface }}
        >
          {props.title}
        </Text>
        {props.countText ? (
          <View
            class="ml-[6px] px-[7px] py-[2px] rounded-full"
            style={{
              backgroundColor: getDetailScheme(props.isDark()).surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: getDetailScheme(props.isDark()).onSurfaceVariant,
              }}
            >
              {props.countText}
            </Text>
          </View>
        ) : null}
      </View>

      {props.trailingLabel ? (
        <VenireDetailMiniPill
          label={props.trailingLabel}
          highlighted={props.trailingHighlighted}
          isDark={props.isDark}
          onPress={props.onTrailingPress}
        />
      ) : null}
    </View>
  );
}

export interface VenireDetailCollapsePillProps {
  readonly label: string;
  readonly icon?: DetailGlyphName;
  readonly elevated?: boolean;
  readonly isDark: () => boolean;
  readonly onPress: () => void;
}

export function VenireDetailCollapsePill(props: VenireDetailCollapsePillProps) {
  const elevated = props.elevated ?? false;
  return (
    <View
      role="button"
      onPress={props.onPress}
      class="rounded-full flex-row items-center justify-center gap-[6px]"
      style={{
        minHeight: elevated ? 40 : 44,
        paddingLeft: elevated ? 18 : 20,
        paddingRight: elevated ? 18 : 20,
        backgroundColor: getDetailScheme(props.isDark()).primaryContainer,
        borderWidth: elevated ? 1 : 0,
        borderColor: elevated
          ? detailHexAlpha(getDetailScheme(props.isDark()).primary, 0.24)
          : "transparent",
      }}
    >
      <DetailGlyph
        name={props.icon ?? "chevronUp"}
        size={elevated ? 16 : 18}
        color={() => getDetailScheme(props.isDark()).onPrimaryContainer}
      />
      <Text
        class="text-[13px] leading-[18px] font-bold"
        style={{ color: getDetailScheme(props.isDark()).onPrimaryContainer }}
      >
        {props.label}
      </Text>
    </View>
  );
}
