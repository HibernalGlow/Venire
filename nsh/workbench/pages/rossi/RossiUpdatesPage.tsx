import { SystemMaterial } from "../../../packages/venire-ui/src/components/chrome/system_material";
import { SiteScroll, SiteTitle } from "../../src/MobileSiteChrome";
/**
 * Independent Rossi Updates (追更 & Search Subscriptions) page (`NSH-95`).
 * Replicates `vendor/rossi/lib/page/comic_follow/view/comic_follow_page.dart`:
 * - Summary bar (unread count, latest check timestamp, mark-all-read, refresh)
 * - Filter row (All / Unread + Sort: Last Read / Last Update) + search filter
 * - Reusable `RossiFollowCard` (cover, 3px unread bar, +diff badge, progress bar,
 *   latest/failed tap-to-retry, last read chapter, relative timestamps, unfollow confirm)
 * - Search Subscriptions tab preserved with unread styling & click-to-open-search
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { RossiFollowCard } from "../../../packages/venire-ui/src/components/rossi/RossiFollowCard";
import { cleanup, computed, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  normalizeComicSummary,
  checkBreezeUpdates,
  subscribeBreezeShelf,
  mutateBookshelf,
  queryBookshelf,
  type BreezeComicSummary,
} from "../../src/rossiBackend";
import {
  hydrateRossiSubscriptions,
  markRossiSubscriptionReadCrux,
} from "../../src/rossiCruxBridge";
import {
  formatFollowCheckTime,
  formatRelativeTime,
  normalizeFollowSnapshot,
  projectFollowBoard,
  type FollowFilter,
  type FollowSort,
} from "./rossiUpdatesAdapter";

export interface RossiUpdatesPageProps {
  readonly compact: boolean;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
  readonly onRunSearch?: (pluginId: string, keyword: string) => void;
}

export function RossiUpdatesPage(props: RossiUpdatesPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const material = SystemMaterial();
  const viewMode = signal<"follows" | "subscriptions">("follows");
  const filter = signal<FollowFilter>("all");
  const sort = signal<FollowSort>("last_read");
  const searchQuery = signal("");
  const pendingUnfollowKey = signal<string | null>(null);
  const refreshTick = signal(0);
  const busy = signal(false);
  const notice = signal("");

  cleanup(subscribeBreezeShelf(() => refreshTick.update((n) => n + 1)));

  const refresh = async () => {
    if (busy()) return;
    busy.set(true);
    notice.set("");
    try {
      const { total, failed } = await checkBreezeUpdates();
      notice.set(
        `已检查 ${total - failed} 项` +
          (failed ? `，${failed} 项未能刷新，已保留上次结果` : ""),
      );
    } catch (error) {
      notice.set(String(error));
    } finally {
      busy.set(false);
    }
  };

  const rawFollows = computed(() => {
    refreshTick();
    return (queryBookshelf("follows.list") as Record<string, unknown>[]).map(
      normalizeFollowSnapshot,
    );
  });

  const board = computed(() =>
    projectFollowBoard(rawFollows(), filter(), sort(), searchQuery()),
  );

  const subscriptions = computed(() => {
    refreshTick();
    const rows = queryBookshelf("subscriptions.list") as Record<string, unknown>[];
    hydrateRossiSubscriptions(
      rows.map((s) => ({
        unique_key: String(s.uniqueKey ?? `${s.source ?? ""}:${s.keyword ?? ""}`),
        plugin_id: String(s.source ?? ""),
        keyword: String(s.keyword ?? ""),
        last_first_comic_id: String(s.lastFirstComicId ?? ""),
        last_first_comic_title: String(s.lastFirstComicTitle ?? ""),
        last_first_chapter_count: Number(s.lastFirstChapterCount ?? 0),
        detected_first_comic_id: String(s.detectedFirstComicId ?? ""),
        detected_first_comic_title: String(s.detectedFirstComicTitle ?? ""),
        detected_first_chapter_count: Number(s.detectedFirstChapterCount ?? 0),
        has_update: Boolean(s.hasUpdate),
        last_check_failed: Boolean(s.lastCheckFailed),
        deleted: Boolean(s.deleted),
        update_time_ms: Number(s.updateTime ?? 0),
        updated_at_ms: Number(s.updatedAt ?? 0),
      })),
    );
    return rows;
  });

  const markAllRead = () => {
    const unreadKeys = rawFollows()
      .filter((item) => !item.deleted && item.hasUpdate)
      .map((item) => item.uniqueKey);
    if (!unreadKeys.length) return;
    for (const key of unreadKeys) {
      mutateBookshelf("follows.read", { uniqueKey: key });
    }
    notice.set(`已将 ${unreadKeys.length} 本追更标记为已读`);
  };

  const unfollow = (uniqueKey: string) => {
    const ok = mutateBookshelf("follows.delete_keys", { uniqueKeys: [uniqueKey] });
    pendingUnfollowKey.set(null);
    if (ok) notice.set("已取消追更");
  };

  const summaryTitle = () => {
    const n = board().summary.unreadCount;
    if (n === 1) return "1 本漫画有更新";
    if (n > 1) return `${n} 本漫画有更新`;
    return "暂无未读更新";
  };

  return (
    <View
      testID="rossi-updates-page"
      class="flex-1 flex-col"
      style={{ backgroundColor: material.content(c().surface) }}
    >
      <SiteTitle>
        <View
          class="flex-row flex-wrap items-center justify-between px-[16px] py-[12px]"
          style={{
            borderBottomWidth: 1,
            borderBottomColor: c().outlineVariant,
            rowGap: 8,
            columnGap: 8,
          }}
        >
          <ButtonGroup
            variant="connected"
            size="extraSmall"
            spacing={2}
            accessibilityLabel="追更与订阅"
          >
            <ButtonGroupItem
              testID="rossi-updates-follows"
              label={`追更漫画 (${board().summary.totalCount})`}
              selected={viewMode() === "follows"}
              onPress={() => viewMode.set("follows")}
            />
            <ButtonGroupItem
              testID="rossi-updates-subscriptions"
              label={`搜索订阅 (${subscriptions().length})`}
              selected={viewMode() === "subscriptions"}
              onPress={() => viewMode.set("subscriptions")}
            />
          </ButtonGroup>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            <ButtonGroupItem
              testID="rossi-check-updates"
              disabled={busy()}
              label={busy() ? tr("rossi.checking") : tr("rossi.refresh_updates")}
              onPress={() => void refresh()}
            />
          </ButtonGroup>
        </View>
      </SiteTitle>

      {notice() ? (
        <Text class="px-[16px] pt-[8px]" style={{ fontSize: 12, color: c().onSurfaceVariant }}>
          {notice()}
        </Text>
      ) : null}

      <SiteScroll style={{ flex: 1 }}>
        <View
          class="flex-col"
          style={{ padding: props.compact ? 12 : 16, rowGap: 10, maxWidth: 800 }}
        >
          {viewMode() === "follows" ? (
            <>
              {/* Summary bar matching Flutter `_SummaryBar` */}
              <Card
                variant="filled"
                shape="large"
                containerColor="surfaceContainerLow"
              >
                <View
                  testID="rossi-updates-summary"
                  class="flex-row items-center justify-between px-[14px] py-[10px]"
                  style={{ columnGap: 12 }}
                >
                  <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                      {summaryTitle()}
                    </Text>
                    <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                      {busy()
                        ? tr("rossi.checking")
                        : `上次检查：${formatFollowCheckTime(board().summary.latestCheckMs)}`}
                    </Text>
                  </View>
                  <View class="flex-row items-center" style={{ columnGap: 6 }}>
                    {!busy() && board().summary.unreadCount > 0 ? (
                      <Button
                        testID="rossi-updates-mark-all-read"
                        variant="tonal"
                        size="extraSmall"
                        label="全部已读"
                        onPress={markAllRead}
                      />
                    ) : null}
                  </View>
                </View>
              </Card>

              {/* Filter & Sort row matching Flutter `_FilterRow` */}
              <View
                testID="rossi-updates-filter-row"
                class="flex-row flex-wrap items-center justify-between"
                style={{ rowGap: 8, columnGap: 8 }}
              >
                <ButtonGroup
                  variant="connected"
                  size="extraSmall"
                  spacing={2}
                  accessibilityLabel="追更筛选"
                >
                  <ButtonGroupItem
                    testID="rossi-updates-filter-all"
                    label="全部"
                    selected={filter() === "all"}
                    onPress={() => filter.set("all")}
                  />
                  <ButtonGroupItem
                    testID="rossi-updates-filter-unread"
                    label={`未读 (${board().summary.unreadCount})`}
                    selected={filter() === "unread"}
                    onPress={() => filter.set("unread")}
                  />
                </ButtonGroup>

                <ButtonGroup
                  variant="connected"
                  size="extraSmall"
                  spacing={2}
                  accessibilityLabel="追更排序"
                >
                  <ButtonGroupItem
                    testID="rossi-updates-sort-read"
                    label="最后阅读"
                    selected={sort() === "last_read"}
                    onPress={() => sort.set("last_read")}
                  />
                  <ButtonGroupItem
                    testID="rossi-updates-sort-update"
                    label="最近更新"
                    selected={sort() === "last_update"}
                    onPress={() => sort.set("last_update")}
                  />
                </ButtonGroup>
              </View>

              <TextField
                testID="rossi-updates-search"
                value={searchQuery()}
                onChange={(e) => searchQuery.set(e.value)}
                placeholder="筛选标题、作者或图源…"
              />

              {board().visible.length === 0 ? (
                <View class="p-[24px] items-center">
                  <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                    {board().summary.totalCount === 0
                      ? tr("rossi.no_follows")
                      : filter() === "unread"
                        ? "当前没有未读更新"
                        : "没有匹配的追更漫画"}
                  </Text>
                </View>
              ) : (
                board().visible.map((entry) => {
                  const item = entry.item;
                  const comic = normalizeComicSummary(item.source, item.raw);
                  const latestLabel = item.lastCheckFailed
                    ? "检查失败，点击重试"
                    : item.detectedChapterTitle
                      ? `共 ${item.detectedChapterCount} 话 · 最新：${item.detectedChapterTitle}`
                      : `共 ${item.detectedChapterCount} 话`;
                  const readingLabel = item.readChapterTitle
                    ? `上次读到：${item.readChapterTitle}`
                    : "尚未阅读";
                  const progressLabel =
                    item.readChapterOrder > 0
                      ? `进度 ${item.readChapterOrder} / ${item.detectedChapterCount}`
                      : `共 ${item.detectedChapterCount} 话`;
                  return (
                    <RossiFollowCard
                      testID={`rossi-follow-card-${item.uniqueKey}`}
                      title={comic.title}
                      sourceLabel={item.source}
                      creatorLabel={entry.creatorLabel}
                      coverUrl={comic.coverUrl}
                      hasUnreadUpdate={item.hasUpdate}
                      unreadChapterDiff={entry.unreadChapterDiff}
                      progressRatio={entry.progressRatio}
                      progressLabel={progressLabel}
                      latestLabel={latestLabel}
                      readingLabel={readingLabel}
                      relativeUpdateLabel={formatRelativeTime(item.updateTimeMs, "更新于 ")}
                      relativeReadLabel={formatRelativeTime(item.lastReadAtMs, "阅读于 ")}
                      lastCheckFailed={item.lastCheckFailed}
                      confirmUnfollow={pendingUnfollowKey() === item.uniqueKey}
                      onOpenDetail={() => props.onOpenComic(comic)}
                      onRetry={() => void refresh()}
                      onRequestUnfollow={() => pendingUnfollowKey.set(item.uniqueKey)}
                      onConfirmUnfollow={() => unfollow(item.uniqueKey)}
                      onCancelUnfollow={() => pendingUnfollowKey.set(null)}
                    />
                  );
                })
              )}
            </>
          ) : subscriptions().length === 0 ? (
            <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
              {tr("rossi.no_subs")}
            </Text>
          ) : (
            subscriptions().map((sub) => {
              const source = String(sub.source ?? "");
              const kw = String(sub.keyword ?? "");
              const key = String(sub.uniqueKey ?? `${source}:${kw}`);
              const hasUpdate = Boolean(sub.hasUpdate);
              const openSub = () => {
                if (hasUpdate) markRossiSubscriptionReadCrux(key);
                props.onRunSearch?.(source, kw);
              };
              return (
                <View
                  role="button"
                  onPress={openSub}
                  class="flex-row items-center justify-between rounded-[14px] px-[14px] py-[12px]"
                  style={{
                    backgroundColor: hasUpdate
                      ? c().tertiaryContainer
                      : c().surfaceContainerLow,
                    borderWidth: 1,
                    borderColor: c().outlineVariant,
                  }}
                >
                  <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                      {hasUpdate ? tr("rossi.result") : ""}
                      {kw}
                    </Text>
                    <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                      {source} · {String(sub.detectedFirstComicTitle ?? tr("rossi.waiting"))}
                    </Text>
                  </View>
                  <Button
                    variant="text"
                    size="small"
                    label={tr("rossi.open_search")}
                    onPress={openSub}
                  />
                </View>
              );
            })
          )}
        </View>
      </SiteScroll>
    </View>
  );
}
