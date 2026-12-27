/**
 * Atomic `PtiloImageDetailPage` component.
 * 1:1 responsive Bento Image Detail Page grounded in:
 * - `flutter/packages/venire_bento_detail/lib/src/venire_bento_detail_surface.dart`
 * - `flutter/packages/venire_bento_detail/lib/src/bento_surfaces.dart`
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart`
 *
 * Defaults (themeMode & moduleOrder) follow the user's real `~/.Freya`
 * snapshot (`FREYA_PTILO_DEFAULTS`).
 */

import { Image, Scroll, Text, View } from "nsh";
import {
  FREYA_PTILO_DEFAULTS,
  type DetailModuleId,
} from "../../tokens/freya_defaults";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { DetailGlyph } from "./DetailGlyph";
import {
  VenireDetailBentoSectionHeader,
  VenireDetailBentoSurface,
  VenireDetailCollapsePill,
} from "./VenireDetailBentoSurface";
import { VenireDetailIdentityActionCard } from "./VenireDetailIdentityActionCard";
import { VenireDetailTagChip } from "./VenireDetailTagChip";
import { VenireDetailThumbnailDockPill } from "./VenireDetailThumbnailDockPill";
import {
  DETAIL_THUMBNAIL_FALLBACK_TINTS,
  detailHexAlpha,
  getDetailScheme,
  type PtiloArtworkDetailData,
} from "./detail_tokens";

export interface PtiloImageDetailPageProps {
  readonly artwork: PtiloArtworkDetailData;
  readonly activePage: () => number;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly isTranslated?: () => boolean;
  readonly selectedTags?: () => readonly string[];
  readonly heartBounceProgress?: () => number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  /** Custom Bento module ordering; defaults to `~/.Freya` `detail.toolbarCustomization`. */
  readonly moduleOrder?: readonly DetailModuleId[];
  /** True for wide desktop dual-column Bento layout (`>= 760px`). */
  readonly wideLayout?: boolean;
  readonly onSelectPage: (index: number) => void;
  readonly onToggleBookmark: () => void;
  readonly onToggleFollow: () => void;
  readonly onToggleKeep?: () => void;
  readonly onToggleWatchLater?: () => void;
  readonly onOpenSeries?: () => void;
  readonly onOpenPixivArtist?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onToggleTag?: (tagLabel: string) => void;
  readonly onDownload?: () => void;
  readonly onOpenReader?: () => void;
  readonly onClose: () => void;
}

function formatCompactCount(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${n}`;
}

export function PtiloImageDetailPage(props: PtiloImageDetailPageProps) {
  const { artwork } = props;
  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const scheme = () => getDetailScheme(props.isDark(), mode());
  const order = props.moduleOrder ?? FREYA_PTILO_DEFAULTS.detail.moduleOrder;

  const pageTint = () =>
    artwork.pageColors?.[props.activePage()] ??
    DETAIL_THUMBNAIL_FALLBACK_TINTS[
      props.activePage() % DETAIL_THUMBNAIL_FALLBACK_TINTS.length
    ];
  const pageUri = () => artwork.pageImages?.[props.activePage()];

  const mediaStage = (
    <VenireDetailBentoSurface
      variant="gallery"
      padding={12}
      isDark={props.isDark}
      themeMode={mode}
    >
      <View
        class="w-full overflow-hidden items-center justify-center relative"
        style={{
          height: props.wideLayout ? 420 : 280,
          borderRadius: 20,
          backgroundColor: pageTint(),
        }}
      >
        {pageUri() ? (
          <Image src={pageUri()!} class="w-full h-full object-cover" />
        ) : (
          <View class="items-center justify-center gap-[8px]">
            <View
              class="w-[56px] h-[56px] rounded-[18px] items-center justify-center"
              style={{
                backgroundColor: detailHexAlpha(
                  scheme().surfaceContainerLowest,
                  0.65,
                ),
              }}
            >
              <DetailGlyph
                name="layers"
                size={24}
                color={() => scheme().onSurface}
              />
            </View>
            <Text
              class="text-[13px] leading-[18px] font-bold"
              style={{ color: "rgba(255, 255, 255, 0.92)" }}
            >
              {`${artwork.title} · P${props.activePage() + 1}`}
            </Text>
          </View>
        )}

        <View
          class="absolute right-[10px] top-[10px] px-[8px] py-[3px] rounded-full"
          style={{ backgroundColor: "rgba(13, 14, 16, 0.62)" }}
        >
          <Text
            class="text-[11px] leading-[14px] font-bold"
            style={{ color: "#FFFFFF" }}
          >
            {`${props.activePage() + 1} / ${artwork.pageCount}`}
          </Text>
        </View>
      </View>

      {artwork.pageCount > 1 ? (
        <View class="mt-[10px] items-center">
          <VenireDetailThumbnailDockPill
            pageCount={artwork.pageCount}
            activePage={props.activePage}
            pageColors={artwork.pageColors}
            pageImages={artwork.pageImages}
            isDark={props.isDark}
            themeMode={mode}
            onSelectPage={props.onSelectPage}
          />
        </View>
      ) : null}
    </VenireDetailBentoSurface>
  );

  const renderModule = (moduleId: DetailModuleId) => {
    switch (moduleId) {
      case "identity":
        return (
          <VenireDetailIdentityActionCard
            title={artwork.title}
            artistName={artwork.artistName}
            artistHandle={artwork.artistHandle}
            artistInitial={artwork.artistInitial}
            artistAccentHex={artwork.artistAccentHex}
            sourceLabel={artwork.sourceLabel}
            seriesTitle={artwork.seriesTitle}
            pixivUserId={artwork.pixivUserId}
            isBookmarked={props.isBookmarked}
            isFollowed={props.isFollowed}
            isKept={props.isKept}
            isWatchLater={props.isWatchLater}
            isTranslated={props.isTranslated}
            heartBounceProgress={props.heartBounceProgress}
            isDark={props.isDark}
            themeMode={mode}
            onToggleBookmark={props.onToggleBookmark}
            onToggleFollow={props.onToggleFollow}
            onToggleKeep={props.onToggleKeep}
            onToggleWatchLater={props.onToggleWatchLater}
            onOpenSeries={props.onOpenSeries}
            onOpenPixivArtist={props.onOpenPixivArtist}
            onOpenInBrowser={props.onOpenInBrowser}
            onToggleTranslate={props.onToggleTranslate}
            onDownload={props.onDownload}
            onOpenReader={props.onOpenReader}
          />
        );
      case "tags":
        return (
          <VenireDetailBentoSurface
            variant="tags"
            padding={14}
            isDark={props.isDark}
            themeMode={mode}
          >
            <VenireDetailBentoSectionHeader
              title="标签"
              countText={`${artwork.tags.length}`}
              accentColor="#2B6BE6"
              isDark={props.isDark}
              themeMode={mode}
            />
            <View class="mt-[10px] flex-row flex-wrap gap-[6px]">
              {artwork.tags.map((tag) => (
                <VenireDetailTagChip
                  label={tag.translatedLabel ?? tag.label}
                  prefixText={tag.prefixText ?? "#"}
                  tone={tag.tone ?? "normal"}
                  selectable={props.onToggleTag !== undefined}
                  selected={() =>
                    props.selectedTags
                      ? props.selectedTags().includes(tag.label)
                      : Boolean(tag.selected)
                  }
                  isDark={props.isDark}
                  themeMode={mode}
                  onPress={() => props.onToggleTag?.(tag.label)}
                />
              ))}
            </View>
          </VenireDetailBentoSurface>
        );
      case "comments":
        return (
          <VenireDetailBentoSurface
            variant="comments"
            padding={14}
            isDark={props.isDark}
            themeMode={mode}
          >
            <VenireDetailBentoSectionHeader
              title="简介与评论"
              countText={`${artwork.comments?.length ?? 0}`}
              accentColor="#8AAEFF"
              isDark={props.isDark}
              themeMode={mode}
            />
            {artwork.description ? (
              <Text
                class="mt-[10px] text-[13px] leading-[19px]"
                style={{ color: scheme().onSurfaceVariant }}
              >
                {artwork.description}
              </Text>
            ) : null}
            {(artwork.comments ?? []).map((c) => (
              <View
                class="mt-[8px] px-[10px] py-[8px] rounded-[12px]"
                style={{ backgroundColor: scheme().surfaceContainerHigh }}
              >
                <View class="flex-row items-center justify-between">
                  <Text
                    class="text-[12px] leading-[16px] font-bold"
                    style={{ color: scheme().onSurface }}
                  >
                    {c.author}
                  </Text>
                  <Text
                    class="text-[10px] leading-[14px]"
                    style={{ color: scheme().onSurfaceVariant }}
                  >
                    {c.timestamp}
                  </Text>
                </View>
                <Text
                  class="mt-[3px] text-[12px] leading-[17px]"
                  style={{ color: scheme().onSurfaceVariant }}
                >
                  {c.text}
                </Text>
              </View>
            ))}
          </VenireDetailBentoSurface>
        );
      case "stats":
        return (
          <VenireDetailBentoSurface
            variant="stats"
            padding={14}
            isDark={props.isDark}
            themeMode={mode}
          >
            <VenireDetailBentoSectionHeader
              title="作品信息"
              countText={artwork.resolution}
              accentColor="#00B853"
              isDark={props.isDark}
              themeMode={mode}
            />
            <View class="mt-[10px] flex-row gap-[8px]">
              {[
                { label: "浏览", value: formatCompactCount(artwork.views) },
                { label: "点赞", value: artwork.likes !== undefined ? formatCompactCount(artwork.likes) : "—" },
                { label: "收藏", value: formatCompactCount(artwork.bookmarks) },
                { label: "日期", value: artwork.publishDate },
              ].map((stat) => (
                <View
                  class="flex-1 px-[8px] py-[8px] rounded-[12px] items-center"
                  style={{ backgroundColor: scheme().surfaceContainerHigh }}
                >
                  <Text
                    class="text-[13px] leading-[17px] font-extrabold"
                    style={{ color: scheme().onSurface }}
                  >
                    {stat.value}
                  </Text>
                  <Text
                    class="mt-[2px] text-[10px] leading-[13px] font-medium"
                    style={{ color: scheme().onSurfaceVariant }}
                  >
                    {stat.label}
                  </Text>
                </View>
              ))}
            </View>
          </VenireDetailBentoSurface>
        );
      default:
        return null;
    }
  };

  const infoModules = (
    <View class="flex-col gap-[10px]">
      {order.map((moduleId) => renderModule(moduleId))}
    </View>
  );

  return (
    <View class="flex-1 flex-col" style={{ backgroundColor: scheme().surface }}>
      {/* Top Bar */}
      <View
        class="h-[52px] px-[12px] flex-row items-center justify-between"
        style={{
          backgroundColor: scheme().surfaceContainerLow,
          borderBottomWidth: 1,
          borderBottomColor: detailHexAlpha(scheme().outlineVariant, 0.45),
        }}
      >
        <View class="flex-row items-center gap-[8px]">
          <View
            role="button"
            onPress={props.onClose}
            class="w-[36px] h-[36px] rounded-full items-center justify-center"
            style={{ backgroundColor: scheme().surfaceContainerHigh }}
          >
            <DetailGlyph
              name="back"
              size={18}
              color={() => scheme().onSurface}
            />
          </View>
          <Text
            class="text-[16px] leading-[22px] font-extrabold"
            style={{ color: scheme().onSurface }}
          >
            作品详情
          </Text>
        </View>

        <View
          class="px-[10px] py-[4px] rounded-full"
          style={{ backgroundColor: scheme().secondaryContainer }}
        >
          <Text
            class="text-[11px] leading-[14px] font-bold"
            style={{ color: scheme().onSecondaryContainer }}
          >
            {`${artwork.pageCount}P · ${artwork.resolution}`}
          </Text>
        </View>
      </View>

      {/* Scrollable Bento Detail Body */}
      <Scroll class="flex-1">
        <View class="p-[14px] gap-[12px]">
          {props.wideLayout ? (
            <View class="flex-row items-start gap-[12px]">
              <View style={{ flex: 3 }}>{mediaStage}</View>
              <View style={{ flex: 2 }}>{infoModules}</View>
            </View>
          ) : (
            <View class="flex-col gap-[12px]">
              {mediaStage}
              {infoModules}
            </View>
          )}

          <View class="items-center pt-[4px] pb-[16px]">
            <VenireDetailCollapsePill
              label="收起详情"
              elevated={true}
              isDark={props.isDark}
              themeMode={mode}
              onPress={props.onClose}
            />
          </View>
        </View>
      </Scroll>
    </View>
  );
}
