// 拆分自 ptilo_downloads_view.tsx：独立子卡片、筛选栏与辅助渲染模块
// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  getDownloadStatusGroup,
  ptiloFormatBytes,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadStatusGroup,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";

export type DownloadSiteFilter = "currentSite" | "allSites" | "rossiOnly";

export function taskStatusLabel(
  task: PtiloDownloadTaskSummary,
  labels: PtiloDownloadCenterLabels,
): string {
  if (task.status === "cancelled") return labels.cancelled;
  const group = getDownloadStatusGroup(task.status);
  if (group === "waiting") return labels.waiting;
  if (group === "paused") return labels.paused;
  if (group === "failed") return labels.failed;
  if (group === "completed") return labels.downloaded;
  return `${Math.round(Math.max(0, Math.min(1, task.progress)) * 100)}%`;
}

export function DownloadsSiteFilterBar(props: {
  readonly siteFilter: () => DownloadSiteFilter;
  readonly onSelect: (filter: DownloadSiteFilter) => void;
  readonly siteDisplayName?: string;
  readonly isMultiSource?: boolean;
  readonly hasRossiSite?: boolean;
  readonly isPhone: () => boolean;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Show when={() => !props.isMultiSource || Boolean(props.hasRossiSite)}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Show when={() => !props.isMultiSource}>
          <Pressable
            accessibilityLabel={() =>
              `仅看 ${props.siteDisplayName ?? "当前站点"} 下载任务`
            }
            accessibilityState={() => ({
              selected: props.siteFilter() === "currentSite",
            })}
            onPress={() => props.onSelect("currentSite")}
            style={() => ({
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor:
                props.siteFilter() === "currentSite"
                  ? theme().scheme.secondaryContainer
                  : theme().scheme.surfaceContainerLow,
            })}
          >
            <Text
              style={() => ({
                fontSize: 11,
                fontWeight: "700",
                color:
                  props.siteFilter() === "currentSite"
                    ? theme().scheme.onSecondaryContainer
                    : theme().scheme.onSurfaceVariant,
              })}
            >
              {props.isPhone()
                ? (props.siteDisplayName ?? "当前站点")
                : `仅看 ${props.siteDisplayName ?? "当前站点"}`}
            </Text>
          </Pressable>
        </Show>
        <Pressable
          accessibilityLabel="查看全部站点下载任务"
          accessibilityState={() => ({
            selected: props.siteFilter() === "allSites",
          })}
          onPress={() => props.onSelect("allSites")}
          style={() => ({
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor:
              props.siteFilter() === "allSites"
                ? theme().scheme.secondaryContainer
                : theme().scheme.surfaceContainerLow,
          })}
        >
          <Text
            style={() => ({
              fontSize: 11,
              fontWeight: "700",
              color:
                props.siteFilter() === "allSites"
                  ? theme().scheme.onSecondaryContainer
                  : theme().scheme.onSurfaceVariant,
            })}
          >
            全部站点
          </Text>
        </Pressable>
        <Show when={() => Boolean(props.hasRossiSite)}>
          <Pressable
            accessibilityLabel="仅看 Rossi 漫画下载任务"
            accessibilityState={() => ({
              selected: props.siteFilter() === "rossiOnly",
            })}
            onPress={() => props.onSelect("rossiOnly")}
            style={() => ({
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor:
                props.siteFilter() === "rossiOnly"
                  ? theme().scheme.secondaryContainer
                  : theme().scheme.surfaceContainerLow,
            })}
          >
            <Text
              style={() => ({
                fontSize: 11,
                fontWeight: "700",
                color:
                  props.siteFilter() === "rossiOnly"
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
  );
}

export function DownloadsStatusSubFilterBar(props: {
  readonly statusGroup: () => PtiloDownloadStatusGroup;
  readonly labels: () => PtiloDownloadCenterLabels;
  readonly onSelect: (group: PtiloDownloadStatusGroup) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      <Each
        of={[
          { value: "all" as const, label: props.labels().all },
          { value: "downloading" as const, label: props.labels().downloading },
          { value: "waiting" as const, label: props.labels().waiting },
          { value: "paused" as const, label: props.labels().paused },
        ]}
        key={(opt) => opt.value}
      >
        {(opt) => (
          <Pressable
            accessibilityLabel={() => `筛选${opt.label}任务`}
            accessibilityState={() => ({
              selected: props.statusGroup() === opt.value,
            })}
            onPress={() => props.onSelect(opt.value)}
            style={() => ({
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor:
                props.statusGroup() === opt.value
                  ? theme().scheme.tertiaryContainer
                  : theme().scheme.surfaceContainerLow,
            })}
          >
            <Text
              style={() => ({
                fontSize: 11,
                fontWeight: "700",
                color:
                  props.statusGroup() === opt.value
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
  );
}

export function DownloadsTemplatePreviewCard(props: {
  readonly template?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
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
  );
}

export function DownloadsTaskList(props: {
  readonly tasks: () => readonly PtiloDownloadTaskSummary[];
  readonly historyCount: () => number;
  readonly labels: () => PtiloDownloadCenterLabels;
  readonly onOpenHistory: () => void;
  readonly onOpenDetail?: (task: PtiloDownloadTaskSummary) => void;
  readonly onOpenTaskMenu?: (task: PtiloDownloadTaskSummary) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Show
      when={() => props.tasks().length > 0}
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
            <Show when={() => props.historyCount() > 0}>
              <Pressable
                accessibilityLabel={() =>
                  `查看历史记录，共 ${props.historyCount()} 项`
                }
                onPress={() => props.onOpenHistory()}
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
                  {`查看历史记录 (${props.historyCount()})`}
                </Text>
              </Pressable>
            </Show>
          </View>
        </Card>
      }
    >
      <View style={{ flexDirection: "column", gap: 8 }}>
        <Each of={props.tasks} key={(task) => task.taskId}>
          {(task) => (
            <Card
              variant="filled"
              radius={16}
              containerColor={theme().scheme.surfaceContainerLow}
            >
              <Pressable
                accessibilityLabel={() =>
                  `${task.title}，状态：${taskStatusLabel(task, props.labels())}，大小 ${ptiloFormatBytes(task.totalBytes)}`
                }
                onPress={() => props.onOpenDetail?.(task)}
                style={{
                  padding: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <View style={{ flex: 1, flexDirection: "column", gap: 3 }}>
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
                    {`${task.sourceDisplayName || task.sourceId || "未知来源"} · ${ptiloFormatBytes(task.totalBytes)}`}
                  </Text>
                </View>
                <Tree__PtiloDownloadsViewState__buildFeed_statusAction
                  task={task}
                  labels={props.labels()}
                  onPress={() => props.onOpenTaskMenu?.(task)}
                />
              </Pressable>
            </Card>
          )}
        </Each>
      </View>
    </Show>
  );
}

export function DownloadsHistoryList(props: {
  readonly items: () => readonly PtiloDownloadHistoryItem[];
  readonly onOpenHistoryDetail?: (item: PtiloDownloadHistoryItem) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Show
      when={() => props.items().length > 0}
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
            }}
          >
            <Text
              style={() => ({
                fontSize: 13,
                color: theme().scheme.onSurfaceVariant,
                textAlign: "center",
              })}
            >
              暂无历史下载记录。
            </Text>
          </View>
        </Card>
      }
    >
      <View style={{ flexDirection: "column", gap: 8 }}>
        <Each of={props.items} key={(item) => item.taskId}>
          {(item) => (
            <Card
              variant="filled"
              radius={16}
              containerColor={theme().scheme.surfaceContainerLow}
            >
              <Pressable
                accessibilityLabel={() =>
                  `${item.title}，${item.fileExists ? "本地存在" : "文件缺失"}`
                }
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
  const statusColors = () => {
    const s = theme().scheme;
    const status = props.task?.status;
    if (status === "cancelled") {
      return { bg: s.errorContainer, fg: s.onErrorContainer };
    }
    const group = getDownloadStatusGroup(status);
    if (group === "failed") {
      return { bg: s.errorContainer, fg: s.onErrorContainer };
    }
    if (group === "completed") {
      return { bg: s.primaryContainer, fg: s.onPrimaryContainer };
    }
    if (group === "paused") {
      return { bg: s.surfaceContainerHigh, fg: s.onSurfaceVariant };
    }
    if (group === "waiting") {
      return { bg: s.tertiaryContainer, fg: s.onTertiaryContainer };
    }
    return { bg: s.secondaryContainer, fg: s.onSecondaryContainer };
  };

  return (
    <Pressable
      accessibilityLabel={() => `打开任务操作菜单，当前状态：${label()}`}
      onPress={() => props.onPress?.()}
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: statusColors().bg,
      })}
    >
      <DownloadGlyph
        name="more"
        size={14}
        color={() => statusColors().fg}
      />
      <Text
        style={() => ({
          fontSize: 12,
          fontWeight: "700",
          color: statusColors().fg,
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
              accessibilityLabel={() => `查看下载任务详情：${task.title}`}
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
