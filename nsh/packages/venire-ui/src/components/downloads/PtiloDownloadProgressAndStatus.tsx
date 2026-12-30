/**
 * Atomic 1:1 adapters for download progress, status hints, compact stats bar,
 * task status card (with retry/cancel/pause-resume/open/delete callbacks),
 * and delete/clear confirmation dialogs.
 *
 * Mirrors Dart sources:
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_center_tools.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_history_widgets.dart`
 */

import { Text, View } from "nsh";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";
import {
  clampDownloadProgress,
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  getDownloadScheme,
  getDownloadStatusGroup,
  isDownloadTaskActive,
  ptiloFormatBytes,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadGrouping,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";
import {
  PtiloDownloadThumbnailAdapter,
  type PtiloResolvedLocalImage,
  type PtiloThumbnailSize,
} from "./PtiloDownloadThumbnailAdapter";

export interface PtiloDownloadStatusChipProps {
  readonly task: PtiloDownloadTaskSummary | (() => PtiloDownloadTaskSummary);
  readonly isDark: () => boolean;
  readonly labels?: PtiloDownloadCenterLabels;
  readonly onPress?: (task: PtiloDownloadTaskSummary) => void;
  readonly testID?: string;
}

/** Matches `_buildFeed` `statusAction` chip in `ptilo_downloads_view.dart` (L887-904). */
export function PtiloDownloadStatusChip(props: PtiloDownloadStatusChipProps) {
  const scheme = () => getDownloadScheme(props.isDark());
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
      return { bg: s.errorContainer, fg: s.onErrorContainer };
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
      accessibilityLabel={`任务状态：${label()}`}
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
  const scheme = () => getDownloadScheme(props.isDark());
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
        text: () => `进行中 ${running()}`,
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
        text: () => `已完成 ${completed()}`,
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
            bg: () => scheme().errorContainer,
            fg: () => scheme().onErrorContainer,
            onPress: () => props.onSelectFilterIndex(selectedIdx() === 3 ? 0 : 3),
          })
        : null}

      {history() > 0 && props.onOpenHistory
        ? renderPill({
            testID: "ptilo_download_history_pill",
            icon: "history",
            text: () => `记录 ${history()}`,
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

export interface PtiloDownloadTaskStatusCardProps {
  readonly task: PtiloDownloadTaskSummary | (() => PtiloDownloadTaskSummary);
  readonly isDark: () => boolean;
  readonly labels?: PtiloDownloadCenterLabels;
  readonly resolveLocalImage?: (
    rawPath: string,
  ) => PtiloResolvedLocalImage | null | Promise<PtiloResolvedLocalImage | null>;
  readonly onImageSize?: (size: PtiloThumbnailSize) => void;
  readonly onOpenDetail?: (task: PtiloDownloadTaskSummary) => void;
  readonly onOpenFile?: (outputPath: string) => void;
  readonly onTogglePause?: (taskId: string) => void;
  readonly onCancel?: (taskId: string) => void;
  readonly onRetry?: (taskId: string) => void;
  readonly onRedownload?: (task: PtiloDownloadTaskSummary) => void;
  readonly onDeleteRecord?: (taskId: string) => void;
  readonly onRequestDeleteWithFiles?: (task: PtiloDownloadTaskSummary) => void;
  readonly testID?: string;
}

/**
 * Download task row combining `PtiloDownloadThumbnailAdapter`, progress bar,
 * status/error hints, and exact Dart action callbacks (`togglePauseDownload`,
 * `cancelDownload`, `retryDownloadTask`, `redownloadTask`, `openDownloadedFile`,
 * `deleteDownloadTask`, `deleteDownloadTaskWithFiles`).
 */
export function PtiloDownloadTaskStatusCard(props: PtiloDownloadTaskStatusCardProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const labels = () => props.labels ?? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS;
  const currentTask = () => (typeof props.task === "function" ? props.task() : props.task);

  const displayTitle = () => {
    const t = currentTask();
    if (t.title.trim().length > 0) return t.title.trim();
    if (t.nativeId.trim().length > 0) return `#${t.nativeId.trim()}`;
    if (t.workId > 0) return `#${t.workId}`;
    return t.taskId.trim().length > 0 ? t.taskId : "未命名下载任务";
  };

  const progressPct = () => Math.round(clampDownloadProgress(currentTask().progress) * 100);

  const isFailedOrCancelled = () => {
    const s = currentTask().status;
    return s === "failed" || s === "cancelled";
  };

  const isPaused = () => getDownloadStatusGroup(currentTask().status) === "paused";
  const isCompleted = () => getDownloadStatusGroup(currentTask().status) === "completed";
  const canControl = () => isDownloadTaskActive(currentTask()) || isPaused();
  const hasOutputPath = () => currentTask().outputPath.trim().length > 0;

  const statusHint = () => {
    const t = currentTask();
    const l = labels();
    if (t.status === "failed") {
      const err = t.errorMessage?.trim() ?? "";
      return err.length > 0 ? err : "下载失败，可点击重试";
    }
    if (t.status === "cancelled") {
      return "任务已取消，可点击重试";
    }
    if (isCompleted()) {
      const sz = t.totalBytes > 0 ? t.totalBytes : t.downloadedBytes;
      return sz > 0 ? `${l.downloaded} · ${ptiloFormatBytes(sz)}` : l.downloaded;
    }
    const bytesInfo =
      t.totalBytes > 0
        ? `${ptiloFormatBytes(t.downloadedBytes)} / ${ptiloFormatBytes(t.totalBytes)}`
        : `${progressPct()}%`;
    const prefix =
      t.status === "queued"
        ? l.waiting
        : t.status === "paused"
          ? l.paused
          : l.downloading;
    return `${prefix} · ${bytesInfo}`;
  };

  const actionButton = (opts: {
    testID: string;
    icon: DownloadGlyphName;
    label: () => string;
    bg: () => string;
    fg: () => string;
    disabled?: () => boolean;
    onPress: () => void;
  }) => {
    const isDisabled = () => Boolean(opts.disabled?.());
    return (
      <View
        testID={opts.testID}
        role="button"
        accessibilityLabel={opts.label()}
        accessibilityState={{ disabled: isDisabled() }}
        onPress={() => {
          if (!isDisabled()) opts.onPress();
        }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          flexShrink: 1,
          maxWidth: "100%",
          columnGap: 4,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: opts.bg(),
          opacity: isDisabled() ? 0.45 : 1,
        }}
      >
        <DownloadGlyph name={opts.icon} size={13} color={opts.fg} />
        <Text style={{ fontSize: 11, fontWeight: "700", flexShrink: 1, color: opts.fg() }}>
          {opts.label()}
        </Text>
      </View>
    );
  };

  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "column",
        rowGap: 8,
        padding: 12,
        borderRadius: 16,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", columnGap: 12 }}>
        <View
          role={props.onOpenDetail ? "button" : undefined}
          accessibilityLabel={props.onOpenDetail ? `查看 ${displayTitle()} 详情` : undefined}
          onPress={() => props.onOpenDetail?.(currentTask())}
          style={{ flexShrink: 0 }}
        >
          <PtiloDownloadThumbnailAdapter
            testID={props.testID ? `${props.testID}-thumb` : undefined}
            task={currentTask}
            isDark={props.isDark}
            width={60}
            height={60}
            borderRadius={12}
            resolveLocalImage={props.resolveLocalImage}
            onImageSize={props.onImageSize}
          />
        </View>

        <View style={{ flex: 1, minWidth: 0, flexDirection: "column", rowGap: 4 }}>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 8,
              rowGap: 4,
            }}
          >
            <Text
              style={{
                flexShrink: 1,
                fontSize: 13,
                lineHeight: 18,
                fontWeight: "700",
                color: scheme().onSurface,
              }}
            >
              {displayTitle()}
            </Text>
            <PtiloDownloadStatusChip
              testID={props.testID ? `${props.testID}-status` : undefined}
              task={currentTask}
              isDark={props.isDark}
              labels={labels()}
            />
          </View>

          <Text
            testID={props.testID ? `${props.testID}-hint` : undefined}
            style={{
              fontSize: 11,
              lineHeight: 16,
              flexShrink: 1,
              color:
                currentTask().status === "failed"
                  ? scheme().error
                  : scheme().onSurfaceVariant,
            }}
          >
            {statusHint()}
          </Text>

          {!isFailedOrCancelled() && !isCompleted() ? (
            <View
              testID={props.testID ? `${props.testID}-progress` : undefined}
              accessibilityLabel={`下载进度 ${progressPct()}%`}
              style={{
                width: "100%",
                height: 4,
                borderRadius: 999,
                overflow: "hidden",
                backgroundColor: scheme().surfaceContainerHigh,
                marginTop: 2,
              }}
            >
              <View
                style={{
                  height: 4,
                  width: `${progressPct()}%`,
                  borderRadius: 999,
                  backgroundColor: isPaused() ? scheme().onSurfaceVariant : scheme().primary,
                }}
              />
            </View>
          ) : null}

          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6, marginTop: 4 }}>
            {canControl() && props.onTogglePause
              ? actionButton({
                  testID: `${props.testID ?? currentTask().taskId}-toggle-pause`,
                  icon: isPaused() ? "play" : "pause",
                  label: () => (isPaused() ? labels().start : labels().pause),
                  bg: () => scheme().secondaryContainer,
                  fg: () => scheme().onSecondaryContainer,
                  onPress: () => props.onTogglePause?.(currentTask().taskId),
                })
              : null}

            {canControl() && props.onCancel
              ? actionButton({
                  testID: `${props.testID ?? currentTask().taskId}-cancel`,
                  icon: "cancel",
                  label: () => labels().cancel,
                  bg: () => scheme().surfaceContainerHigh,
                  fg: () => scheme().onSurface,
                  onPress: () => props.onCancel?.(currentTask().taskId),
                })
              : null}

            {isFailedOrCancelled() && props.onRetry
              ? actionButton({
                  testID: `${props.testID ?? currentTask().taskId}-retry`,
                  icon: "retry",
                  label: () => labels().retryDownload,
                  bg: () => scheme().primaryContainer,
                  fg: () => scheme().onPrimaryContainer,
                  onPress: () => props.onRetry?.(currentTask().taskId),
                })
              : null}

            {isCompleted() && props.onOpenFile
              ? actionButton({
                  testID: `${props.testID ?? currentTask().taskId}-open`,
                  icon: "open",
                  label: () => labels().open,
                  bg: () => scheme().surfaceContainerHigh,
                  fg: () => scheme().onSurface,
                  disabled: () => !hasOutputPath(),
                  onPress: () => props.onOpenFile?.(currentTask().outputPath),
                })
              : null}

            {isCompleted() && props.onRedownload
              ? actionButton({
                  testID: `${props.testID ?? currentTask().taskId}-redownload`,
                  icon: "downloading",
                  label: () => labels().redownload,
                  bg: () => scheme().secondaryContainer,
                  fg: () => scheme().onSecondaryContainer,
                  onPress: () => props.onRedownload?.(currentTask()),
                })
              : null}

            {props.onDeleteRecord
              ? actionButton({
                  testID: `${props.testID ?? currentTask().taskId}-delete-record`,
                  icon: "trash",
                  label: () => labels().deleteRecord,
                  bg: () => scheme().surfaceContainerHigh,
                  fg: () => scheme().onSurfaceVariant,
                  onPress: () => props.onDeleteRecord?.(currentTask().taskId),
                })
              : null}

            {props.onRequestDeleteWithFiles
              ? actionButton({
                  testID: `${props.testID ?? currentTask().taskId}-delete-files`,
                  icon: "trash",
                  label: () => labels().deleteWithFiles,
                  bg: () => scheme().errorContainer,
                  fg: () => scheme().onErrorContainer,
                  onPress: () => props.onRequestDeleteWithFiles?.(currentTask()),
                })
              : null}
          </View>
        </View>
      </View>
    </View>
  );
}

export interface PtiloDownloadConfirmDialogProps {
  readonly open: () => boolean;
  readonly isDark: () => boolean;
  readonly title: string;
  readonly body: string;
  readonly cancelLabel?: string;
  readonly confirmLabel: string;
  readonly danger?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  readonly testID?: string;
}

/**
 * Confirmation surface matching `confirmPtiloClearCompletedDownloads`,
 * `confirmPtiloClearDownloadHistory`, and `confirmDeleteWithFiles`.
 */
export function PtiloDownloadConfirmDialog(props: PtiloDownloadConfirmDialogProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  return props.open() ? (
    <View
      testID={props.testID}
      style={{
        padding: 16,
        borderRadius: 18,
        backgroundColor: scheme().surfaceContainer,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        rowGap: 10,
        maxWidth: 420,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "800", flexShrink: 1, color: scheme().onSurface }}>
        {props.title}
      </Text>
      <Text style={{ fontSize: 12, lineHeight: 18, flexShrink: 1, color: scheme().onSurfaceVariant }}>
        {props.body}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", columnGap: 8, rowGap: 8 }}>
        <View
          testID={props.testID ? `${props.testID}-cancel` : "download-confirm-cancel"}
          role="button"
          accessibilityLabel={props.cancelLabel ?? "取消"}
          accessibilityState={{ disabled: false }}
          onPress={props.onCancel}
          style={{
            flexShrink: 1,
            maxWidth: "100%",
            paddingHorizontal: 14,
            paddingVertical: 7,
            borderRadius: 999,
            backgroundColor: scheme().surfaceContainerHigh,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", flexShrink: 1, color: scheme().onSurface }}>
            {props.cancelLabel ?? "取消"}
          </Text>
        </View>
        <View
          testID={props.testID ? `${props.testID}-confirm` : "download-confirm-ok"}
          role="button"
          accessibilityLabel={props.confirmLabel}
          accessibilityState={{ disabled: false }}
          onPress={props.onConfirm}
          style={{
            flexShrink: 1,
            maxWidth: "100%",
            paddingHorizontal: 14,
            paddingVertical: 7,
            borderRadius: 999,
            backgroundColor: props.danger ? scheme().errorContainer : scheme().primaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              flexShrink: 1,
              color: props.danger ? scheme().onErrorContainer : scheme().onPrimaryContainer,
            }}
          >
            {props.confirmLabel}
          </Text>
        </View>
      </View>
    </View>
  ) : null;
}
