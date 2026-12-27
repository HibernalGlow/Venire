/**
 * Atomic `VenireDetailIdentityActionCard` component.
 * Ported 1:1 from `PtiloDetailIdentityActionCard` in
 * `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart`.
 *
 * Hero Bento card (`variant="hero"`, radii `[28,28,16,28]`) with:
 * - Artwork title (up to 2 lines)
 * - Artist identity capsule (avatar + name + handle) & Follow morph pill
 * - Connected expressive actions: Bookmark (with heart bounce), Keep/Collect, Download, Reader
 */

import { Text, View } from "nsh";
import { DetailGlyph } from "./DetailGlyph";
import { VenireDetailBentoSurface } from "./VenireDetailBentoSurface";
import {
  detailHeartBounceScale,
  detailHexAlpha,
  getDetailScheme,
} from "./detail_tokens";

export interface VenireDetailIdentityActionCardProps {
  readonly title: string;
  readonly artistName: string;
  readonly artistHandle?: string;
  readonly artistInitial: string;
  readonly artistAccentHex?: string;
  readonly sourceLabel?: string;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  /** Optional 0..1 heart bounce interpolation for motion keyframe capture. */
  readonly heartBounceProgress?: () => number;
  readonly isDark: () => boolean;
  readonly onToggleBookmark: () => void;
  readonly onToggleFollow: () => void;
  readonly onToggleKeep?: () => void;
  readonly onDownload?: () => void;
  readonly onOpenReader?: () => void;
}

export function VenireDetailIdentityActionCard(
  props: VenireDetailIdentityActionCardProps,
) {
  const accent = props.artistAccentHex ?? "#3186FF";
  const heartScale = () =>
    props.heartBounceProgress
      ? detailHeartBounceScale(props.heartBounceProgress())
      : 1.0;

  return (
    <VenireDetailBentoSurface variant="hero" padding={16} isDark={props.isDark}>
      {/* Title + optional source badge */}
      <View class="flex-row items-start justify-between gap-[10px]">
        <Text
          class="flex-1 text-[18px] leading-[24px] font-extrabold"
          style={{ color: getDetailScheme(props.isDark()).onSurface }}
        >
          {props.title}
        </Text>
        {props.sourceLabel ? (
          <View
            class="px-[8px] py-[3px] rounded-full"
            style={{
              backgroundColor: getDetailScheme(props.isDark()).secondaryContainer,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: getDetailScheme(props.isDark()).onSecondaryContainer,
              }}
            >
              {props.sourceLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Author identity capsule + Follow morph button */}
      <View class="mt-[12px] flex-row items-center justify-between gap-[8px]">
        <View
          class="flex-row items-center gap-[8px] pr-[10px] pl-[4px] py-[4px] rounded-full flex-1 min-w-0"
          style={{
            backgroundColor: getDetailScheme(props.isDark()).surfaceContainer,
          }}
        >
          <View
            class="w-[32px] h-[32px] rounded-full items-center justify-center"
            style={{
              backgroundColor: detailHexAlpha(accent, props.isDark() ? 0.28 : 0.16),
              borderWidth: 1.5,
              borderColor: detailHexAlpha(accent, 0.55),
            }}
          >
            <Text
              class="text-[13px] leading-[16px] font-extrabold"
              style={{ color: accent }}
            >
              {props.artistInitial}
            </Text>
          </View>

          <View class="flex-1 min-w-0">
            <Text
              class="text-[13px] leading-[17px] font-bold truncate"
              style={{ color: getDetailScheme(props.isDark()).onSurface }}
            >
              {props.artistName}
            </Text>
            {props.artistHandle ? (
              <Text
                class="text-[11px] leading-[14px] truncate"
                style={{
                  color: getDetailScheme(props.isDark()).onSurfaceVariant,
                }}
              >
                {props.artistHandle}
              </Text>
            ) : null}
          </View>

          <DetailGlyph
            name="chevronRight"
            size={14}
            color={() => getDetailScheme(props.isDark()).onSurfaceVariant}
          />
        </View>

        <View
          role="button"
          onPress={props.onToggleFollow}
          class="h-[40px] px-[16px] items-center justify-center"
          style={{
            borderRadius: props.isFollowed() ? 12 : 999,
            backgroundColor: props.isFollowed()
              ? getDetailScheme(props.isDark()).secondaryContainer
              : getDetailScheme(props.isDark()).primary,
          }}
        >
          <Text
            class="text-[13px] leading-[18px] font-bold"
            style={{
              color: props.isFollowed()
                ? getDetailScheme(props.isDark()).onSecondaryContainer
                : getDetailScheme(props.isDark()).onPrimary,
            }}
          >
            {props.isFollowed() ? "已关注" : "+ 关注"}
          </Text>
        </View>
      </View>

      {/* Primary Action Row (Bookmark + Keep + Download + Reader) */}
      <View class="mt-[12px] flex-row items-center gap-[8px]">
        <View
          role="button"
          onPress={props.onToggleBookmark}
          class="flex-1 h-[42px] flex-row items-center justify-center gap-[6px]"
          style={{
            borderRadius: props.isBookmarked() ? 14 : 999,
            backgroundColor: props.isBookmarked()
              ? detailHexAlpha("#FF4468", props.isDark() ? 0.24 : 0.14)
              : getDetailScheme(props.isDark()).primaryContainer,
            borderWidth: props.isBookmarked() ? 1.2 : 0,
            borderColor: props.isBookmarked()
              ? detailHexAlpha("#FF4468", 0.55)
              : "transparent",
          }}
        >
          <View style={{ transform: [{ scale: heartScale() }] }}>
            <DetailGlyph
              name={props.isBookmarked() ? "heartFilled" : "heart"}
              size={16}
              color={() =>
                props.isBookmarked()
                  ? "#FF4468"
                  : getDetailScheme(props.isDark()).onPrimaryContainer
              }
            />
          </View>
          <Text
            class="text-[13px] leading-[18px] font-bold"
            style={{
              color: props.isBookmarked()
                ? "#FF4468"
                : getDetailScheme(props.isDark()).onPrimaryContainer,
            }}
          >
            {props.isBookmarked() ? "已收藏" : "收藏"}
          </Text>
        </View>

        <View
          role="button"
          onPress={() => props.onToggleKeep?.()}
          class="h-[42px] px-[14px] flex-row items-center justify-center gap-[6px]"
          style={{
            borderRadius: props.isKept?.() ? 14 : 999,
            backgroundColor: props.isKept?.()
              ? getDetailScheme(props.isDark()).tertiaryContainer
              : getDetailScheme(props.isDark()).surfaceContainer,
          }}
        >
          <DetailGlyph
            name="sparkle"
            size={15}
            color={() =>
              props.isKept?.()
                ? getDetailScheme(props.isDark()).onTertiaryContainer
                : getDetailScheme(props.isDark()).onSurfaceVariant
            }
          />
          <Text
            class="text-[12px] leading-[16px] font-bold"
            style={{
              color: props.isKept?.()
                ? getDetailScheme(props.isDark()).onTertiaryContainer
                : getDetailScheme(props.isDark()).onSurfaceVariant,
            }}
          >
            {props.isKept?.() ? "已留存" : "留存"}
          </Text>
        </View>

        <View
          role="button"
          onPress={() => props.onDownload?.()}
          class="w-[42px] h-[42px] rounded-full items-center justify-center"
          style={{
            backgroundColor: getDetailScheme(props.isDark()).surfaceContainer,
          }}
        >
          <DetailGlyph
            name="download"
            size={16}
            color={() => getDetailScheme(props.isDark()).onSurface}
          />
        </View>

        <View
          role="button"
          onPress={() => props.onOpenReader?.()}
          class="w-[42px] h-[42px] rounded-full items-center justify-center"
          style={{
            backgroundColor: getDetailScheme(props.isDark()).surfaceContainer,
          }}
        >
          <DetailGlyph
            name="maximize"
            size={16}
            color={() => getDetailScheme(props.isDark()).onSurface}
          />
        </View>
      </View>
    </VenireDetailBentoSurface>
  );
}
