/**
 * Atomic `VenireDetailIdentityActionCard` component.
 * Ported 1:1 from `PtiloDetailIdentityActionCard` in
 * `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart`
 * (including commit `6875e9883`: Pixiv artist jump button, Series pill,
 * WatchLater, OpenInBrowser, and standalone Translate action pill).
 *
 * Upgraded for `[V28-CORE-DETAIL-R3]`:
 * - Migrated Follow & Translate action buttons to `nsh-m3@0.3.3` `Button` + `Icon` (`TAG`).
 * - Hardened narrow-screen truncation & flexShrink guards on title badges, avatar,
 *   series pill, Pixiv jump button, and Follow button.
 */

import { signal, Text, View } from "nsh";
import { Button, Icon } from "nsh-m3";
import {
  BOOKMARK as TAG,
} from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DetailGlyph } from "./DetailGlyph";
import { VenireDetailBentoSurface } from "./VenireDetailBentoSurface";
import {
  detailHeartBounceScale,
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
} from "./detail_tokens";

export interface VenireDetailIdentityActionCardProps {
  readonly title: string;
  readonly artistName: string;
  readonly artistHandle?: string;
  readonly artistInitial: string;
  readonly artistAccentHex?: string;
  readonly sourceLabel?: string;
  readonly seriesTitle?: string;
  readonly pixivUserId?: string;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly isTranslated?: () => boolean;
  /** Optional 0..1 heart bounce interpolation for motion keyframe capture. */
  readonly heartBounceProgress?: () => number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly onToggleBookmark: () => void;
  readonly onToggleFollow: () => void;
  readonly onToggleKeep?: () => void;
  readonly onToggleWatchLater?: () => void;
  readonly onOpenSeries?: () => void;
  readonly onOpenPixivArtist?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onDownload?: () => void;
  readonly onOpenReader?: () => void;
}

export function VenireDetailIdentityActionCard(
  props: VenireDetailIdentityActionCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const mode = () => (props.themeMode ? props.themeMode() : theme().isEnergy ? "energy" : "calm_m3e");
  const scheme = () => detailSchemeFromExpressiveColors(theme().colors, props.isDark(), theme().amoledBlack);
  const accent = () => props.artistAccentHex ?? scheme().primary;
  const localKept = signal(false);
  const localDownloadQueued = signal(false);
  const kept = () => (props.isKept ? props.isKept() : localKept());
  const handleToggleKeep = () => {
    if (!props.isKept) {
      localKept.set(!localKept());
    }
    props.onToggleKeep?.();
  };
  const handleDownload = () => {
    if (!props.onDownload) {
      localDownloadQueued.set(true);
    }
    props.onDownload?.();
  };
  const heartScale = () =>
    props.heartBounceProgress
      ? detailHeartBounceScale(props.heartBounceProgress())
      : 1.0;

  return (
    <VenireDetailBentoSurface
      variant="hero"
      padding={16}
      isDark={props.isDark}
      themeMode={mode}
    >
      {/* Title + optional source badge */}
      <View class="flex-row items-start justify-between gap-[10px]">
        <Text
          class="flex-1 text-[18px] leading-[24px] font-extrabold"
          style={{ color: scheme().onSurface, minWidth: 0, flexShrink: 1 }}
        >
          {props.title}
        </Text>
        {props.sourceLabel ? (
          <View
            class="px-[8px] py-[3px] rounded-full"
            style={{
              backgroundColor: scheme().secondaryContainer,
              flexShrink: 0,
              maxWidth: "45%",
              overflow: "hidden",
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold truncate"
              style={{ color: scheme().onSecondaryContainer }}
            >
              {props.sourceLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Author identity capsule + Pixiv jump pill + Follow morph button (`nsh-m3` Button) */}
      <View class="mt-[12px] flex-row items-center gap-[6px]">
        <View
          class="flex-row items-center gap-[6px] pr-[8px] pl-[5px] py-[4px] rounded-full flex-1 min-w-0"
          style={{ backgroundColor: scheme().surfaceContainer }}
        >
          <View
            class="w-[26px] h-[26px] rounded-full items-center justify-center"
            style={{
              backgroundColor: detailHexAlpha(accent(), props.isDark() ? 0.28 : 0.16),
              borderWidth: 1.5,
              borderColor: detailHexAlpha(accent(), 0.55),
              flexShrink: 0,
            }}
          >
            <Text
              class="text-[12px] leading-[14px] font-extrabold"
              style={{ color: accent() }}
            >
              {props.artistInitial}
            </Text>
          </View>

          <View class="flex-1 min-w-0">
            <Text
              class="text-[13px] leading-[17px] font-bold truncate"
              style={{ color: scheme().onSurface }}
            >
              {props.artistName}
            </Text>
            {props.artistHandle ? (
              <Text
                class="text-[11px] leading-[14px] truncate"
                style={{ color: scheme().onSurfaceVariant }}
              >
                {props.artistHandle}
              </Text>
            ) : null}
          </View>

          <View style={{ flexShrink: 0 }}>
            <DetailGlyph
              name="chevronRight"
              size={14}
              color={() => scheme().onSurfaceVariant}
            />
          </View>
        </View>

        {props.onOpenPixivArtist ? (
          <View
            role="button"
            accessibilityLabel="在 Pixiv 打开画师主页"
            onPress={() => props.onOpenPixivArtist?.()}
            class="h-[34px] px-[9px] rounded-full flex-row items-center justify-center gap-[3px]"
            style={{
              backgroundColor: detailHexAlpha(scheme().primary, props.isDark() ? 0.2 : 0.12),
              borderWidth: 1,
              borderColor: detailHexAlpha(scheme().primary, props.isDark() ? 0.45 : 0.28),
              flexShrink: 0,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-extrabold"
              style={{ color: scheme().primary }}
            >
              P
            </Text>
            <DetailGlyph
              name="openExternal"
              size={12}
              color={() => scheme().primary}
            />
          </View>
        ) : null}

        <View
          accessibilityLabel={props.isFollowed() ? "取消关注画师" : "关注画师"}
          accessibilityState={{ selected: props.isFollowed() }}
          style={{ flexShrink: 0 }}
        >
          <Button
            variant={props.isFollowed() ? "tonal" : "filled"}
            size="small"
            shape={props.isFollowed() ? "square" : "round"}
            radius={props.isFollowed() ? 10 : 999}
            label={props.isFollowed() ? "已关注" : "+ 关注"}
            onPress={props.onToggleFollow}
          />
        </View>
      </View>

      {/* Series pill (matches `ptilo_illust_series_btn`, clamped truncation) */}
      {props.seriesTitle && props.seriesTitle.trim().length > 0 ? (
        <View class="mt-[8px] flex-row">
          <View
            role="button"
            accessibilityLabel={`打开系列《${props.seriesTitle.trim()}》`}
            onPress={() => props.onOpenSeries?.()}
            class="px-[11px] py-[6px] rounded-full flex-row items-center gap-[5px]"
            style={{
              backgroundColor: detailHexAlpha(scheme().secondaryContainer, 0.85),
              maxWidth: "100%",
              overflow: "hidden",
            }}
          >
            <View style={{ flexShrink: 0 }}>
              <DetailGlyph
                name="openBook"
                size={14}
                color={() => scheme().onSecondaryContainer}
              />
            </View>
            <Text
              class="text-[12px] leading-[16px] font-bold truncate"
              style={{ color: scheme().onSecondaryContainer, flexShrink: 1, minWidth: 0 }}
            >
              {`系列 · 《${props.seriesTitle.trim()}》`}
            </Text>
            <View style={{ flexShrink: 0 }}>
              <DetailGlyph
                name="chevronRight"
                size={14}
                color={() => scheme().onSecondaryContainer}
              />
            </View>
          </View>
        </View>
      ) : null}

      {/* ConnectedButtonGroup + standalone Translate action pill (`nsh-m3` Button) */}
      <View class="mt-[10px] flex-row flex-wrap items-center gap-[8px]">
        <View
          class="flex-row items-center gap-[2px] p-[2px]"
          style={{
            borderRadius: 999,
            backgroundColor: scheme().surfaceContainer,
          }}
        >
          {/* Download */}
          <View
            role="button"
            testID="detail-action-download-btn"
            accessibilityLabel={localDownloadQueued() && !props.onDownload ? "已加入下载队列" : "下载作品"}
            accessibilityState={{ selected: localDownloadQueued() && !props.onDownload }}
            onPress={handleDownload}
            class="w-[38px] h-[38px] items-center justify-center"
            style={{
              flexShrink: 0,
              borderTopLeftRadius: 999,
              borderBottomLeftRadius: 999,
              borderTopRightRadius: 8,
              borderBottomRightRadius: 8,
              backgroundColor: localDownloadQueued() && !props.onDownload
                ? scheme().secondaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="download"
              size={17}
              color={() =>
                localDownloadQueued() && !props.onDownload
                  ? scheme().onSecondaryContainer
                  : scheme().onSurfaceVariant
              }
            />
          </View>

          {/* Bookmark (heart bounce) */}
          <View
            role="button"
            accessibilityLabel={props.isBookmarked() ? "取消收藏" : "收藏作品"}
            accessibilityState={{ selected: props.isBookmarked() }}
            onPress={props.onToggleBookmark}
            class="w-[38px] h-[38px] items-center justify-center"
            style={{
              flexShrink: 0,
              borderRadius: props.isBookmarked() ? 999 : 8,
              backgroundColor: props.isBookmarked()
                ? scheme().secondaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <View style={{ transform: [{ scale: heartScale() }] }}>
              <DetailGlyph
                name={props.isBookmarked() ? "heartFilled" : "heart"}
                size={17}
                color={() =>
                  props.isBookmarked()
                    ? scheme().onSecondaryContainer
                    : scheme().onSurfaceVariant
                }
              />
            </View>
          </View>

          {/* WatchLater */}
          {props.onToggleWatchLater ? (
            <View
              role="button"
              accessibilityLabel={props.isWatchLater?.() ? "从稍后查看移除" : "加入稍后查看"}
              accessibilityState={{ selected: Boolean(props.isWatchLater?.()) }}
              onPress={() => props.onToggleWatchLater?.()}
              class="w-[38px] h-[38px] items-center justify-center"
              style={{
                flexShrink: 0,
                borderRadius: props.isWatchLater?.() ? 999 : 8,
                backgroundColor: props.isWatchLater?.()
                  ? scheme().secondaryContainer
                  : scheme().surfaceContainerHigh,
              }}
            >
              <DetailGlyph
                name="clock"
                size={17}
                color={() =>
                  props.isWatchLater?.()
                    ? scheme().onSecondaryContainer
                    : scheme().onSurfaceVariant
                }
              />
            </View>
          ) : null}

          {/* Keep */}
          <View
            role="button"
            testID="detail-action-keep-btn"
            accessibilityLabel={kept() ? "取消保留" : "保留作品"}
            accessibilityState={{ selected: kept() }}
            onPress={handleToggleKeep}
            class="w-[38px] h-[38px] items-center justify-center"
            style={{
              flexShrink: 0,
              borderRadius: kept() ? 999 : 8,
              backgroundColor: kept()
                ? scheme().secondaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name={kept() ? "bookmarkFilled" : "bookmark"}
              size={17}
              color={() =>
                kept()
                  ? scheme().onSecondaryContainer
                  : scheme().onSurfaceVariant
              }
            />
          </View>

          {/* Reader */}
          <View
            role="button"
            accessibilityLabel="在阅读器中打开"
            onPress={() => props.onOpenReader?.()}
            class="w-[38px] h-[38px] items-center justify-center"
            style={{
              flexShrink: 0,
              borderRadius: props.onOpenInBrowser ? 8 : undefined,
              borderTopLeftRadius: 8,
              borderBottomLeftRadius: 8,
              borderTopRightRadius: props.onOpenInBrowser ? 8 : 999,
              borderBottomRightRadius: props.onOpenInBrowser ? 8 : 999,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="openBook"
              size={17}
              color={() => scheme().onSurfaceVariant}
            />
          </View>

          {/* Open in Browser */}
          {props.onOpenInBrowser ? (
            <View
              role="button"
              accessibilityLabel="在浏览器中打开"
              onPress={() => props.onOpenInBrowser?.()}
              class="w-[38px] h-[38px] items-center justify-center"
              style={{
                flexShrink: 0,
                borderTopLeftRadius: 8,
                borderBottomLeftRadius: 8,
                borderTopRightRadius: 999,
                borderBottomRightRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <DetailGlyph
                name="openExternal"
                size={16}
                color={() => scheme().onSurfaceVariant}
              />
            </View>
          ) : null}
        </View>

        {/* Standalone Translate Action Pill (`nsh-m3` Button) */}
        {props.onToggleTranslate ? (
          <View
            accessibilityLabel={props.isTranslated?.() ? "切换为原文" : "翻译作品信息"}
            accessibilityState={{ selected: Boolean(props.isTranslated?.()) }}
            style={{ flexShrink: 0 }}
          >
            <Button
              variant={props.isTranslated?.() ? "tonal" : "outlined"}
              size="small"
              shape="round"
              label={props.isTranslated?.() ? "原文" : "翻译"}
              leadingIcon={
                <Icon
                  source={TAG}
                  size={14}
                  color={props.isTranslated?.() ? "onPrimaryContainer" : "onSurfaceVariant"}
                />
              }
              onPress={() => props.onToggleTranslate?.()}
            />
          </View>
        ) : null}
      </View>
    </VenireDetailBentoSurface>
  );
}
