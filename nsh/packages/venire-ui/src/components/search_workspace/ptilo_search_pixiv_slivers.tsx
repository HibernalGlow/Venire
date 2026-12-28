/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_pixiv_slivers.dart`.
 *
 * Pixiv search result slivers: error banner, info notice banner, user/novel
 * result lists, loading indicator, empty state card, masonry/stream artwork
 * grid, and matched artists strip.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloPixivSearchArtworkItem {
  readonly id: string;
  readonly title: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly bookmarked?: boolean;
  readonly isKept?: boolean;
  readonly width?: number;
  readonly height?: number;
}

export interface PtiloPixivSearchUserItem {
  readonly id: string;
  readonly name: string;
  readonly handle?: string | null;
  readonly worksCount?: number;
}

export interface PtiloPixivSearchNovelItem {
  readonly id: string;
  readonly title: string;
  readonly authorName?: string | null;
  readonly tags?: readonly string[];
}

export interface PtiloPixivSearchNoticeCopy {
  readonly title: string;
  readonly subtitle?: string | null;
}

export interface PtiloPixivResultSliversProps {
  readonly searchMode?: 0 | 1 | 2;
  readonly horizontalPad?: number;
  readonly loadingSearch?: boolean;
  readonly lastSearchError?: string | null;
  readonly noticeCopy?: PtiloPixivSearchNoticeCopy | null;
  readonly activeDateRangeLabel?: string | null;
  readonly activeFilterCount?: number;
  readonly layoutMode?: "masonry" | "grid" | "stream";
  readonly results?: readonly PtiloPixivSearchArtworkItem[];
  readonly users?: readonly PtiloPixivSearchUserItem[];
  readonly novels?: readonly PtiloPixivSearchNovelItem[];
  readonly matchedArtists?: readonly PtiloPixivSearchUserItem[];
  readonly onRetry?: () => void;
  readonly onDismissNotice?: () => void;
  readonly onOpenFilter?: () => void;
  readonly onClearDateFilter?: () => void;
  readonly onBackToBoard?: () => void;
  readonly onOpenArtwork?: (art: PtiloPixivSearchArtworkItem) => void;
  readonly onToggleBookmark?: (art: PtiloPixivSearchArtworkItem) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onFilterByArtist?: (artistId: string, artistName: string) => void;
  readonly onOpenNovel?: (novel: PtiloPixivSearchNovelItem) => void;
  readonly onSearchTag?: (tag: string) => void;
  readonly renderArtworkCard?: (art: PtiloPixivSearchArtworkItem) => JSX.Element;
  readonly testID?: string;
}

/**
 * Full set of Pixiv search result slivers rendered sequentially for
 * artwork (0), user (1), and novel (2) search modes.
 */
export function Tree__pixivResultSlivers(
  props: PtiloPixivResultSliversProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const mode = () => props.searchMode ?? 0;
  const pad = () => props.horizontalPad ?? 16;
  const results = () => props.results ?? [];
  const users = () => props.users ?? [];
  const novels = () => props.novels ?? [];
  const artists = () => props.matchedArtists ?? [];
  const showNotice = () =>
    mode() === 0 && !props.lastSearchError && props.noticeCopy != null;

  return (
    <View
      testID={props.testID ?? "ptilo_pixiv_result_slivers"}
      style={{
        paddingHorizontal: pad(),
        paddingBottom: 24,
        rowGap: 10,
      }}
    >
      {props.lastSearchError ? (
        <View
          testID="ptilo_pixiv_search_error_card"
          style={{
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderRadius: 16,
            backgroundColor: theme().colors.errorContainer,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 10,
          }}
        >
          <View style={{ flexGrow: 1, flexShrink: 1, rowGap: 2 }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: theme().colors.onErrorContainer,
              }}
            >
              {props.lastSearchError}
            </Text>
          </View>
          {props.onRetry ? (
            <Button
              testID="ptilo_pixiv_search_retry_btn"
              variant="tonal"
              size="extraSmall"
              shape="round"
              disabled={Boolean(props.loadingSearch)}
              onPress={() => props.onRetry?.()}
            >
              重试
            </Button>
          ) : null}
        </View>
      ) : null}

      {showNotice() ? (
        <View
          testID="ptilo_pixiv_search_notice_banner"
          style={{
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 16,
            backgroundColor: theme().colors.secondaryContainer,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 10,
          }}
        >
          <View style={{ flexGrow: 1, flexShrink: 1, rowGap: 2 }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: theme().colors.onSecondaryContainer,
              }}
            >
              {props.noticeCopy?.title ?? ""}
            </Text>
            {props.noticeCopy?.subtitle ? (
              <Text
                style={{
                  fontSize: 12,
                  color: theme().colors.onSecondaryContainer,
                }}
              >
                {props.noticeCopy.subtitle}
              </Text>
            ) : null}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
            {props.onOpenFilter ? (
              <Button
                testID="ptilo_pixiv_search_notice_filter_btn"
                variant="text"
                size="extraSmall"
                onPress={() => props.onOpenFilter?.()}
              >
                调整筛选
              </Button>
            ) : null}
            {props.onDismissNotice ? (
              <Button
                variant="text"
                size="extraSmall"
                accessibilityLabel="关闭提示"
                onPress={() => props.onDismissNotice?.()}
              >
                ×
              </Button>
            ) : null}
          </View>
        </View>
      ) : null}

      {mode() === 1 ? (
        props.loadingSearch && users().length === 0 ? (
          <View
            style={{
              padding: 36,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
              正在加载画师…
            </Text>
          </View>
        ) : (
          <View style={{ rowGap: 8 }}>
            <Each
              items={users()}
              key={(user, idx) => `pixiv_user_${user.id}_${idx}`}
            >
              {(user) => (
                <View
                  role="button"
                  onPress={() => props.onOpenArtist?.(user.id, user.name)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    borderRadius: 16,
                    backgroundColor: theme().colors.surfaceContainerHigh,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    columnGap: 10,
                  }}
                >
                  <View style={{ flexGrow: 1, flexShrink: 1, rowGap: 2 }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: theme().colors.onSurface,
                      }}
                    >
                      {user.name}
                    </Text>
                    {user.handle || user.worksCount != null ? (
                      <Text
                        style={{
                          fontSize: 12,
                          color: theme().colors.onSurfaceVariant,
                        }}
                      >
                        {user.handle
                          ? user.handle
                          : `作品 ${user.worksCount ?? 0}`}
                      </Text>
                    ) : null}
                  </View>
                  {props.onFilterByArtist ? (
                    <Button
                      variant="tonal"
                      size="extraSmall"
                      shape="round"
                      onPress={() => props.onFilterByArtist?.(user.id, user.name)}
                    >
                      按画师筛选
                    </Button>
                  ) : null}
                </View>
              )}
            </Each>
          </View>
        )
      ) : mode() === 2 ? (
        props.loadingSearch && novels().length === 0 ? (
          <View
            style={{
              padding: 36,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
              正在加载小说…
            </Text>
          </View>
        ) : (
          <View style={{ rowGap: 8 }}>
            <Each
              items={novels()}
              key={(novel, idx) => `pixiv_novel_${novel.id}_${idx}`}
            >
              {(novel) => (
                <View
                  role="button"
                  onPress={() => props.onOpenNovel?.(novel)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    borderRadius: 16,
                    backgroundColor: theme().colors.surfaceContainerHigh,
                    rowGap: 4,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: theme().colors.onSurface,
                    }}
                  >
                    {novel.title}
                  </Text>
                  {novel.authorName ? (
                    <Text
                      style={{
                        fontSize: 12,
                        color: theme().colors.onSurfaceVariant,
                      }}
                    >
                      {novel.authorName}
                    </Text>
                  ) : null}
                  {novel.tags && novel.tags.length > 0 ? (
                    <View
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        columnGap: 6,
                        rowGap: 4,
                        paddingTop: 2,
                      }}
                    >
                      <Each
                        items={novel.tags.slice(0, 6)}
                        key={(tag, tidx) => `novel_tag_${novel.id}_${tidx}`}
                      >
                        {(tag) => (
                          <View
                            role="button"
                            onPress={() => props.onSearchTag?.(tag)}
                            style={{
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: 999,
                              backgroundColor: theme().colors.secondaryContainer,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                color: theme().colors.onSecondaryContainer,
                              }}
                            >
                              {`#${tag}`}
                            </Text>
                          </View>
                        )}
                      </Each>
                    </View>
                  ) : null}
                </View>
              )}
            </Each>
          </View>
        )
      ) : props.loadingSearch && results().length === 0 ? (
        <View
          style={{
            padding: 40,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
            正在搜索作品…
          </Text>
        </View>
      ) : results().length === 0 && !props.lastSearchError ? (
        <View
          style={{
            padding: 24,
            borderRadius: 20,
            backgroundColor: theme().colors.surfaceContainerLow,
            alignItems: "center",
            rowGap: 10,
          }}
        >
          <Text
            style={{
              fontSize: 15,
              fontWeight: "600",
              color: theme().colors.onSurface,
            }}
          >
            未找到匹配作品
          </Text>
          {props.activeDateRangeLabel ? (
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {`当前时间范围：${props.activeDateRangeLabel}`}
            </Text>
          ) : null}
          <View style={{ flexDirection: "row", columnGap: 8 }}>
            {props.activeDateRangeLabel && props.onClearDateFilter ? (
              <Button
                variant="tonal"
                size="extraSmall"
                shape="round"
                onPress={() => props.onClearDateFilter?.()}
              >
                清除时间范围
              </Button>
            ) : null}
            {props.onOpenFilter ? (
              <Button
                variant="outlined"
                size="extraSmall"
                shape="round"
                onPress={() => props.onOpenFilter?.()}
              >
                {`调整筛选${props.activeFilterCount ? ` (${props.activeFilterCount})` : ""}`}
              </Button>
            ) : null}
            {props.onBackToBoard ? (
              <Button
                variant="filled"
                size="extraSmall"
                shape="round"
                onPress={() => props.onBackToBoard?.()}
              >
                返回看板
              </Button>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={{ rowGap: 10 }}>
          <View
            style={{
              flexDirection: props.layoutMode === "stream" ? "column" : "row",
              flexWrap: props.layoutMode === "stream" ? "nowrap" : "wrap",
              columnGap: 10,
              rowGap: 10,
            }}
          >
            <Each
              items={results()}
              key={(art, idx) => `pixiv_art_${art.id}_${idx}`}
            >
              {(art) =>
                props.renderArtworkCard ? (
                  props.renderArtworkCard(art)
                ) : (
                  <View
                    role="button"
                    onPress={() => props.onOpenArtwork?.(art)}
                    style={{
                      padding: 12,
                      borderRadius: 16,
                      backgroundColor: theme().colors.surfaceContainerHigh,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      columnGap: 8,
                    }}
                  >
                    <View style={{ flexGrow: 1, flexShrink: 1, rowGap: 2 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: "600",
                          color: theme().colors.onSurface,
                        }}
                      >
                        {art.title}
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          color: theme().colors.onSurfaceVariant,
                        }}
                      >
                        {art.artistName}
                      </Text>
                    </View>
                    {props.onToggleBookmark ? (
                      <Button
                        variant={art.bookmarked ? "filled" : "tonal"}
                        size="extraSmall"
                        shape="round"
                        onPress={() => props.onToggleBookmark?.(art)}
                      >
                        {art.bookmarked ? "已收藏" : "收藏"}
                      </Button>
                    ) : null}
                  </View>
                )
              }
            </Each>
          </View>

          {artists().length > 0 ? (
            <View
              style={{
                paddingTop: 6,
                flexDirection: "row",
                flexWrap: "wrap",
                columnGap: 6,
                rowGap: 6,
              }}
            >
              <Each
                items={artists()}
                key={(artist, idx) => `matched_artist_${artist.id}_${idx}`}
              >
                {(artist) => (
                  <Button
                    variant="tonal"
                    size="extraSmall"
                    shape="round"
                    onPress={() => props.onOpenArtist?.(artist.id, artist.name)}
                  >
                    {artist.name}
                  </Button>
                )}
              </Each>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}
