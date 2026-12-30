// 由 ptilo_download_center_tools.tsx 拆出的独立工具子组件
// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_center_tools.dart

import { Show, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  type PtiloDownloadCenterLabels,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";

export interface MetricPillProps {
  readonly icon?: DownloadGlyphName;
  readonly text: string;
  readonly backgroundColor?: string;
  readonly color?: string;
  readonly onPress?: () => void;
}

export function MetricPill(props: MetricPillProps) {
  const theme = useVenireExpressiveTheme();
  const content = () => (
    <View
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        maxWidth: "100%",
        paddingHorizontal: 9,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor:
          props.backgroundColor ?? theme().scheme.surfaceContainerHigh,
      })}
    >
      <DownloadGlyph
        name={props.icon ?? "storage"}
        size={13}
        color={() => props.color ?? theme().scheme.onSurfaceVariant}
      />
      <Text
        style={() => ({
          fontSize: 11,
          fontWeight: "700",
          flexShrink: 1,
          color: props.color ?? theme().scheme.onSurface,
        })}
      >
        {props.text}
      </Text>
    </View>
  );

  if (!props.onPress) {
    return content();
  }
  return (
    <View
      role="button"
      accessibilityLabel={props.text}
      onClick={() => props.onPress?.()}
      style={{ cursor: "pointer" }}
    >
      {content()}
    </View>
  );
}

export function MenuRow(props: {
  readonly icon: DownloadGlyphName;
  readonly label: string;
  readonly disabled?: boolean | (() => boolean);
  readonly danger?: boolean;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isDisabled = () =>
    typeof props.disabled === "function"
      ? props.disabled()
      : Boolean(props.disabled);
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: isDisabled() }}
      onClick={() => {
        if (!isDisabled()) props.onPress?.();
      }}
      style={() => ({
        cursor: isDisabled() ? "default" : "pointer",
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
        opacity: isDisabled() ? 0.45 : 1,
      })}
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

export interface ConfirmDeleteWithFilesProps {
  readonly outputPath?: string;
  readonly labels?: Partial<PtiloDownloadCenterLabels>;
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}

export function ConfirmDeleteWithFilesDialog(
  props: ConfirmDeleteWithFilesProps,
) {
  const theme = useVenireExpressiveTheme();
  const l = (): PtiloDownloadCenterLabels => ({
    ...DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
    ...props.labels,
  });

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
            {l().deleteConfirmTitle}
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
          {`${l().deleteConfirmBody}${props.outputPath ? `\n${props.outputPath}` : ""}`}
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <View
            role="button"
            accessibilityLabel={l().cancel}
            onClick={() => props.onCancel?.()}
            style={{ cursor: "pointer", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 }}
          >
            <Text
              style={() => ({
                fontSize: 13,
                fontWeight: "700",
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {l().cancel}
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel={l().confirmDelete}
            onClick={() => props.onConfirm?.()}
            style={() => ({
              cursor: "pointer",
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
              {l().confirmDelete}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

export interface PtiloDownloadTaskMenuProps {
  readonly task?: PtiloDownloadTaskSummary;
  readonly labels?: Partial<PtiloDownloadCenterLabels>;
  readonly onOpenDetail?: () => void;
  readonly onOpenInRossi?: () => void;
  readonly onOpenFile?: () => void;
  readonly onOpenFolder?: () => void;
  readonly onCopyPath?: () => void;
  readonly onTogglePause?: () => void;
  readonly onCancelTask?: () => void;
  readonly onRetry?: () => void;
  readonly onRedownload?: () => void;
  readonly onDeleteRecord?: () => void;
  readonly onDeleteWithFiles?: () => void;
}

export function PtiloDownloadTaskMenu(props: PtiloDownloadTaskMenuProps) {
  const theme = useVenireExpressiveTheme();
  const l = (): PtiloDownloadCenterLabels => ({
    ...DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
    ...props.labels,
  });
  const hasPath = () => Boolean(props.task?.outputPath?.trim());
  const errorText = () => props.task?.errorMessage?.trim() ?? "";

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 10, flexDirection: "column", gap: 4 }}>
        <Show when={() => errorText().length > 0}>
          <View
            style={() => ({
              padding: 10,
              borderRadius: 12,
              backgroundColor: theme().scheme.error,
              flexDirection: "column",
              gap: 3,
            })}
          >
            <Text
              style={() => ({
                fontSize: 12,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().scheme.onError,
              })}
            >
              {l().errorDetail}
            </Text>
            <Text
              style={() => ({
                fontSize: 12,
                flexShrink: 1,
                color: theme().scheme.onError,
              })}
            >
              {errorText()}
            </Text>
          </View>
        </Show>
        <Show when={() => Boolean(props.onOpenDetail)}>
          <MenuRow
            icon="image"
            label={l().viewDetail}
            onPress={props.onOpenDetail}
          />
        </Show>
        <Show when={() => Boolean(props.onOpenInRossi)}>
          <MenuRow
            icon="open"
            label="移交 Rossi 阅读器"
            onPress={props.onOpenInRossi}
          />
        </Show>
        <MenuRow
          icon="open"
          label={l().open}
          disabled={() => !hasPath()}
          onPress={props.onOpenFile}
        />
        <MenuRow
          icon="storage"
          label={l().openFolder}
          disabled={() => !hasPath()}
          onPress={props.onOpenFolder}
        />
        <MenuRow
          icon="layers"
          label={l().copyPath}
          disabled={() => !hasPath()}
          onPress={props.onCopyPath}
        />
        <Show when={() => Boolean(props.onTogglePause)}>
          <MenuRow
            icon={props.task?.status === "paused" ? "play" : "pause"}
            label={props.task?.status === "paused" ? l().start : l().pause}
            onPress={props.onTogglePause}
          />
        </Show>
        <Show when={() => Boolean(props.onCancelTask)}>
          <MenuRow
            icon="cancel"
            label={l().cancel}
            onPress={props.onCancelTask}
          />
        </Show>
        <Show when={() => Boolean(props.onRetry)}>
          <MenuRow
            icon="retry"
            label={l().retryDownload}
            onPress={props.onRetry}
          />
        </Show>
        <Show when={() => Boolean(props.onRedownload)}>
          <MenuRow
            icon="downloading"
            label={l().redownload}
            onPress={props.onRedownload}
          />
        </Show>
        <MenuRow
          icon="close"
          label={l().deleteRecord}
          onPress={props.onDeleteRecord}
        />
        <MenuRow
          icon="trash"
          label={l().deleteWithFiles}
          danger
          onPress={props.onDeleteWithFiles}
        />
      </View>
    </Card>
  );
}
