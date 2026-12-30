// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_center_tools.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  ptiloFilterDownloads,
  ptiloFormatBytes,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadGrouping,
  type PtiloDownloadStatusGroup,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";
import {
  ConfirmDeleteWithFilesDialog,
  MenuRow,
  MetricPill,
  PtiloDownloadTaskMenu,
  type ConfirmDeleteWithFilesProps,
  type MetricPillProps,
  type PtiloDownloadTaskMenuProps,
} from "./ptilo_download_center_tools_parts";

export {
  ConfirmDeleteWithFilesDialog,
  MetricPill,
  PtiloDownloadTaskMenu,
  type ConfirmDeleteWithFilesProps,
  type MetricPillProps,
  type PtiloDownloadTaskMenuProps,
};

export interface PtiloDownloadCompactStatsBarProps {
  readonly runningCount?: number;
  readonly completedCount?: number;
  readonly failedCount?: number;
  readonly historyCount?: number;
  readonly speedBytesPerSec?: number;
  readonly storageBytes?: number;
  readonly selectedFilterIndex?: number;
  readonly grouping?: PtiloDownloadGrouping;
  readonly labels?: Partial<PtiloDownloadCenterLabels>;
  readonly onSelectFilterIndex?: (index: number) => void;
  readonly onOpenHistory?: () => void;
  readonly onCycleGrouping?: () => void;
}

export function PtiloDownloadCompactStatsBar(
  props: PtiloDownloadCompactStatsBarProps,
) {
  const theme = useVenireExpressiveTheme();
  const l = (): PtiloDownloadCenterLabels => ({
    ...DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
    ...props.labels,
  });
  const selected = () => props.selectedFilterIndex ?? 0;
  const running = () => props.runningCount ?? 0;
  const completed = () => props.completedCount ?? 0;
  const failed = () => props.failedCount ?? 0;
  const history = () => props.historyCount ?? 0;
  const speed = () => Math.max(0, Math.round(props.speedBytesPerSec ?? 0));
  const storage = () => Math.max(0, props.storageBytes ?? 0);
  const grouping = () => props.grouping ?? "none";

  const groupingLabel = () => {
    const g = grouping();
    return g === "none"
      ? l().groupNone
      : g === "work"
        ? l().groupWork
        : l().groupSource;
  };

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
      }}
    >
      <MetricPill
        icon="downloading"
        text={`进行中 ${running()}`}
        backgroundColor={
          selected() === 1 || running() > 0
            ? theme().scheme.primaryContainer
            : theme().scheme.surfaceContainerHigh
        }
        color={
          selected() === 1 || running() > 0
            ? theme().scheme.onPrimaryContainer
            : theme().scheme.onSurfaceVariant
        }
        onPress={() =>
          props.onSelectFilterIndex?.(selected() === 1 ? 0 : 1)
        }
      />
      <MetricPill
        icon="done"
        text={`已完成 ${completed()}`}
        backgroundColor={
          selected() === 2
            ? theme().scheme.secondaryContainer
            : theme().scheme.surfaceContainerHigh
        }
        color={
          selected() === 2
            ? theme().scheme.onSecondaryContainer
            : theme().scheme.onSurfaceVariant
        }
        onPress={() =>
          props.onSelectFilterIndex?.(selected() === 2 ? 0 : 2)
        }
      />
      <Show when={() => failed() > 0 || selected() === 3}>
        <MetricPill
          icon="error"
          text={`${l().failed} ${failed()}`}
          backgroundColor={theme().scheme.errorContainer}
          color={theme().scheme.onErrorContainer}
          onPress={() =>
            props.onSelectFilterIndex?.(selected() === 3 ? 0 : 3)
          }
        />
      </Show>
      <Show when={() => history() > 0 && Boolean(props.onOpenHistory)}>
        <MetricPill
          icon="history"
          text={`历史 ${history()}`}
          backgroundColor={
            selected() === 4
              ? theme().scheme.secondaryContainer
              : theme().scheme.surfaceContainerHigh
          }
          color={
            selected() === 4
              ? theme().scheme.onSecondaryContainer
              : theme().scheme.onSurfaceVariant
          }
          onPress={() => props.onOpenHistory?.()}
        />
      </Show>
      <MetricPill
        icon="speed"
        text={`${ptiloFormatBytes(speed())}/s`}
        backgroundColor={
          speed() > 0
            ? theme().scheme.tertiaryContainer
            : theme().scheme.surfaceContainerLow
        }
        color={
          speed() > 0
            ? theme().scheme.onTertiaryContainer
            : theme().scheme.onSurfaceVariant
        }
      />
      <MetricPill
        icon="storage"
        text={ptiloFormatBytes(storage())}
        backgroundColor={theme().scheme.surfaceContainerLow}
        color={theme().scheme.onSurfaceVariant}
      />
      <MetricPill
        icon="group"
        text={groupingLabel()}
        backgroundColor={
          grouping() !== "none"
            ? theme().scheme.secondaryContainer
            : theme().scheme.surfaceContainerLow
        }
        color={
          grouping() !== "none"
            ? theme().scheme.onSecondaryContainer
            : theme().scheme.onSurfaceVariant
        }
        onPress={() => props.onCycleGrouping?.()}
      />
    </View>
  );
}

export interface PtiloDownloadCenterToolbarProps {
  readonly tasks?: readonly PtiloDownloadTaskSummary[];
  readonly filter?: PtiloDownloadStatusGroup;
  readonly grouping?: PtiloDownloadGrouping;
  readonly speedBytesPerSec?: number;
  readonly storageBytes?: number;
  readonly labels?: Partial<PtiloDownloadCenterLabels>;
  readonly onFilterChanged?: (next: PtiloDownloadStatusGroup) => void;
  readonly onGroupingChanged?: (next: PtiloDownloadGrouping) => void;
  readonly onResumeAll?: () => void;
  readonly onPauseAll?: () => void;
  readonly onCancelAll?: () => void;
  readonly onRetryFailed?: () => void;
  readonly onClearCompleted?: () => void;
}

export function PtiloDownloadCenterToolbar(
  props: PtiloDownloadCenterToolbarProps,
) {
  const theme = useVenireExpressiveTheme();
  const menuOpen = signal(false);
  const l = (): PtiloDownloadCenterLabels => ({
    ...DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
    ...props.labels,
  });
  const tasks = () => props.tasks ?? [];
  const activeFilter = () => props.filter ?? "all";
  const activeGrouping = () => props.grouping ?? "none";

  const count = (g: PtiloDownloadStatusGroup) =>
    ptiloFilterDownloads(tasks(), g).length;
  const remaining = () =>
    count("downloading") + count("waiting") + count("paused");
  const downloadedBytes = () =>
    tasks().reduce((sum, t) => sum + (t.downloadedBytes || 0), 0);
  const failed = () => count("failed");
  const completedCount = () => count("completed");

  const filters = (): { group: PtiloDownloadStatusGroup; label: string }[] => [
    { group: "all", label: l().all },
    { group: "downloading", label: l().downloading },
    { group: "waiting", label: l().waiting },
    { group: "paused", label: l().paused },
    { group: "failed", label: l().failed },
  ];

  const groupOptions = (): { value: PtiloDownloadGrouping; label: string }[] => [
    { value: "none", label: l().groupNone },
    { value: "work", label: l().groupWork },
    { value: "source", label: l().groupSource },
  ];

  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <MetricPill icon="downloading" text={`${l().remaining} ${remaining()}`} />
        <MetricPill
          icon="done"
          text={`${l().downloaded} ${ptiloFormatBytes(downloadedBytes())}`}
        />
        <MetricPill icon="error" text={`${l().failed} ${failed()}`} />
        <MetricPill
          icon="speed"
          text={`${l().speed} ${ptiloFormatBytes(Math.max(0, Math.round(props.speedBytesPerSec ?? 0)))}/s`}
        />
        <MetricPill
          icon="storage"
          text={`${l().storage} ${ptiloFormatBytes(Math.max(0, props.storageBytes ?? downloadedBytes()))}`}
        />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each of={filters} key={(item) => item.group}>
          {(item) => (
            <Pressable
              role="button"
              accessibilityLabel={`${item.label} ${count(item.group)}`}
              accessibilityState={{ selected: activeFilter() === item.group }}
              onPress={() => props.onFilterChanged?.(item.group)}
              style={() => ({
                maxWidth: "100%",
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor:
                  activeFilter() === item.group
                    ? theme().scheme.primaryContainer
                    : theme().scheme.surfaceContainerHigh,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  flexShrink: 1,
                  fontWeight: activeFilter() === item.group ? "800" : "600",
                  color:
                    activeFilter() === item.group
                      ? theme().scheme.onPrimaryContainer
                      : theme().scheme.onSurfaceVariant,
                })}
              >
                {`${item.label} ${count(item.group)}`}
              </Text>
            </Pressable>
          )}
        </Each>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        }}
      >
        <View
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          <Each of={groupOptions} key={(opt) => opt.value}>
            {(opt) => (
              <Pressable
                role="button"
                accessibilityLabel={`分组方式：${opt.label}`}
                accessibilityState={{ selected: activeGrouping() === opt.value }}
                onPress={() => props.onGroupingChanged?.(opt.value)}
                style={() => ({
                  maxWidth: "100%",
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 999,
                  backgroundColor:
                    activeGrouping() === opt.value
                      ? theme().scheme.secondaryContainer
                      : theme().scheme.surfaceContainerLow,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 12,
                    flexShrink: 1,
                    fontWeight: "700",
                    color:
                      activeGrouping() === opt.value
                        ? theme().scheme.onSecondaryContainer
                        : theme().scheme.onSurfaceVariant,
                  })}
                >
                  {opt.label}
                </Text>
              </Pressable>
            )}
          </Each>
        </View>
        <Pressable
          role="button"
          accessibilityLabel={menuOpen() ? "收起批量操作菜单" : "展开批量操作菜单"}
          accessibilityState={{ expanded: menuOpen() }}
          onPress={() => menuOpen.set(!menuOpen())}
          style={() => ({
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: menuOpen()
              ? theme().scheme.primaryContainer
              : theme().scheme.secondaryContainer,
          })}
        >
          <DownloadGlyph
            name="more"
            size={18}
            color={() =>
              menuOpen()
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSecondaryContainer
            }
          />
        </Pressable>
      </View>

      <Show when={menuOpen}>
        <Card
          variant="filled"
          radius={16}
          containerColor={theme().scheme.surfaceContainerHigh}
        >
          <View style={{ padding: 8, flexDirection: "column", gap: 4 }}>
            <MenuRow
              icon="play"
              label={l().resumeAll}
              onPress={() => {
                menuOpen.set(false);
                props.onResumeAll?.();
              }}
            />
            <MenuRow
              icon="pause"
              label={l().pauseAll}
              onPress={() => {
                menuOpen.set(false);
                props.onPauseAll?.();
              }}
            />
            <MenuRow
              icon="cancel"
              label={l().cancelAll}
              onPress={() => {
                menuOpen.set(false);
                props.onCancelAll?.();
              }}
            />
            <MenuRow
              icon="retry"
              label={l().retryFailed}
              disabled={() => failed() === 0}
              onPress={() => {
                menuOpen.set(false);
                props.onRetryFailed?.();
              }}
            />
            <MenuRow
              icon="trash"
              label={l().clearCompleted}
              disabled={() => completedCount() === 0}
              onPress={() => {
                menuOpen.set(false);
                props.onClearCompleted?.();
              }}
            />
          </View>
        </Card>
      </Show>
    </View>
  );
}

export function Tree__PtiloDownloadCompactStatsBarState_build_metricPill(
  props: Partial<MetricPillProps>,
) {
  return (
    <MetricPill
      icon={props.icon}
      text={props.text ?? ""}
      backgroundColor={props.backgroundColor}
      color={props.color}
      onPress={props.onPress}
    />
  );
}

export function Tree__PtiloDownloadCompactStatsBarState_build(
  props: PtiloDownloadCompactStatsBarProps,
) {
  return <PtiloDownloadCompactStatsBar {...props} />;
}

export function Tree__PtiloDownloadCenterToolbarState_build(
  props: PtiloDownloadCenterToolbarProps,
) {
  return <PtiloDownloadCenterToolbar {...props} />;
}

export function Tree_showPtiloDownloadTaskMenu_confirmDeleteWithFiles(
  props: ConfirmDeleteWithFilesProps,
) {
  return <ConfirmDeleteWithFilesDialog {...props} />;
}

export function Tree_showPtiloDownloadTaskMenu(
  props: PtiloDownloadTaskMenuProps,
) {
  return <PtiloDownloadTaskMenu {...props} />;
}
