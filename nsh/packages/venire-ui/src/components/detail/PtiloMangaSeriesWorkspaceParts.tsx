import { Image, Scroll, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  type VenireDetailScheme,
  detailHexAlpha,
} from "./detail_tokens";
import {
  LaneBGlyph,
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

export function PtiloMangaSeriesConnectedActions(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly effectiveTitle: () => string;
  readonly works: () => readonly PtiloArtistMangaWorkItem[];
  readonly orderedWorks: () => readonly PtiloArtistMangaWorkItem[];
  readonly remoteSeriesId: () => number | null;
  readonly batchDownloading: () => boolean;
  readonly isLoadingRemote?: () => boolean;
  readonly onHandoffWorks?: (payload: {
    readonly title: string;
    readonly items: readonly PtiloArtistMangaWorkItem[];
  }) => void;
  readonly onRunBatchDownload: () => void;
  readonly onRefreshRemote?: () => Promise<void> | void;
}) {
  return (
    <If when={props.works().length > 0 || props.remoteSeriesId() != null}>
      <Scroll
        horizontal={true}
        scrollbar={false}
        contentStyle={{ flexDirection: "row", columnGap: 4, alignItems: "center" }}
      >
        <If when={props.onHandoffWorks != null && props.works().length > 0}>
          <Button
            testID="manga_series_handoff_rossi_btn"
            accessibilityLabel="整套移交 Rossi 连读"
            onPress={() => {
              props.onHandoffWorks?.({
                title: props.effectiveTitle(),
                items: props.orderedWorks(),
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
        <If when={props.works().length > 0}>
          <Button
            testID="manga_series_batch_download_btn"
            disabled={props.batchDownloading()}
            busy={props.batchDownloading()}
            accessibilityLabel={props.batchDownloading() ? "正在加入下载队列" : "批量下载系列"}
            accessibilityState={{
              disabled: props.batchDownloading(),
              busy: props.batchDownloading(),
            }}
            onPress={() => props.onRunBatchDownload()}
            style={{
              height: 36,
              borderRadius: 999,
              backgroundColor: props.scheme().surfaceContainerHigh,
              paddingHorizontal: 14,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 6,
              opacity: props.batchDownloading() ? 0.56 : 1,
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
              {props.batchDownloading() ? "正在加入队列…" : "批量下载系列"}
            </Text>
          </Button>
        </If>
        <If when={props.remoteSeriesId() != null}>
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
  );
}

export function PtiloMangaSeriesEpisodeRow(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly work: () => PtiloArtistMangaWorkItem;
  readonly order: () => number;
  readonly isCurrent: () => boolean;
  readonly radii: () => PtiloMangaSegmentRadii;
  readonly onOpenWork: (work: PtiloArtistMangaWorkItem, opts: { readonly preferReader: boolean }) => void;
}) {
  return (
    <View
      style={{
        backgroundColor: props.isCurrent()
          ? detailHexAlpha(props.scheme().primaryContainer, 0.62)
          : props.scheme().surfaceContainerHigh,
        ...props.radii(),
        paddingHorizontal: 12,
        paddingVertical: 9,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
        overflow: "hidden",
      }}
    >
      <Button
        testID={`manga_series_item_${props.work().id}`}
        accessibilityLabel={`第 ${props.order()} 话：${props.work().title}，${props.work().pageCount} 页，收藏 ${props.work().bookmarkCount}`}
        accessibilityState={{ selected: props.isCurrent() }}
        onPress={() => props.onOpenWork(props.work(), { preferReader: false })}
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
            props.isCurrent()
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
              color: props.isCurrent()
                ? props.scheme().onPrimary
                : props.scheme().onSecondaryContainer,
            }}
          >
            {String(props.order()).padStart(2, "0")}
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
            when={props.work().previewUrl.length > 0}
            else={
              <LaneBGlyph
                name={() => "openBook"}
                size={16}
                color={() => props.scheme().onSurfaceVariant}
              />
            }
          >
            <Image
              src={props.work().previewUrl}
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
              fontWeight: props.isCurrent() ? "800" : "600",
              color: props.scheme().onSurface,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {props.work().title}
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
            {`${props.work().pageCount} 页 · 收藏 ${props.work().bookmarkCount}`}
          </Text>
        </View>
      </Button>
      <Button
        testID={`manga_series_read_${props.work().id}`}
        accessibilityLabel={
          props.isCurrent()
            ? `当前话：${props.work().title}`
            : `阅读第 ${props.order()} 话：${props.work().title}`
        }
        accessibilityState={{ selected: props.isCurrent() }}
        onPress={() => props.onOpenWork(props.work(), { preferReader: true })}
        style={{
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: props.isCurrent()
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
            color: props.isCurrent()
              ? props.scheme().onPrimary
              : props.scheme().onSecondaryContainer,
          }}
        >
          {props.isCurrent() ? "当前" : "阅读"}
        </Text>
      </Button>
    </View>
  );
}
