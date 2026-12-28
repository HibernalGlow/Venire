// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_history_widgets.dart

import { Each, Input, Pressable, Show, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";
import {
  formatDownloadHistoryTimestamp,
  ptiloFormatBytes,
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
} from "./ptilo_download_models";

export interface ConfirmDialogProps {
  readonly count?: number;
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}

export function ConfirmClearCompletedDownloadsDialog(props: ConfirmDialogProps) {
  const theme = useVenireExpressiveTheme();
  const count = () => props.count ?? 0;

  return (
    <Card
      variant="filled"
      radius={24}
      containerColor={theme().scheme.surfaceContainerHigh}
    >
      <View style={{ padding: 18, flexDirection: "column", gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <DownloadGlyph
            name="done"
            size={18}
            color={() => theme().scheme.primary}
          />
          <Text
            style={() => ({
              fontSize: 16,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            清理已完成任务
          </Text>
        </View>
        <Text
          style={() => ({
            fontSize: 13,
            lineHeight: 19,
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          {`将从队列移除 ${count()} 条已完成记录。本地文件会被保留，且记录仍可在下载历史中查询。`}
        </Text>
        <View
          style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}
        >
          <Pressable
            onPress={() => props.onCancel?.()}
            style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 }}
          >
            <Text
              style={() => ({
                fontSize: 13,
                fontWeight: "700",
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              取消
            </Text>
          </Pressable>
          <Pressable
            onPress={() => props.onConfirm?.()}
            style={() => ({
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: theme().scheme.primary,
            })}
          >
            <Text
              style={() => ({
                fontSize: 13,
                fontWeight: "700",
                color: theme().scheme.onPrimary,
              })}
            >
              确认清理
            </Text>
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

export function ConfirmClearDownloadHistoryDialog(props: ConfirmDialogProps) {
  const theme = useVenireExpressiveTheme();
  const count = () => props.count ?? 0;

  return (
    <Card
      variant="filled"
      radius={24}
      containerColor={theme().scheme.surfaceContainerHigh}
    >
      <View style={{ padding: 18, flexDirection: "column", gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <DownloadGlyph
            name="trash"
            size={18}
            color={() => theme().scheme.error}
          />
          <Text
            style={() => ({
              fontSize: 16,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            清空下载历史
          </Text>
        </View>
        <Text
          style={() => ({
            fontSize: 13,
            lineHeight: 19,
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          {`将清空 ${count()} 条历史记录。此操作不会删除本地文件，但无法再从历史中检索或重新下载。`}
        </Text>
        <View
          style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}
        >
          <Pressable
            onPress={() => props.onCancel?.()}
            style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 }}
          >
            <Text
              style={() => ({
                fontSize: 13,
                fontWeight: "700",
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              取消
            </Text>
          </Pressable>
          <Pressable
            onPress={() => props.onConfirm?.()}
            style={() => ({
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: theme().scheme.error,
            })}
          >
            <Text
              style={() => ({
                fontSize: 13,
                fontWeight: "700",
                color: theme().scheme.onError,
              })}
            >
              确认清空
            </Text>
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

export interface PtiloDownloadHistoryControlsProps {
  readonly query?: string;
  readonly fileFilter?: PtiloDownloadHistoryFileFilter;
  readonly totalCount?: number;
  readonly existingCount?: number;
  readonly missingCount?: number;
  readonly onSearchChanged?: (query: string) => void;
  readonly onFileFilterChanged?: (next: PtiloDownloadHistoryFileFilter) => void;
  readonly onClearHistory?: () => void;
}

export function PtiloDownloadHistoryControls(
  props: PtiloDownloadHistoryControlsProps,
) {
  const theme = useVenireExpressiveTheme();
  const query = () => props.query ?? "";
  const filter = () => props.fileFilter ?? "all";
  const total = () => props.totalCount ?? 0;

  const filterOptions = (): {
    value: PtiloDownloadHistoryFileFilter;
    label: string;
  }[] => [
    { value: "all", label: `全部 (${total()})` },
    { value: "exists", label: `本地存在 (${props.existingCount ?? 0})` },
    { value: "missing", label: `文件缺失 (${props.missingCount ?? 0})` },
  ];

  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <View
        style={() => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 14,
          backgroundColor: theme().scheme.surfaceContainerHigh,
        })}
      >
        <DownloadGlyph
          name="search"
          size={16}
          color={() => theme().scheme.onSurfaceVariant}
        />
        <View style={{ flex: 1 }}>
          <Input
            value={query}
            placeholder="搜索标题、作品 ID 或本地路径"
            onChange={(next) => props.onSearchChanged?.(next)}
          />
        </View>
        <Show when={() => query().length > 0}>
          <Pressable onPress={() => props.onSearchChanged?.("")}>
            <DownloadGlyph
              name="close"
              size={15}
              color={() => theme().scheme.onSurfaceVariant}
            />
          </Pressable>
        </Show>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={filterOptions} key={(opt) => opt.value}>
            {(opt) => (
              <Pressable
                onPress={() => props.onFileFilterChanged?.(opt.value)}
                style={() => ({
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor:
                    filter() === opt.value
                      ? theme().scheme.primaryContainer
                      : theme().scheme.surfaceContainerHigh,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 12,
                    fontWeight: filter() === opt.value ? "800" : "600",
                    color:
                      filter() === opt.value
                        ? theme().scheme.onPrimaryContainer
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
          disabled={() => total() === 0}
          onPress={() => {
            if (total() > 0) props.onClearHistory?.();
          }}
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            borderWidth: 1,
            borderColor:
              total() > 0
                ? theme().scheme.error
                : theme().scheme.outlineVariant,
            opacity: total() > 0 ? 1 : 0.5,
          })}
        >
          <DownloadGlyph
            name="trash"
            size={14}
            color={() =>
              total() > 0
                ? theme().scheme.error
                : theme().scheme.onSurfaceVariant
            }
          />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color:
                total() > 0
                  ? theme().scheme.error
                  : theme().scheme.onSurfaceVariant,
            })}
          >
            清空历史
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export interface PtiloDownloadHistoryMenuProps {
  readonly item?: PtiloDownloadHistoryItem;
  readonly onOpenDetail?: () => void;
  readonly onRedownload?: () => void;
  readonly onOpenFile?: () => void;
  readonly onOpenFolder?: () => void;
  readonly onCopyPath?: () => void;
  readonly onDeleteEntry?: () => void;
}

function HistoryMenuRow(props: {
  readonly icon: DownloadGlyphName;
  readonly label: string;
  readonly disabled?: boolean;
  readonly danger?: boolean;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Pressable
      disabled={props.disabled}
      onPress={() => {
        if (!props.disabled) props.onPress?.();
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
        opacity: props.disabled ? 0.45 : 1,
      }}
    >
      <DownloadGlyph
        name={props.icon}
        size={16}
        color={() =>
          props.danger ? theme().scheme.error : theme().scheme.onSurfaceVariant
        }
      />
      <Text
        style={() => ({
          fontSize: 13,
          fontWeight: "600",
          color: props.danger ? theme().scheme.error : theme().scheme.onSurface,
        })}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

export function PtiloDownloadHistoryMenu(props: PtiloDownloadHistoryMenuProps) {
  const theme = useVenireExpressiveTheme();
  const hasPath = Boolean(props.item?.destFilePath?.trim());
  const canOpen = hasPath && Boolean(props.item?.fileExists);

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 10, flexDirection: "column", gap: 4 }}>
        <Show when={() => Boolean(props.onOpenDetail)}>
          <HistoryMenuRow
            icon="image"
            label="查看作品详情"
            onPress={props.onOpenDetail}
          />
        </Show>
        <HistoryMenuRow
          icon="downloading"
          label="重新下载"
          disabled={!props.item?.canRedownload}
          onPress={props.onRedownload}
        />
        <HistoryMenuRow
          icon="open"
          label="打开"
          disabled={!canOpen}
          onPress={props.onOpenFile}
        />
        <HistoryMenuRow
          icon="storage"
          label="打开所在目录"
          disabled={!hasPath}
          onPress={props.onOpenFolder}
        />
        <HistoryMenuRow
          icon="layers"
          label="复制路径"
          disabled={!hasPath}
          onPress={props.onCopyPath}
        />
        <HistoryMenuRow
          icon="trash"
          label="删除历史记录"
          danger
          onPress={props.onDeleteEntry}
        />
      </View>
    </Card>
  );
}

export function HistoryBadge(props: {
  readonly text: string;
  readonly backgroundColor?: string;
  readonly color?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Badge
      inline
      label={props.text}
      containerColor={
        props.backgroundColor ?? theme().scheme.surfaceContainerHigh
      }
      contentColor={props.color ?? theme().scheme.onSurfaceVariant}
    />
  );
}

export interface PtiloDownloadHistoryTileProps {
  readonly item?: PtiloDownloadHistoryItem;
  readonly onOpenDetail?: () => void;
  readonly onOpenFile?: () => void;
  readonly onRedownload?: () => void;
  readonly onOpenMenu?: () => void;
}

export function PtiloDownloadHistoryTile(props: PtiloDownloadHistoryTileProps) {
  const theme = useVenireExpressiveTheme();
  const item = () => props.item;
  const displayTitle = () => {
    const it = item();
    if (!it) return "未命名下载记录";
    return it.title.trim().length > 0 ? it.title.trim() : it.canonicalKey;
  };
  const sourceLabel = () => {
    const it = item();
    if (!it) return "";
    return it.sourceDisplayName || it.sourceId;
  };
  const sizeBytes = () => {
    const it = item();
    if (!it) return 0;
    return it.totalBytes > 0 ? it.totalBytes : it.downloadedBytes;
  };
  const timeLabel = () => {
    const it = item();
    return it ? formatDownloadHistoryTimestamp(it.lastDownloadedAt) : "";
  };
  const statusBadge = () => {
    const it = item();
    const scheme = theme().scheme;
    if (!it) {
      return {
        label: "未知",
        bg: scheme.surfaceContainerHighest,
        fg: scheme.onSurfaceVariant,
      };
    }
    if (it.status === "failed") {
      return {
        label: "失败",
        bg: scheme.errorContainer,
        fg: scheme.onErrorContainer,
      };
    }
    if (it.status === "cancelled") {
      return {
        label: "已取消",
        bg: scheme.surfaceContainerHighest,
        fg: scheme.onSurfaceVariant,
      };
    }
    return it.fileExists
      ? {
          label: "本地存在",
          bg: scheme.secondaryContainer,
          fg: scheme.onSecondaryContainer,
        }
      : {
          label: "文件缺失",
          bg: scheme.tertiaryContainer,
          fg: scheme.onTertiaryContainer,
        };
  };

  return (
    <Card
      variant="filled"
      radius={16}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <Pressable
        onPress={() => props.onOpenDetail?.()}
        style={{
          padding: 12,
          flexDirection: "column",
          gap: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 10,
          }}
        >
          <View
            style={() => ({
              width: 56,
              height: 56,
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.surfaceContainerHighest,
            })}
          >
            <DownloadGlyph
              name="image"
              size={22}
              color={() => theme().scheme.onSurfaceVariant}
            />
          </View>
          <View style={{ flex: 1, flexDirection: "column", gap: 5 }}>
            <Text
              style={() => ({
                fontSize: 14,
                fontWeight: "700",
                color: theme().scheme.onSurface,
              })}
            >
              {displayTitle}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
              <Show when={() => sourceLabel().length > 0}>
                <HistoryBadge text={sourceLabel()} />
              </Show>
              <Show when={() => Boolean(item()?.nativeId)}>
                <HistoryBadge text={`#${item()?.nativeId ?? ""}`} />
              </Show>
              <Show when={() => sizeBytes() > 0}>
                <HistoryBadge text={ptiloFormatBytes(sizeBytes())} />
              </Show>
              <Show when={() => timeLabel().length > 0}>
                <HistoryBadge text={timeLabel()} />
              </Show>
              <Show when={() => (item()?.downloadCount ?? 0) > 1}>
                <HistoryBadge
                  text={`${item()?.downloadCount ?? 0} 次`}
                  backgroundColor={theme().scheme.primaryContainer}
                  color={theme().scheme.onPrimaryContainer}
                />
              </Show>
              <HistoryBadge
                text={statusBadge().label}
                backgroundColor={statusBadge().bg}
                color={statusBadge().fg}
              />
            </View>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            gap: 6,
          }}
        >
          <Show
            when={() =>
              Boolean(item()?.fileExists && item()?.destFilePath?.trim())
            }
          >
            <Pressable
              onPress={() => props.onOpenFile?.()}
              style={() => ({
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: theme().scheme.outlineVariant,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  fontWeight: "700",
                  color: theme().scheme.onSurface,
                })}
              >
                打开
              </Text>
            </Pressable>
          </Show>
          <Pressable
            onPress={() => props.onRedownload?.()}
            style={() => ({
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: theme().scheme.secondaryContainer,
            })}
          >
            <Text
              style={() => ({
                fontSize: 12,
                fontWeight: "700",
                color: theme().scheme.onSecondaryContainer,
              })}
            >
              重新下载
            </Text>
          </Pressable>
          <Pressable
            onPress={() => props.onOpenMenu?.()}
            style={() => ({
              width: 30,
              height: 30,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <DownloadGlyph
              name="more"
              size={16}
              color={() => theme().scheme.onSurfaceVariant}
            />
          </Pressable>
        </View>
      </Pressable>
    </Card>
  );
}

export interface PtiloDownloadHistorySliverProps {
  readonly items?: readonly PtiloDownloadHistoryItem[];
  readonly onOpenDetail?: (item: PtiloDownloadHistoryItem) => void;
  readonly onOpenFile?: (item: PtiloDownloadHistoryItem) => void;
  readonly onRedownload?: (item: PtiloDownloadHistoryItem) => void;
  readonly onOpenMenu?: (item: PtiloDownloadHistoryItem) => void;
}

export function PtiloDownloadHistorySliver(
  props: PtiloDownloadHistorySliverProps,
) {
  const theme = useVenireExpressiveTheme();
  const items = () => props.items ?? [];

  return (
    <Show
      when={() => items().length > 0}
      fallback={
        <Card
          variant="filled"
          radius={18}
          containerColor={theme().scheme.surfaceContainerLow}
        >
          <View style={{ padding: 24, alignItems: "center" }}>
            <Text
              style={() => ({
                fontSize: 13,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              暂无下载历史记录
            </Text>
          </View>
        </Card>
      }
    >
      <View style={{ flexDirection: "column", gap: 8 }}>
        <Each of={items} key={(item) => item.taskId}>
          {(item) => (
            <PtiloDownloadHistoryTile
              item={item}
              onOpenDetail={() => props.onOpenDetail?.(item)}
              onOpenFile={() => props.onOpenFile?.(item)}
              onRedownload={() => props.onRedownload?.(item)}
              onOpenMenu={() => props.onOpenMenu?.(item)}
            />
          )}
        </Each>
      </View>
    </Show>
  );
}

export function Tree_confirmPtiloClearCompletedDownloads(
  props: ConfirmDialogProps,
) {
  return <ConfirmClearCompletedDownloadsDialog {...props} />;
}

export function Tree_confirmPtiloClearDownloadHistory(
  props: ConfirmDialogProps,
) {
  return <ConfirmClearDownloadHistoryDialog {...props} />;
}

export function Tree_PtiloDownloadHistoryControls_build(
  props: PtiloDownloadHistoryControlsProps,
) {
  return <PtiloDownloadHistoryControls {...props} />;
}

export function Tree_showPtiloDownloadHistoryMenu(
  props: PtiloDownloadHistoryMenuProps,
) {
  return <PtiloDownloadHistoryMenu {...props} />;
}

export function Tree_PtiloDownloadHistorySliver_build(
  props: PtiloDownloadHistorySliverProps,
) {
  return <PtiloDownloadHistorySliver {...props} />;
}

export function Tree_PtiloDownloadHistoryTile_build_badge(props: {
  readonly text?: string;
  readonly backgroundColor?: string;
  readonly color?: string;
}) {
  return (
    <HistoryBadge
      text={props.text ?? ""}
      backgroundColor={props.backgroundColor}
      color={props.color}
    />
  );
}

export function Tree_PtiloDownloadHistoryTile_build(
  props: PtiloDownloadHistoryTileProps,
) {
  return <PtiloDownloadHistoryTile {...props} />;
}
