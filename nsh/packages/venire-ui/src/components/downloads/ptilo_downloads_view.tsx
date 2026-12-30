// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart

import { signal, Text, View } from "nsh";
import { Badge } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  getDownloadStatusGroup,
  ptiloFilterDownloads,
  ptiloSortByGroup,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadGrouping,
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadStatusGroup,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";
import {
  DownloadsHistoryList,
  DownloadsSiteFilterBar,
  DownloadsStatusSubFilterBar,
  DownloadsTaskList,
  DownloadsTemplatePreviewCard,
  type DownloadSiteFilter,
} from "./ptilo_downloads_view_parts";

export {
  DownloadsHistoryList,
  DownloadsSiteFilterBar,
  DownloadsStatusSubFilterBar,
  DownloadsTaskList,
  DownloadsTemplatePreviewCard,
  taskStatusLabel,
  Tree__PtiloDownloadsViewState__buildFeed,
  Tree__PtiloDownloadsViewState__buildFeed_statusAction,
  type DownloadSiteFilter,
} from "./ptilo_downloads_view_parts";

export interface PtiloDownloadsViewProps {
  readonly tasks?: readonly PtiloDownloadTaskSummary[];
  readonly history?: readonly PtiloDownloadHistoryItem[];
  readonly siteDisplayName?: string;
  readonly isMultiSource?: boolean;
  readonly hasRossiSite?: boolean;
  readonly isPhone?: boolean;
  readonly showBackButton?: boolean;
  readonly template?: string;
  readonly labels?: Partial<PtiloDownloadCenterLabels>;
  readonly onBack?: () => void;
  readonly onRefresh?: () => void;
  readonly onOpenFolder?: () => void;
  readonly onRetryAllFailed?: () => void;
  readonly onClearCompleted?: () => void;
  readonly onOpenTaskMenu?: (task: PtiloDownloadTaskSummary) => void;
  readonly onOpenDetail?: (task: PtiloDownloadTaskSummary) => void;
  readonly onOpenHistoryDetail?: (item: PtiloDownloadHistoryItem) => void;
  readonly onClearHistory?: (taskIds: readonly string[]) => void;
  readonly onApplyTemplate?: (template: string) => void;
  readonly onNovelMerge?: (selectedTaskIds: readonly string[]) => void;
}

export function PtiloDownloadsView(props: PtiloDownloadsViewProps) {
  const theme = useVenireExpressiveTheme();
  const labels = (): PtiloDownloadCenterLabels => ({
    ...DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
    ...props.labels,
  });
  const filterIndex = signal(0);
  const statusGroup = signal<PtiloDownloadStatusGroup>("all");
  const grouping = signal<PtiloDownloadGrouping>("none");
  const siteFilter = signal<DownloadSiteFilter>("currentSite");
  const showTemplateEditor = signal(false);
  const historyFileFilter = signal<PtiloDownloadHistoryFileFilter>("all");
  const isPhone = () => Boolean(props.isPhone);

  const allTasks = () => props.tasks ?? [];
  const visibleTasks = () => {
    const filter = siteFilter();
    if (filter === "rossiOnly") {
      return allTasks().filter((t) => Boolean(t.isFromRossi));
    }
    return allTasks();
  };

  const runningCount = () =>
    visibleTasks().filter((t) => {
      const g = getDownloadStatusGroup(t.status);
      return g === "downloading" || g === "waiting" || g === "paused";
    }).length;
  const completedCount = () =>
    visibleTasks().filter((t) => getDownloadStatusGroup(t.status) === "completed")
      .length;
  const failedCount = () =>
    visibleTasks().filter((t) => getDownloadStatusGroup(t.status) === "failed")
      .length;

  const filteredTasks = () => {
    const idx = filterIndex();
    const base = visibleTasks().filter((t) => {
      const g = getDownloadStatusGroup(t.status);
      if (idx === 1) return g === "downloading" || g === "waiting" || g === "paused";
      if (idx === 2) return g === "completed";
      if (idx === 3) return g === "failed";
      return true;
    });
    return ptiloSortByGroup(
      ptiloFilterDownloads(base, statusGroup()),
      grouping(),
    );
  };

  const historyItems = () => props.history ?? [];
  const filteredHistory = () => {
    const hf = historyFileFilter();
    return historyItems().filter((item) => {
      if (hf === "exists") return item.fileExists;
      if (hf === "missing") return !item.fileExists;
      return true;
    });
  };

  const cycleGrouping = () => {
    const cur = grouping();
    grouping.set(
      cur === "none" ? "work" : cur === "work" ? "source" : "none",
    );
  };

  const groupingLabel = () => {
    const l = labels();
    const cur = grouping();
    return cur === "none"
      ? l.groupNone
      : cur === "work"
        ? l.groupWork
        : l.groupSource;
  };

  const statusTabs = () => {
    const l = labels();
    return [
      { value: 0, label: `${l.all} (${visibleTasks().length})` },
      { value: 1, label: `进行中 (${runningCount()})` },
      { value: 2, label: `已完成 (${completedCount()})` },
      { value: 3, label: `${l.failed} (${failedCount()})` },
      { value: 4, label: `历史 (${historyItems().length})` },
    ];
  };

  return (
    <View
      style={() => ({
        flex: 1,
        flexDirection: "column",
        gap: 10,
        paddingHorizontal: isPhone() ? 12 : 24,
        paddingVertical: isPhone() ? 8 : 16,
      })}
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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {() =>
            Boolean(props.showBackButton && props.onBack) ? (
              <View
                role="button"
                accessibilityLabel="关闭下载中心"
                onPress={() => props.onBack?.()}
                style={() => ({
                  width: 32,
                  height: 32,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: theme().scheme.surfaceContainerHigh,
                })}
              >
                <DownloadGlyph
                  name="close"
                  size={16}
                  color={() => theme().scheme.onSurface}
                />
              </View>
            ) : null
          }
          <DownloadGlyph
            name="downloading"
            size={20}
            color={() => theme().scheme.primary}
          />
          <Text
            style={() => ({
              fontSize: isPhone() ? 16 : 20,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            下载中心
          </Text>
          <Badge
            inline
            label={() =>
              filterIndex() === 4
                ? `${filteredHistory().length}/${historyItems().length}`
                : `${filteredTasks().length}/${visibleTasks().length}`
            }
            containerColor={theme().scheme.secondaryContainer}
            contentColor={theme().scheme.onSecondaryContainer}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 6,
          }}
        >
          <View
            role="button"
            accessibilityLabel="打开下载目录"
            accessibilityState={() => ({ disabled: !props.onOpenFolder })}
            onPress={() => props.onOpenFolder?.()}
            style={() => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <DownloadGlyph
              name="storage"
              size={14}
              color={() => theme().scheme.onSurface}
            />
            <Text
              style={() => ({
                fontSize: 12,
                fontWeight: "700",
                color: theme().scheme.onSurface,
              })}
            >
              目录
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel={`切换任务分组方式，当前为${groupingLabel()}`}
            accessibilityState={() => ({ selected: grouping() !== "none" })}
            onPress={cycleGrouping}
            style={() => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor:
                grouping() !== "none"
                  ? theme().scheme.primaryContainer
                  : theme().scheme.surfaceContainerHigh,
            })}
          >
            <DownloadGlyph
              name="group"
              size={14}
              color={() =>
                grouping() !== "none"
                  ? theme().scheme.onPrimaryContainer
                  : theme().scheme.onSurface
              }
            />
            <Text
              style={() => ({
                fontSize: 12,
                fontWeight: "700",
                color:
                  grouping() !== "none"
                    ? theme().scheme.onPrimaryContainer
                    : theme().scheme.onSurface,
              })}
            >
              {`分组：${groupingLabel()}`}
            </Text>
          </View>
          {() =>
            failedCount() > 0 && filterIndex() !== 4 ? (
              <View
                role="button"
                accessibilityLabel={`重试全部失败任务，共 ${failedCount()} 项`}
                accessibilityState={() => ({ disabled: !props.onRetryAllFailed })}
                onPress={() => props.onRetryAllFailed?.()}
                style={() => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: theme().scheme.error,
                })}
              >
                <DownloadGlyph
                  name="retry"
                  size={14}
                  color={() => theme().scheme.onError}
                />
                <Text
                  style={() => ({
                    fontSize: 12,
                    fontWeight: "700",
                    color: theme().scheme.onError,
                  })}
                >
                  全部重试
                </Text>
              </View>
            ) : null
          }
          <View
            role="button"
            accessibilityLabel="切换路径模板预览"
            accessibilityState={() => ({
              expanded: showTemplateEditor(),
              selected: showTemplateEditor(),
            })}
            onPress={() => showTemplateEditor.set(!showTemplateEditor())}
            style={() => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: showTemplateEditor()
                ? theme().scheme.primaryContainer
                : theme().scheme.surfaceContainerHigh,
            })}
          >
            <DownloadGlyph
              name="sliders"
              size={14}
              color={() =>
                showTemplateEditor()
                  ? theme().scheme.onPrimaryContainer
                  : theme().scheme.onSurface
              }
            />
            <Text
              style={() => ({
                fontSize: 12,
                fontWeight: "700",
                color: showTemplateEditor()
                  ? theme().scheme.onPrimaryContainer
                  : theme().scheme.onSurface,
              })}
            >
              路径模板
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel="刷新下载列表"
            accessibilityState={() => ({ disabled: !props.onRefresh })}
            onPress={() => props.onRefresh?.()}
            style={() => ({
              width: 32,
              height: 32,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <DownloadGlyph
              name="retry"
              size={14}
              color={() => theme().scheme.onSurface}
            />
          </View>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
        }}
      >
        {() =>
          statusTabs().map((tab) => (
            <View
              role="button"
              accessibilityLabel={tab.label}
              accessibilityState={() => ({ selected: filterIndex() === tab.value })}
              onPress={() => {
                filterIndex.set(tab.value);
                if (tab.value !== 1) statusGroup.set("all");
              }}
              style={() => ({
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor:
                  filterIndex() === tab.value
                    ? theme().scheme.primaryContainer
                    : theme().scheme.surfaceContainerHigh,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  fontWeight: filterIndex() === tab.value ? "800" : "600",
                  color:
                    filterIndex() === tab.value
                      ? theme().scheme.onPrimaryContainer
                      : theme().scheme.onSurfaceVariant,
                })}
              >
                {tab.label}
              </Text>
            </View>
          ))
        }
      </View>

      <DownloadsSiteFilterBar
        siteFilter={siteFilter}
        onSelect={(next) => siteFilter.set(next)}
        siteDisplayName={props.siteDisplayName}
        isMultiSource={props.isMultiSource}
        hasRossiSite={props.hasRossiSite}
        isPhone={isPhone}
      />

      {() =>
        filterIndex() === 1 ? (
          <DownloadsStatusSubFilterBar
            statusGroup={statusGroup}
            labels={labels}
            onSelect={(next) => statusGroup.set(next)}
          />
        ) : null
      }

      {() =>
        showTemplateEditor() ? (
          <DownloadsTemplatePreviewCard template={props.template} />
        ) : null
      }

      {() =>
        filterIndex() === 4 ? (
          <DownloadsHistoryList
            items={filteredHistory}
            onOpenHistoryDetail={props.onOpenHistoryDetail}
          />
        ) : (
          <DownloadsTaskList
            tasks={filteredTasks}
            historyCount={() => historyItems().length}
            labels={labels}
            onOpenHistory={() => filterIndex.set(4)}
            onOpenDetail={props.onOpenDetail}
            onOpenTaskMenu={props.onOpenTaskMenu}
          />
        )
      }
    </View>
  );
}

export function Tree__PtiloDownloadsViewState__buildContent(
  props: PtiloDownloadsViewProps,
) {
  return <PtiloDownloadsView {...props} />;
}

export function Tree__PtiloDownloadsViewState_build(
  props: PtiloDownloadsViewProps,
) {
  return <PtiloDownloadsView {...props} />;
}
