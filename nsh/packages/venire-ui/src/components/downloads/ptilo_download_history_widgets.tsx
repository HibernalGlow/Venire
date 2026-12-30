// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_history_widgets.dart

import { Each, Input, Pressable, Show, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  HistoryBadge,
  PtiloDownloadHistoryMenu,
  PtiloDownloadHistoryTile,
  type PtiloDownloadHistoryMenuProps,
  type PtiloDownloadHistoryTileProps,
} from "./ptilo_download_history_parts";
import {
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
} from "./ptilo_download_models";

export {
  HistoryBadge,
  PtiloDownloadHistoryMenu,
  PtiloDownloadHistoryTile,
  type PtiloDownloadHistoryMenuProps,
  type PtiloDownloadHistoryTileProps,
} from "./ptilo_download_history_parts";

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
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {tr("ingest.dl_clear_completed_title")}
          </Text>
        </View>
        <Text
          style={() => ({
            fontSize: 13,
            lineHeight: 19,
            flexShrink: 1,
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          {tr("ingest.dl_clear_completed_body", { count: count() })}
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <Pressable
            role="button"
            accessibilityLabel={tr("common.cancel")}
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
              {tr("common.cancel")}
            </Text>
          </Pressable>
          <Pressable
            role="button"
            accessibilityLabel={tr("ingest.dl_confirm_clear")}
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
              {tr("ingest.dl_confirm_clear")}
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
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {tr("ingest.dl_clear_history_title")}
          </Text>
        </View>
        <Text
          style={() => ({
            fontSize: 13,
            lineHeight: 19,
            flexShrink: 1,
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          {tr("ingest.dl_clear_history_body", { count: count() })}
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <Pressable
            role="button"
            accessibilityLabel={tr("common.cancel")}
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
              {tr("common.cancel")}
            </Text>
          </Pressable>
          <Pressable
            role="button"
            accessibilityLabel={tr("ingest.dl_confirm_empty")}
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
              {tr("ingest.dl_confirm_empty")}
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
    { value: "all", label: tr("ingest.dl_filter_all", { count: total() }) },
    { value: "exists", label: tr("ingest.dl_filter_exists", { count: props.existingCount ?? 0 }) },
    { value: "missing", label: tr("ingest.dl_filter_missing", { count: props.missingCount ?? 0 }) },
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
        <View style={{ flex: 1, minWidth: 0 }}>
          <Input
            value={query}
            placeholder={tr("ingest.dl_search_placeholder")}
            onChange={(next) => props.onSearchChanged?.(next)}
          />
        </View>
        <Show when={() => query().length > 0}>
          <Pressable
            role="button"
            accessibilityLabel="清空搜索关键词"
            onPress={() => props.onSearchChanged?.("")}
          >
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
                role="button"
                accessibilityLabel={opt.label}
                accessibilityState={{ selected: filter() === opt.value }}
                onPress={() => props.onFileFilterChanged?.(opt.value)}
                style={() => ({
                  maxWidth: "100%",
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
                    flexShrink: 1,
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
          role="button"
          accessibilityLabel={tr("ingest.dl_clear_history")}
          accessibilityState={{ disabled: total() === 0 }}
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
              flexShrink: 1,
              fontWeight: "700",
              color:
                total() > 0
                  ? theme().scheme.error
                  : theme().scheme.onSurfaceVariant,
            })}
          >
            {tr("ingest.dl_clear_history")}
          </Text>
        </Pressable>
      </View>
    </View>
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
                flexShrink: 1,
                textAlign: "center",
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {tr("ingest.dl_empty_history")}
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
