/**
 * Atomic 1:1 composition adapter for `PtiloDownloadsView`
 * (`vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart`).
 *
 * Composes:
 * - Status tabs (all / running / completed / failed / history) + site filter pills
 * - `PtiloDownloadCompactStatsBar` + conditional active sub-filter (all / downloading / waiting / paused)
 * - Collapsible `PtiloDownloadPathPlannerCardAdapter`
 * - History tab (`PtiloDownloadHistoryControlsAdapter` + `PtiloDownloadHistoryTileAdapter`)
 * - Task list (`PtiloDownloadTaskStatusCard`) + Empty state with history shortcut
 * - Clear-completed / Clear-history / Delete-with-files confirmation dialogs
 */

import { Each, If, signal, Text, View } from "nsh";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  getDownloadScheme,
  getDownloadStatusGroup,
  ptiloFilterDownloads,
  ptiloSortByGroup,
  type PtiloDownloadGrouping,
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadStatusGroup,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";
import { type PtiloResolvedLocalImage } from "./PtiloDownloadThumbnailAdapter";
import {
  PtiloDownloadCompactStatsBar,
  PtiloDownloadConfirmDialog,
  PtiloDownloadTaskStatusCard,
} from "./PtiloDownloadProgressAndStatus";
import {
  PtiloDownloadHistoryControlsAdapter,
  PtiloDownloadHistoryTileAdapter,
} from "./PtiloDownloadHistoryAdapter";
import { PtiloDownloadPathPlannerCardAdapter } from "./PtiloDownloadPathPlannerAdapter";

export type PtiloDownloadSiteFilter = "current_site" | "all_sites" | "rossi_only";

export interface PtiloDownloadsViewAdapterProps {
  readonly tasks: () => readonly PtiloDownloadTaskSummary[];
  readonly history: () => readonly PtiloDownloadHistoryItem[];
  readonly activeSiteName?: string;
  readonly hasRossiSite?: boolean;
  readonly pathTemplate: () => string;
  readonly previousPathTemplate?: () => string | null;
  readonly speedBytesPerSec?: () => number;
  readonly storageBytes?: () => number;
  readonly isDark: () => boolean;
  readonly compact?: () => boolean;
  readonly resolveLocalImage?: (rawPath: string) => PtiloResolvedLocalImage | null;
  readonly onApplyPathTemplate: (tpl: string) => void;
  readonly onRollbackPathTemplate?: () => void;
  readonly onRetryAllFailed?: () => void;
  readonly onClearCompleted?: (taskIds: readonly string[]) => void;
  readonly onClearHistory?: (taskIds: readonly string[]) => void;
  readonly onTogglePause?: (taskId: string) => void;
  readonly onCancel?: (taskId: string) => void;
  readonly onRetry?: (taskId: string) => void;
  readonly onRedownload?: (task: PtiloDownloadTaskSummary) => void;
  readonly onOpenFile?: (path: string) => void;
  readonly onOpenDetail?: (taskId: string) => void;
  readonly onDeleteRecord?: (taskId: string) => void;
  readonly onDeleteWithFilesConfirmed?: (task: PtiloDownloadTaskSummary) => void;
  readonly onHistoryRedownload?: (item: PtiloDownloadHistoryItem) => void;
  readonly onHistoryDelete?: (taskId: string) => void;
  readonly testID?: string;
}

export function PtiloDownloadsViewAdapter(props: PtiloDownloadsViewAdapterProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const isCompact = () => Boolean(props.compact?.());

  const filterIndex = signal(0);
  const statusGroup = signal<PtiloDownloadStatusGroup>("all");
  const grouping = signal<PtiloDownloadGrouping>("none");
  const siteFilter = signal<PtiloDownloadSiteFilter>("all_sites");
  const showTemplateEditor = signal(false);
  const historyQuery = signal("");
  const historyFileFilter = signal<PtiloDownloadHistoryFileFilter>("all");

  const confirmMode = signal<"none" | "clear_completed" | "clear_history" | "delete_files">("none");
  const pendingDeleteTask = signal<PtiloDownloadTaskSummary | null>(null);

  const visibleTasks = () => {
    const all = props.tasks();
    if (siteFilter() === "rossi_only") return all.filter((t) => Boolean(t.isFromRossi));
    if (siteFilter() === "current_site" && props.activeSiteName) {
      const target = props.activeSiteName.toLowerCase();
      return all.filter((t) => t.sourceDisplayName.toLowerCase() === target || t.sourceId.toLowerCase() === target);
    }
    return [...all];
  };

  const runningCount = () =>
    visibleTasks().filter((t) => ["downloading", "queued", "running", "paused"].includes(t.status)).length;
  const completedCount = () => visibleTasks().filter((t) => t.status === "completed").length;
  const failedCount = () => visibleTasks().filter((t) => t.status === "failed" || t.status === "cancelled").length;

  const filteredTasks = () => {
    const base = visibleTasks();
    const byTab =
      filterIndex() === 1
        ? base.filter((t) => ["downloading", "queued", "running", "paused"].includes(t.status))
        : filterIndex() === 2
          ? base.filter((t) => t.status === "completed")
          : filterIndex() === 3
            ? base.filter((t) => t.status === "failed" || t.status === "cancelled")
            : base;
    return ptiloSortByGroup(ptiloFilterDownloads(byTab, statusGroup()), grouping());
  };

  const queriedHistory = () => {
    const q = historyQuery().trim().toLowerCase();
    const list = siteFilter() === "rossi_only" ? [] : props.history();
    if (!q) return [...list];
    return list.filter((it) =>
      [it.title, it.nativeId, it.canonicalKey, it.sourceDisplayName, it.destFilePath]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  };

  const filteredHistory = () => {
    const list = queriedHistory();
    if (historyFileFilter() === "exists") return list.filter((i) => i.fileExists);
    if (historyFileFilter() === "missing") return list.filter((i) => !i.fileExists);
    return list;
  };

  const clearableCompleted = () => visibleTasks().filter((t) => t.status === "completed" && !t.isFromRossi);

  const showActiveSubFilter = () =>
    filterIndex() === 1 &&
    visibleTasks().some((t) => {
      const g = getDownloadStatusGroup(t.status);
      return g === "waiting" || g === "paused";
    });

  const selectTab = (idx: number) => {
    filterIndex.set(idx);
    if (idx !== 1) statusGroup.set("all");
  };

  const tabs: readonly { idx: number; label: () => string }[] = [
    { idx: 0, label: () => `全部 (${visibleTasks().length})` },
    { idx: 1, label: () => `进行中 (${runningCount()})` },
    { idx: 2, label: () => `已完成 (${completedCount()})` },
    { idx: 3, label: () => `失败 (${failedCount()})` },
    { idx: 4, label: () => `下载记录 (${props.history().length})` },
  ];

  return (
    <View
      testID={props.testID ?? "ptilo_downloads_page"}
      style={{ flexDirection: "column", rowGap: 10 }}
    >
      {/* Top bar: title + count + tabs + action toggles */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, rowGap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flexShrink: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 17, fontWeight: "800", flexShrink: 1, color: scheme().onSurface }}>下载中心</Text>
          <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: scheme().secondaryContainer, flexShrink: 0 }}>
            <Text style={{ fontSize: 11, fontWeight: "700", flexShrink: 1, color: scheme().onSecondaryContainer }}>
              {filterIndex() === 4
                ? `${filteredHistory().length}/${props.history().length}`
                : `${filteredTasks().length}/${visibleTasks().length}`}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          {failedCount() > 0 && filterIndex() !== 4 && props.onRetryAllFailed ? (
            <View
              testID="downloads_retry_all_btn"
              role="button"
              accessibilityLabel={`全部重试 (${failedCount()})`}
              accessibilityState={{ disabled: false }}
              onPress={props.onRetryAllFailed}
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 4,
                maxWidth: "100%",
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: scheme().errorContainer,
              }}
            >
              <DownloadGlyph name="retry" size={13} color={() => scheme().onErrorContainer} />
              <Text style={{ fontSize: 11, fontWeight: "700", flexShrink: 1, color: scheme().onErrorContainer }}>全部重试</Text>
            </View>
          ) : null}

          {clearableCompleted().length > 0 && filterIndex() !== 4 && props.onClearCompleted ? (
            <View
              testID="downloads_clear_completed_btn"
              role="button"
              accessibilityLabel={`清理已完成 (${clearableCompleted().length})`}
              accessibilityState={{ disabled: false }}
              onPress={() => confirmMode.set("clear_completed")}
              style={{
                maxWidth: "100%",
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", flexShrink: 1, color: scheme().onSurface }}>清理已完成</Text>
            </View>
          ) : null}

          <View
            testID="downloads_toggle_template_btn"
            role="button"
            accessibilityLabel="路径模板"
            accessibilityState={{ selected: showTemplateEditor(), expanded: showTemplateEditor() }}
            onPress={() => showTemplateEditor.update((v) => !v)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
              maxWidth: "100%",
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: showTemplateEditor() ? scheme().primaryContainer : scheme().surfaceContainerHigh,
            }}
          >
            <DownloadGlyph
              name="sliders"
              size={13}
              color={() => (showTemplateEditor() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant)}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                flexShrink: 1,
                color: showTemplateEditor() ? scheme().onPrimaryContainer : scheme().onSurface,
              }}
            >
              路径模板
            </Text>
          </View>
        </View>
      </View>

      {/* Status Tabs */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 5, rowGap: 5 }}>
        <Each of={tabs} key={(t) => String(t.idx)}>
          {(tab) => {
            const sel = () => filterIndex() === tab().idx;
            return (
              <View
                testID={`downloads_tab_${tab().idx}`}
                role="button"
                accessibilityLabel={tab().label()}
                accessibilityState={{ selected: sel() }}
                onPress={() => selectTab(tab().idx)}
                style={{
                  maxWidth: "100%",
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: sel() ? scheme().primaryContainer : scheme().surfaceContainerHigh,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    flexShrink: 1,
                    color: sel() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
                  }}
                >
                  {tab().label()}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>

      {/* Site Filter */}
      <View testID="downloads_site_filter_group" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 5, rowGap: 5 }}>
        {props.activeSiteName ? (
          <View
            testID="downloads_site_current"
            role="button"
            accessibilityLabel={`仅看 ${props.activeSiteName}`}
            accessibilityState={{ selected: siteFilter() === "current_site" }}
            onPress={() => siteFilter.set("current_site")}
            style={{
              maxWidth: "100%",
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: siteFilter() === "current_site" ? scheme().secondaryContainer : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                flexShrink: 1,
                color: siteFilter() === "current_site" ? scheme().onSecondaryContainer : scheme().onSurfaceVariant,
              }}
            >
              {`仅看 ${props.activeSiteName}`}
            </Text>
          </View>
        ) : null}
        <View
          testID="downloads_site_all"
          role="button"
          accessibilityLabel="全部站点"
          accessibilityState={{ selected: siteFilter() === "all_sites" }}
          onPress={() => siteFilter.set("all_sites")}
          style={{
            maxWidth: "100%",
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: siteFilter() === "all_sites" ? scheme().secondaryContainer : scheme().surfaceContainerHigh,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              flexShrink: 1,
              color: siteFilter() === "all_sites" ? scheme().onSecondaryContainer : scheme().onSurfaceVariant,
            }}
          >
            全部站点
          </Text>
        </View>
        {props.hasRossiSite ? (
          <View
            testID="downloads_site_rossi"
            role="button"
            accessibilityLabel="Rossi 漫画"
            accessibilityState={{ selected: siteFilter() === "rossi_only" }}
            onPress={() => siteFilter.set("rossi_only")}
            style={{
              maxWidth: "100%",
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: siteFilter() === "rossi_only" ? scheme().secondaryContainer : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                flexShrink: 1,
                color: siteFilter() === "rossi_only" ? scheme().onSecondaryContainer : scheme().onSurfaceVariant,
              }}
            >
              Rossi 漫画
            </Text>
          </View>
        ) : null}
      </View>

      {/* Compact Stats Bar */}
      <PtiloDownloadCompactStatsBar
        isDark={props.isDark}
        compact={isCompact}
        runningCount={runningCount}
        completedCount={completedCount}
        failedCount={failedCount}
        historyCount={() => props.history().length}
        speedBytesPerSec={props.speedBytesPerSec}
        storageBytes={props.storageBytes}
        selectedFilterIndex={filterIndex}
        onSelectFilterIndex={selectTab}
        onOpenHistory={() => selectTab(4)}
        grouping={grouping}
        onCycleGrouping={() =>
          grouping.update((g) => (g === "none" ? "work" : g === "work" ? "source" : "none"))
        }
      />

      {/* Conditional Active Sub-filter */}
      <If when={showActiveSubFilter()}>
        <View testID="downloads_active_subfilter" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 5, rowGap: 5 }}>
          {(["all", "downloading", "waiting", "paused"] as const).map((g) => {
            const label =
              g === "all"
                ? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.all
                : g === "downloading"
                  ? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.downloading
                  : g === "waiting"
                    ? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.waiting
                    : DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.paused;
            return (
              <View
                testID={`downloads_subfilter_${g}`}
                role="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: statusGroup() === g }}
                onPress={() => statusGroup.set(g)}
                style={{
                  maxWidth: "100%",
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: statusGroup() === g ? scheme().secondaryContainer : scheme().surfaceContainerHigh,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    flexShrink: 1,
                    color: statusGroup() === g ? scheme().onSecondaryContainer : scheme().onSurfaceVariant,
                  }}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </If>

      {/* Collapsible Path Planner */}
      <If when={showTemplateEditor()}>
        <PtiloDownloadPathPlannerCardAdapter
          template={props.pathTemplate}
          previousTemplate={props.previousPathTemplate}
          isDark={props.isDark}
          compact={isCompact}
          onApply={props.onApplyPathTemplate}
          onRollback={props.onRollbackPathTemplate}
        />
      </If>

      {/* Confirmation Dialogs */}
      <PtiloDownloadConfirmDialog
        testID="downloads_view_confirm_dialog"
        open={() => confirmMode() !== "none"}
        isDark={props.isDark}
        title={
          confirmMode() === "clear_completed"
            ? "清理已完成任务"
            : confirmMode() === "clear_history"
              ? "清空下载记录"
              : "连同文件删除"
        }
        body={
          confirmMode() === "clear_completed"
            ? `将从队列移除 ${clearableCompleted().length} 项已完成任务（保留本地文件与下载记录）。`
            : confirmMode() === "clear_history"
              ? `将清空当前筛选的 ${queriedHistory().length} 条下载记录（不删除本地文件）。`
              : `将移除任务记录与本地产物：${pendingDeleteTask()?.outputPath ?? ""}`
        }
        confirmLabel="确认"
        danger={confirmMode() !== "clear_completed"}
        onCancel={() => {
          confirmMode.set("none");
          pendingDeleteTask.set(null);
        }}
        onConfirm={() => {
          const mode = confirmMode();
          confirmMode.set("none");
          if (mode === "clear_completed") {
            props.onClearCompleted?.(clearableCompleted().map((t) => t.taskId));
          } else if (mode === "clear_history") {
            props.onClearHistory?.(queriedHistory().map((h) => h.taskId));
          } else if (mode === "delete_files" && pendingDeleteTask()) {
            const target = pendingDeleteTask()!;
            pendingDeleteTask.set(null);
            props.onDeleteWithFilesConfirmed?.(target);
          }
        }}
      />

      {/* Body: History tab vs Task list */}
      <If when={filterIndex() === 4}>
        <View style={{ rowGap: 8 }}>
          <PtiloDownloadHistoryControlsAdapter
            isDark={props.isDark}
            compact={isCompact}
            query={historyQuery}
            onSearchChanged={(v) => historyQuery.set(v)}
            fileFilter={historyFileFilter}
            onFileFilterChanged={(next) => historyFileFilter.set(next)}
            totalCount={() => queriedHistory().length}
            existingCount={() => queriedHistory().filter((i) => i.fileExists).length}
            missingCount={() => queriedHistory().filter((i) => !i.fileExists).length}
            onClearHistory={() => confirmMode.set("clear_history")}
          />
          {filteredHistory().length === 0 ? (
            <View
              testID="downloads_history_empty"
              style={{ padding: 24, borderRadius: 16, backgroundColor: scheme().surfaceContainerLow, alignItems: "center" }}
            >
              <Text style={{ fontSize: 12, flexShrink: 1, color: scheme().onSurfaceVariant }}>暂无下载记录</Text>
            </View>
          ) : (
            <Each of={filteredHistory()} key={(it) => it.taskId}>
              {(it) => (
                <PtiloDownloadHistoryTileAdapter
                  item={it}
                  isDark={props.isDark}
                  wide={() => !isCompact()}
                  resolveLocalImage={props.resolveLocalImage}
                  onOpenDetail={(item) => props.onOpenDetail?.(item.taskId)}
                  onOpenFile={props.onOpenFile}
                  onRedownload={props.onHistoryRedownload}
                  onDeleteEntry={props.onHistoryDelete}
                />
              )}
            </Each>
          )}
        </View>
      </If>

      <If when={filterIndex() !== 4}>
        {filteredTasks().length === 0 ? (
          <View
            testID="downloads_tasks_empty"
            style={{
              padding: 24,
              borderRadius: 16,
              backgroundColor: scheme().surfaceContainerLow,
              alignItems: "center",
              rowGap: 10,
            }}
          >
            <Text style={{ fontSize: 12, flexShrink: 1, color: scheme().onSurfaceVariant }}>
              暂无下载任务，可在作品卡片或详情页点击下载原图
            </Text>
            {props.history().length > 0 ? (
              <View
                testID="downloads_empty_open_history_btn"
                role="button"
                accessibilityLabel={`查看下载记录 (${props.history().length})`}
                accessibilityState={{ disabled: false }}
                onPress={() => selectTab(4)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 5,
                  maxWidth: "100%",
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 999,
                  backgroundColor: scheme().secondaryContainer,
                }}
              >
                <DownloadGlyph name="history" size={14} color={() => scheme().onSecondaryContainer} />
                <Text style={{ fontSize: 12, fontWeight: "700", flexShrink: 1, color: scheme().onSecondaryContainer }}>
                  {`查看下载记录 (${props.history().length})`}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={{ rowGap: 8 }}>
            <Each of={filteredTasks()} key={(t) => t.taskId}>
              {(t) => (
                <PtiloDownloadTaskStatusCard
                  testID={`downloads_task_${t().taskId}`}
                  task={t}
                  isDark={props.isDark}
                  resolveLocalImage={props.resolveLocalImage}
                  onOpenDetail={(task) => props.onOpenDetail?.(task.taskId)}
                  onOpenFile={props.onOpenFile}
                  onTogglePause={props.onTogglePause}
                  onCancel={props.onCancel}
                  onRetry={props.onRetry}
                  onRedownload={props.onRedownload}
                  onDeleteRecord={props.onDeleteRecord}
                  onRequestDeleteWithFiles={(task) => {
                    pendingDeleteTask.set(task);
                    confirmMode.set("delete_files");
                  }}
                />
              )}
            </Each>
          </View>
        )}
      </If>
    </View>
  );
}
