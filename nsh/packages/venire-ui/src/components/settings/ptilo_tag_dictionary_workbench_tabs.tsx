/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_tag_dictionary_workbench_tabs.dart`.
 *
 * Tag dictionary workbench tabs: Lookup, User Layer (overrides & aliases), and Observed tags.
 */

import { Each, Text, TextInput, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloDictLookupEntry {
  readonly rawTag: string;
  readonly zhLabel: string;
  readonly category: string;
  readonly site: string;
}

export interface PtiloDictUserRule {
  readonly rawTag: string;
  readonly value: string;
  readonly kind: "override" | "alias";
}

export interface PtiloDictObservedEntry {
  readonly rawTag: string;
  readonly count: number;
  readonly site: string;
}

export interface PtiloTagDictionaryWorkbenchTabProps {
  readonly query?: string;
  readonly entries?: readonly PtiloDictLookupEntry[];
  readonly userRules?: readonly PtiloDictUserRule[];
  readonly observed?: readonly PtiloDictObservedEntry[];
  readonly onSearch?: (query: string) => void;
  readonly onAddOverride?: () => void;
  readonly onAddAlias?: () => void;
  readonly onDeleteRule?: (rawTag: string, kind: "override" | "alias") => void;
  readonly onRefreshObserved?: () => void;
  readonly testID?: string;
}

export function Tree__PtiloTagDictionaryWorkbenchTabs__buildLookupTab(
  props: PtiloTagDictionaryWorkbenchTabProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const query = signal(props.query ?? "");
  const entries = props.entries ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_dict_lookup_tab"}
      style={{ rowGap: 10 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <TextInput
            value={query()}
            placeholder="搜索标签 / 中文译名"
            accessibilityLabel="搜索标签词典"
            onChangeText={(text) => query.set(text)}
          />
        </View>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="查询标签"
          onPress={() => props.onSearch?.(query())}
        >
          查询
        </Button>
      </View>

      {entries.length === 0 ? (
        <View
          style={{
            padding: 14,
            borderRadius: 14,
            backgroundColor: theme().colors.surfaceContainerLow,
          }}
        >
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            输入关键词查询本地标签词典与跨站同义词
          </Text>
        </View>
      ) : (
        <Each items={entries}>
          {(item) => (
            <View
              style={{
                padding: 10,
                borderRadius: 12,
                backgroundColor: theme().colors.surfaceContainerLow,
                borderWidth: 1,
                borderColor: theme().colors.outlineVariant,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <View style={{ flexShrink: 1, rowGap: 2 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
                  {item.rawTag}
                </Text>
                <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                  {item.zhLabel}
                </Text>
              </View>
              <Text style={{ fontSize: 11, color: theme().colors.primary }}>
                {`${item.site} · ${item.category}`}
              </Text>
            </View>
          )}
        </Each>
      )}
    </View>
  );
}

export function Tree__PtiloTagDictionaryWorkbenchTabs__buildUserLayerTab(
  props: PtiloTagDictionaryWorkbenchTabProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const rules = props.userRules ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_dict_user_layer_tab"}
      style={{ rowGap: 10 }}
    >
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="新增覆盖译名"
          onPress={() => props.onAddOverride?.()}
        >
          新增覆盖
        </Button>
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          accessibilityLabel="新增别名"
          onPress={() => props.onAddAlias?.()}
        >
          新增别名
        </Button>
      </View>

      <Divider />

      {rules.length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          暂无用户覆盖译名或自定义别名
        </Text>
      ) : (
        <Each items={rules}>
          {(rule) => (
            <View
              style={{
                padding: 10,
                borderRadius: 12,
                backgroundColor: theme().colors.surfaceContainerLow,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <View style={{ flexShrink: 1, rowGap: 2 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
                  {rule.rawTag}
                </Text>
                <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                  {`${rule.kind === "override" ? "覆盖" : "别名"}：${rule.value}`}
                </Text>
              </View>
              <Button
                variant="text"
                size="extraSmall"
                shape="round"
                accessibilityLabel={`删除 ${rule.rawTag}`}
                onPress={() => props.onDeleteRule?.(rule.rawTag, rule.kind)}
              >
                删除
              </Button>
            </View>
          )}
        </Each>
      )}
    </View>
  );
}

export function Tree__PtiloTagDictionaryWorkbenchTabs__buildObservedTab(
  props: PtiloTagDictionaryWorkbenchTabProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const observed = props.observed ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_dict_observed_tab"}
      style={{ rowGap: 10 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {`已观测标签：${observed.length} 条`}
        </Text>
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          accessibilityLabel="刷新观测标签"
          onPress={() => props.onRefreshObserved?.()}
        >
          刷新
        </Button>
      </View>

      {observed.length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          暂无新观测到的未收录标签
        </Text>
      ) : (
        <Each items={observed}>
          {(item) => (
            <View
              style={{
                padding: 10,
                borderRadius: 12,
                backgroundColor: theme().colors.surfaceContainerLow,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
                {item.rawTag}
              </Text>
              <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                {`${item.site} · ${item.count} 次`}
              </Text>
            </View>
          )}
        </Each>
      )}
    </View>
  );
}
