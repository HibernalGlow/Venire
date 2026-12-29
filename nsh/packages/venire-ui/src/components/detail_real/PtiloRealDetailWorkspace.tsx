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
      class="flex-1 relative"
      style={{ backgroundColor: scheme().surface }}
    >
      <Scroll class="flex-1">
        <View class="flex-col p-[14px] gap-[12px]">
          {!isExpanded() ? (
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
            <View class="flex-col gap-[10px]">
              {identityCard}
              {tagsCard}
              {commentsCard}
              {statsCard}
            </View>
          ) : (
            <View class="flex-row items-start gap-[12px]">
              {/* Left Bento column */}
              <View class="flex-1 flex-col gap-[12px] min-w-0">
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
              <View class="flex-1 flex-col gap-[12px] min-w-0">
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

      {/* Bottom floating green `∨ 收起` pill in expanded desktop mode */}
      {isExpanded() ? (
        <View class="absolute left-0 right-0 bottom-[16px] items-center">
          <View
            role="button"
            onPress={() => props.onToggleExpand?.()}
            class="h-[38px] px-[18px] rounded-full flex-row items-center gap-[5px]"
            style={{ backgroundColor: scheme().primaryContainer }}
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
