import { tr } from "../../i18n/nsh_i18n";
import { useDownloadScheme } from "./downloadTheme";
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
  getDownloadStatusGroup,
  isDownloadTaskActive,
  ptiloFormatBytes,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";
import { PtiloDownloadStatusChip } from "./PtiloDownloadProgressParts";
import {
  PtiloDownloadThumbnailAdapter,
  type PtiloResolvedLocalImage,
  type PtiloThumbnailSize,
} from "./PtiloDownloadThumbnailAdapter";

export {
  PtiloDownloadCompactStatsBar,
  PtiloDownloadStatusChip,
  type PtiloDownloadCompactStatsBarProps,
  type PtiloDownloadStatusChipProps,
} from "./PtiloDownloadProgressParts";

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
  readonly onMenu?: () => void;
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
  const scheme = useDownloadScheme();
  const labels = () => props.labels ?? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS;
  const currentTask = () => (typeof props.task === "function" ? props.task() : props.task);

  const displayTitle = () => {
    const t = currentTask();
    if (t.title.trim().length > 0) return t.title.trim();
    if (t.nativeId.trim().length > 0) return `#${t.nativeId.trim()}`;
    if (t.workId > 0) return `#${t.workId}`;
    return t.taskId.trim().length > 0 ? t.taskId : tr("downloads.untitled");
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
      return err.length > 0 ? err : tr("downloads.failed");
    }
    if (t.status === "cancelled") {
      return tr("downloads.cancelled");
    }
    if (isCompleted()) {
      const sz = t.totalBytes > 0 ? t.totalBytes : t.downloadedBytes;
      return sz > 0 ? `${l.downloaded} · ${ptiloFormatBytes(sz)}` : l.downloaded;
    }
    const bytesInfo =
      t.totalBytes > 0
        ? `${ptiloFormatBytes(t.downloadedBytes)} / ${ptiloFormatBytes(t.totalBytes)}`
        : t.downloadedBytes > 0 && !t.progress ? ptiloFormatBytes(t.downloadedBytes) : `${progressPct()}%`;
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
      onLongPress={props.onMenu}
      onContextMenu={props.onMenu}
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
          accessibilityLabel={props.onOpenDetail ? tr("downloads.details")+" "+displayTitle() : tr("ingest.dl_thumb_task")+" "+displayTitle()}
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
              onPress={props.onMenu}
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
              accessibilityLabel={tr("downloads.progress",{percent:progressPct()})}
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
                  bg: () => scheme().error,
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
  const scheme = useDownloadScheme();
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
          accessibilityLabel={props.cancelLabel ?? tr("downloads.cancel")}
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
            {props.cancelLabel ?? tr("downloads.cancel")}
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
            backgroundColor: props.danger ? scheme().error : scheme().primaryContainer,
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
