/**
 * Atomic `VenireDetailThumbnailDockPill` component.
 * Ported 1:1 from `PtiloDetailThumbnailDockPill` in
 * `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart`.
 *
 * - Pill container `surfaceContainerHigh@0.72`
 * - `36x36` thumbnail squares morphing `11px` (active) <-> `18px` (inactive) + `2.2px` primary ring
 * - `36x36` circular `active+1 / total` badge in `primaryContainer`
 */

import { Image, Text, View, type ImageAsset } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DetailGlyph } from "./DetailGlyph";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  getDetailThumbnailFallbackTints,
} from "./detail_tokens";

export interface VenireDetailThumbnailDockPillProps {
  readonly pageCount: number;
  readonly activePage: () => number;
  readonly pageColors?: readonly string[];
  readonly pageImages?: readonly (string | ImageAsset | undefined)[];
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly onSelectPage: (index: number) => void;
}

export function VenireDetailThumbnailDockPill(
  props: VenireDetailThumbnailDockPillProps,
) {
  const visibleCount = Math.max(1, Math.min(6, props.pageCount));
  const indices = Array.from({ length: visibleCount }, (_, i) => i);
  const theme = useVenireExpressiveTheme();
  const scheme = () => detailSchemeFromExpressiveColors(theme().colors, props.isDark(), theme().amoledBlack);
  const fallbackTints = () => getDetailThumbnailFallbackTints(scheme());

  return (
    <View
      accessibilityLabel={`页面缩略图导航，当前第 ${props.activePage() + 1} 页，共 ${props.pageCount} 页`}
      class="flex-row flex-wrap items-center rounded-full px-[10px] py-[7px] gap-[8px]"
      style={{
        maxWidth: "100%",
        backgroundColor: detailHexAlpha(scheme().surfaceContainerHigh, 0.72),
      }}
    >
      {indices.map((i) => {
        const active = () => props.activePage() === i;
        const tint = () =>
          props.pageColors?.[i] ??
          fallbackTints()[i % fallbackTints().length];
        const imgUri = props.pageImages?.[i];

        return (
          <View
            role="button"
            accessibilityLabel={`第 ${i + 1} 页，共 ${props.pageCount} 页`}
            accessibilityState={{ selected: active() }}
            onPress={() => props.onSelectPage(i)}
            class="overflow-hidden"
            style={{
              width: 36,
              height: 36,
              flexShrink: 0,
              backgroundColor: tint(),
              borderRadius: active() ? 11 : 18,
              borderWidth: active() ? 2.2 : 0,
              borderColor: active() ? scheme().primary : "transparent",
            }}
          >
            {imgUri ? (
              <Image
                src={imgUri}
                accessibilityLabel={`第 ${i + 1} 页缩略图`}
                class="w-full h-full object-cover"
              />
            ) : null}
          </View>
        );
      })}

      {/* 1/N circular page counter badge */}
      <View
        class="w-[36px] h-[36px] rounded-full items-center justify-center"
        style={{
          flexShrink: 0,
          backgroundColor: scheme().primaryContainer,
        }}
      >
        <Text
          class="text-[11px] leading-[14px] font-bold"
          style={{ color: scheme().onPrimaryContainer }}
        >
          {`${props.activePage() + 1}/${props.pageCount}`}
        </Text>
      </View>

      <View style={{ flexShrink: 0 }}>
        <DetailGlyph
          name="layers"
          size={16}
          color={() => scheme().onSurfaceVariant}
        />
      </View>
    </View>
  );
}
