/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_sync_backup_sections.dart`.
 *
 * Sync backup sections: heading, export, import, JSON snippet, and domain selector chips.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSyncSectionHeadingProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly testID?: string;
}

export interface PtiloSyncActionSectionProps {
  readonly summary?: string;
  readonly busy?: boolean;
  readonly onAction?: () => void;
  readonly testID?: string;
}

export interface PtiloSyncDomainChipsWrapProps {
  readonly domains?: readonly string[];
  readonly selectedDomains?: readonly string[];
  readonly onToggleDomain?: (domain: string) => void;
  readonly testID?: string;
}

export function Tree_PtiloSyncSectionHeading_build(
  props: PtiloSyncSectionHeadingProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_sync_section_heading"}
      style={{ rowGap: 2, minWidth: 0 }}
    >
      <Text
        style={{
          fontSize: 14,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {props.title?.trim() ? props.title : "备份分节"}
      </Text>
      {props.subtitle?.trim() ? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          {props.subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree_PtiloSyncExportSection_build(
  props: PtiloSyncActionSectionProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isBusy = Boolean(props.busy);

  return (
    <View
      testID={props.testID ?? "ptilo_sync_export_section"}
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
        minWidth: 0,
      }}
    >
      <Tree_PtiloSyncSectionHeading_build
        title="导出配置"
        subtitle={
          isBusy
            ? "正在导出已选域的设置快照…"
            : props.summary?.trim()
              ? props.summary
              : "导出已选域的设置快照"
        }
      />
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 6,
          minWidth: 0,
        }}
      >
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel={isBusy ? "正在导出备份" : "导出备份"}
          accessibilityState={{ busy: isBusy, disabled: isBusy }}
          onPress={() => {
            if (!isBusy) props.onAction?.();
          }}
        >
          {isBusy ? "导出中…" : "导出备份"}
        </Button>
      </View>
    </View>
  );
}

export function Tree_PtiloSyncImportSection_build(
  props: PtiloSyncActionSectionProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isBusy = Boolean(props.busy);

  return (
    <View
      testID={props.testID ?? "ptilo_sync_import_section"}
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
        minWidth: 0,
      }}
    >
      <Tree_PtiloSyncSectionHeading_build
        title="导入配置"
        subtitle={
          isBusy
            ? "正在从本地备份文件恢复设置…"
            : props.summary?.trim()
              ? props.summary
              : "从本地备份文件恢复设置"
        }
      />
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 6,
          minWidth: 0,
        }}
      >
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel={isBusy ? "正在导入备份" : "选择文件导入备份"}
          accessibilityState={{ busy: isBusy, disabled: isBusy }}
          onPress={() => {
            if (!isBusy) props.onAction?.();
          }}
        >
          {isBusy ? "导入中…" : "选择文件导入"}
        </Button>
      </View>
    </View>
  );
}

export function Tree_PtiloSyncJsonSection_build(
  props: PtiloSyncActionSectionProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isBusy = Boolean(props.busy);

  return (
    <View
      testID={props.testID ?? "ptilo_sync_json_section"}
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
        minWidth: 0,
      }}
    >
      <Tree_PtiloSyncSectionHeading_build
        title="JSON 快照"
        subtitle={
          isBusy
            ? "正在读取配置 JSON 快照…"
            : props.summary?.trim()
              ? props.summary
              : "复制或粘贴原始配置 JSON"
        }
      />
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 6,
          minWidth: 0,
        }}
      >
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          accessibilityLabel={isBusy ? "正在读取 JSON 快照" : "查看 JSON 快照"}
          accessibilityState={{ busy: isBusy, disabled: isBusy }}
          onPress={() => {
            if (!isBusy) props.onAction?.();
          }}
        >
          {isBusy ? "读取中…" : "查看 JSON"}
        </Button>
      </View>
    </View>
  );
}

export function Tree_PtiloSyncDomainChipsWrap_build(
  props: PtiloSyncDomainChipsWrapProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const domains = props.domains ?? ["外观", "导航", "阅读器", "搜索", "站点"];
  const selected = props.selectedDomains ?? domains;

  if (domains.length === 0) {
    return (
      <View
        testID={props.testID ?? "ptilo_sync_domain_chips_wrap"}
        style={{ paddingVertical: 4, minWidth: 0 }}
      >
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          暂无可选备份域
        </Text>
      </View>
    );
  }

  return (
    <View
      testID={props.testID ?? "ptilo_sync_domain_chips_wrap"}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
        minWidth: 0,
      }}
    >
      <Each items={domains}>
        {(domain) => {
          const isSelected = selected.includes(domain);
          return (
            <Button
              variant={isSelected ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={`备份域：${domain}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => props.onToggleDomain?.(domain)}
            >
              {domain}
            </Button>
          );
        }}
      </Each>
    </View>
  );
}
