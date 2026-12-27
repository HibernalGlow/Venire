/**
 * Atomic `VenireDetailThumbnailDockPill` component.
 * Ported 1:1 from `PtiloDetailThumbnailDockPill` in
 * `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart`.
 *
 * - Pill container `surfaceContainerHigh@0.72`
 * - `36x36` thumbnail squares morphing `11px` (active) <-> `18px` (inactive) + `2.2px` primary ring
 * - `36x36` circular `active+1 / total` badge in `primaryContainer`
 */

import { Image, Text, View } from "nsh";
import { DetailGlyph } from "./DetailGlyph";
import {
  DETAIL_THUMBNAIL_FALLBACK_TINTS,
  detailHexAlpha,
  getDetailScheme,
} from "./detail_tokens";

export interface VenireDetailThumbnailDockPillProps {
  readonly pageCount: number;
  readonly activePage: () => number;
  readonly pageColors?: readonly string[];
  readonly pageImages?: readonly string[];
  readonly isDark: () => boolean;
  readonly onSelectPage: (index: number) => void;
}

export function VenireDetailThumbnailDockPill(
  props: VenireDetailThumbnailDockPillProps,
) {
  const visibleCount = Math.max(1, Math.min(6, props.pageCount));
  const indices = Array.from({ length: visibleCount }, (_, i) => i);

  return (
    <View
      class="flex-row items-center rounded-full px-[10px] py-[7px] gap-[8px]"
      style={{
        backgroundColor: detailHexAlpha(
          getDetailScheme(props.isDark()).surfaceContainerHigh,
          0.72,
        ),
      }}
    >
      {indices.map((i) => {
        const active = () => props.activePage() === i;
        const tint =
          props.pageColors?.[i] ??
          DETAIL_THUMBNAIL_FALLBACK_TINTS[i % DETAIL_THUMBNAIL_FALLBACK_TINTS.length];
        const imgUri = props.pageImages?.[i];

        return (
          <View
            role="button"
            onPress={() => props.onSelectPage(i)}
            class="overflow-hidden"
            style={{
              width: 36,
              height: 36,
              backgroundColor: tint,
              borderRadius: active() ? 11 : 18,
              borderWidth: active() ? 2.2 : 0,
              borderColor: active()
                ? getDetailScheme(props.isDark()).primary
                : "transparent",
            }}
          >
            {imgUri ? (
              <Image
                source={{ uri: imgUri }}
                resizeMode="cover"
                class="w-full h-full"
              />
            ) : null}
          </View>
        );
      })}

      {/* 1/N circular page counter badge */}
      <View
        class="w-[36px] h-[36px] rounded-full items-center justify-center"
        style={{
          backgroundColor: getDetailScheme(props.isDark()).primaryContainer,
        }}
      >
        <Text
          class="text-[11px] leading-[14px] font-bold"
          style={{ color: getDetailScheme(props.isDark()).onPrimaryContainer }}
        >
          {`${props.activePage() + 1}/${props.pageCount}`}
        </Text>
      </View>

      <DetailGlyph
        name="layers"
        size={16}
        color={() => getDetailScheme(props.isDark()).onSurfaceVariant}
      />
    </View>
  );
}
