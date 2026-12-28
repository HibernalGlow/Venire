/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_tag_dictionary_preset_card.dart`.
 *
 * Dictionary preset card, status pill, and live sync progress bar.
 */

import { Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloDictStatusPillProps {
  readonly label?: string;
  readonly tone?: "neutral" | "success" | "warning" | "error" | "accent";
  readonly testID?: string;
}

export interface PtiloTagDictionaryPresetCardProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly entryCount?: number;
  readonly recommended?: boolean;
  readonly installed?: boolean;
  readonly hasUpdate?: boolean;
  readonly probeFailed?: boolean;
  readonly syncing?: boolean;
  readonly progressPercent?: number;
  readonly progressText?: string;
  readonly onSync?: () => void;
  readonly testID?: string;
}

export interface PtiloLiveSyncProgressBarProps {
  readonly percent?: number;
  readonly stageLabel?: string;
  readonly detailText?: string;
  readonly testID?: string;
}

function formatEntryCount(count: number): string {
  if (count >= 10000) {
    return `${(count / 10000).toFixed(1)}万条`;
  }
  return `${count} 条`;
}

export function Tree_PtiloDictStatusPill_build(
  props: PtiloDictStatusPillProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const bg = () => {
    if (props.tone === "success" || props.tone === "accent") {
      return theme().colors.primaryContainer;
    }
    if (props.tone === "error") {
      return theme().colors.errorContainer;
    }
    return theme().colors.surfaceContainerHigh;
  };
  const fg = () => {
    if (props.tone === "success" || props.tone === "accent") {
      return theme().colors.onPrimaryContainer;
    }
    if (props.tone === "error") {
      return theme().colors.onErrorContainer;
    }
    return theme().colors.onSurfaceVariant;
  };

  return (
    <View
      testID={props.testID ?? "ptilo_dict_status_pill"}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: bg(),
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "600", color: fg() }}>
        {props.label ?? "未下载"}
      </Text>
    </View>
  );
}

export function Tree_PtiloTagDictionaryPresetCard_build(
  props: PtiloTagDictionaryPresetCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const statusLabel = () => {
    if (props.probeFailed) return "上游探测失败";
    if (props.hasUpdate) return "有上游更新";
    if (props.installed) return "已下载 · 最新";
    return "未下载";
  };
  const actionLabel = () => {
    if (props.syncing) return "同步中…";
    if (props.hasUpdate) return "更新词典";
    if (props.installed) return "重新同步";
    return "下载词典";
  };

  return (
    <View
      testID={props.testID ?? "ptilo_tag_dictionary_preset_card"}
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flexShrink: 1, rowGap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
              {props.title ?? "词典预设"}
            </Text>
            {props.recommended ? (
              <Tree_PtiloDictStatusPill_build label="推荐" tone="accent" />
            ) : null}
          </View>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {props.subtitle ??
              (props.entryCount != null ? formatEntryCount(props.entryCount) : "本地标签词典")}
          </Text>
        </View>
        <Tree_PtiloDictStatusPill_build
          label={statusLabel()}
          tone={props.probeFailed ? "error" : props.installed ? "success" : "neutral"}
        />
      </View>

      {props.syncing ? (
        <Tree__LiveSyncProgressBar_build
          percent={props.progressPercent ?? 0}
          stageLabel={props.progressText ?? "正在连接上游服务器…"}
        />
      ) : null}

      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Button
          variant={props.hasUpdate || !props.installed ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel={actionLabel()}
          onPress={() => props.onSync?.()}
        >
          {actionLabel()}
        </Button>
      </View>
    </View>
  );
}

export function Tree__LiveSyncProgressBar_build(
  props: PtiloLiveSyncProgressBarProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const pct = () => Math.max(0, Math.min(100, Math.round(props.percent ?? 0)));

  return (
    <View
      testID={props.testID ?? "ptilo_dict_live_sync_progress"}
      style={{ rowGap: 6 }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
          {props.stageLabel ?? `下载中 ${pct()}%`}
        </Text>
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          {props.detailText ?? `${pct()}%`}
        </Text>
      </View>
      <View
        style={{
          height: 6,
          borderRadius: 999,
          backgroundColor: theme().colors.surfaceContainerHighest,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: 6,
            width: `${pct()}%`,
            borderRadius: 999,
            backgroundColor: theme().colors.primary,
          }}
        />
      </View>
    </View>
  );
}
