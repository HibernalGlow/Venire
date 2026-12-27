/**
 * Independent NSH adapters for core `library/` views & controls:
 * - `PtiloFollowingQuickFilterStripAdapter` (`ptilo_following_quick_filter_strip.dart`)
 * - `PtiloWatchLaterTriageListAdapter` (`ptilo_watch_later_view.dart`)
 * - `PtiloLibraryKeepHeaderAdapter` (`ptilo_library_keep_section.dart`)
 * - `PtiloLibraryHistoryListAdapter` (`ptilo_library_sections.dart`)
 *
 * Reuses `MeTinyBadge` compat entry (`../me/PtiloMeWidgetShell`) and `getMeScheme` tokens.
 */

import { signal, Text, View } from "nsh";
import { getMeScheme, meHexAlpha } from "../me/me_tokens";
import { MeSegmentedGroup, MeSelectablePill, MeTinyBadge } from "../me/PtiloMeWidgetShell";

export type PtiloFollowingQuickBarMode =
  | "groupAndArtists"
  | "artistsOnly"
  | "restrictTabs"
  | "quickToggles"
  | "none";

export type PtiloFollowingRestrict = "all" | "public" | "private";

export interface PtiloFollowingActiveArtist {
  readonly id: string;
  readonly name: string;
  readonly count: number;
  readonly avatarUrl?: string;
}

export interface PtiloLibraryWorkRow {
  readonly id: string;
  readonly title: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly pageCount: number;
  readonly bookmarkCount?: number;
  readonly visitedLabel?: string;
  readonly isBookmarked: boolean;
  readonly isKept: boolean;
  readonly isWatchLater?: boolean;
}

const RESTRICT_LABELS: Record<PtiloFollowingRestrict, string> = {
  all: "全部",
  public: "公开",
  private: "私密",
};

/** 1. 关注动态筛选栏中段快捷条 (`ptilo_following_quick_filter_strip.dart`). */
export function PtiloFollowingQuickFilterStripAdapter(props: {
  readonly isDark: () => boolean;
  readonly mode: PtiloFollowingQuickBarMode;
  readonly restrict: PtiloFollowingRestrict;
  readonly artists: readonly PtiloFollowingActiveArtist[];
  readonly selectedArtistId: string | null;
  readonly groupByArtist: boolean;
  readonly hideBookmarked: boolean;
  readonly hideAi: boolean;
  readonly onSelectRestrict?: (restrict: PtiloFollowingRestrict) => void;
  readonly onSelectArtistFilter?: (artistId: string | null) => void;
  readonly onToggleGroupByArtist?: () => void;
  readonly onToggleHideBookmarked?: () => void;
  readonly onToggleHideAi?: () => void;
  readonly onCustomize?: () => void;
}) {
  const s = () => getMeScheme(props.isDark());

  return (
    <>
      {props.mode === "none" ? null : (
        <View
          testID="following_quick_filter_strip"
          class="flex-row flex-wrap items-center gap-[6px]"
        >
          {props.mode === "groupAndArtists" || props.mode === "quickToggles" ? (
            <MeSelectablePill
              testID="following_quick_group_by_artist_chip"
              text="按画师分组"
              selected={props.groupByArtist}
              isDark={props.isDark}
              onTap={() => props.onToggleGroupByArtist?.()}
            />
          ) : null}

          {props.mode === "groupAndArtists" || props.mode === "artistsOnly"
            ? props.artists.map((artist) => {
                const selected = () => props.selectedArtistId === artist.id;
                return (
                  <View
                    testID={`following_quick_artist_${artist.id}`}
                    role="button"
                    accessibilityState={{ selected: selected() }}
                    onPress={() =>
                      props.onSelectArtistFilter?.(selected() ? null : artist.id)
                    }
                    class="flex-row items-center gap-[4px] px-[10px] rounded-full"
                    style={{
                      height: 32,
                      backgroundColor: selected()
                        ? s().primaryContainer
                        : s().surfaceContainerHigh,
                      borderWidth: selected() ? 2 : 1,
                      borderColor: selected() ? s().primary : meHexAlpha(s().outlineVariant, 0.7),
                    }}
                  >
                    <Text
                      class="text-[11px] leading-[14px] font-bold"
                      style={{
                        color: selected() ? s().onPrimaryContainer : s().onSurface,
                      }}
                    >
                      {artist.name}
                    </Text>
                    {artist.count > 1 ? (
                      <MeTinyBadge
                        testID={`following_quick_artist_count_${artist.id}`}
                        text={String(artist.count)}
                        bg={selected() ? s().primary : s().surfaceContainerHighest}
                        fg={selected() ? s().onPrimary : s().onSurface}
                      />
                    ) : null}
                  </View>
                );
              })
            : null}

          {props.mode === "restrictTabs"
            ? (["all", "public", "private"] as const).map((v) => (
                <MeSelectablePill
                  testID={`following_quick_restrict_${v}`}
                  text={RESTRICT_LABELS[v]}
                  selected={props.restrict === v}
                  isDark={props.isDark}
                  onTap={() => props.onSelectRestrict?.(v)}
                />
              ))
            : null}

          {props.mode === "quickToggles" ? (
            <>
              <MeSelectablePill
                testID="following_quick_hide_bookmarked_chip"
                text="仅看未收藏"
                selected={props.hideBookmarked}
                isDark={props.isDark}
                onTap={() => props.onToggleHideBookmarked?.()}
              />
              <MeSelectablePill
                testID="following_quick_hide_ai_chip"
                text="隐藏 AI"
                selected={props.hideAi}
                isDark={props.isDark}
                onTap={() => props.onToggleHideAi?.()}
              />
            </>
          ) : null}

          <View
            testID="following_quick_bar_customize_btn"
            role="button"
            onPress={() => props.onCustomize?.()}
            class="px-[10px] rounded-full items-center justify-center"
            style={{ height: 32, backgroundColor: s().secondaryContainer }}
          >
            <Text
              class="text-[11px] leading-[14px] font-semibold"
              style={{ color: s().onSecondaryContainer }}
            >
              自定义
            </Text>
          </View>
        </View>
      )}
    </>
  );
}

/** 2. 收件 · 稍后再看分拣列表 (`ptilo_watch_later_view.dart`). */
export function PtiloWatchLaterTriageListAdapter(props: {
  readonly isDark: () => boolean;
  readonly items: readonly PtiloLibraryWorkRow[];
  readonly searchQuery?: string;
  readonly sort?: "recent" | "bookmarks" | "artist";
  readonly viewMode?: 0 | 1;
  readonly onChangeSort?: (sort: "recent" | "bookmarks" | "artist") => void;
  readonly onChangeViewMode?: (mode: 0 | 1) => void;
  readonly onClearSearch?: () => void;
  readonly onKeepAll?: (items: readonly PtiloLibraryWorkRow[]) => void;
  readonly onDownloadAll?: (items: readonly PtiloLibraryWorkRow[]) => void;
  readonly onClearInbox?: (items: readonly PtiloLibraryWorkRow[]) => void;
  readonly onOpenDetail?: (item: PtiloLibraryWorkRow) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark?: (item: PtiloLibraryWorkRow) => void;
  readonly onToggleKeep?: (item: PtiloLibraryWorkRow) => void;
  readonly onDownload?: (item: PtiloLibraryWorkRow) => void;
  readonly onMarkDone?: (item: PtiloLibraryWorkRow) => void;
}) {
  const s = () => getMeScheme(props.isDark());
  const localSort = signal<"recent" | "bookmarks" | "artist">(props.sort ?? "recent");
  const localView = signal<0 | 1>(props.viewMode ?? 0);
  const activeSort = () => props.sort ?? localSort();
  const activeView = () => props.viewMode ?? localView();
  const hasSearch = () => (props.searchQuery ?? "").trim().length > 0;

  return (
    <View
      testID="ptilo_watch_later_view"
      class="flex-col gap-[10px] p-[12px]"
      style={{
        borderRadius: 20,
        backgroundColor: s().surfaceContainerLow,
        borderWidth: 1,
        borderColor: meHexAlpha(s().outlineVariant, 0.35),
      }}
    >
      {/* Header + count badge + bulk actions */}
      <View class="flex-row flex-wrap items-center justify-between gap-[8px]">
        <View class="flex-row items-center gap-[8px]">
          <Text class="text-[15px] leading-[20px] font-bold" style={{ color: s().onSurface }}>
            收件 · 稍后再看
          </Text>
          <MeTinyBadge
            testID="watch_later_pending_badge"
            text={`${props.items.length} 待处理`}
            bg={s().tertiaryContainer}
            fg={s().onTertiaryContainer}
          />
        </View>
        {props.items.length > 0 ? (
          <View class="flex-row items-center gap-[6px]">
            <View
              testID="watch_later_keep_all_btn"
              role="button"
              onPress={() => props.onKeepAll?.(props.items)}
              class="px-[10px] py-[5px] rounded-full"
              style={{ backgroundColor: s().secondaryContainer }}
            >
              <Text class="text-[11px] font-semibold" style={{ color: s().onSecondaryContainer }}>
                全部转留存
              </Text>
            </View>
            <View
              testID="watch_later_download_all_btn"
              role="button"
              onPress={() => props.onDownloadAll?.(props.items)}
              class="px-[10px] py-[5px] rounded-full"
              style={{ backgroundColor: s().surfaceContainerHigh }}
            >
              <Text class="text-[11px] font-semibold" style={{ color: s().onSurface }}>
                全部下载
              </Text>
            </View>
            <View
              testID="watch_later_clear_all_btn"
              role="button"
              onPress={() => props.onClearInbox?.(props.items)}
              class="px-[10px] py-[5px] rounded-full"
              style={{ backgroundColor: s().errorContainer }}
            >
              <Text class="text-[11px] font-semibold" style={{ color: s().onErrorContainer }}>
                清空收件
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      {/* View mode & sort selectors */}
      <View class="flex-row items-center gap-[8px]">
        <View class="flex-1">
          <MeSegmentedGroup
            testIDPrefix="watch_later_view"
            selected={String(activeView())}
            isDark={props.isDark}
            onChange={(v) => {
              const next = (v === "1" ? 1 : 0) as 0 | 1;
              localView.set(next);
              props.onChangeViewMode?.(next);
            }}
            options={[
              { value: "0", label: "收件整理" },
              { value: "1", label: "画廊视图" },
            ]}
          />
        </View>
        <View class="flex-1">
          <MeSegmentedGroup
            testIDPrefix="watch_later_sort"
            selected={activeSort()}
            isDark={props.isDark}
            onChange={(v) => {
              const next = v as "recent" | "bookmarks" | "artist";
              localSort.set(next);
              props.onChangeSort?.(next);
            }}
            options={[
              { value: "recent", label: "最新加入" },
              { value: "bookmarks", label: "按热度" },
              { value: "artist", label: "按画师" },
            ]}
          />
        </View>
      </View>

      {/* Rows or empty state */}
      {props.items.length === 0 ? (
        <View
          testID="watch_later_empty_card"
          class="flex-col items-center justify-center gap-[6px] py-[18px] px-[12px]"
          style={{ borderRadius: 14, backgroundColor: s().surfaceContainerHigh }}
        >
          <Text class="text-[13px] font-bold" style={{ color: s().onSurface }}>
            {hasSearch() ? "收件中无匹配作品" : "收件箱已清空"}
          </Text>
          <Text class="text-[11px]" style={{ color: s().onSurfaceVariant }}>
            {hasSearch()
              ? "清空搜索或筛选条件后重试"
              : "浏览作品时点击「稍后再看」即可暂存到这里统一分拣。"}
          </Text>
          {hasSearch() && props.onClearSearch ? (
            <View
              testID="watch_later_clear_search_btn"
              role="button"
              onPress={props.onClearSearch}
              class="px-[12px] py-[5px] rounded-full mt-[4px]"
              style={{ backgroundColor: s().primaryContainer }}
            >
              <Text class="text-[11px] font-bold" style={{ color: s().onPrimaryContainer }}>
                清空搜索
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View class="flex-col gap-[6px]">
          {props.items.map((item) => (
            <View
              testID={`watch_later_row_${item.id}`}
              class="flex-row items-center justify-between gap-[8px] p-[10px]"
              style={{ borderRadius: 14, backgroundColor: s().surfaceContainer }}
            >
              <View class="flex-1 flex-col gap-[2px]">
                <View
                  testID={`watch_later_open_${item.id}`}
                  role="button"
                  onPress={() => props.onOpenDetail?.(item)}
                >
                  <Text class="text-[13px] font-bold truncate" style={{ color: s().onSurface }}>
                    {item.title}
                  </Text>
                </View>
                <View class="flex-row items-center gap-[4px]">
                  <View
                    testID={`watch_later_artist_${item.id}`}
                    role="button"
                    onPress={() => props.onOpenArtist?.(item.artistId, item.artistName)}
                  >
                    <Text class="text-[11px] font-semibold" style={{ color: s().primary }}>
                      {item.artistName}
                    </Text>
                  </View>
                  <Text class="text-[11px]" style={{ color: s().onSurfaceVariant }}>
                    {`· ${item.pageCount}P · ID ${item.id}`}
                  </Text>
                </View>
              </View>

              <View class="flex-row items-center gap-[4px]">
                <View
                  testID={`watch_later_bm_${item.id}`}
                  role="button"
                  onPress={() => props.onToggleBookmark?.(item)}
                  class="px-[8px] py-[4px] rounded-full"
                  style={{
                    backgroundColor: item.isBookmarked
                      ? s().primaryContainer
                      : s().surfaceContainerHigh,
                  }}
                >
                  <Text
                    class="text-[10px] font-semibold"
                    style={{
                      color: item.isBookmarked ? s().onPrimaryContainer : s().onSurfaceVariant,
                    }}
                  >
                    {item.isBookmarked ? "已收藏" : "收藏"}
                  </Text>
                </View>
                <View
                  testID={`watch_later_keep_${item.id}`}
                  role="button"
                  onPress={() => props.onToggleKeep?.(item)}
                  class="px-[8px] py-[4px] rounded-full"
                  style={{
                    backgroundColor: item.isKept
                      ? s().secondaryContainer
                      : s().surfaceContainerHigh,
                  }}
                >
                  <Text
                    class="text-[10px] font-semibold"
                    style={{
                      color: item.isKept ? s().onSecondaryContainer : s().onSurfaceVariant,
                    }}
                  >
                    {item.isKept ? "已留存" : "留存"}
                  </Text>
                </View>
                <View
                  testID={`watch_later_dl_${item.id}`}
                  role="button"
                  onPress={() => props.onDownload?.(item)}
                  class="px-[8px] py-[4px] rounded-full"
                  style={{ backgroundColor: s().surfaceContainerHigh }}
                >
                  <Text class="text-[10px] font-semibold" style={{ color: s().onSurface }}>
                    下载
                  </Text>
                </View>
                <View
                  testID={`watch_later_done_${item.id}`}
                  role="button"
                  onPress={() => props.onMarkDone?.(item)}
                  class="px-[8px] py-[4px] rounded-full"
                  style={{ backgroundColor: s().primary }}
                >
                  <Text class="text-[10px] font-bold" style={{ color: s().onPrimary }}>
                    移出
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/** 3. 本地留存仓头部与空态 (`ptilo_library_keep_section.dart`). */
export function PtiloLibraryKeepHeaderAdapter(props: {
  readonly isDark: () => boolean;
  readonly count: number;
  readonly sort?: "recent" | "oldest";
  readonly onChangeSort?: (sort: "recent" | "oldest") => void;
  readonly onOpenFilter?: () => void;
}) {
  const s = () => getMeScheme(props.isDark());
  const localSort = signal<"recent" | "oldest">(props.sort ?? "recent");
  const activeSort = () => props.sort ?? localSort();

  return (
    <View
      testID="library_keep_section"
      class="flex-col gap-[8px] p-[12px]"
      style={{
        borderRadius: 20,
        backgroundColor: s().surfaceContainerLow,
        borderWidth: 1,
        borderColor: meHexAlpha(s().outlineVariant, 0.35),
      }}
    >
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-row items-center gap-[8px]">
          <Text class="text-[15px] font-extrabold" style={{ color: s().onSurface }}>
            本地留存
          </Text>
          <MeTinyBadge
            testID="library_keep_count_badge"
            text={String(props.count)}
            bg={s().secondaryContainer}
            fg={s().onSecondaryContainer}
          />
        </View>
        <View class="flex-row items-center gap-[6px]">
          <View
            testID="library_keep_filter_btn"
            role="button"
            onPress={() => props.onOpenFilter?.()}
            class="px-[10px] py-[5px] rounded-full"
            style={{ backgroundColor: s().surfaceContainerHigh }}
          >
            <Text class="text-[11px] font-semibold" style={{ color: s().onSurface }}>
              筛选
            </Text>
          </View>
          <View class="w-[152px]">
            <MeSegmentedGroup
              testIDPrefix="library_keep_sort"
              selected={activeSort()}
              isDark={props.isDark}
              onChange={(v) => {
                const next = (v === "oldest" ? "oldest" : "recent") as "recent" | "oldest";
                localSort.set(next);
                props.onChangeSort?.(next);
              }}
              options={[
                { value: "recent", label: "最新留存" },
                { value: "oldest", label: "最早留存" },
              ]}
            />
          </View>
        </View>
      </View>

      {props.count === 0 ? (
        <Text testID="library_keep_empty_text" class="text-[12px]" style={{ color: s().onSurfaceVariant }}>
          暂无本地留存作品，可在任意作品详情点击「留存」加入。
        </Text>
      ) : null}
    </View>
  );
}

/** 4. 浏览历史列表与工具栏 (`ptilo_library_sections.dart`). */
export function PtiloLibraryHistoryListAdapter(props: {
  readonly isDark: () => boolean;
  readonly items: readonly PtiloLibraryWorkRow[];
  readonly lockedToSite?: boolean;
  readonly hasFilter?: boolean;
  readonly viewMode?: 0 | 1;
  readonly onToggleSiteLock?: () => void;
  readonly onChangeViewMode?: (mode: 0 | 1) => void;
  readonly onRefresh?: () => void;
  readonly onClearHistory?: () => void;
  readonly onOpenDetail?: (item: PtiloLibraryWorkRow) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark?: (item: PtiloLibraryWorkRow) => void;
  readonly onToggleKeep?: (item: PtiloLibraryWorkRow) => void;
  readonly onToggleWatchLater?: (item: PtiloLibraryWorkRow) => void;
}) {
  const s = () => getMeScheme(props.isDark());
  const localView = signal<0 | 1>(props.viewMode ?? 1);
  const activeView = () => props.viewMode ?? localView();

  return (
    <View
      testID="library_history_section"
      class="flex-col gap-[8px] p-[12px]"
      style={{
        borderRadius: 20,
        backgroundColor: s().surfaceContainerLow,
        borderWidth: 1,
        borderColor: meHexAlpha(s().outlineVariant, 0.35),
      }}
    >
      <View class="flex-row flex-wrap items-center justify-between gap-[6px]">
        <View class="flex-row items-center gap-[6px]">
          <MeSelectablePill
            testID="library_history_site_lock_btn"
            text={props.lockedToSite ? "仅当前站点" : "全部站点"}
            selected={Boolean(props.lockedToSite)}
            isDark={props.isDark}
            onTap={() => props.onToggleSiteLock?.()}
          />
          <View class="w-[140px]">
            <MeSegmentedGroup
              testIDPrefix="library_history_view"
              selected={String(activeView())}
              isDark={props.isDark}
              onChange={(v) => {
                const next = (v === "0" ? 0 : 1) as 0 | 1;
                localView.set(next);
                props.onChangeViewMode?.(next);
              }}
              options={[
                { value: "0", label: "画廊视图" },
                { value: "1", label: "列表视图" },
              ]}
            />
          </View>
        </View>
        <View class="flex-row items-center gap-[6px]">
          <View
            testID="library_history_refresh_btn"
            role="button"
            onPress={() => props.onRefresh?.()}
            class="px-[10px] py-[5px] rounded-full"
            style={{ backgroundColor: s().surfaceContainerHigh }}
          >
            <Text class="text-[11px] font-semibold" style={{ color: s().onSurface }}>
              刷新
            </Text>
          </View>
          {props.items.length > 0 ? (
            <View
              testID="library_history_clear_btn"
              role="button"
              onPress={() => props.onClearHistory?.()}
              class="px-[10px] py-[5px] rounded-full"
              style={{ backgroundColor: s().errorContainer }}
            >
              <Text class="text-[11px] font-semibold" style={{ color: s().onErrorContainer }}>
                清空历史
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {props.items.length === 0 ? (
        <View
          testID="library_history_empty_card"
          class="py-[14px] px-[12px] items-center"
          style={{ borderRadius: 14, backgroundColor: s().surfaceContainerHigh }}
        >
          <Text class="text-[12px] font-semibold" style={{ color: s().onSurfaceVariant }}>
            {props.hasFilter ? "没有匹配当前筛选条件的浏览历史" : "暂无浏览历史"}
          </Text>
        </View>
      ) : (
        <View class="flex-col gap-[6px]">
          {props.items.map((item) => (
            <View
              testID={`library_history_row_${item.id}`}
              class="flex-row items-center justify-between gap-[8px] p-[10px]"
              style={{ borderRadius: 14, backgroundColor: s().surfaceContainer }}
            >
              <View class="flex-1 flex-col gap-[2px]">
                <View
                  testID={`library_history_open_${item.id}`}
                  role="button"
                  onPress={() => props.onOpenDetail?.(item)}
                >
                  <Text class="text-[13px] font-semibold truncate" style={{ color: s().onSurface }}>
                    {item.title}
                  </Text>
                </View>
                <View class="flex-row items-center gap-[4px]">
                  <View
                    testID={`library_history_artist_${item.id}`}
                    role="button"
                    onPress={() => props.onOpenArtist?.(item.artistId, item.artistName)}
                  >
                    <Text class="text-[11px] font-semibold" style={{ color: s().primary }}>
                      {item.artistName}
                    </Text>
                  </View>
                  <Text class="text-[11px]" style={{ color: s().onSurfaceVariant }}>
                    {`· ${item.pageCount < 1 ? 1 : item.pageCount}P${item.visitedLabel ? ` · ${item.visitedLabel}` : ""}`}
                  </Text>
                </View>
              </View>
              <View class="flex-row items-center gap-[4px]">
                <View
                  testID={`library_history_bm_${item.id}`}
                  role="button"
                  onPress={() => props.onToggleBookmark?.(item)}
                  class="px-[8px] py-[4px] rounded-full"
                  style={{
                    backgroundColor: item.isBookmarked
                      ? s().primaryContainer
                      : s().surfaceContainerHigh,
                  }}
                >
                  <Text class="text-[10px] font-semibold" style={{ color: s().onSurface }}>
                    {item.isBookmarked ? "已藏" : "收藏"}
                  </Text>
                </View>
                <View
                  testID={`library_history_keep_${item.id}`}
                  role="button"
                  onPress={() => props.onToggleKeep?.(item)}
                  class="px-[8px] py-[4px] rounded-full"
                  style={{
                    backgroundColor: item.isKept
                      ? s().secondaryContainer
                      : s().surfaceContainerHigh,
                  }}
                >
                  <Text class="text-[10px] font-semibold" style={{ color: s().onSurface }}>
                    {item.isKept ? "已留" : "留存"}
                  </Text>
                </View>
                <View
                  testID={`library_history_wl_${item.id}`}
                  role="button"
                  onPress={() => props.onToggleWatchLater?.(item)}
                  class="px-[8px] py-[4px] rounded-full"
                  style={{
                    backgroundColor: item.isWatchLater
                      ? s().tertiaryContainer
                      : s().surfaceContainerHigh,
                  }}
                >
                  <Text class="text-[10px] font-semibold" style={{ color: s().onSurface }}>
                    {item.isWatchLater ? "已收件" : "稍后"}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
