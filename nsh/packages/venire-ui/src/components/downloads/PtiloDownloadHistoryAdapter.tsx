/**
 * Atomic 1:1 adapters for `PtiloDownloadHistoryControls` and `PtiloDownloadHistoryTile`
 * (`vendor/ptilo/flutter/lib/features/downloads/ptilo_download_history_widgets.dart`).
 *
 * Visually verified against `nsh/migration/screenshots/flutter_latest/ptilo/desktop/downloads-4.png`.
 */

import { tr } from "../../i18n/nsh_i18n";
import { Text, View } from "nsh";
import { Input } from "nsh/base";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  formatDownloadHistoryTimestamp,
  ptiloFormatBytes,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";
import {
  PtiloDownloadThumbnailAdapter,
  type PtiloResolvedLocalImage,
} from "./PtiloDownloadThumbnailAdapter";

export interface PtiloDownloadHistoryControlsProps {
  readonly isDark: () => boolean;
  readonly query: () => string;
  readonly onSearchChanged: (value: string) => void;
  readonly fileFilter: () => PtiloDownloadHistoryFileFilter;
  readonly onFileFilterChanged: (next: PtiloDownloadHistoryFileFilter) => void;
  readonly totalCount: () => number;
  readonly existingCount: () => number;
  readonly missingCount: () => number;
  readonly onClearHistory: () => void;
  readonly compact?: () => boolean;
  readonly testID?: string;
}

export function PtiloDownloadHistoryControlsAdapter(props: PtiloDownloadHistoryControlsProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isCompact = () => Boolean(props.compact?.());

  const filterBtn = (
    value: PtiloDownloadHistoryFileFilter,
    label: () => string,
    testID: string,
  ) => {
    const selected = () => props.fileFilter() === value;
    return (
      <View
        testID={testID}
        role="button"
        accessibilityLabel={label()}
        accessibilityState={{ selected: selected() }}
        onPress={() => props.onFileFilterChanged(value)}
        style={{
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: selected()
            ? c().secondaryContainer
            : c().surfaceContainerHigh,
          flexShrink: 1,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: "700",
            color: selected()
              ? c().onSecondaryContainer
              : c().onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          {label()}
        </Text>
      </View>
    );
  };

  const searchBar = (
    <View
      style={{
        flex: isCompact() ? undefined : 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        backgroundColor: c().surfaceContainerLow,
      }}
    >
      <DownloadGlyph name="search" size={16} color={() => c().onSurfaceVariant} />
      <Input
        testID="downloads_history_search_field"
        accessibilityLabel={tr("downloads.history")}
        value={props.query()}
        placeholder={tr("ingest.dl_search_placeholder")}
        onChange={(e) => props.onSearchChanged(e.value)}
        style={{
          flex: 1,
          minWidth: 0,
          fontSize: 12,
          color: c().onSurface,
        }}
      />
      {props.query().length > 0 ? (
        <View
          testID="downloads_history_search_clear"
          role="button"
          accessibilityLabel={tr("downloads.clearSearch")}
          onPress={() => props.onSearchChanged("")}
          style={{ padding: 2, flexShrink: 0 }}
        >
          <DownloadGlyph name="close" size={14} color={() => c().onSurfaceVariant} />
        </View>
      ) : null}
    </View>
  );

  const filterRow = (
    <View
      testID="downloads_history_file_filter_group"
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 4, rowGap: 4 }}
    >
      {filterBtn("all", () => tr("ingest.dl_filter_all", {count: props.totalCount()}), "history-filter-all")}
      {filterBtn("exists", () => tr("ingest.dl_filter_exists", {count: props.existingCount()}), "history-filter-exists")}
      {filterBtn("missing", () => tr("ingest.dl_filter_missing", {count: props.missingCount()}), "history-filter-missing")}
    </View>
  );

  const clearBtn = (
    <View
      testID="downloads_history_clear_btn"
      role="button"
      accessibilityLabel={tr("ingest.dl_clear_history")}
      accessibilityState={{ disabled: props.totalCount() <= 0 }}
      onPress={() => {
        if (props.totalCount() > 0) props.onClearHistory();
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 5,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: props.totalCount() > 0 ? c().error : c().outlineVariant,
        opacity: props.totalCount() > 0 ? 1 : 0.45,
        flexShrink: 0,
      }}
    >
      <DownloadGlyph
        name="trash"
        size={14}
        color={() => (props.totalCount() > 0 ? c().error : c().onSurfaceVariant)}
      />
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: props.totalCount() > 0 ? c().error : c().onSurfaceVariant,
        }}
      >
        {tr("ingest.dl_clear_history")}
      </Text>
    </View>
  );

  return (
    <View
      testID={props.testID}
      style={{
        width: "100%",
        minWidth: 0,
        flexDirection: isCompact() ? "column" : "row",
        alignItems: isCompact() ? "stretch" : "center",
        columnGap: 10,
        rowGap: 8,
      }}
    >
      {searchBar}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, rowGap: 6 }}>
        {filterRow}
        {clearBtn}
      </View>
    </View>
  );
}

export interface PtiloDownloadHistoryTileProps {
  readonly item: PtiloDownloadHistoryItem | (() => PtiloDownloadHistoryItem);
  readonly isDark: () => boolean;
  readonly wide?: () => boolean;
  readonly nowMs?: number;
  readonly labels?: PtiloDownloadCenterLabels;
  readonly resolveLocalImage?: (
    rawPath: string,
  ) => PtiloResolvedLocalImage | null | Promise<PtiloResolvedLocalImage | null>;
  readonly onOpenDetail?: (item: PtiloDownloadHistoryItem) => void;
  readonly onOpenFile?: (destFilePath: string) => void;
  readonly onRedownload?: (item: PtiloDownloadHistoryItem) => void;
  readonly onDeleteEntry?: (taskId: string) => void;
  readonly testID?: string;
}

function historyToTaskSummary(item: PtiloDownloadHistoryItem): PtiloDownloadTaskSummary {
  return {
    taskId: item.taskId,
    title: item.title,
    workId: 0,
    status: item.status,
    outputPath: item.destFilePath,
    progress: item.status === "completed" ? 1 : 0,
    totalBytes: item.totalBytes,
    downloadedBytes: item.downloadedBytes,
    sourceId: item.sourceId,
    sourceDisplayName: item.sourceDisplayName,
    nativeId: item.nativeId,
    mediaUrl: item.mediaUrl,
    updatedAt: item.lastDownloadedAt,
  };
}

export function PtiloDownloadHistoryTileAdapter(props: PtiloDownloadHistoryTileProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const labels = () => props.labels ?? DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS;
  const item = () => (typeof props.item === "function" ? props.item() : props.item);
  const isWide = () => (props.wide ? props.wide() : true);

  const displayTitle = () => {
    const it = item();
    return it.title.trim().length > 0 ? it.title.trim() : it.canonicalKey;
  };

  const sourceLabel = () => {
    const it = item();
    return it.sourceDisplayName.length > 0 ? it.sourceDisplayName : it.sourceId;
  };

  const sizeBytes = () => {
    const it = item();
    return it.totalBytes > 0 ? it.totalBytes : it.downloadedBytes;
  };

  const timeLabel = () => formatDownloadHistoryTimestamp(item().lastDownloadedAt, props.nowMs);

  const statusMeta = () => {
    const it = item();
    const s = c();
    if (it.status === "failed") {
      return { label: tr("downloads.failed"), bg: s.error, fg: s.onError };
    }
    if (it.status === "cancelled") {
      return { label: tr("downloads.cancelled"), bg: s.surfaceContainerHighest, fg: s.onSurfaceVariant };
    }
    return it.fileExists
      ? { label: tr("ingest.dl_status_exists"), bg: s.secondaryContainer, fg: s.onSecondaryContainer }
      : { label: tr("ingest.dl_status_missing"), bg: s.tertiaryContainer, fg: s.onTertiaryContainer };
  };

  const badge = (text: string, bg?: string, fg?: string) => (
    <View
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: bg ?? c().surfaceContainerHigh,
        flexShrink: 1,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          lineHeight: 15,
          fontWeight: "600",
          color: fg ?? c().onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {text}
      </Text>
    </View>
  );

  const canOpen = () => item().fileExists && item().destFilePath.trim().length > 0;

  const renderActions = () => (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6, flexShrink: 0 }}>
      {canOpen() && props.onOpenFile ? (
        <View
          testID={`history-open-${item().taskId}`}
          role="button"
          accessibilityLabel={tr("downloads.open")+" "+displayTitle()}
          onPress={() => props.onOpenFile?.(item().destFilePath)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 4,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: c().outlineVariant,
          }}
        >
          <DownloadGlyph name="open" size={14} color={() => c().onSurface} />
          <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface }}>
            {labels().open}
          </Text>
        </View>
      ) : null}

      <View
        testID={`downloads_history_redownload_${item().taskId}`}
        role="button"
        accessibilityLabel={tr("ingest.dl_redownload")+" "+displayTitle()}
        accessibilityState={{ disabled: !item().canRedownload }}
        onPress={() => {
          if (item().canRedownload) props.onRedownload?.(item());
        }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 4,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: c().secondaryContainer,
          opacity: item().canRedownload ? 1 : 0.45,
        }}
      >
        <DownloadGlyph name="downloading" size={14} color={() => c().onSecondaryContainer} />
        <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSecondaryContainer }}>
          {labels().redownload}
        </Text>
      </View>

      {props.onDeleteEntry ? (
        <View
          testID={`history-delete-${item().taskId}`}
          role="button"
          accessibilityLabel={tr("downloads.remove")+" "+displayTitle()}
          onPress={() => props.onDeleteEntry?.(item().taskId)}
          style={{
            width: 30,
            height: 30,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c().surfaceContainerHigh,
          }}
        >
          <DownloadGlyph name="more" size={16} color={() => c().onSurfaceVariant} />
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      testID={props.testID ?? `downloads_history_item_${item().taskId}`}
      role={props.onOpenDetail ? "button" : undefined}
      accessibilityLabel={props.onOpenDetail ? tr("downloads.details")+" "+displayTitle() : undefined}
      onPress={() => props.onOpenDetail?.(item())}
      style={{
        width: "100%",
        minWidth: 0,
        padding: 12,
        borderRadius: 16,
        backgroundColor: c().surfaceContainerLow,
        rowGap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", columnGap: 12, minWidth: 0 }}>
        <PtiloDownloadThumbnailAdapter
          task={() => historyToTaskSummary(item())}
          isDark={props.isDark}
          width={60}
          height={60}
          borderRadius={12}
          resolveLocalImage={props.resolveLocalImage}
        />

        <View style={{ flex: 1, minWidth: 0, flexShrink: 1, flexDirection: "column", rowGap: 5 }}>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "700",
              color: c().onSurface,
              flexShrink: 1,
            }}
          >
            {displayTitle()}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 4 }}>
            {badge(sourceLabel())}
            {item().nativeId.length > 0 ? badge(`#${item().nativeId}`) : null}
            {sizeBytes() > 0 ? badge(ptiloFormatBytes(sizeBytes())) : null}
            {timeLabel().length > 0 ? badge(timeLabel()) : null}
            {item().downloadCount > 1
              ? badge(
                  tr("ingest.dl_count_times", {count:item().downloadCount}),
                  c().primaryContainer,
                  c().onPrimaryContainer,
                )
              : null}
            {badge(statusMeta().label, statusMeta().bg, statusMeta().fg)}
            {item().clearedFromQueueAt != null ? badge(tr("downloads.cleared")) : null}
          </View>
        </View>

        {isWide() ? renderActions() : null}
      </View>

      {!isWide() ? (
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>{renderActions()}</View>
      ) : null}
    </View>
  );
}
