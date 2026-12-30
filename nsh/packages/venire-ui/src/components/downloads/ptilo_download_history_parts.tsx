// 拆分自 ptilo_download_history_widgets.tsx：下载历史菜单、徽章与单条记录卡片

import { Show, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";
import {
  formatDownloadHistoryTimestamp,
  ptiloFormatBytes,
  type PtiloDownloadHistoryItem,
} from "./ptilo_download_models";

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
    <View
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: Boolean(props.disabled) }}
      onClick={() => {
        if (!props.disabled) props.onPress?.();
      }}
      style={{
        cursor: props.disabled ? "default" : "pointer",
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
          flexShrink: 1,
          color: props.danger ? theme().scheme.error : theme().scheme.onSurface,
        })}
      >
        {props.label}
      </Text>
    </View>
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
            label={tr("ingest.dl_view_detail")}
            onPress={props.onOpenDetail}
          />
        </Show>
        <HistoryMenuRow
          icon="downloading"
          label={tr("ingest.dl_redownload")}
          disabled={!props.item?.canRedownload}
          onPress={props.onRedownload}
        />
        <HistoryMenuRow
          icon="open"
          label={tr("common.open")}
          disabled={!canOpen}
          onPress={props.onOpenFile}
        />
        <HistoryMenuRow
          icon="storage"
          label={tr("ingest.dl_open_folder")}
          disabled={!hasPath}
          onPress={props.onOpenFolder}
        />
        <HistoryMenuRow
          icon="layers"
          label={tr("ingest.dl_copy_path")}
          disabled={!hasPath}
          onPress={props.onCopyPath}
        />
        <HistoryMenuRow
          icon="trash"
          label={tr("ingest.dl_delete_entry")}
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
    if (!it) return tr("ingest.dl_untitled_record");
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
        label: tr("common.unknown"),
        bg: scheme.surfaceContainerHighest,
        fg: scheme.onSurfaceVariant,
      };
    }
    if (it.status === "failed") {
      return {
        label: tr("common.failed"),
        bg: scheme.error,
        fg: scheme.onError,
      };
    }
    if (it.status === "cancelled") {
      return {
        label: tr("common.cancelled"),
        bg: scheme.surfaceContainerHighest,
        fg: scheme.onSurfaceVariant,
      };
    }
    return it.fileExists
      ? {
          label: tr("ingest.dl_status_exists"),
          bg: scheme.secondaryContainer,
          fg: scheme.onSecondaryContainer,
        }
      : {
          label: tr("ingest.dl_status_missing"),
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
      <View
        role="button"
        accessibilityLabel={displayTitle()}
        onClick={() => props.onOpenDetail?.()}
        style={{
          cursor: "pointer",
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
              flexShrink: 0,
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
          <View style={{ flex: 1, minWidth: 0, flexDirection: "column", gap: 5 }}>
            <Text
              style={() => ({
                fontSize: 14,
                fontWeight: "700",
                flexShrink: 1,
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
                  text={tr("ingest.dl_count_times", { count: item()?.downloadCount ?? 0 })}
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
            <View
              role="button"
              accessibilityLabel={tr("common.open")}
              onClick={() => props.onOpenFile?.()}
              style={() => ({
                cursor: "pointer",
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
                {tr("common.open")}
              </Text>
            </View>
          </Show>
          <View
            role="button"
            accessibilityLabel={tr("ingest.dl_redownload")}
            onClick={() => props.onRedownload?.()}
            style={() => ({
              cursor: "pointer",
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
              {tr("ingest.dl_redownload")}
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel="更多操作"
            onClick={() => props.onOpenMenu?.()}
            style={() => ({
              cursor: "pointer",
              width: 30,
              height: 30,
              flexShrink: 0,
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
          </View>
        </View>
      </View>
    </Card>
  );
}
