/**
 * Composed `PtiloRealDetailWorkspace` — 1:1 with real Ptilo captures:
 * - Desktop (`desktop_center` / `desktop_expanded`): peeking carousel + top page bar
 *   + toolbar + 2-column Bento grid (Left: Identity, ArtistWorks, Stats; Right: Tags, Comments, Related)
 *   + optional floating bottom `∨ 收起` pill.
 * - Mobile (`mobile`): peeking carousel + thumbnail dock pill + toolbar + single-column
 *   Bento stack (`Identity -> Tags -> Comments -> Stats`).
 */

import type { ImageAsset } from "nsh";
import { Scroll, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DetailGlyph } from "../detail/DetailGlyph";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type VenireDetailPalette,
} from "../detail/detail_tokens";
import {
  PtiloRealDetailCommentsCard,
  PtiloRealDetailStatsCard,
  type RealDetailCommentItem,
} from "./PtiloRealDetailCommentsAndStats";
import { PtiloRealDetailIdentityCard } from "./PtiloRealDetailIdentityCard";
import {
  PtiloRealDetailArtistWorksCard,
  PtiloRealDetailHeroCarousel,
  PtiloRealDetailRelatedWorksCard,
  type RealPreviewWorkItem,
} from "./PtiloRealDetailPreviewCards";
import {
  PtiloRealDetailTagsCard,
  type RealDetailTagCategoryGroup,
} from "./PtiloRealDetailTagsCard";
import { PtiloRealDetailTopToolbar } from "./PtiloRealDetailTopToolbar";

export interface PtiloRealDetailData {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly artistInitial: string;
  readonly artistWorksTitle: string;
  readonly artistWorksCount: number;
  readonly pageCount: number;
  readonly bookmarks: number;
  readonly views: number;
  readonly resolution: string;
  readonly caption?: string;
  readonly pageImages?: readonly (string | ImageAsset)[];
  readonly pageColors?: readonly string[];
  readonly tagGroups: readonly RealDetailTagCategoryGroup[];
  readonly tagTotalCount: number;
  readonly comments: readonly RealDetailCommentItem[];
  readonly commentTotalCount: number;
  readonly artistWorks: readonly RealPreviewWorkItem[];
  readonly relatedWorks: readonly RealPreviewWorkItem[];
  readonly relatedTotalCount: number;
}

export interface PtiloRealDetailWorkspaceProps {
  readonly data: PtiloRealDetailData;
  readonly layout: () => "desktop_center" | "desktop_expanded" | "mobile";
  readonly activePage: () => number;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept: () => boolean;
  readonly isWatchLater: () => boolean;
  readonly isTranslated: () => boolean;
  readonly tagsGrouped: () => boolean;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onSelectPage: (i: number) => void;
  readonly onToggleBookmark: () => void;
  readonly onToggleFollow: () => void;
  readonly onToggleKeep: () => void;
  readonly onToggleWatchLater: () => void;
  readonly onToggleTranslate: () => void;
  readonly onToggleTagsGrouped: () => void;
  readonly onToggleExpand?: () => void;
  readonly onOpenArtist?: () => void;
  readonly onOpenSeries?: () => void;
  readonly onDownload?: () => void;
  readonly onOpenReader?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onOpenTranslateMenu?: () => void;
  readonly onOpenReactionWheel?: () => void;
  readonly onAddReaction?: () => void;
  readonly onTapTag?: (label: string) => void;
  readonly onToggleMultiSelect?: () => void;
  readonly onToggleTagsCollapsed?: () => void;
  readonly onOpenAllComments?: () => void;
  readonly onOpenOriginalUrl?: () => void;
  readonly onOpenArtistHome?: () => void;
  readonly onSelectArtistWork?: (workId: string) => void;
  readonly onSelectRelatedWork?: (workId: string) => void;
  readonly onOpenArtistRecommend?: () => void;
  readonly onPinBubble?: () => void;
  readonly onChangeLayout?: () => void;
  readonly onOpenMoreMenu?: () => void;
  readonly onOpenExternal?: () => void;
}

export function PtiloRealDetailWorkspace(props: PtiloRealDetailWorkspaceProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const mode = () =>
    props.themeMode
      ? props.themeMode()
      : expressiveTheme().isEnergy
        ? "energy"
        : "calm_m3e";
  const palette = props.palette;
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );
  const isMobile = () => props.layout() === "mobile";
  const isExpanded = () => props.layout() === "desktop_expanded";
  const hasArtworkIdentity = () =>
    Boolean(props.data.id.trim() || props.data.title.trim());
  const hasPreviewPages = () => props.data.pageCount > 0;
  const workspaceLabel = () => {
    const title = props.data.title.trim();
    return title ? `作品详情工作台：${title}` : "作品详情工作台";
  };
  const openOriginalHandler = () =>
    props.onOpenExternal ?? props.onOpenInBrowser ?? props.onOpenOriginalUrl;
  const pillBorderColor = () =>
    detailHexAlpha(
      scheme().outlineVariant,
      props.isDark() ? 0.48 : 0.34,
    );
  const emptyCardBorderColor = () =>
    detailHexAlpha(
      scheme().outlineVariant,
      props.isDark() ? 0.42 : 0.3,
    );
  const recoveryButtonBorderColor = () =>
    detailHexAlpha(
      scheme().onPrimaryContainer,
      props.isDark() ? 0.24 : 0.16,
    );

  if (!hasArtworkIdentity()) {
    const openOriginal = openOriginalHandler();
    const canToggleExpand = Boolean(props.onToggleExpand);
    return (
      <View
        class="flex-1 items-center justify-center p-[20px] min-w-0"
        style={{ backgroundColor: scheme().surface }}
        accessibilityLabel="作品详情空态提示"
      >
        <View
          class="w-full max-w-[420px] rounded-[20px] p-[18px] flex-col gap-[10px] min-w-0 overflow-hidden"
          style={{
            backgroundColor: scheme().surfaceContainer,
            borderWidth: 1,
            borderColor: emptyCardBorderColor(),
          }}
        >
          <Text
            class="text-[15px] leading-[21px] font-bold"
            style={{ color: scheme().onSurface }}
          >
            暂无可展示的作品详情
          </Text>
          <Text
            class="text-[13px] leading-[19px]"
            style={{ color: scheme().onSurfaceVariant }}
          >
            当前作品数据尚未加载完成或已失效，可尝试重新打开原站或返回上一级列表重试。
          </Text>
          <View class="flex-row flex-wrap items-center gap-[8px] pt-[4px] min-w-0">
            {openOriginal ? (
              <View
                role="button"
                accessibilityLabel="打开作品原站"
                accessibilityState={{ disabled: false }}
                onPress={() => openOriginal()}
                class="h-[36px] px-[14px] rounded-full flex-row items-center justify-center"
                style={{
                  backgroundColor: scheme().primaryContainer,
                  borderWidth: 1,
                  borderColor: recoveryButtonBorderColor(),
                }}
              >
                <Text
                  class="text-[13px] leading-[17px] font-bold"
                  style={{ color: scheme().onPrimaryContainer }}
                >
                  打开原站
                </Text>
              </View>
            ) : null}
            {canToggleExpand ? (
              <View
                role="button"
                accessibilityLabel={isExpanded() ? "收起详情视图" : "返回默认详情视图"}
                accessibilityState={{ expanded: isExpanded(), disabled: false }}
                onPress={() => props.onToggleExpand?.()}
                class="h-[36px] px-[14px] rounded-full flex-row items-center justify-center"
                style={{
                  backgroundColor: scheme().surfaceContainerHigh,
                  borderWidth: 1,
                  borderColor: emptyCardBorderColor(),
                }}
              >
                <Text
                  class="text-[13px] leading-[17px] font-bold"
                  style={{ color: scheme().onSurface }}
                >
                  {isExpanded() ? "收起" : "返回"}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    );
  }

  const identityCard = (
    <PtiloRealDetailIdentityCard
      title={props.data.title}
      artistName={props.data.artistName}
      artistInitial={props.data.artistInitial}
      isBookmarked={props.isBookmarked}
      isFollowed={props.isFollowed}
      isKept={props.isKept}
      isWatchLater={props.isWatchLater}
      isTranslated={props.isTranslated}
      isDark={props.isDark}
      themeMode={mode}
      palette={palette}
      onOpenArtist={props.onOpenArtist}
      onOpenSeries={props.onOpenSeries}
      onDownload={props.onDownload}
      onToggleFollow={props.onToggleFollow}
      onToggleBookmark={props.onToggleBookmark}
      onToggleKeep={props.onToggleKeep}
      onToggleWatchLater={props.onToggleWatchLater}
      onOpenReader={props.onOpenReader}
      onOpenInBrowser={props.onOpenInBrowser}
      onToggleTranslate={props.onToggleTranslate}
      onOpenTranslateMenu={props.onOpenTranslateMenu}
      onOpenReactionWheel={props.onOpenReactionWheel}
      onAddReaction={props.onAddReaction}
    />
  );

  const tagsCard = (
    <PtiloRealDetailTagsCard
      groups={props.data.tagGroups}
      totalCount={props.data.tagTotalCount}
      isDark={props.isDark}
      themeMode={mode}
      palette={palette}
      grouped={props.tagsGrouped}
      onToggleGrouped={props.onToggleTagsGrouped}
      onToggleMultiSelect={props.onToggleMultiSelect}
      onToggleCollapsed={props.onToggleTagsCollapsed}
      onTapTag={props.onTapTag}
    />
  );

  const commentsCard = (
    <PtiloRealDetailCommentsCard
      comments={props.data.comments}
      totalCount={props.data.commentTotalCount}
      isDark={props.isDark}
      themeMode={mode}
      palette={palette}
      onOpenAll={props.onOpenAllComments}
    />
  );

  const statsCard = (
    <PtiloRealDetailStatsCard
      bookmarks={props.data.bookmarks}
      views={props.data.views}
      pageCount={props.data.pageCount}
      resolution={props.data.resolution}
      artworkId={props.data.id}
      caption={props.data.caption}
      isDark={props.isDark}
      themeMode={mode}
      palette={palette}
      onOpenOriginalUrl={props.onOpenOriginalUrl ?? props.onOpenInBrowser}
    />
  );

  return (
    <View
      class="flex-1 relative min-w-0 overflow-hidden"
      style={{ backgroundColor: scheme().surface }}
      accessibilityLabel={workspaceLabel()}
    >
      <Scroll class="flex-1 min-w-0" accessibilityLabel="作品详情内容滚动区">
        <View
          class={
            isExpanded()
              ? "flex-col w-full min-w-0 p-[14px] pb-[72px] gap-[12px]"
              : "flex-col w-full min-w-0 p-[14px] gap-[12px]"
          }
        >
          {!isExpanded() ? (
            hasPreviewPages() ? (
              <PtiloRealDetailHeroCarousel
                pageCount={props.data.pageCount}
                activePage={props.activePage}
                pageImages={props.data.pageImages}
                pageColors={props.data.pageColors}
                variant={isMobile() ? "mobile" : "desktop"}
                isDark={props.isDark}
                themeMode={mode}
                palette={palette}
                onSelectPage={props.onSelectPage}
                onOpenExternal={props.onOpenExternal ?? props.onOpenInBrowser}
              />
            ) : (
              <View
                class="w-full min-w-0 rounded-[18px] p-[16px] flex-row flex-wrap items-center justify-between gap-[10px]"
                style={{
                  backgroundColor: scheme().surfaceContainerLow,
                  borderWidth: 1,
                  borderColor: emptyCardBorderColor(),
                }}
                accessibilityLabel="作品预览空态提示"
              >
                <View class="flex-1 min-w-0 flex-col gap-[2px]">
                  <Text
                    class="text-[13px] leading-[18px] font-bold"
                    style={{ color: scheme().onSurface }}
                  >
                    暂无可预览画页
                  </Text>
                  <Text
                    class="text-[12px] leading-[17px]"
                    style={{ color: scheme().onSurfaceVariant }}
                  >
                    当前条目未包含预览页，请稍后重试或前往原站查看。
                  </Text>
                </View>
                {openOriginalHandler() ? (
                  <View
                    role="button"
                    accessibilityLabel="前往原站查看预览"
                    accessibilityState={{ disabled: false }}
                    onPress={() => openOriginalHandler()?.()}
                    class="h-[34px] px-[12px] rounded-full flex-row items-center justify-center"
                    style={{
                      backgroundColor: scheme().primaryContainer,
                      borderWidth: 1,
                      borderColor: recoveryButtonBorderColor(),
                    }}
                  >
                    <Text
                      class="text-[12px] leading-[16px] font-bold"
                      style={{ color: scheme().onPrimaryContainer }}
                    >
                      前往原站
                    </Text>
                  </View>
                ) : null}
              </View>
            )
          ) : null}

          <PtiloRealDetailTopToolbar
            isDark={props.isDark}
            themeMode={mode}
            palette={palette}
            expanded={isExpanded}
            onOpenArtistRecommend={props.onOpenArtistRecommend ?? props.onOpenArtist}
            onPinBubble={props.onPinBubble}
            onChangeLayout={props.onChangeLayout}
            onOpenReader={props.onOpenReader}
            onToggleExpand={props.onToggleExpand}
            onOpenMoreMenu={props.onOpenMoreMenu}
          />

          {isMobile() ? (
            <View
              class="flex-col w-full min-w-0 gap-[10px]"
              accessibilityLabel="移动端作品详情信息栏"
            >
              {identityCard}
              {tagsCard}
              {commentsCard}
              {statsCard}
            </View>
          ) : (
            <View class="flex-row items-start w-full min-w-0 gap-[12px]">
              {/* Left Bento column */}
              <View
                class="flex-1 flex-col gap-[12px] min-w-0"
                accessibilityLabel="作品基础信息与统计栏"
              >
                {identityCard}
                <PtiloRealDetailArtistWorksCard
                  artistTitle={props.data.artistWorksTitle}
                  totalCount={props.data.artistWorksCount}
                  works={props.data.artistWorks}
                  isDark={props.isDark}
                  themeMode={mode}
                  palette={palette}
                  onOpenArtistHome={props.onOpenArtistHome ?? props.onOpenArtist}
                  onSelectWork={props.onSelectArtistWork}
                />
                {statsCard}
              </View>

              {/* Right Bento column */}
              <View
                class="flex-1 flex-col gap-[12px] min-w-0"
                accessibilityLabel="作品标签与评论栏"
              >
                {tagsCard}
                {commentsCard}
                {isExpanded() ? (
                  <PtiloRealDetailRelatedWorksCard
                    totalCount={props.data.relatedTotalCount}
                    works={props.data.relatedWorks}
                    isDark={props.isDark}
                    themeMode={mode}
                    palette={palette}
                    onSelectWork={props.onSelectRelatedWork}
                  />
                ) : null}
              </View>
            </View>
          )}
        </View>
      </Scroll>

      {/* Bottom floating `∨ 收起` pill in expanded desktop mode */}
      {isExpanded() ? (
        <View class="absolute left-0 right-0 bottom-[16px] px-[14px] items-center">
          <View
            role="button"
            accessibilityLabel="收起展开的详情视图"
            accessibilityState={{
              expanded: true,
              disabled: !props.onToggleExpand,
            }}
            onPress={() => props.onToggleExpand?.()}
            class="h-[38px] max-w-full px-[18px] rounded-full flex-row items-center gap-[5px]"
            style={{
              backgroundColor: scheme().primaryContainer,
              borderWidth: 1,
              borderColor: pillBorderColor(),
            }}
          >
            <DetailGlyph
              name="chevronDown"
              size={15}
              color={() => scheme().onPrimaryContainer}
            />
            <Text
              class="text-[13px] leading-[17px] font-bold"
              style={{ color: scheme().onPrimaryContainer }}
            >
              收起
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}
