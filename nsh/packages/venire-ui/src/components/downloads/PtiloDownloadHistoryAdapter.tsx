/**
 * Atomic 1:1 adapters for `PtiloDownloadHistoryControls` and `PtiloDownloadHistoryTile`
 * (`vendor/ptilo/flutter/lib/features/downloads/ptilo_download_history_widgets.dart`).
 *
 * Visually verified against `nsh/migration/screenshots/flutter_latest/ptilo/desktop/downloads-4.png`.
 */

import { Text, View } from "nsh";
import { Input } from "nsh/base";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  formatDownloadHistoryTimestamp,
  getDownloadScheme,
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
  const scheme = () => getDownloadScheme(props.isDark());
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
        onPress={() => props.onFileFilterChanged(value)}
        style={{
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: selected()
            ? scheme().secondaryContainer
            : scheme().surfaceContainerHigh,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: "700",
            color: selected()
              ? scheme().onSecondaryContainer
              : scheme().onSurfaceVariant,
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
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        backgroundColor: scheme().surfaceContainerLow,
      }}
    >
      <DownloadGlyph name="search" size={16} color={() => scheme().onSurfaceVariant} />
      <Input
        testID="downloads_history_search_field"
        value={props.query()}
        placeholder="搜索标题、ID、来源或路径"
        onChange={(e) => props.onSearchChanged(e.value)}
        style={{
          flex: 1,
          fontSize: 12,
          color: scheme().onSurface,
        }}
      />
      {props.query().length > 0 ? (
        <View
          testID="downloads_history_search_clear"
          role="button"
          onPress={() => props.onSearchChanged("")}
          style={{ padding: 2 }}
        >
          <DownloadGlyph name="close" size={14} color={() => scheme().onSurfaceVariant} />
        </View>
      ) : null}
    </View>
  );

  const filterRow = (
    <View
      testID="downloads_history_file_filter_group"
      style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}
    >
      {filterBtn("all", () => `全部 (${props.totalCount()})`, "history-filter-all")}
      {filterBtn("exists", () => `本地可用 (${props.existingCount()})`, "history-filter-exists")}
      {filterBtn("missing", () => `文件缺失 (${props.missingCount()})`, "history-filter-missing")}
    </View>
  );

  const clearBtn = (
    <View
      testID="downloads_history_clear_btn"
      role="button"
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
        borderColor: props.totalCount() > 0 ? scheme().error : scheme().outlineVariant,
        opacity: props.totalCount() > 0 ? 1 : 0.45,
      }}
    >
      <DownloadGlyph
        name="trash"
        size={14}
        color={() => (props.totalCount() > 0 ? scheme().error : scheme().onSurfaceVariant)}
      />
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: props.totalCount() > 0 ? scheme().error : scheme().onSurfaceVariant,
        }}
      >
        清空记录
      </Text>
    </View>
  );

  return (
    <View
      testID={props.testID}
      style={{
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
  const scheme = () => getDownloadScheme(props.isDark());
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
    const s = scheme();
    if (it.status === "failed") {
      return { label: "下载失败", bg: s.errorContainer, fg: s.onErrorContainer };
    }
    if (it.status === "cancelled") {
      return { label: "已取消", bg: s.surfaceContainerHighest, fg: s.onSurfaceVariant };
    }
    return it.fileExists
      ? { label: "本地文件可用", bg: s.secondaryContainer, fg: s.onSecondaryContainer }
      : { label: "文件缺失", bg: s.tertiaryContainer, fg: s.onTertiaryContainer };
  };

  const badge = (text: string, bg?: string, fg?: string) => (
    <View
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: bg ?? scheme().surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          lineHeight: 15,
          fontWeight: "600",
          color: fg ?? scheme().onSurfaceVariant,
        }}
      >
        {text}
      </Text>
    </View>
  );

  const canOpen = () => item().fileExists && item().destFilePath.trim().length > 0;

  const renderActions = () => (
    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
      {canOpen() && props.onOpenFile ? (
        <View
          testID={`history-open-${item().taskId}`}
          role="button"
          onPress={() => props.onOpenFile?.(item().destFilePath)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 4,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: scheme().outlineVariant,
          }}
        >
          <DownloadGlyph name="open" size={14} color={() => scheme().onSurface} />
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
            {labels().open}
          </Text>
        </View>
      ) : null}

      <View
        testID={`downloads_history_redownload_${item().taskId}`}
        role="button"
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
          backgroundColor: scheme().secondaryContainer,
          opacity: item().canRedownload ? 1 : 0.45,
        }}
      >
        <DownloadGlyph name="downloading" size={14} color={() => scheme().onSecondaryContainer} />
        <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
          {labels().redownload}
        </Text>
      </View>

      {props.onDeleteEntry ? (
        <View
          testID={`history-delete-${item().taskId}`}
          role="button"
          onPress={() => props.onDeleteEntry?.(item().taskId)}
          style={{
            width: 30,
            height: 30,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: scheme().surfaceContainerHigh,
          }}
        >
          <DownloadGlyph name="more" size={16} color={() => scheme().onSurfaceVariant} />
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      testID={props.testID ?? `downloads_history_item_${item().taskId}`}
      role={props.onOpenDetail ? "button" : undefined}
      onPress={() => props.onOpenDetail?.(item())}
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: scheme().surfaceContainerLow,
        rowGap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", columnGap: 12 }}>
        <PtiloDownloadThumbnailAdapter
          task={() => historyToTaskSummary(item())}
          isDark={props.isDark}
          width={60}
          height={60}
          borderRadius={12}
          resolveLocalImage={props.resolveLocalImage}
        />

        <View style={{ flex: 1, flexDirection: "column", rowGap: 5 }}>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "700",
              color: scheme().onSurface,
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
                  `已下 ${item().downloadCount} 次`,
                  scheme().primaryContainer,
                  scheme().onPrimaryContainer,
                )
              : null}
            {badge(statusMeta().label, statusMeta().bg, statusMeta().fg)}
            {item().clearedFromQueueAt != null ? badge("已从队列清理") : null}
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
