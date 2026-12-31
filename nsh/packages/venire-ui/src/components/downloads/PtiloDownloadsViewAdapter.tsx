import { useDownloadScheme } from "./downloadTheme";
/**
 * Atomic 1:1 composition adapter for `PtiloDownloadsView`.
 * Pure mapping/state/style helpers live in `./ptilo_downloads_view_adapter_helpers.ts`.
 */
import { signal, Text, View } from "nsh";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  type PtiloDownloadGrouping,
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadStatusGroup,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";
import { type PtiloResolvedLocalImage } from "./PtiloDownloadThumbnailAdapter";
import { PtiloDownloadCompactStatsBar, PtiloDownloadConfirmDialog, PtiloDownloadTaskStatusCard } from "./PtiloDownloadProgressAndStatus";
import { PtiloDownloadHistoryControlsAdapter, PtiloDownloadHistoryTileAdapter } from "./PtiloDownloadHistoryAdapter";
import { PtiloDownloadPathPlannerCardAdapter } from "./PtiloDownloadPathPlannerAdapter";
import {
  ACTIVE_DOWNLOAD_SUBFILTER_GROUPS,
  buildDownloadConfirmCopy,
  buildDownloadCountBadgeText,
  buildDownloadSiteFilterOptions,
  buildDownloadTabs,
  countDownloadTaskBuckets,
  dlEmptyCardStyle,
  dlIconPillStyle,
  dlPillStyle,
  dlPillTextStyle,
  dlRowWrapStyle,
  filterDownloadHistoryByFile,
  filterDownloadTasksByTabAndGroup,
  filterVisibleDownloadTasks,
  getActiveSubFilterLabel,
  getClearableCompletedTasks,
  nextDownloadGrouping,
  queryDownloadHistory,
  shouldShowActiveSubFilter,
  type PtiloDownloadConfirmMode,
  type PtiloDownloadSiteFilter,
} from "./ptilo_downloads_view_adapter_helpers";

export type { PtiloDownloadSiteFilter } from "./ptilo_downloads_view_adapter_helpers";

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
  const scheme = useDownloadScheme();
  const isCompact = () => Boolean(props.compact?.());

  const filterIndex = signal(0);
  const statusGroup = signal<PtiloDownloadStatusGroup>("all");
  const grouping = signal<PtiloDownloadGrouping>("none");
  const siteFilter = signal<PtiloDownloadSiteFilter>("all_sites");
  const showTemplateEditor = signal(false);
  const historyQuery = signal("");
  const historyFileFilter = signal<PtiloDownloadHistoryFileFilter>("all");
  const confirmMode = signal<PtiloDownloadConfirmMode>("none");
  const pendingDeleteTask = signal<PtiloDownloadTaskSummary | null>(null);

  const visibleTasks = () => filterVisibleDownloadTasks(props.tasks(), siteFilter(), props.activeSiteName);
  const counts = () => countDownloadTaskBuckets(visibleTasks());
  const runningCount = () => counts().running;
  const completedCount = () => counts().completed;
  const failedCount = () => counts().failed;
  const filteredTasks = () => filterDownloadTasksByTabAndGroup(visibleTasks(), filterIndex(), statusGroup(), grouping());
  const queriedHistory = () => queryDownloadHistory(props.history(), siteFilter(), historyQuery());
  const filteredHistory = () => filterDownloadHistoryByFile(queriedHistory(), historyFileFilter());
  const clearableCompleted = () => getClearableCompletedTasks(visibleTasks());
  const showActiveSubFilter = () => shouldShowActiveSubFilter(visibleTasks(), filterIndex());
  const confirmCopy = () =>
    buildDownloadConfirmCopy(confirmMode(), clearableCompleted().length, queriedHistory().length, pendingDeleteTask()?.outputPath);
  const siteFilterOptions = () => buildDownloadSiteFilterOptions(props.activeSiteName, props.hasRossiSite);
  const tabs = buildDownloadTabs(() => visibleTasks().length, counts, () => props.history().length);

  const selectTab = (idx: number) => {
    filterIndex.set(idx);
    if (idx !== 1) statusGroup.set("all");
  };

  const handleConfirm = () => {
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
  };

  return (
    <View testID={props.testID ?? "ptilo_downloads_page"} style={{ flexDirection: "column", rowGap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, rowGap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flexShrink: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 17, fontWeight: "800", flexShrink: 1, color: scheme().onSurface }}>下载中心</Text>
          <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: scheme().secondaryContainer, flexShrink: 0 }}>
            <Text style={dlPillTextStyle(scheme().onSecondaryContainer, 11)}>
              {buildDownloadCountBadgeText(filterIndex(), filteredHistory().length, props.history().length, filteredTasks().length, visibleTasks().length)}
            </Text>
          </View>
        </View>

        <View style={dlRowWrapStyle(6, 6)}>
          {failedCount() > 0 && filterIndex() !== 4 && props.onRetryAllFailed ? (
            <View
              testID="downloads_retry_all_btn"
              role="button"
              accessibilityLabel={`全部重试 (${failedCount()})`}
              accessibilityState={{ disabled: false }}
              onPress={props.onRetryAllFailed}
              style={dlIconPillStyle(scheme().surfaceContainerHighest, 4, 10, 6)}
            >
              <DownloadGlyph name="retry" size={13} color={() => scheme().error} />
              <Text style={dlPillTextStyle(scheme().error, 11)}>全部重试</Text>
            </View>
          ) : null}

          {clearableCompleted().length > 0 && filterIndex() !== 4 && props.onClearCompleted ? (
            <View
              testID="downloads_clear_completed_btn"
              role="button"
              accessibilityLabel={`清理已完成 (${clearableCompleted().length})`}
              accessibilityState={{ disabled: false }}
              onPress={() => confirmMode.set("clear_completed")}
              style={dlPillStyle(scheme().surfaceContainerHigh, 10, 6)}
            >
              <Text style={dlPillTextStyle(scheme().onSurface, 11)}>清理已完成</Text>
            </View>
          ) : null}

          <View
            testID="downloads_toggle_template_btn"
            role="button"
            accessibilityLabel="路径模板"
            accessibilityState={{ selected: showTemplateEditor(), expanded: showTemplateEditor() }}
            onPress={() => showTemplateEditor.update((v) => !v)}
            style={dlIconPillStyle(showTemplateEditor() ? scheme().primaryContainer : scheme().surfaceContainerHigh, 4, 10, 6)}
          >
            <DownloadGlyph name="sliders" size={13} color={() => (showTemplateEditor() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant)} />
            <Text style={dlPillTextStyle(showTemplateEditor() ? scheme().onPrimaryContainer : scheme().onSurface, 11)}>路径模板</Text>
          </View>
        </View>
      </View>

      <View style={dlRowWrapStyle(5, 5)}>
        {tabs.map((tab) => {
          const sel = () => filterIndex() === tab.idx;
          return (
            <View
              testID={`downloads_tab_${tab.idx}`}
              role="button"
              accessibilityLabel={tab.label()}
              accessibilityState={{ selected: sel() }}
              onPress={() => selectTab(tab.idx)}
              style={dlPillStyle(sel() ? scheme().primaryContainer : scheme().surfaceContainerHigh, 11, 6)}
            >
              <Text style={dlPillTextStyle(sel() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant, 11)}>{tab.label()}</Text>
            </View>
          );
        })}
      </View>

      <View testID="downloads_site_filter_group" style={dlRowWrapStyle(5, 5)}>
        {siteFilterOptions().map((opt) => (
          <View
            testID={opt.testID}
            role="button"
            accessibilityLabel={opt.label}
            accessibilityState={{ selected: siteFilter() === opt.key }}
            onPress={() => siteFilter.set(opt.key)}
            style={dlPillStyle(siteFilter() === opt.key ? scheme().secondaryContainer : scheme().surfaceContainerHigh, 10, 5)}
          >
            <Text style={dlPillTextStyle(siteFilter() === opt.key ? scheme().onSecondaryContainer : scheme().onSurfaceVariant, 11)}>{opt.label}</Text>
          </View>
        ))}
      </View>

      <PtiloDownloadCompactStatsBar
        isDark={props.isDark} compact={isCompact}
        runningCount={runningCount} completedCount={completedCount} failedCount={failedCount}
        historyCount={() => props.history().length}
        speedBytesPerSec={props.speedBytesPerSec} storageBytes={props.storageBytes}
        selectedFilterIndex={filterIndex} onSelectFilterIndex={selectTab}
        onOpenHistory={() => selectTab(4)}
        grouping={grouping} onCycleGrouping={() => grouping.update(nextDownloadGrouping)}
      />

      {showActiveSubFilter() ? (
        <View testID="downloads_active_subfilter" style={dlRowWrapStyle(5, 5)}>
          {ACTIVE_DOWNLOAD_SUBFILTER_GROUPS.map((g) => {
            const label = getActiveSubFilterLabel(g);
            return (
              <View
                testID={`downloads_subfilter_${g}`}
                role="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: statusGroup() === g }}
                onPress={() => statusGroup.set(g)}
                style={dlPillStyle(statusGroup() === g ? scheme().secondaryContainer : scheme().surfaceContainerHigh, 9, 4)}
              >
                <Text style={dlPillTextStyle(statusGroup() === g ? scheme().onSecondaryContainer : scheme().onSurfaceVariant, 10)}>{label}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {showTemplateEditor() ? (
        <PtiloDownloadPathPlannerCardAdapter
          template={props.pathTemplate} previousTemplate={props.previousPathTemplate}
          isDark={props.isDark} compact={isCompact}
          onApply={props.onApplyPathTemplate} onRollback={props.onRollbackPathTemplate}
        />
      ) : null}

      <PtiloDownloadConfirmDialog
        testID="downloads_view_confirm_dialog" open={() => confirmMode() !== "none"} isDark={props.isDark}
        title={confirmCopy().title} body={confirmCopy().body} confirmLabel="确认" danger={confirmCopy().danger}
        onCancel={() => { confirmMode.set("none"); pendingDeleteTask.set(null); }} onConfirm={handleConfirm}
      />

      {filterIndex() === 4 ? (
        <View style={{ rowGap: 8 }}>
          <PtiloDownloadHistoryControlsAdapter
            isDark={props.isDark} compact={isCompact} query={historyQuery}
            onSearchChanged={(v) => historyQuery.set(v)} fileFilter={historyFileFilter}
            onFileFilterChanged={(next) => historyFileFilter.set(next)}
            totalCount={() => queriedHistory().length}
            existingCount={() => queriedHistory().filter((i) => i.fileExists).length}
            missingCount={() => queriedHistory().filter((i) => !i.fileExists).length}
            onClearHistory={() => confirmMode.set("clear_history")}
          />
          {filteredHistory().length === 0 ? (
            <View testID="downloads_history_empty" style={dlEmptyCardStyle(scheme().surfaceContainerLow)}>
              <Text style={{ fontSize: 12, flexShrink: 1, color: scheme().onSurfaceVariant }}>暂无下载记录</Text>
            </View>
          ) : (
            filteredHistory().map((it) => (
              <PtiloDownloadHistoryTileAdapter
                item={() => it} isDark={props.isDark} wide={() => !isCompact()}
                resolveLocalImage={props.resolveLocalImage}
                onOpenDetail={(item) => props.onOpenDetail?.(item.taskId)}
                onOpenFile={props.onOpenFile} onRedownload={props.onHistoryRedownload} onDeleteEntry={props.onHistoryDelete}
              />
            ))
          )}
        </View>
      ) : (
        filteredTasks().length === 0 ? (
          <View testID="downloads_tasks_empty" style={dlEmptyCardStyle(scheme().surfaceContainerLow, 10)}>
            <Text style={{ fontSize: 12, flexShrink: 1, color: scheme().onSurfaceVariant }}>暂无下载任务，可在作品卡片或详情页点击下载原图</Text>
            {props.history().length > 0 ? (
              <View
                testID="downloads_empty_open_history_btn"
                role="button"
                accessibilityLabel={`查看下载记录 (${props.history().length})`}
                accessibilityState={{ disabled: false }}
                onPress={() => selectTab(4)}
                style={dlIconPillStyle(scheme().secondaryContainer, 5, 14, 7)}
              >
                <DownloadGlyph name="history" size={14} color={() => scheme().onSecondaryContainer} />
                <Text style={dlPillTextStyle(scheme().onSecondaryContainer, 12)}>{`查看下载记录 (${props.history().length})`}</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={{ rowGap: 8 }}>
            {filteredTasks().map((t) => (
              <PtiloDownloadTaskStatusCard
                testID={`downloads_task_${t.taskId}`} task={() => t} isDark={props.isDark}
                resolveLocalImage={props.resolveLocalImage}
                onOpenDetail={(task) => props.onOpenDetail?.(task.taskId)} onOpenFile={props.onOpenFile}
                onTogglePause={props.onTogglePause} onCancel={props.onCancel} onRetry={props.onRetry}
                onRedownload={props.onRedownload} onDeleteRecord={props.onDeleteRecord}
                onRequestDeleteWithFiles={(task) => { pendingDeleteTask.set(task); confirmMode.set("delete_files"); }}
              />
            ))}
          </View>
        )
      )}
    </View>
  );
}
