import { useDownloadScheme } from "./downloadTheme";
/**
 * Extracted status badge and compact stats bar sub-components for download
 * progress and status surfaces.
 *
 * Mirrors Dart sources:
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_center_tools.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart`
 */

import { Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";
import {
  clampDownloadProgress,
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  getDownloadStatusGroup,
  ptiloFormatBytes,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadGrouping,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";

export interface PtiloDownloadStatusChipProps {
  readonly task: PtiloDownloadTaskSummary | (() => PtiloDownloadTaskSummary);
  readonly isDark: () => boolean;
  readonly labels?: PtiloDownloadCenterLabels;
  readonly onPress?: (task: PtiloDownloadTaskSummary) => void;
  readonly testID?: string;
}

/** Matches `_buildFeed` `statusAction` chip in `ptilo_downloads_view.dart` (L887-904). */
export function PtiloDownloadStatusChip(props: PtiloDownloadStatusChipProps) {
  const scheme = useDownloadScheme();
  const labels = () => props.labels ?? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS;
  const currentTask = () => (typeof props.task === "function" ? props.task() : props.task);

  const label = () => {
    const t = currentTask();
    const l = labels();
    if (t.status === "cancelled") return l.cancelled;
    const g = getDownloadStatusGroup(t.status);
    switch (g) {
      case "waiting":
        return l.waiting;
      case "paused":
        return l.paused;
      case "failed":
        return l.failed;
      case "completed":
        return l.downloaded;
      default:
        return `${Math.round(clampDownloadProgress(t.progress) * 100)}%`;
    }
  };

  const palette = () => {
    const t = currentTask();
    const s = scheme();
    if (t.status === "failed") {
      return { bg: s.error, fg: s.onErrorContainer };
    }
    if (t.status === "cancelled") {
      return { bg: s.surfaceContainerHighest, fg: s.onSurfaceVariant };
    }
    const g = getDownloadStatusGroup(t.status);
    if (g === "completed") {
      return { bg: s.secondaryContainer, fg: s.onSecondaryContainer };
    }
    if (g === "downloading") {
      return { bg: s.primaryContainer, fg: s.onPrimaryContainer };
    }
    return { bg: s.surfaceContainerHigh, fg: s.onSurfaceVariant };
  };

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={tr("ingest.dl_status_a11y", { label: label() })}
      accessibilityState={{ disabled: false }}
      onPress={() => props.onPress?.(currentTask())}
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        maxWidth: "100%",
        columnGap: 5,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: palette().bg,
      }}
    >
      <DownloadGlyph name="more" size={14} color={() => palette().fg} />
      <Text
        style={{
          fontSize: 11,
          lineHeight: 15,
          fontWeight: "700",
          flexShrink: 1,
          color: palette().fg,
        }}
      >
        {label()}
      </Text>
    </View>
  );
}

export interface PtiloDownloadCompactStatsBarProps {
  readonly isDark: () => boolean;
  readonly labels?: PtiloDownloadCenterLabels;
  readonly runningCount: number | (() => number);
  readonly completedCount: number | (() => number);
  readonly failedCount: number | (() => number);
  readonly historyCount?: number | (() => number);
  readonly speedBytesPerSec?: number | (() => number);
  readonly storageBytes?: number | (() => number);
  readonly selectedFilterIndex: number | (() => number);
  readonly onSelectFilterIndex: (index: number) => void;
  readonly onOpenHistory?: () => void;
  readonly grouping: PtiloDownloadGrouping | (() => PtiloDownloadGrouping);
  readonly onCycleGrouping: () => void;
  readonly compact?: boolean | (() => boolean);
  readonly testID?: string;
}

/** 1:1 port of `PtiloDownloadCompactStatsBar` (`ptilo_download_center_tools.dart` L176-374). */
export function PtiloDownloadCompactStatsBar(props: PtiloDownloadCompactStatsBarProps) {
  const scheme = useDownloadScheme();
  const labels = () => props.labels ?? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS;
  const running = () => (typeof props.runningCount === "function" ? props.runningCount() : props.runningCount);
  const completed = () => (typeof props.completedCount === "function" ? props.completedCount() : props.completedCount);
  const failed = () => (typeof props.failedCount === "function" ? props.failedCount() : props.failedCount);
  const history = () => (typeof props.historyCount === "function" ? props.historyCount() : (props.historyCount ?? 0));
  const speed = () => (typeof props.speedBytesPerSec === "function" ? props.speedBytesPerSec() : (props.speedBytesPerSec ?? 0));
  const storage = () => (typeof props.storageBytes === "function" ? props.storageBytes() : (props.storageBytes ?? 0));
  const selectedIdx = () =>
    typeof props.selectedFilterIndex === "function"
      ? props.selectedFilterIndex()
      : props.selectedFilterIndex;
  const grouping = () => (typeof props.grouping === "function" ? props.grouping() : props.grouping);

  const groupingLabel = () => {
    const l = labels();
    switch (grouping()) {
      case "work":
        return l.groupWork;
      case "source":
        return l.groupSource;
      default:
        return l.groupNone;
    }
  };

  const renderPill = (opts: {
    testID?: string;
    icon: DownloadGlyphName;
    text: () => string;
    bg: () => string;
    fg: () => string;
    selected?: () => boolean;
    onPress?: () => void;
  }) => (
    <View
      testID={opts.testID}
      role={opts.onPress ? "button" : undefined}
      accessibilityLabel={opts.text()}
      accessibilityState={opts.onPress ? { selected: Boolean(opts.selected?.()) } : undefined}
      onPress={opts.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        maxWidth: "100%",
        columnGap: 4,
        paddingHorizontal: 9,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: opts.bg(),
      }}
    >
      <DownloadGlyph name={opts.icon} size={13} color={opts.fg} />
      <Text
        style={{
          fontSize: 11,
          lineHeight: 15,
          fontWeight: "700",
          flexShrink: 1,
          color: opts.fg(),
        }}
      >
        {opts.text()}
      </Text>
    </View>
  );

  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 6,
        rowGap: 6,
      }}
    >
      {renderPill({
        testID: "stats-pill-running",
        icon: "downloading",
        text: () => tr("ingest.dl_stats_running", { count: running() }),
        selected: () => selectedIdx() === 1,
        bg: () =>
          selectedIdx() === 1 || running() > 0
            ? scheme().primaryContainer
            : scheme().surfaceContainerHigh,
        fg: () =>
          selectedIdx() === 1 || running() > 0
            ? scheme().onPrimaryContainer
            : scheme().onSurfaceVariant,
        onPress: () => props.onSelectFilterIndex(selectedIdx() === 1 ? 0 : 1),
      })}

      {renderPill({
        testID: "stats-pill-completed",
        icon: "done",
        text: () => tr("ingest.dl_stats_completed", { count: completed() }),
        selected: () => selectedIdx() === 2,
        bg: () =>
          selectedIdx() === 2
            ? scheme().secondaryContainer
            : scheme().surfaceContainerHigh,
        fg: () =>
          selectedIdx() === 2
            ? scheme().onSecondaryContainer
            : scheme().onSurfaceVariant,
        onPress: () => props.onSelectFilterIndex(selectedIdx() === 2 ? 0 : 2),
      })}

      {failed() > 0 || selectedIdx() === 3
        ? renderPill({
            testID: "stats-pill-failed",
            icon: "error",
            text: () => `${labels().failed} ${failed()}`,
            selected: () => selectedIdx() === 3,
            bg: () => scheme().error,
            fg: () => scheme().onErrorContainer,
            onPress: () => props.onSelectFilterIndex(selectedIdx() === 3 ? 0 : 3),
          })
        : null}

      {history() > 0 && props.onOpenHistory
        ? renderPill({
            testID: "ptilo_download_history_pill",
            icon: "history",
            text: () => tr("ingest.dl_stats_records", { count: history() }),
            selected: () => selectedIdx() === 4,
            bg: () =>
              selectedIdx() === 4
                ? scheme().secondaryContainer
                : scheme().surfaceContainerHigh,
            fg: () =>
              selectedIdx() === 4
                ? scheme().onSecondaryContainer
                : scheme().onSurfaceVariant,
            onPress: props.onOpenHistory,
          })
        : null}

      {renderPill({
        testID: "ptilo_download_speed_chip",
        icon: "speed",
        text: () => `${ptiloFormatBytes(Math.round(speed()))}/s`,
        bg: () =>
          speed() > 0
            ? scheme().tertiaryContainer
            : scheme().surfaceContainerLow,
        fg: () =>
          speed() > 0
            ? scheme().onTertiaryContainer
            : scheme().onSurfaceVariant,
      })}

      {renderPill({
        testID: "stats-pill-storage",
        icon: "storage",
        text: () => ptiloFormatBytes(storage()),
        bg: () => scheme().surfaceContainerLow,
        fg: () => scheme().onSurfaceVariant,
      })}

      {renderPill({
        testID: "stats-pill-grouping",
        icon: "group",
        text: groupingLabel,
        selected: () => grouping() !== "none",
        bg: () =>
          grouping() !== "none"
            ? scheme().secondaryContainer
            : scheme().surfaceContainerLow,
        fg: () =>
          grouping() !== "none"
            ? scheme().onSecondaryContainer
            : scheme().onSurfaceVariant,
        onPress: props.onCycleGrouping,
      })}
    </View>
  );
}
