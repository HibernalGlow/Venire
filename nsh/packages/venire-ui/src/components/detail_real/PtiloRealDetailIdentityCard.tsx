/**
 * Atomic `PtiloRealDetailIdentityCard` — 1:1 with real Ptilo captures
 * (`flutter_latest/ptilo/desktop/detail-center.png`, `mobile/detail-ranking.png`)
 * and `PtiloDetailIdentityActionCard` in `ptilo_detail_bento_cards.dart`.
 *
 * Key real-app layout details:
 * - Row 1 (`Wrap`): Artwork title + compact tonal author pill (26px avatar + name + `>`)
 *   + M3E morphing `+ 关注` pill (NO `sourceLabel` badge, NO `@handle`).
 * - Row 2 (`Wrap`): 6-key `ConnectedButtonGroup` (`42px` height: download, heart,
 *   watch-later, keep, reader, open-external) + split translate control (`[文A | ∨]`)
 *   + scalloped reaction star (`☆`) + `+ 添加评价` pill.
 */

import { Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { DetailGlyph } from "../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type VenireDetailPalette,
} from "../detail/detail_tokens";

export interface PtiloRealDetailIdentityCardProps {
  readonly title: string;
  readonly artistName: string;
  readonly artistInitial: string;
  readonly seriesTitle?: string;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly isTranslated?: () => boolean;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onOpenArtist?: () => void;
  readonly onOpenSeries?: () => void;
  readonly onToggleFollow: () => void;
  readonly onDownload?: () => void;
  readonly onToggleBookmark: () => void;
  readonly onToggleWatchLater?: () => void;
  readonly onToggleKeep?: () => void;
  readonly onOpenReader?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onOpenTranslateMenu?: () => void;
  readonly onOpenReactionWheel?: () => void;
  readonly onAddReaction?: () => void;
}

export function PtiloRealDetailIdentityCard(
  props: PtiloRealDetailIdentityCardProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );

  return (
    <View
      class="flex-col p-[14px] gap-[12px]"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: detailHexAlpha(scheme().outlineVariant, 0.28),
      }}
    >
      {/* Row 1: Wrap — Title + compact author pill + Follow button */}
      <View class="flex-row flex-wrap items-center gap-[8px]">
        <Text
          class="text-[17px] leading-[23px] font-extrabold"
          style={{ color: scheme().onSurface }}
        >
          {props.title}
        </Text>

        {/* Compact tonal author capsule (no @handle) */}
        <View
          role="button"
          onPress={() => props.onOpenArtist?.()}
          class="h-[34px] pl-[5px] pr-[9px] rounded-full flex-row items-center gap-[6px]"
          style={{ backgroundColor: scheme().surfaceContainer }}
        >
          <View
            class="w-[26px] h-[26px] rounded-full items-center justify-center"
            style={{
              backgroundColor: scheme().surfaceContainerHighest,
              borderWidth: 1,
              borderColor: detailHexAlpha(scheme().primary, 0.35),
            }}
          >
            <Text
              class="text-[12px] leading-[14px] font-bold"
              style={{ color: scheme().primary }}
            >
              {props.artistInitial}
            </Text>
          </View>
          <Text
            class="text-[13px] leading-[17px] font-bold"
            style={{ color: scheme().primary }}
          >
            {props.artistName}
          </Text>
          <DetailGlyph
            name="chevronRight"
            size={14}
            color={() => scheme().onSurfaceVariant}
          />
        </View>

        {/* M3E Follow morph button */}
        <View
          role="button"
          onPress={props.onToggleFollow}
          class="h-[34px] px-[14px] items-center justify-center"
          style={{
            borderRadius: props.isFollowed() ? 10 : 999,
            backgroundColor: props.isFollowed()
              ? scheme().secondaryContainer
              : scheme().primaryContainer,
          }}
        >
          <Text
            class="text-[13px] leading-[17px] font-bold"
            style={{
              color: props.isFollowed()
                ? scheme().onSecondaryContainer
                : scheme().onPrimaryContainer,
            }}
          >
            {props.isFollowed() ? "已关注" : "+ 关注"}
          </Text>
        </View>
      </View>

      {/* Optional Series pill */}
      {props.seriesTitle && props.seriesTitle.trim().length > 0 ? (
        <View class="flex-row">
          <View
            role="button"
            onPress={() => props.onOpenSeries?.()}
            class="px-[11px] py-[5px] rounded-full flex-row items-center gap-[5px]"
            style={{
              backgroundColor: detailHexAlpha(scheme().secondaryContainer, 0.85),
            }}
          >
            <DetailGlyph
              name="openBook"
              size={13}
              color={() => scheme().onSecondaryContainer}
            />
            <Text
              class="text-[12px] leading-[16px] font-bold"
              style={{ color: scheme().onSecondaryContainer }}
            >
              {`系列 · 《${props.seriesTitle.trim()}》`}
            </Text>
            <DetailGlyph
              name="chevronRight"
              size={13}
              color={() => scheme().onSecondaryContainer}
            />
          </View>
        </View>
      ) : null}

      {/* Row 2: 6-key ConnectedButtonGroup + split Translate [文A | ∨] + ☆ + 添加评价 */}
      <View class="flex-row flex-wrap items-center gap-[8px]">
        {/* 6-key ConnectedButtonGroup (exact 42px height) */}
        <View class="flex-row items-center gap-[2px]">
          <View
            role="button"
            onPress={() => props.onDownload?.()}
            class="w-[42px] h-[42px] items-center justify-center"
            style={{
              borderTopLeftRadius: 21,
              borderBottomLeftRadius: 21,
              borderTopRightRadius: 8,
              borderBottomRightRadius: 8,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="download"
              size={18}
              color={() => scheme().onSurfaceVariant}
            />
          </View>

          <View
            role="button"
            onPress={props.onToggleBookmark}
            class="w-[42px] h-[42px] items-center justify-center"
            style={{
              borderRadius: props.isBookmarked() ? 21 : 8,
              backgroundColor: props.isBookmarked()
                ? scheme().secondaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name={props.isBookmarked() ? "heartFilled" : "heart"}
              size={18}
              color={() =>
                props.isBookmarked()
                  ? scheme().onSecondaryContainer
                  : scheme().onSurfaceVariant
              }
            />
          </View>

          <View
            role="button"
            onPress={() => props.onToggleWatchLater?.()}
            class="w-[42px] h-[42px] items-center justify-center"
            style={{
              borderRadius: props.isWatchLater?.() ? 21 : 8,
              backgroundColor: props.isWatchLater?.()
                ? scheme().secondaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="clock"
              size={18}
              color={() =>
                props.isWatchLater?.()
                  ? scheme().onSecondaryContainer
                  : scheme().onSurfaceVariant
              }
            />
          </View>

          <View
            role="button"
            onPress={() => props.onToggleKeep?.()}
            class="w-[42px] h-[42px] items-center justify-center"
            style={{
              borderRadius: props.isKept?.() ? 21 : 8,
              backgroundColor: props.isKept?.()
                ? scheme().secondaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name={props.isKept?.() ? "bookmarkFilled" : "bookmark"}
              size={18}
              color={() =>
                props.isKept?.()
                  ? scheme().onSecondaryContainer
                  : scheme().onSurfaceVariant
              }
            />
          </View>

          <View
            role="button"
            onPress={() => props.onOpenReader?.()}
            class="w-[42px] h-[42px] items-center justify-center"
            style={{
              borderRadius: 8,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="openBook"
              size={18}
              color={() => scheme().onSurfaceVariant}
            />
          </View>

          <View
            role="button"
            onPress={() => props.onOpenInBrowser?.()}
            class="w-[42px] h-[42px] items-center justify-center"
            style={{
              borderTopLeftRadius: 8,
              borderBottomLeftRadius: 8,
              borderTopRightRadius: 21,
              borderBottomRightRadius: 21,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="openExternal"
              size={17}
              color={() => scheme().onSurfaceVariant}
            />
          </View>
        </View>

        {/* Split Translate Action: [文A (primaryContainer circle) | ∨] */}
        <View class="flex-row items-center gap-[2px]">
          <View
            role="button"
            onPress={() => props.onToggleTranslate?.()}
            class="w-[42px] h-[42px] rounded-full items-center justify-center"
            style={{
              backgroundColor: props.isTranslated?.()
                ? scheme().primaryContainer
                : detailHexAlpha(scheme().primaryContainer, 0.72),
            }}
          >
            <DetailGlyph
              name="translate"
              size={17}
              color={() => scheme().onPrimaryContainer}
            />
          </View>
          <View
            role="button"
            onPress={() => props.onOpenTranslateMenu?.()}
            class="w-[34px] h-[42px] items-center justify-center"
            style={{
              borderTopLeftRadius: 8,
              borderBottomLeftRadius: 8,
              borderTopRightRadius: 21,
              borderBottomRightRadius: 21,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="chevronDown"
              size={15}
              color={() => scheme().onSurfaceVariant}
            />
          </View>
        </View>

        {/* Reaction star badge + `+ 添加评价` capsule */}
        <View class="flex-row items-center gap-[6px]">
          <View
            role="button"
            onPress={() => props.onOpenReactionWheel?.()}
            class="w-[34px] h-[34px] rounded-full items-center justify-center"
            style={{
              backgroundColor: scheme().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: detailHexAlpha(scheme().outlineVariant, 0.45),
            }}
          >
            <DetailGlyph
              name="sparkle"
              size={16}
              color={() => scheme().onSurfaceVariant}
            />
          </View>

          <View
            role="button"
            onPress={() => props.onAddReaction?.()}
            class="h-[34px] px-[12px] rounded-full flex-row items-center justify-center"
            style={{ backgroundColor: scheme().surfaceContainerHigh }}
          >
            <Text
              class="text-[12px] leading-[16px] font-semibold"
              style={{ color: scheme().onSurfaceVariant }}
            >
              + 添加评价
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
