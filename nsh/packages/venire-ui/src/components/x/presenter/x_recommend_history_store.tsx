// Rewrite of vendor/ptilo/flutter/lib/features/x/presenter/x_recommend_history_store.dart
import { Each, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XRecommendHistoryPost {
  readonly id?: string;
  readonly authorName?: string;
  readonly authorHandle?: string;
  readonly text?: string;
}

export interface XRecommendHistoryBatchItem {
  readonly id: string;
  readonly tabId: string;
  readonly tabTitle: string;
  readonly fetchedAtMs: number;
  readonly items: readonly XRecommendHistoryPost[];
}

export interface XRecommendHistorySheetProps {
  readonly batches?: readonly XRecommendHistoryBatchItem[];
  readonly selectedBatchId?: string | null;
  readonly filterTabId?: "all" | "for_you" | "following";
  readonly isPhone?: boolean;
  readonly onFilterChange?: (filter: "all" | "for_you" | "following") => void;
  readonly onSelectBatch?: (batch: XRecommendHistoryBatchItem | null) => void;
  readonly onRestoreBatch?: (batch: XRecommendHistoryBatchItem) => void;
  readonly onDeleteBatch?: (batchId: string) => void;
  readonly onClearFiltered?: (tabId: string | null) => void;
  readonly onOpenPost?: (post: XRecommendHistoryPost) => void;
  readonly onClose?: () => void;
}

export interface XRecommendHistoryBatchCardProps {
  readonly batch?: XRecommendHistoryBatchItem;
  readonly phone?: boolean;
  readonly onOpen?: (batch: XRecommendHistoryBatchItem) => void;
  readonly onRestore?: (batch: XRecommendHistoryBatchItem) => void;
  readonly onDelete?: (batchId: string) => void;
}

export interface XRecommendHistoryBatchPostsProps {
  readonly batch?: XRecommendHistoryBatchItem;
  readonly onOpenPost?: (post: XRecommendHistoryPost) => void;
}

function formatBatchTimestamp(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "--";
  const d = new Date(ms);
  const two = (v: number) => String(v).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

/**
 * Individual batch card summarizing an X recommendation history snapshot.
 */
export function Tree__XRecommendHistorySheetState__buildBatchCard(
  props: XRecommendHistoryBatchCardProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const batch = props.batch;
  if (!batch) {
    return (
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="空的推荐历史批次"
        style={{ padding: 14 }}
      >
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
          无批次数据
        </Text>
      </Card>
    );
  }

  const isFollowing = batch.tabId === "following";
  const subtitle = batch.items
    .slice(0, 3)
    .map((p) => {
      const handle = (p.authorHandle ?? "").trim();
      const text = (p.text ?? "").replace(/\s+/g, " ").trim();
      return handle ? `@${handle}: ${text}` : text;
    })
    .filter(Boolean)
    .join(" · ");

  return (
    <Card
      testID={`x_history_batch_${batch.id}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`${batch.tabTitle} 批次，${batch.items.length} 条帖子`}
      style={{ padding: 14, rowGap: 8 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <Badge
            inline
            accessibilityLabel={`${batch.tabTitle}，共 ${batch.items.length} 条`}
            label={`${batch.tabTitle} · ${batch.items.length} 条`}
            containerColor={isFollowing ? "secondaryContainer" : "primaryContainer"}
            contentColor={isFollowing ? "onSecondaryContainer" : "onPrimaryContainer"}
          />
          <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
            {formatBatchTimestamp(batch.fetchedAtMs)}
          </Text>
        </View>
        <Badge
          inline
          accessibilityLabel={`批次编号 ${batch.id.slice(0, 8)}`}
          label={`#${batch.id.slice(0, 8)}`}
          containerColor="surfaceContainerHigh"
          contentColor="onSurfaceVariant"
        />
      </View>

      {subtitle ? (
        <Text style={{ fontSize: 12.5, color: scheme().onSurface }}>
          {subtitle.length > 160 ? `${subtitle.slice(0, 159)}…` : subtitle}
        </Text>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <Button
          testID={`x_history_open_${batch.id}`}
          variant="tonal"
          size="extraSmall"
          label="查看明细"
          accessibilityLabel={`查看 ${batch.tabTitle} 批次帖子`}
          onPress={() => props.onOpen?.(batch)}
        />
        <Button
          testID={`x_history_restore_${batch.id}`}
          variant="filled"
          size="extraSmall"
          label="恢复到信息流"
          accessibilityLabel={`将 ${batch.tabTitle} 批次恢复到信息流`}
          onPress={() => props.onRestore?.(batch)}
        />
        <Button
          testID={`x_history_delete_${batch.id}`}
          variant="text"
          size="extraSmall"
          label="删除"
          accessibilityLabel={`删除批次 ${batch.id.slice(0, 8)}`}
          onPress={() => props.onDelete?.(batch.id)}
        />
      </View>
    </Card>
  );
}

/**
 * Post list view inside an opened X recommendation history batch.
 */
export function Tree__XRecommendHistorySheetState__buildBatchPosts(
  props: XRecommendHistoryBatchPostsProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const items = props.batch?.items ?? [];

  if (items.length === 0) {
    return (
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="批次内暂无帖子"
        style={{ padding: 20, alignItems: "center" }}
      >
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
          该批次暂无帖子记录。
        </Text>
      </Card>
    );
  }

  return (
    <Scroll style={{ flex: 1, width: "100%" }}>
      <View style={{ rowGap: 8, paddingBottom: 16 }}>
        <Each items={items} key={(post, idx) => post.id ?? `${post.authorHandle ?? "p"}-${idx}`}>
          {(post, idx) => {
            const author = (post.authorName ?? post.authorHandle ?? "未知作者").trim();
            const handle = (post.authorHandle ?? "").trim();
            const title = handle ? `${author} · @${handle}` : author;
            const text = (post.text ?? "").trim();
            return (
              <Card
                testID={`x_history_post_${post.id ?? idx}`}
                variant="outlined"
                shape="large"
                containerColor="surfaceContainerLow"
                accessibilityLabel={title}
                style={{ padding: 12, rowGap: 4 }}
              >
                <View
                  role="button"
                  accessibilityLabel={`打开帖子 ${title}`}
                  onPress={() => props.onOpenPost?.(post)}
                  style={{ rowGap: 4 }}
                >
                  <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSurface }}>
                    {title}
                  </Text>
                  {text ? (
                    <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
                      {text.length > 180 ? `${text.slice(0, 179)}…` : text}
                    </Text>
                  ) : null}
                </View>
              </Card>
            );
          }}
        </Each>
      </View>
    </Scroll>
  );
}

/**
 * X Recommendation History Sheet matching `XRecommendHistorySheet`.
 */
export function Tree__XRecommendHistorySheetState_build(
  props: XRecommendHistorySheetProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localFilter = signal<"all" | "for_you" | "following">(props.filterTabId ?? "all");
  const localSelectedId = signal<string | null>(props.selectedBatchId ?? null);

  const filter = props.filterTabId ?? localFilter();
  const allBatches = props.batches ?? [];
  const filteredBatches =
    filter === "all" ? allBatches : allBatches.filter((b) => b.tabId === filter);
  const selectedId = props.selectedBatchId !== undefined ? props.selectedBatchId : localSelectedId();
  const selected = selectedId ? allBatches.find((b) => b.id === selectedId) ?? null : null;

  const setFilter = (next: "all" | "for_you" | "following") => {
    localFilter.set(next);
    props.onFilterChange?.(next);
  };

  const setSelected = (batch: XRecommendHistoryBatchItem | null) => {
    localSelectedId.set(batch?.id ?? null);
    props.onSelectBatch?.(batch);
  };

  const filters: readonly { readonly id: "all" | "for_you" | "following"; readonly label: string }[] = [
    { id: "all", label: "全部" },
    { id: "for_you", label: "推荐" },
    { id: "following", label: "正在关注" },
  ];

  return (
    <View
      testID="x_recommend_history_sheet"
      accessibilityLabel="X 推荐历史面板"
      style={{
        flex: 1,
        width: "100%",
        padding: props.isPhone ? 12 : 20,
        rowGap: 10,
        backgroundColor: scheme().surface,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <Button
            testID="x_history_back_btn"
            variant="tonal"
            size="extraSmall"
            label={selected ? "返回列表" : "关闭"}
            accessibilityLabel={selected ? "返回历史批次列表" : "关闭推荐历史面板"}
            onPress={() => (selected ? setSelected(null) : props.onClose?.())}
          />
          <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
            {selected ? selected.tabTitle : "推荐历史"}
          </Text>
          <Badge
            inline
            accessibilityLabel={selected ? `${selected.items.length} 条帖子` : `${filteredBatches.length} 批次`}
            label={selected ? `${selected.items.length} 条帖子` : `${filteredBatches.length} 批次`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
        </View>

        {selected ? (
          <Button
            testID="x_history_restore_selected_btn"
            variant="filled"
            size="extraSmall"
            label="恢复到信息流"
            accessibilityLabel="恢复当前选中的批次到信息流"
            onPress={() => props.onRestoreBatch?.(selected)}
          />
        ) : filteredBatches.length > 0 ? (
          <Button
            testID="x_history_clear_btn"
            variant="text"
            size="extraSmall"
            label="清空"
            accessibilityLabel="清空当前筛选历史"
            onPress={() => props.onClearFiltered?.(filter === "all" ? null : filter)}
          />
        ) : null}
      </View>

      {!selected ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each items={filters} key={(f) => f.id}>
            {(f) => (
              <Chip
                variant="filter"
                testID={`x_history_filter_${f.id}`}
                label={f.label}
                selected={filter === f.id}
                accessibilityLabel={`筛选${f.label}批次`}
                onPress={() => setFilter(f.id)}
              />
            )}
          </Each>
        </View>
      ) : null}

      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

      {selected ? (
        <Tree__XRecommendHistorySheetState__buildBatchPosts
          batch={selected}
          onOpenPost={props.onOpenPost}
        />
      ) : filteredBatches.length === 0 ? (
        <Card
          variant="outlined"
          shape="large"
          containerColor="surfaceContainerLow"
          accessibilityLabel="暂无推荐历史批次"
          style={{ padding: 24, alignItems: "center", rowGap: 6 }}
        >
          <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
            暂无推荐历史批次
          </Text>
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant, textAlign: "center" }}>
            点击顶栏刷新拉取动态后，将自动保存到本地推荐历史；再次打开 X 默认恢复最新批次。
          </Text>
        </Card>
      ) : (
        <Scroll style={{ flex: 1, width: "100%" }}>
          <View testID="x_recommend_history_list" style={{ rowGap: 10, paddingBottom: 20 }}>
            <Each items={filteredBatches} key={(b) => b.id}>
              {(batch) => (
                <Tree__XRecommendHistorySheetState__buildBatchCard
                  batch={batch}
                  phone={props.isPhone}
                  onOpen={(b) => setSelected(b)}
                  onRestore={props.onRestoreBatch}
                  onDelete={props.onDeleteBatch}
                />
              )}
            </Each>
          </View>
        </Scroll>
      )}
    </View>
  );
}
