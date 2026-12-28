/**
 * `PtiloDetailMediaModules` — Extracted Bento module & comments renderers for `PtiloImageDetailPage`.
 *
 * Keeps `PtiloImageDetailPage.tsx` well under the 650-line budget while preserving
 * identical layout, tokens, and accessibility semantics.
 */

import { Image, Text, View } from "nsh";
import { Button, Card, Icon, LoadingIndicator } from "nsh-m3";
import { LAYERS } from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import {
  formatPtiloDetailMediaA11yLabel,
  type PtiloDetailDesktopLayoutMode,
  type PtiloDetailMobileLayoutMode,
  type PtiloDetailModuleId,
} from "./detail_customizer_contract";
import {
  DETAIL_THUMBNAIL_FALLBACK_TINTS,
  detailHexAlpha,
  type PtiloArtworkDetailData,
  type VenireDetailScheme,
} from "./detail_tokens";
import {
  VenireDetailBentoSectionHeader,
  VenireDetailBentoSurface,
} from "./VenireDetailBentoSurface";
import { VenireDetailIdentityActionCard } from "./VenireDetailIdentityActionCard";
import { VenireDetailTagChip } from "./VenireDetailTagChip";
import { VenireDetailThumbnailDockPill } from "./VenireDetailThumbnailDockPill";

export function formatCompactCount(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${n}`;
}

export interface PtiloDetailCommentsListProps {
  readonly artwork: PtiloArtworkDetailData;
  readonly scheme: () => VenireDetailScheme;
  readonly isCommentsLoading?: () => boolean;
  readonly commentsError?: () => string | null;
  readonly onRetryComments?: () => void;
}

export function PtiloDetailCommentsList(props: PtiloDetailCommentsListProps) {
  if (props.isCommentsLoading?.()) {
    return (
      <Card variant="outlined" style={{ padding: 12, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <LoadingIndicator size={18} />
        <Text class="text-[12px] leading-[17px]" style={{ color: props.scheme().onSurfaceVariant }}>
          正在加载评论…
        </Text>
      </Card>
    );
  }
  const errText = props.commentsError?.();
  if (errText) {
    return (
      <Card variant="outlined" style={{ padding: 12, gap: 8, alignItems: "flex-start" }}>
        <Text
          accessibilityLabel={`评论加载失败：${errText}`}
          class="text-[12px] leading-[17px]"
          style={{ color: props.scheme().error }}
        >
          {`评论加载失败：${errText}`}
        </Text>
        {props.onRetryComments ? (
          <Button
            variant="tonal"
            size="small"
            label="重试评论"
            accessibilityLabel="重试加载评论列表"
            onPress={props.onRetryComments}
          />
        ) : null}
      </Card>
    );
  }
  const comments = props.artwork.comments ?? [];
  if (comments.length === 0) {
    return (
      <Card variant="outlined" style={{ padding: 12 }}>
        <Text
          accessibilityLabel="暂无评论"
          class="text-[12px] leading-[17px]"
          style={{ color: props.scheme().onSurfaceVariant }}
        >
          暂无评论
        </Text>
      </Card>
    );
  }
  return (
    <View class="flex-col gap-[8px]">
      {comments.map((c) => (
        <Card variant="filled" style={{ padding: 10, gap: 3 }}>
          <View class="flex-row items-center justify-between">
            <Text
              class="text-[12px] leading-[16px] font-bold"
              style={{ color: props.scheme().onSurface }}
            >
              {c.author}
            </Text>
            <Text
              class="text-[10px] leading-[14px]"
              style={{ color: props.scheme().onSurfaceVariant }}
            >
              {c.timestamp}
            </Text>
          </View>
          <Text
            class="text-[12px] leading-[17px]"
            style={{ color: props.scheme().onSurfaceVariant }}
          >
            {c.text}
          </Text>
        </Card>
      ))}
    </View>
  );
}

export interface PtiloDetailModuleCardProps {
  readonly moduleId: PtiloDetailModuleId;
  readonly artwork: PtiloArtworkDetailData;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly scheme: () => VenireDetailScheme;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly isTranslated?: () => boolean;
  readonly selectedTags?: () => readonly string[];
  readonly heartBounceProgress?: () => number;
  readonly isCommentsLoading?: () => boolean;
  readonly commentsError?: () => string | null;
  readonly onRetryComments?: () => void;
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
  readonly onOpenCommentsInspector: () => void;
}

export function PtiloDetailModuleCard(props: PtiloDetailModuleCardProps) {
  const { artwork } = props;
  switch (props.moduleId) {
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
          themeMode={props.themeMode}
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
          themeMode={props.themeMode}
        >
          <VenireDetailBentoSectionHeader
            title="标签"
            countText={`${artwork.tags.length}`}
            accentColor={props.scheme().primary}
            isDark={props.isDark}
            themeMode={props.themeMode}
          />
          {artwork.tags.length === 0 ? (
            <Text
              class="mt-[10px] text-[12px] leading-[17px]"
              style={{ color: props.scheme().onSurfaceVariant }}
            >
              暂无标签
            </Text>
          ) : (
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
                  themeMode={props.themeMode}
                  onPress={() => props.onToggleTag?.(tag.label)}
                />
              ))}
            </View>
          )}
        </VenireDetailBentoSurface>
      );
    case "comments":
      return (
        <VenireDetailBentoSurface
          variant="comments"
          padding={14}
          isDark={props.isDark}
          themeMode={props.themeMode}
        >
          <VenireDetailBentoSectionHeader
            title="简介与评论"
            countText={`${artwork.comments?.length ?? 0}`}
            accentColor={props.scheme().secondary}
            trailingLabel="全部"
            trailingIcon="chevronRight"
            onTrailingPress={props.onOpenCommentsInspector}
            isDark={props.isDark}
            themeMode={props.themeMode}
          />
          {artwork.description ? (
            <Text
              class="mt-[10px] mb-[8px] text-[13px] leading-[19px]"
              style={{ color: props.scheme().onSurfaceVariant }}
            >
              {artwork.description}
            </Text>
          ) : (
            <View class="h-[8px]" />
          )}
          <PtiloDetailCommentsList
            artwork={artwork}
            scheme={props.scheme}
            isCommentsLoading={props.isCommentsLoading}
            commentsError={props.commentsError}
            onRetryComments={props.onRetryComments}
          />
        </VenireDetailBentoSurface>
      );
    case "stats":
      return (
        <VenireDetailBentoSurface
          variant="stats"
          padding={14}
          isDark={props.isDark}
          themeMode={props.themeMode}
        >
          <VenireDetailBentoSectionHeader
            title="作品信息"
            countText={artwork.resolution}
            accentColor={props.scheme().tertiary}
            isDark={props.isDark}
            themeMode={props.themeMode}
          />
          <View class="mt-[10px] flex-row gap-[8px]">
            {[
              { label: "浏览", value: formatCompactCount(artwork.views) },
              {
                label: "点赞",
                value:
                  artwork.likes !== undefined
                    ? formatCompactCount(artwork.likes)
                    : "—",
              },
              { label: "收藏", value: formatCompactCount(artwork.bookmarks) },
              { label: "日期", value: artwork.publishDate },
            ].map((stat) => (
              <Card
                variant="filled"
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  paddingHorizontal: 6,
                  alignItems: "center",
                }}
              >
                <Text
                  class="text-[13px] leading-[17px] font-extrabold"
                  style={{ color: props.scheme().onSurface }}
                >
                  {stat.value}
                </Text>
                <Text
                  class="mt-[2px] text-[10px] leading-[13px] font-medium"
                  style={{ color: props.scheme().onSurfaceVariant }}
                >
                  {stat.label}
                </Text>
              </Card>
            ))}
          </View>
        </VenireDetailBentoSurface>
      );
    default:
      return null;
  }
}

export interface PtiloDetailMediaStageProps {
  readonly artwork: PtiloArtworkDetailData;
  readonly activePage: () => number;
  readonly safePageIndex: () => number;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly scheme: () => VenireDetailScheme;
  readonly wideLayout: boolean;
  readonly desktopMode: () => PtiloDetailDesktopLayoutMode;
  readonly mobileMode: () => PtiloDetailMobileLayoutMode;
  readonly zoom: () => number;
  readonly rotationDeg?: () => number;
  readonly coverLoadError?: () => boolean;
  readonly onRetryCover?: () => void;
  readonly onSelectPage: (index: number) => void;
  readonly onDoubleTapZoom: () => void;
}

export function PtiloDetailMediaStage(props: PtiloDetailMediaStageProps) {
  const { artwork } = props;
  const pageTint = () =>
    artwork.pageColors?.[props.safePageIndex()] ??
    DETAIL_THUMBNAIL_FALLBACK_TINTS[props.safePageIndex() % DETAIL_THUMBNAIL_FALLBACK_TINTS.length];
  const pageUri = () => artwork.pageImages?.[props.safePageIndex()];
  let lastTap = 0;

  return (
    <VenireDetailBentoSurface
      variant="gallery"
      padding={12}
      isDark={props.isDark}
      themeMode={props.themeMode}
    >
      <View
        onPress={() => {
          const now = Date.now();
          if (now - lastTap < 300) props.onDoubleTapZoom();
          lastTap = now;
        }}
        accessibilityLabel={formatPtiloDetailMediaA11yLabel({
          title: artwork.title,
          pageIndex: props.safePageIndex(),
          pageCount: artwork.pageCount,
          zoom: props.zoom(),
          rotationDeg: props.rotationDeg?.(),
        })}
        class="w-full overflow-hidden items-center justify-center relative"
        style={{
          height: props.wideLayout
            ? props.desktopMode() === "expanded" ? 480 : 420
            : props.mobileMode() === "immersive" ? 360 : 280,
          borderRadius: 20,
          backgroundColor: pageTint(),
        }}
      >
        {pageUri() && !props.coverLoadError?.() ? (
          <Image src={pageUri()!} class="w-full h-full object-cover" />
        ) : (
          <View
            testID="detail-missing-cover"
            accessibilityLabel="缺失封面占位"
            class="items-center justify-center gap-[8px] px-[16px]"
          >
            <View
              class="w-[56px] h-[56px] rounded-[18px] items-center justify-center"
              style={{ backgroundColor: detailHexAlpha(props.scheme().surfaceContainerLowest, 0.78) }}
            >
              <Icon source={LAYERS} size={24} color="onSurface" />
            </View>
            <Text
              class="text-[13px] leading-[18px] font-bold"
              style={{ color: props.scheme().onSurface, textOverflow: "ellipsis", maxWidth: "100%" }}
            >
              {props.coverLoadError?.()
                ? artwork.pageCount > 1
                  ? `第 ${props.safePageIndex() + 1} / ${artwork.pageCount} 页加载失败`
                  : "封面加载失败"
                : `${artwork.title} · P${props.safePageIndex() + 1}`}
            </Text>
            {props.coverLoadError?.() && props.onRetryCover ? (
              <Button
                variant="tonal"
                size="small"
                label={artwork.pageCount > 1 ? `重试第 ${props.safePageIndex() + 1} 页` : "重试封面"}
                accessibilityLabel={
                  artwork.pageCount > 1
                    ? `重试加载第 ${props.safePageIndex() + 1} 页，共 ${artwork.pageCount} 页`
                    : "重试加载封面图片"
                }
                onPress={props.onRetryCover}
              />
            ) : null}
          </View>
        )}
        <View
          accessibilityLabel={`第 ${props.safePageIndex() + 1} 页，共 ${Math.max(1, artwork.pageCount)} 页`}
          class="absolute right-[10px] top-[10px] px-[8px] py-[3px] rounded-full"
          style={{ backgroundColor: detailHexAlpha(props.scheme().surfaceContainerHighest, 0.88) }}
        >
          <Text class="text-[11px] leading-[14px] font-bold" style={{ color: props.scheme().onSurface }}>
            {`${props.safePageIndex() + 1} / ${Math.max(1, artwork.pageCount)}`}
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
            themeMode={props.themeMode}
            onSelectPage={props.onSelectPage}
          />
        </View>
      ) : null}
    </VenireDetailBentoSurface>
  );
}
