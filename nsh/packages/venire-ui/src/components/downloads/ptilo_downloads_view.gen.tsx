// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  getDownloadStatusGroup,
  ptiloFilterDownloads,
  ptiloFormatBytes,
  ptiloSortByGroup,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadGrouping,
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadStatusGroup,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";

export type DownloadSiteFilter = "currentSite" | "allSites" | "rossiOnly";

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

function taskStatusLabel(
  task: PtiloDownloadTaskSummary,
  labels: PtiloDownloadCenterLabels,
): string {
  const group = getDownloadStatusGroup(task.status);
  if (group === "waiting") return labels.waiting;
  if (group === "paused") return labels.paused;
  if (group === "failed") return labels.failed;
  if (group === "completed") return labels.downloaded;
  return `${Math.round(Math.max(0, Math.min(1, task.progress)) * 100)}%`;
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
          <Show when={() => Boolean(props.showBackButton && props.onBack)}>
            <Pressable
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
            </Pressable>
          </Show>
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
          <Pressable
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
          </Pressable>
          <Pressable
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
          </Pressable>
          <Show when={() => failedCount() > 0 && filterIndex() !== 4}>
            <Pressable
              onPress={() => props.onRetryAllFailed?.()}
              style={() => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: theme().scheme.errorContainer,
              })}
            >
              <DownloadGlyph
                name="retry"
                size={14}
                color={() => theme().scheme.onErrorContainer}
              />
              <Text
                style={() => ({
                  fontSize: 12,
                  fontWeight: "700",
                  color: theme().scheme.onErrorContainer,
                })}
              >
                全部重试
              </Text>
            </Pressable>
          </Show>
          <Pressable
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
          </Pressable>
          <Pressable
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
          </Pressable>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
        }}
      >
        <Each of={statusTabs} key={(tab) => tab.value}>
          {(tab) => (
            <Pressable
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
            </Pressable>
          )}
        </Each>
      </View>

      <Show
        when={() => !props.isMultiSource || Boolean(props.hasRossiSite)}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Show when={() => !props.isMultiSource}>
            <Pressable
              onPress={() => siteFilter.set("currentSite")}
              style={() => ({
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor:
                  siteFilter() === "currentSite"
                    ? theme().scheme.secondaryContainer
                    : theme().scheme.surfaceContainerLow,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 11,
                  fontWeight: "700",
                  color:
                    siteFilter() === "currentSite"
                      ? theme().scheme.onSecondaryContainer
                      : theme().scheme.onSurfaceVariant,
                })}
              >
                {isPhone()
                  ? (props.siteDisplayName ?? "当前站点")
                  : `仅看 ${props.siteDisplayName ?? "当前站点"}`}
              </Text>
            </Pressable>
          </Show>
          <Pressable
            onPress={() => siteFilter.set("allSites")}
            style={() => ({
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor:
                siteFilter() === "allSites"
                  ? theme().scheme.secondaryContainer
                  : theme().scheme.surfaceContainerLow,
            })}
          >
            <Text
              style={() => ({
                fontSize: 11,
                fontWeight: "700",
                color:
                  siteFilter() === "allSites"
                    ? theme().scheme.onSecondaryContainer
                    : theme().scheme.onSurfaceVariant,
              })}
            >
              全部站点
            </Text>
          </Pressable>
          <Show when={() => Boolean(props.hasRossiSite)}>
            <Pressable
              onPress={() => siteFilter.set("rossiOnly")}
              style={() => ({
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor:
                  siteFilter() === "rossiOnly"
                    ? theme().scheme.secondaryContainer
                    : theme().scheme.surfaceContainerLow,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 11,
                  fontWeight: "700",
                  color:
                    siteFilter() === "rossiOnly"
                      ? theme().scheme.onSecondaryContainer
                      : theme().scheme.onSurfaceVariant,
                })}
              >
                Rossi 漫画
              </Text>
            </Pressable>
          </Show>
        </View>
      </Show>

      <Show when={() => filterIndex() === 1}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each
            of={[
              { value: "all" as const, label: labels().all },
              { value: "downloading" as const, label: labels().downloading },
              { value: "waiting" as const, label: labels().waiting },
              { value: "paused" as const, label: labels().paused },
            ]}
            key={(opt) => opt.value}
          >
            {(opt) => (
              <Pressable
                onPress={() => statusGroup.set(opt.value)}
                style={() => ({
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor:
                    statusGroup() === opt.value
                      ? theme().scheme.tertiaryContainer
                      : theme().scheme.surfaceContainerLow,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 11,
                    fontWeight: "700",
                    color:
                      statusGroup() === opt.value
                        ? theme().scheme.onTertiaryContainer
                        : theme().scheme.onSurfaceVariant,
                  })}
                >
                  {opt.label}
                </Text>
              </Pressable>
            )}
          </Each>
        </View>
      </Show>

      <Show when={showTemplateEditor}>
        <Card
          variant="filled"
          radius={16}
          containerColor={theme().scheme.surfaceContainerHigh}
        >
          <View style={{ padding: 12, flexDirection: "column", gap: 4 }}>
            <Text
              style={() => ({
                fontSize: 13,
                fontWeight: "700",
                color: theme().scheme.onSurface,
              })}
            >
              路径模板
            </Text>
            <Text
              style={() => ({
                fontSize: 12,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {props.template ?? "{source}/{artist}/{id}_{page}.{ext}"}
            </Text>
          </View>
        </Card>
      </Show>

      <Show
        when={() => filterIndex() === 4}
        fallback={
          <Show
            when={() => filteredTasks().length > 0}
            fallback={
              <Card
                variant="filled"
                radius={18}
                containerColor={theme().scheme.surfaceContainerLow}
              >
                <View
                  style={{
                    padding: 24,
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                  }}
                >
                  <Text
                    style={() => ({
                      fontSize: 13,
                      color: theme().scheme.onSurfaceVariant,
                      textAlign: "center",
                    })}
                  >
                    暂无下载任务，可在作品卡片或详情页点击下载原图。
                  </Text>
                  <Show when={() => historyItems().length > 0}>
                    <Pressable
                      onPress={() => filterIndex.set(4)}
                      style={() => ({
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 999,
                        backgroundColor: theme().scheme.secondaryContainer,
                      })}
                    >
                      <DownloadGlyph
                        name="history"
                        size={15}
                        color={() => theme().scheme.onSecondaryContainer}
                      />
                      <Text
                        style={() => ({
                          fontSize: 12,
                          fontWeight: "700",
                          color: theme().scheme.onSecondaryContainer,
                        })}
                      >
                        {`查看历史记录 (${historyItems().length})`}
                      </Text>
                    </Pressable>
                  </Show>
                </View>
              </Card>
            }
          >
            <View style={{ flexDirection: "column", gap: 8 }}>
              <Each of={filteredTasks} key={(task) => task.taskId}>
                {(task) => (
                  <Card
                    variant="filled"
                    radius={16}
                    containerColor={theme().scheme.surfaceContainerLow}
                  >
                    <Pressable
                      onPress={() => props.onOpenDetail?.(task)}
                      style={{
                        padding: 12,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                      }}
                    >
                      <View
                        style={{ flex: 1, flexDirection: "column", gap: 3 }}
                      >
                        <Text
                          style={() => ({
                            fontSize: 14,
                            fontWeight: "700",
                            color: theme().scheme.onSurface,
                          })}
                        >
                          {task.title}
                        </Text>
                        <Text
                          style={() => ({
                            fontSize: 11,
                            color: theme().scheme.onSurfaceVariant,
                          })}
                        >
                          {`${task.sourceDisplayName || task.sourceId} · ${ptiloFormatBytes(task.totalBytes)}`}
                        </Text>
                      </View>
                      <Tree__PtiloDownloadsViewState__buildFeed_statusAction
                        task={task}
                        labels={labels()}
                        onPress={() => props.onOpenTaskMenu?.(task)}
                      />
                    </Pressable>
                  </Card>
                )}
              </Each>
            </View>
          </Show>
        }
      >
        <View style={{ flexDirection: "column", gap: 8 }}>
          <Each of={filteredHistory} key={(item) => item.taskId}>
            {(item) => (
              <Card
                variant="filled"
                radius={16}
                containerColor={theme().scheme.surfaceContainerLow}
              >
                <Pressable
                  onPress={() => props.onOpenHistoryDetail?.(item)}
                  style={{
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <View style={{ flex: 1, flexDirection: "column", gap: 2 }}>
                    <Text
                      style={() => ({
                        fontSize: 14,
                        fontWeight: "700",
                        color: theme().scheme.onSurface,
                      })}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={() => ({
                        fontSize: 11,
                        color: theme().scheme.onSurfaceVariant,
                      })}
                    >
                      {item.destFilePath}
                    </Text>
                  </View>
                  <Badge
                    inline
                    label={item.fileExists ? "本地存在" : "文件缺失"}
                    containerColor={
                      item.fileExists
                        ? theme().scheme.primaryContainer
                        : theme().scheme.errorContainer
                    }
                    contentColor={
                      item.fileExists
                        ? theme().scheme.onPrimaryContainer
                        : theme().scheme.onErrorContainer
                    }
                  />
                </Pressable>
              </Card>
            )}
          </Each>
        </View>
      </Show>
    </View>
  );
}

export function Tree__PtiloDownloadsViewState__buildFeed_statusAction(props: {
  readonly task?: PtiloDownloadTaskSummary;
  readonly labels?: PtiloDownloadCenterLabels;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const resolvedLabels = () =>
    props.labels ?? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS;
  const label = () =>
    props.task
      ? taskStatusLabel(props.task, resolvedLabels())
      : resolvedLabels().waiting;

  return (
    <Pressable
      onPress={() => props.onPress?.()}
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: theme().scheme.secondaryContainer,
      })}
    >
      <DownloadGlyph
        name="more"
        size={14}
        color={() => theme().scheme.onSecondaryContainer}
      />
      <Text
        style={() => ({
          fontSize: 12,
          fontWeight: "700",
          color: theme().scheme.onSecondaryContainer,
        })}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Tree__PtiloDownloadsViewState__buildFeed(
  props: {
    readonly tasks?: readonly PtiloDownloadTaskSummary[];
    readonly labels?: PtiloDownloadCenterLabels;
    readonly onOpenDetail?: (task: PtiloDownloadTaskSummary) => void;
    readonly onOpenTaskMenu?: (task: PtiloDownloadTaskSummary) => void;
  } = {},
) {
  const theme = useVenireExpressiveTheme();
  const tasks = () => props.tasks ?? [];
  const labels = () => props.labels ?? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS;

  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <Each of={tasks} key={(task) => task.taskId}>
        {(task) => (
          <Card
            variant="filled"
            radius={16}
            containerColor={theme().scheme.surfaceContainerLow}
          >
            <Pressable
              onPress={() => props.onOpenDetail?.(task)}
              style={{
                padding: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <Text
                style={() => ({
                  flex: 1,
                  fontSize: 14,
                  fontWeight: "700",
                  color: theme().scheme.onSurface,
                })}
              >
                {task.title}
              </Text>
              <Tree__PtiloDownloadsViewState__buildFeed_statusAction
                task={task}
                labels={labels()}
                onPress={() => props.onOpenTaskMenu?.(task)}
              />
            </Pressable>
          </Card>
        )}
      </Each>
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
