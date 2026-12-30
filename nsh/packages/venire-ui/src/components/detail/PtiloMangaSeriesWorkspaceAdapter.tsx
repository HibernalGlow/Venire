import { Image, Scroll, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  type VenireDetailScheme,
  detailHexAlpha,
} from "./detail_tokens";
import {
  LaneBGlyph,
  LaneBMiniPill,
  LaneBShapedBox,
} from "./DetailLaneBPrimitives";
import type { PtiloArtistMangaWorkItem } from "./PtiloArtistMangaSeriesSectionAdapter";

export interface PtiloMangaSegmentRadii {
  readonly borderTopLeftRadius: number;
  readonly borderTopRightRadius: number;
  readonly borderBottomLeftRadius: number;
  readonly borderBottomRightRadius: number;
}

/** Exact port of `_remoteSeriesId` (`ptilo_manga_series_workspace_host.dart:102-105`). */
export function parseRemoteSeriesId(seriesId?: string | null): number | null {
  if (seriesId == null) return null;
  const trimmed = seriesId.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/** Exact port of `_collectWorks` (`ptilo_manga_series_workspace_host.dart:239-294`). */
export function collectMangaSeriesWorks(args: {
  readonly remoteWorks: readonly PtiloArtistMangaWorkItem[];
  readonly initialWorks: readonly PtiloArtistMangaWorkItem[];
  readonly artistMangaCache?: readonly PtiloArtistMangaWorkItem[];
  readonly artistIllustsCache?: readonly PtiloArtistMangaWorkItem[];
  readonly knownPool?: readonly PtiloArtistMangaWorkItem[];
  readonly seriesId?: string | null;
  readonly seriesTitle: string;
}): readonly PtiloArtistMangaWorkItem[] {
  const byId = new Map<string, PtiloArtistMangaWorkItem>();
  const normalizedTitle = args.seriesTitle.trim();
  const sid = (args.seriesId ?? "").trim();

  const put = (item: PtiloArtistMangaWorkItem) => {
    if (item.mediaType === "novel") return;
    if (!byId.has(item.id)) byId.set(item.id, item);
  };

  for (const item of args.remoteWorks) put(item);
  for (const item of args.initialWorks) put(item);

  const matches = (item: PtiloArtistMangaWorkItem) => {
    if (item.mediaType === "novel") return false;
    if (sid.length > 0 && item.seriesId != null && String(item.seriesId) === sid) {
      return true;
    }
    const itemSeries = (item.seriesTitle ?? "").trim();
    return normalizedTitle.length > 0 && itemSeries === normalizedTitle;
  };

  for (const item of args.artistMangaCache ?? []) {
    if (matches(item)) put(item);
  }
  for (const item of args.artistIllustsCache ?? []) {
    if (matches(item)) put(item);
  }
  for (const item of args.knownPool ?? []) {
    if (matches(item)) put(item);
  }

  return [...byId.values()];
}

/** Exact port of `_segmentShape` (`ptilo_manga_series_workspace_host.dart:315-320`). */
export function resolveMangaSegmentRadii(index: number, count: number): PtiloMangaSegmentRadii {
  if (count <= 1) {
    return {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    };
  }
  if (index === 0) {
    return {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 4,
      borderBottomRightRadius: 4,
    };
  }
  if (index === count - 1) {
    return {
      borderTopLeftRadius: 4,
      borderTopRightRadius: 4,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    };
  }
  return {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  };
}

/**
 * Independent NSH adapter for `PtiloMangaSeriesWorkspaceHost`
 * (`vendor/ptilo/flutter/lib/features/detail/ptilo_manga_series_workspace_host.dart:51-840`).
 */
export function PtiloMangaSeriesWorkspaceHost(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly seriesTitle: () => string;
  readonly seriesId?: () => string | null | undefined;
  readonly artistId?: () => string | null | undefined;
  readonly authorName?: () => string;
  readonly coverUrl?: () => string;
  readonly currentArtworkId?: () => string | null | undefined;
  readonly initialWorks?: () => readonly PtiloArtistMangaWorkItem[];
  readonly remoteWorks?: () => readonly PtiloArtistMangaWorkItem[];
  readonly remoteContentCount?: () => number | null | undefined;
  readonly isLoadingRemote?: () => boolean;
  readonly isLoadingManga?: () => boolean;
  readonly remoteError?: () => string | null | undefined;
  readonly onOpenArtist?: () => void;
  readonly onOpenWork: (work: PtiloArtistMangaWorkItem, opts: { readonly preferReader: boolean }) => void;
  readonly onHandoffWorks?: (payload: {
    readonly title: string;
    readonly items: readonly PtiloArtistMangaWorkItem[];
  }) => void;
  readonly onBatchDownload?: (works: readonly PtiloArtistMangaWorkItem[]) => Promise<void> | void;
  readonly onRefreshRemote?: () => Promise<void> | void;
}) {
  const reversedOrder = signal(false);
  const batchDownloading = signal(false);

  const aid = () => (props.artistId?.() ?? "").trim();
  const remoteSeriesId = () => parseRemoteSeriesId(props.seriesId?.());
  const effectiveTitle = () => props.seriesTitle().trim();
  const effectiveAuthor = () => (props.authorName?.() ?? "").trim();
  const works = () =>
    collectMangaSeriesWorks({
      remoteWorks: props.remoteWorks?.() ?? [],
      initialWorks: props.initialWorks?.() ?? [],
      seriesId: props.seriesId?.() ?? null,
      seriesTitle: props.seriesTitle(),
    });
  const orderedWorks = () => (reversedOrder() ? [...works()].reverse() : works());
  const isLoading = () =>
    Boolean(props.isLoadingRemote?.()) || Boolean(props.isLoadingManga?.());
  const totalPages = () => works().reduce((sum, w) => sum + w.pageCount, 0);
  const displayCount = () => {
    const remote = props.remoteContentCount?.() ?? 0;
    const local = works().length;
    return remote > local ? remote : local;
  };
  const resolvedCover = () => {
    const explicit = (props.coverUrl?.() ?? "").trim();
    if (explicit.length > 0) return explicit;
    for (const w of works()) {
      if (w.previewUrl.length > 0) return w.previewUrl;
    }
    return "";
  };
  const canOpenArtist = () => Boolean(props.onOpenArtist) || aid().length > 0;

  const runBatchDownload = async () => {
    const items = orderedWorks();
    if (batchDownloading() || items.length === 0 || !props.onBatchDownload) return;
    batchDownloading.set(true);
    try {
      await props.onBatchDownload(items);
    } finally {
      batchDownloading.set(false);
    }
  };

  return (
    <View
      testID="ptilo_manga_series_workspace_host"
      style={{
        paddingHorizontal: 18,
        paddingTop: 6,
        paddingBottom: 18,
        flexDirection: "column",
        alignItems: "stretch",
        rowGap: 10,
      }}
    >
      {/* Hero Bento Card */}
      <View
        style={{
          backgroundColor: props.scheme().surfaceContainerLow,
          borderRadius: 16,
          padding: 14,
          flexDirection: "column",
          alignItems: "stretch",
          rowGap: 12,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-start", columnGap: 12 }}>
          <LaneBShapedBox
            width={42}
            height={42}
            color={() => props.scheme().secondaryContainer}
            fallbackRadius={14}
          >
            <LaneBGlyph
              name={() => "openBook"}
              size={20}
              filled={() => true}
              color={() => props.scheme().onSecondaryContainer}
            />
          </LaneBShapedBox>
          <View style={{ flex: 1, minWidth: 0, flexDirection: "column", alignItems: "flex-start" }}>
            <Text
              style={{
                textOverflow: "ellipsis",
                fontSize: 16,
                lineHeight: 22,
                fontWeight: "800",
                color: props.scheme().onSurface,
                maxWidth: "100%",
                flexShrink: 1,
              }}
            >
              {effectiveTitle().length > 0 ? effectiveTitle() : "漫画系列工作空间"}
            </Text>
            <If when={effectiveAuthor().length > 0}>
              <View style={{ height: 6 }} />
              <Button
                testID="manga_series_open_artist_btn"
                disabled={!canOpenArtist()}
                accessibilityLabel={`查看作者：${effectiveAuthor()}`}
                accessibilityState={{ disabled: !canOpenArtist() }}
                onPress={() => {
                  if (!canOpenArtist()) return;
                  props.onOpenArtist?.();
                }}
                style={{
                  paddingLeft: 8,
                  paddingRight: 6,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: props.scheme().surfaceContainerHigh,
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 4,
                  maxWidth: "100%",
                  opacity: canOpenArtist() ? 1 : 0.6,
                }}
              >
                <LaneBGlyph
                  name={() => "account"}
                  size={14}
                  filled={() => true}
                  color={() => props.scheme().primary}
                />
                <Text
                  style={{
                    textOverflow: "ellipsis",
                    fontSize: 12,
                    lineHeight: 16,
                    fontWeight: "700",
                    color: props.scheme().primary,
                    flexShrink: 1,
                    minWidth: 0,
                  }}
                >
                  {effectiveAuthor()}
                </Text>
                <If when={canOpenArtist()}>
                  <LaneBGlyph
                    name={() => "chevronForward"}
                    size={14}
                    color={() => props.scheme().onSurfaceVariant}
                  />
                </If>
              </Button>
            </If>
            <View style={{ height: 8 }} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
              <LaneBMiniPill
                scheme={props.scheme}
                label={() => `共 ${displayCount()} 话`}
                highlighted={() => true}
              />
              <If when={totalPages() > 0}>
                <LaneBMiniPill
                  scheme={props.scheme}
                  label={() => `共 ${totalPages()} 页`}
                />
              </If>
              <If when={(props.seriesId?.() ?? "").trim().length > 0}>
                <LaneBMiniPill
                  scheme={props.scheme}
                  label={() => `系列 #${(props.seriesId?.() ?? "").trim()}`}
                />
              </If>
            </View>
          </View>
          <If when={resolvedCover().length > 0}>
            <View
              style={{
                width: 62,
                height: 84,
                borderRadius: 14,
                backgroundColor: props.scheme().surfaceContainerHighest,
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              <Image
                src={resolvedCover()}
                style={{ width: 62, height: 84, objectFit: "cover" }}
              />
            </View>
          </If>
        </View>

        <If when={works().length > 0}>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: 8,
              rowGap: 8,
            }}
          >
            <Button
              testID="manga_series_read_first_btn"
              accessibilityLabel="从第 1 话开看"
              onPress={() => {
                const first = works()[0];
                if (first) props.onOpenWork(first, { preferReader: true });
              }}
              style={{
                flex: 1,
                minWidth: 128,
                height: 40,
                borderRadius: 999,
                backgroundColor: props.scheme().primary,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                columnGap: 6,
                paddingHorizontal: 14,
              }}
            >
              <LaneBGlyph
                name={() => "openBook"}
                size={17}
                filled={() => true}
                color={() => props.scheme().onPrimary}
              />
              <Text
                style={{
                  fontSize: 13,
                  lineHeight: 18,
                  fontWeight: "700",
                  color: props.scheme().onPrimary,
                  textOverflow: "ellipsis",
                  flexShrink: 1,
                }}
              >
                {"从第 1 话开看"}
              </Text>
            </Button>
            <If when={works().length >= 2}>
              <Button
                testID="manga_series_read_latest_btn"
                accessibilityLabel="阅读最新话"
                onPress={() => {
                  const list = works();
                  const latest = list[list.length - 1];
                  if (latest) props.onOpenWork(latest, { preferReader: true });
                }}
                style={{
                  height: 40,
                  borderRadius: 999,
                  backgroundColor: props.scheme().secondaryContainer,
                  paddingHorizontal: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    lineHeight: 18,
                    fontWeight: "600",
                    color: props.scheme().onSecondaryContainer,
                  }}
                >
                  {"最新话"}
                </Text>
              </Button>
            </If>
            <Button
              testID="manga_series_toggle_order_btn"
              accessibilityLabel={reversedOrder() ? "当前为倒序，切换为正序" : "当前为正序，切换为倒序"}
              accessibilityState={{ selected: reversedOrder() }}
              onPress={() => reversedOrder.set(!reversedOrder())}
              style={{
                height: 40,
                borderRadius: 999,
                backgroundColor: reversedOrder()
                  ? props.scheme().secondaryContainer
                  : props.scheme().surfaceContainerHigh,
                paddingHorizontal: 14,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 5,
                flexShrink: 0,
              }}
            >
              <LaneBGlyph
                name={() => (reversedOrder() ? "arrowUp" : "arrowDown")}
                size={16}
                color={() =>
                  reversedOrder()
                    ? props.scheme().onSecondaryContainer
                    : props.scheme().onSurface
                }
              />
              <Text
                style={{
                  fontSize: 13,
                  lineHeight: 18,
                  fontWeight: "600",
                  color: reversedOrder()
                    ? props.scheme().onSecondaryContainer
                    : props.scheme().onSurface,
                }}
              >
                {reversedOrder() ? "倒序" : "正序"}
              </Text>
            </Button>
          </View>
        </If>
      </View>

      {/* Connected Actions */}
      <If when={works().length > 0 || remoteSeriesId() != null}>
        <Scroll
          horizontal={true}
          scrollbar={false}
          contentStyle={{ flexDirection: "row", columnGap: 4, alignItems: "center" }}
        >
          <If when={props.onHandoffWorks != null && works().length > 0}>
            <Button
              testID="manga_series_handoff_rossi_btn"
              accessibilityLabel="整套移交 Rossi 连读"
              onPress={() => {
                props.onHandoffWorks?.({
                  title: effectiveTitle(),
                  items: orderedWorks(),
                });
              }}
              style={{
                height: 36,
                borderRadius: 999,
                backgroundColor: props.scheme().secondaryContainer,
                paddingHorizontal: 14,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
                flexShrink: 0,
              }}
            >
              <LaneBGlyph
                name={() => "book"}
                size={16}
                filled={() => true}
                color={() => props.scheme().onSecondaryContainer}
              />
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: "600",
                  color: props.scheme().onSecondaryContainer,
                }}
              >
                {"整套移交 Rossi 连读"}
              </Text>
            </Button>
          </If>
          <If when={works().length > 0}>
            <Button
              testID="manga_series_batch_download_btn"
              disabled={batchDownloading()}
              busy={batchDownloading()}
              accessibilityLabel={batchDownloading() ? "正在加入下载队列" : "批量下载系列"}
              accessibilityState={{ disabled: batchDownloading(), busy: batchDownloading() }}
              onPress={() => void runBatchDownload()}
              style={{
                height: 36,
                borderRadius: 999,
                backgroundColor: props.scheme().surfaceContainerHigh,
                paddingHorizontal: 14,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
                opacity: batchDownloading() ? 0.56 : 1,
                flexShrink: 0,
              }}
            >
              <LaneBGlyph
                name={() => "download"}
                size={16}
                color={() => props.scheme().onSurface}
              />
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: "600",
                  color: props.scheme().onSurface,
                }}
              >
                {batchDownloading() ? "正在加入队列…" : "批量下载系列"}
              </Text>
            </Button>
          </If>
          <If when={remoteSeriesId() != null}>
            <Button
              testID="manga_series_refresh_btn"
              disabled={Boolean(props.isLoadingRemote?.())}
              accessibilityLabel="刷新系列目录"
              accessibilityState={{ disabled: Boolean(props.isLoadingRemote?.()) }}
              onPress={() => {
                if (props.isLoadingRemote?.()) return;
                void props.onRefreshRemote?.();
              }}
              style={{
                height: 36,
                borderRadius: 999,
                backgroundColor: props.scheme().surfaceContainerHigh,
                paddingHorizontal: 14,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
                opacity: props.isLoadingRemote?.() ? 0.56 : 1,
                flexShrink: 0,
              }}
            >
              <LaneBGlyph
                name={() => "refresh"}
                size={16}
                color={() => props.scheme().onSurface}
              />
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: "600",
                  color: props.scheme().onSurface,
                }}
              >
                {"刷新目录"}
              </Text>
            </Button>
          </If>
        </Scroll>
      </If>

      {/* Progress / Error */}
      <If when={isLoading()}>
        <View
          testID="manga_series_loading_bar"
          style={{
            height: 3,
            borderRadius: 999,
            backgroundColor: props.scheme().primaryContainer,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: "45%",
              height: 3,
              backgroundColor: props.scheme().primary,
            }}
          />
        </View>
      </If>
      <If when={(props.remoteError?.() ?? "").length > 0 && !props.isLoadingRemote?.()}>
        <View
          style={{
            backgroundColor: props.scheme().errorContainer,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
          }}
        >
          <Text
            style={{
              flex: 1,
              textOverflow: "ellipsis",
              fontSize: 11,
              lineHeight: 16,
              color: props.scheme().onErrorContainer,
              minWidth: 0,
            }}
          >
            {`远程目录拉取失败：${props.remoteError?.() ?? ""}`}
          </Text>
          <Button
            testID="manga_series_retry_btn"
            accessibilityLabel="重试拉取远程目录"
            onPress={() => void props.onRefreshRemote?.()}
            style={{ paddingHorizontal: 10, paddingVertical: 4, flexShrink: 0 }}
          >
            <Text
              style={{
                fontSize: 12,
                lineHeight: 16,
                fontWeight: "700",
                color: props.scheme().onErrorContainer,
              }}
            >
              {"重试"}
            </Text>
          </Button>
        </View>
      </If>

      {/* Directory header */}
      <View
        style={{
          paddingHorizontal: 4,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            lineHeight: 20,
            fontWeight: "800",
            color: props.scheme().onSurface,
            flexShrink: 0,
          }}
        >
          {`系列目录 (${orderedWorks().length})`}
        </Text>
        <Text
          style={{
            flex: 1,
            minWidth: 0,
            textAlign: "right",
            textOverflow: "ellipsis",
            fontSize: 11,
            lineHeight: 16,
            color: props.scheme().onSurfaceVariant,
          }}
        >
          {props.isLoadingRemote?.()
            ? "正在同步完整目录…"
            : "点条目看详情 · 点阅读进 Rossi"}
        </Text>
      </View>

      {/* Episode List or Empty */}
      <If
        when={orderedWorks().length > 0}
        else={
          <View style={{ padding: 24, alignItems: "center", justifyContent: "center" }}>
            <Text
              style={{
                fontSize: 13,
                lineHeight: 20,
                color: props.scheme().onSurfaceVariant,
                textAlign: "center",
              }}
            >
              {isLoading()
                ? "正在拉取完整系列漫画…"
                : "暂无系列作品记录，打开同系列任一作品后将自动收录至此。"}
            </Text>
          </View>
        }
      >
        <View style={{ flexDirection: "column", rowGap: 2 }}>
          <Each of={orderedWorks()} key={(item) => item.id}>
            {(work, index) => {
              const isCurrent = () => work().id === props.currentArtworkId?.();
              const order = () =>
                reversedOrder() ? orderedWorks().length - index() : index() + 1;
              const radii = () => resolveMangaSegmentRadii(index(), orderedWorks().length);
              return (
                <View
                  style={{
                    backgroundColor: isCurrent()
                      ? detailHexAlpha(props.scheme().primaryContainer, 0.62)
                      : props.scheme().surfaceContainerHigh,
                    ...radii(),
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 10,
                    overflow: "hidden",
                  }}
                >
                  <Button
                    testID={`manga_series_item_${work().id}`}
                    accessibilityLabel={`第 ${order()} 话：${work().title}，${work().pageCount} 页，收藏 ${work().bookmarkCount}`}
                    accessibilityState={{ selected: isCurrent() }}
                    onPress={() => props.onOpenWork(work(), { preferReader: false })}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      flexDirection: "row",
                      alignItems: "center",
                      columnGap: 10,
                    }}
                  >
                    <LaneBShapedBox
                      width={32}
                      height={32}
                      color={() =>
                        isCurrent()
                          ? props.scheme().primary
                          : props.scheme().secondaryContainer
                      }
                      fallbackRadius={10}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          lineHeight: 16,
                          fontWeight: "800",
                          color: isCurrent()
                            ? props.scheme().onPrimary
                            : props.scheme().onSecondaryContainer,
                        }}
                      >
                        {String(order()).padStart(2, "0")}
                      </Text>
                    </LaneBShapedBox>
                    <View
                      style={{
                        width: 38,
                        height: 50,
                        borderRadius: 10,
                        backgroundColor: props.scheme().surfaceContainerHighest,
                        overflow: "hidden",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <If
                        when={work().previewUrl.length > 0}
                        else={
                          <LaneBGlyph
                            name={() => "openBook"}
                            size={16}
                            color={() => props.scheme().onSurfaceVariant}
                          />
                        }
                      >
                        <Image
                          src={work().previewUrl}
                          style={{ width: 38, height: 50, objectFit: "cover" }}
                        />
                      </If>
                    </View>
                    <View style={{ flex: 1, minWidth: 0, flexDirection: "column", rowGap: 2 }}>
                      <Text
                        style={{
                          textOverflow: "ellipsis",
                          fontSize: 14,
                          lineHeight: 20,
                          fontWeight: isCurrent() ? "800" : "600",
                          color: props.scheme().onSurface,
                          flexShrink: 1,
                          minWidth: 0,
                        }}
                      >
                        {work().title}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11,
                          lineHeight: 16,
                          color: props.scheme().onSurfaceVariant,
                          flexShrink: 1,
                          textOverflow: "ellipsis",
                        }}
                      >
                        {`${work().pageCount} 页 · 收藏 ${work().bookmarkCount}`}
                      </Text>
                    </View>
                  </Button>
                  <Button
                    testID={`manga_series_read_${work().id}`}
                    accessibilityLabel={isCurrent() ? `当前话：${work().title}` : `阅读第 ${order()} 话：${work().title}`}
                    accessibilityState={{ selected: isCurrent() }}
                    onPress={() => props.onOpenWork(work(), { preferReader: true })}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: isCurrent()
                        ? props.scheme().primary
                        : props.scheme().secondaryContainer,
                      flexShrink: 0,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        lineHeight: 16,
                        fontWeight: "700",
                        color: isCurrent()
                          ? props.scheme().onPrimary
                          : props.scheme().onSecondaryContainer,
                      }}
                    >
                      {isCurrent() ? "当前" : "阅读"}
                    </Text>
                  </Button>
                </View>
              );
            }}
          </Each>
        </View>
      </If>
    </View>
  );
}
