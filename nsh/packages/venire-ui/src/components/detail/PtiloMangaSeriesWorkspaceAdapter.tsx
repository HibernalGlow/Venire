import { Image, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { detailAlphaBlend, type VenireDetailScheme } from "./detail_tokens";
import {
  LaneBGlyph,
  LaneBMiniPill,
  LaneBShapedBox,
} from "./DetailLaneBPrimitives";
import type { PtiloArtistMangaWorkItem } from "./PtiloArtistMangaSeriesSectionAdapter";
import {
  collectMangaSeriesWorks,
  parseRemoteSeriesId,
  PtiloMangaSeriesConnectedActions,
  PtiloMangaSeriesEpisodeRow,
  resolveMangaSegmentRadii,
} from "./PtiloMangaSeriesWorkspaceParts";

export {
  type PtiloMangaSegmentRadii,
  collectMangaSeriesWorks,
  parseRemoteSeriesId,
  resolveMangaSegmentRadii,
} from "./PtiloMangaSeriesWorkspaceParts";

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
            {effectiveAuthor().length > 0 ? (
              <>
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
                {canOpenArtist() ? (
                  <LaneBGlyph
                    name={() => "chevronForward"}
                    size={14}
                    color={() => props.scheme().onSurfaceVariant}
                  />
                ) : null}
              </Button>
              </>
            ) : null}
            <View style={{ height: 8 }} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
              <LaneBMiniPill
                scheme={props.scheme}
                label={() => `共 ${displayCount()} 话`}
                highlighted={() => true}
              />
              {totalPages() > 0 ? (
                <LaneBMiniPill
                  scheme={props.scheme}
                  label={() => `共 ${totalPages()} 页`}
                />
              ) : null}
              {(props.seriesId?.() ?? "").trim().length > 0 ? (
                <LaneBMiniPill
                  scheme={props.scheme}
                  label={() => `系列 #${(props.seriesId?.() ?? "").trim()}`}
                />
              ) : null}
            </View>
          </View>
          {resolvedCover().length > 0 ? (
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
          ) : null}
        </View>

        {works().length > 0 ? (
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
            {works().length >= 2 ? (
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
            ) : null}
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
        ) : null}
      </View>

      <PtiloMangaSeriesConnectedActions
        scheme={props.scheme}
        effectiveTitle={effectiveTitle}
        works={works}
        orderedWorks={orderedWorks}
        remoteSeriesId={remoteSeriesId}
        batchDownloading={batchDownloading}
        isLoadingRemote={props.isLoadingRemote}
        onHandoffWorks={props.onHandoffWorks}
        onRunBatchDownload={() => void runBatchDownload()}
        onRefreshRemote={props.onRefreshRemote}
      />

      {/* Progress / Error */}
      {isLoading() ? (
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
      ) : null}
      {(props.remoteError?.() ?? "").length > 0 && !props.isLoadingRemote?.() ? (
        <View
          style={{
            backgroundColor: detailAlphaBlend(
              props.scheme().error,
              props.scheme().isDark ? 0.24 : 0.14,
              props.scheme().surfaceContainerHigh,
            ),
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
              color: props.scheme().isDark ? props.scheme().error : props.scheme().onSurface,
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
                color: props.scheme().isDark ? props.scheme().error : props.scheme().onSurface,
              }}
            >
              {"重试"}
            </Text>
          </Button>
        </View>
      ) : null}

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
      {orderedWorks().length > 0 ? (
        <View style={{ flexDirection: "column", rowGap: 2 }}>
          {orderedWorks().map((work, index) => (
            <PtiloMangaSeriesEpisodeRow
              scheme={props.scheme}
              work={() => work}
              order={() => (reversedOrder() ? orderedWorks().length - index : index + 1)}
              isCurrent={() => work.id === props.currentArtworkId?.()}
              radii={() => resolveMangaSegmentRadii(index, orderedWorks().length)}
              onOpenWork={props.onOpenWork}
            />
          ))}
        </View>
      ) : (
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
      )}
    </View>
  );
}
