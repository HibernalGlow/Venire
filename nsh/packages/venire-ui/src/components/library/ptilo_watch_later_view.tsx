// vendor/ptilo/flutter/lib/features/library/ptilo_watch_later_view.dart
import { Each, Image, ScrollView, Text, TextInput, View, signal } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";

export type WatchLaterSortMode = "recent" | "bookmarks" | "artist";
export type WatchLaterViewMode = 0 | 1;

export interface WatchLaterArtworkItem {
  readonly id: string;
  readonly numericId?: number;
  readonly title: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly pageCount: number;
  readonly bookmarkCount?: number;
  readonly previewUrl?: string;
  readonly tags?: readonly string[];
  readonly isBookmarked?: boolean;
  readonly isKept?: boolean;
}

export interface PtiloWatchLaterViewProps {
  readonly items?: readonly WatchLaterArtworkItem[];
  readonly compact?: boolean;
  readonly showBackButton?: boolean;
  readonly searchQuery?: string;
  readonly sortMode?: WatchLaterSortMode;
  readonly viewMode?: WatchLaterViewMode;
  readonly onBack?: () => void;
  readonly onRefresh?: () => void;
  readonly onSearchChange?: (query: string) => void;
  readonly onSortChange?: (sort: WatchLaterSortMode) => void;
  readonly onViewModeChange?: (mode: WatchLaterViewMode) => void;
  readonly onOpenDetail?: (item: WatchLaterArtworkItem) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark?: (item: WatchLaterArtworkItem) => void;
  readonly onToggleKeep?: (item: WatchLaterArtworkItem) => void;
  readonly onDownload?: (item: WatchLaterArtworkItem) => void;
  readonly onMarkDone?: (item: WatchLaterArtworkItem) => void;
  readonly onMoveAllToKeep?: (items: readonly WatchLaterArtworkItem[]) => void;
  readonly onDownloadAll?: (items: readonly WatchLaterArtworkItem[]) => void;
  readonly onClearInbox?: (items: readonly WatchLaterArtworkItem[]) => void;
}

export function Tree__PtiloWatchLaterViewState__moveAllToKeep(props: {
  readonly items: readonly WatchLaterArtworkItem[];
  readonly onMoveAllToKeep?: (items: readonly WatchLaterArtworkItem[]) => void;
}) {
  return (
    <Button
      testID="watch_later_keep_all"
      variant="tonal"
      size="small"
      disabled={props.items.length === 0}
      label="全部转留存"
      onPress={() => props.onMoveAllToKeep?.(props.items)}
    />
  );
}

export function Tree__PtiloWatchLaterViewState__confirmClearInbox(props: {
  readonly count: number;
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <Card variant="elevated" radius={24} containerColor="surfaceContainerHigh">
      <View
        testID="watch_later_clear_dialog"
        style={{ padding: 20, rowGap: 12, maxWidth: 400 }}
      >
        <Text style={{ fontSize: 16, fontWeight: "800", color: c().onSurface }}>
          清空当前收件？
        </Text>
        <Text style={{ fontSize: 12.5, lineHeight: 18, color: c().onSurfaceVariant }}>
          {`将移出当前列表中的 ${props.count} 件稍后再看作品（不会影响已收藏或本地留存的作品）。`}
        </Text>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Button variant="text" size="small" label="取消" onPress={props.onCancel} />
          <Button variant="filled" size="small" label="清空" onPress={props.onConfirm} />
        </View>
      </View>
    </Card>
  );
}

export function Tree__WatchLaterTriageRow_build(props: {
  readonly item: WatchLaterArtworkItem;
  readonly compact?: boolean;
  readonly onOpenDetail?: (item: WatchLaterArtworkItem) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark?: (item: WatchLaterArtworkItem) => void;
  readonly onToggleKeep?: (item: WatchLaterArtworkItem) => void;
  readonly onDownload?: (item: WatchLaterArtworkItem) => void;
  readonly onMarkDone?: (item: WatchLaterArtworkItem) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const thumbSize = props.compact ? 52 : 60;

  return (
    <Card
      variant="filled"
      radius={14}
      containerColor="surfaceContainerLow"
      onPress={() => props.onOpenDetail?.(props.item)}
    >
      <View
        testID={`watch-later-row-${props.item.id}`}
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 12,
          paddingHorizontal: props.compact ? 10 : 12,
          paddingVertical: props.compact ? 8 : 10,
        }}
      >
        <View
          style={{
            width: thumbSize,
            height: thumbSize,
            borderRadius: 12,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c().surfaceContainerHigh,
          }}
        >
          {props.item.previewUrl ? (
            <Image
              source={{ uri: props.item.previewUrl }}
              style={{ width: thumbSize, height: thumbSize }}
              resizeMode="cover"
            />
          ) : (
            <VenireGlyph name="clock" size={18} color={c().onSurfaceVariant} />
          )}
        </View>
        <View style={{ flex: 1, rowGap: 3 }}>
          <Text
            style={{
              fontSize: 13.5,
              fontWeight: "700",
              color: c().onSurface,
            }}
            numberOfLines={1}
          >
            {props.item.title}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: c().primary,
              }}
              numberOfLines={1}
            >
              {props.item.artistName}
            </Text>
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
              {` · ${props.item.pageCount}P · ID ${props.item.id}`}
            </Text>
          </View>
        </View>
        <IconButton
          accessibilityLabel={props.item.isBookmarked ? "取消收藏" : "加入收藏"}
          variant="standard"
          onPress={() => props.onToggleBookmark?.(props.item)}
        >
          <VenireGlyph
            name="bookmark"
            size={17}
            color={props.item.isBookmarked ? c().primary : c().onSurfaceVariant}
          />
        </IconButton>
        <IconButton
          accessibilityLabel={props.item.isKept ? "移出本地留存" : "转入本地留存"}
          variant="standard"
          onPress={() => props.onToggleKeep?.(props.item)}
        >
          <VenireGlyph
            name="archive"
            size={17}
            color={props.item.isKept ? c().secondary : c().onSurfaceVariant}
          />
        </IconButton>
        {!props.compact ? (
          <IconButton
            accessibilityLabel="加入下载队列"
            variant="standard"
            onPress={() => props.onDownload?.(props.item)}
          >
            <VenireGlyph name="download" size={17} color={c().onSurfaceVariant} />
          </IconButton>
        ) : null}
        <IconButton
          accessibilityLabel="已处理并移出收件"
          variant="filledTonal"
          onPress={() => props.onMarkDone?.(props.item)}
        >
          <VenireGlyph name="check" size={17} color={c().onSecondaryContainer} />
        </IconButton>
      </View>
    </Card>
  );
}

export function Tree__PtiloWatchLaterViewState__buildContent(
  props: PtiloWatchLaterViewProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const localQuery = signal(props.searchQuery ?? "");
  const localSort = signal<WatchLaterSortMode>(props.sortMode ?? "recent");
  const localView = signal<WatchLaterViewMode>(props.viewMode ?? 0);
  const confirmClearOpen = signal(false);

  const query = () => props.searchQuery ?? localQuery();
  const sortMode = () => props.sortMode ?? localSort();
  const viewMode = () => props.viewMode ?? localView();

  const filtered = () => {
    const q = query().trim().toLowerCase();
    const list = (props.items ?? []).filter((item) => {
      if (q.length === 0) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.artistName.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        (item.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
      );
    });
    const sorted = [...list];
    if (sortMode() === "bookmarks") {
      sorted.sort((a, b) => (b.bookmarkCount ?? 0) - (a.bookmarkCount ?? 0));
    } else if (sortMode() === "artist") {
      sorted.sort((a, b) => a.artistName.localeCompare(b.artistName));
    }
    return sorted;
  };

  return (
    <ScrollView
      testID="ptilo_watch_later_standalone_scroll"
      style={{ flex: 1, backgroundColor: c().surface }}
      contentContainerStyle={{
        paddingHorizontal: props.compact ? 12 : 22,
        paddingTop: 12,
        paddingBottom: 96,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          {props.showBackButton ? (
            <IconButton
              accessibilityLabel="返回"
              variant="standard"
              onPress={props.onBack}
            >
              <VenireGlyph name="back" size={18} color={c().onSurface} />
            </IconButton>
          ) : null}
          <Text
            style={{
              fontSize: props.compact ? 17 : 20,
              fontWeight: "700",
              color: c().onSurface,
            }}
          >
            收件 · 稍后再看
          </Text>
          <Badge
            inline
            label={`${filtered().length} 待处理`}
            containerColor="tertiaryContainer"
            contentColor="onTertiaryContainer"
          />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Button
            testID="ptilo_watch_later_triage_tab"
            variant={viewMode() === 0 ? "filled" : "tonal"}
            size="small"
            label="收件整理"
            onPress={() => {
              localView.set(0);
              props.onViewModeChange?.(0);
            }}
          />
          <Button
            testID="ptilo_watch_later_grid_tab"
            variant={viewMode() === 1 ? "filled" : "tonal"}
            size="small"
            label="画廊视图"
            onPress={() => {
              localView.set(1);
              props.onViewModeChange?.(1);
            }}
          />
          {filtered().length > 0 ? (
            <Tree__PtiloWatchLaterViewState__moveAllToKeep
              items={filtered()}
              onMoveAllToKeep={props.onMoveAllToKeep}
            />
          ) : null}
          {filtered().length > 0 ? (
            <Button
              variant="text"
              size="small"
              label="清空"
              onPress={() => confirmClearOpen.set(true)}
            />
          ) : null}
          {props.onRefresh ? (
            <IconButton
              accessibilityLabel="刷新收件"
              variant="standard"
              onPress={props.onRefresh}
            >
              <VenireGlyph name="refresh" size={18} color={c().onSurfaceVariant} />
            </IconButton>
          ) : null}
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 8,
        }}
      >
        <View
          style={{
            flex: 1,
            minWidth: 220,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 12,
            backgroundColor: c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: c().outlineVariant,
          }}
        >
          <VenireGlyph name="search" size={16} color={c().onSurfaceVariant} />
          <TextInput
            testID="ptilo_watch_later_search_input"
            value={query()}
            placeholder="在收件中搜索作品 / 画师 / 标签..."
            onChangeText={(value: string) => {
              localQuery.set(value);
              props.onSearchChange?.(value);
            }}
            style={{ flex: 1, fontSize: 13, color: c().onSurface }}
          />
        </View>
        <View style={{ flexDirection: "row", gap: 4 }}>
          <Button
            variant={sortMode() === "recent" ? "tonal" : "text"}
            size="small"
            label="最新加入"
            onPress={() => {
              localSort.set("recent");
              props.onSortChange?.("recent");
            }}
          />
          <Button
            variant={sortMode() === "bookmarks" ? "tonal" : "text"}
            size="small"
            label="按热度"
            onPress={() => {
              localSort.set("bookmarks");
              props.onSortChange?.("bookmarks");
            }}
          />
          <Button
            variant={sortMode() === "artist" ? "tonal" : "text"}
            size="small"
            label="按画师"
            onPress={() => {
              localSort.set("artist");
              props.onSortChange?.("artist");
            }}
          />
        </View>
      </View>

      {confirmClearOpen() ? (
        <Tree__PtiloWatchLaterViewState__confirmClearInbox
          count={filtered().length}
          onCancel={() => confirmClearOpen.set(false)}
          onConfirm={() => {
            confirmClearOpen.set(false);
            props.onClearInbox?.(filtered());
          }}
        />
      ) : null}

      {filtered().length === 0 ? (
        <Card variant="outlined" radius={20} containerColor="surfaceContainerLow">
          <View
            style={{
              alignItems: "center",
              rowGap: 10,
              paddingHorizontal: 20,
              paddingVertical: 32,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
              {query().trim().length > 0 ? "收件中无匹配作品" : "收件箱已清空"}
            </Text>
            <Text style={{ fontSize: 12.5, color: c().onSurfaceVariant }}>
              {query().trim().length > 0
                ? "清空搜索或筛选条件后重试"
                : "浏览作品时点击「稍后再看」即可暂存到这里统一分拣。"}
            </Text>
            {query().trim().length > 0 ? (
              <Button
                variant="tonal"
                size="small"
                label="清空搜索"
                onPress={() => {
                  localQuery.set("");
                  props.onSearchChange?.("");
                }}
              />
            ) : null}
          </View>
        </Card>
      ) : viewMode() === 0 ? (
        <View style={{ rowGap: 8 }}>
          <Each of={filtered()} key={(item) => `wl-row-${item.id}`}>
            {(item) => (
              <Tree__WatchLaterTriageRow_build
                item={item()}
                compact={props.compact}
                onOpenDetail={props.onOpenDetail}
                onOpenArtist={props.onOpenArtist}
                onToggleBookmark={props.onToggleBookmark}
                onToggleKeep={props.onToggleKeep}
                onDownload={props.onDownload}
                onMarkDone={props.onMarkDone}
              />
            )}
          </Each>
        </View>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <Each of={filtered()} key={(item) => `wl-grid-${item.id}`}>
            {(item) => (
              <View style={{ width: 196 }}>
                <Card
                  variant="filled"
                  radius={16}
                  containerColor="surfaceContainerLow"
                  onPress={() => props.onOpenDetail?.(item())}
                >
                  <View style={{ padding: 8, rowGap: 6 }}>
                    <View
                      style={{
                        height: 156,
                        borderRadius: 12,
                        overflow: "hidden",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: c().surfaceContainerHigh,
                      }}
                    >
                      {item().previewUrl ? (
                        <Image
                          source={{ uri: item().previewUrl }}
                          style={{ width: "100%", height: "100%" }}
                          resizeMode="cover"
                        />
                      ) : (
                        <VenireGlyph
                          name="clock"
                          size={24}
                          color={c().onSurfaceVariant}
                        />
                      )}
                    </View>
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: "600",
                        color: c().onSurface,
                      }}
                      numberOfLines={1}
                    >
                      {item().title}
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 11.5,
                          color: c().onSurfaceVariant,
                        }}
                        numberOfLines={1}
                      >
                        {item().artistName}
                      </Text>
                      <IconButton
                        accessibilityLabel="已处理并移出收件"
                        variant="filledTonal"
                        onPress={() => props.onMarkDone?.(item())}
                      >
                        <VenireGlyph
                          name="check"
                          size={14}
                          color={c().onSecondaryContainer}
                        />
                      </IconButton>
                    </View>
                  </View>
                </Card>
              </View>
            )}
          </Each>
        </View>
      )}
    </ScrollView>
  );
}

export function Tree__PtiloWatchLaterViewState_build(
  props: PtiloWatchLaterViewProps,
) {
  return <Tree__PtiloWatchLaterViewState__buildContent {...props} />;
}
