/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_tag_dictionary_settings_section.dart`.
 *
 * Tag dictionary management section: upstream update check, installed count, presets, and workbench tabs.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloTagDictionarySettingsSectionProps {
  readonly installedCount?: number;
  readonly totalPresets?: number;
  readonly updatesAvailable?: number;
  readonly checkingUpdates?: boolean;
  readonly statusMessage?: string;
  readonly mirrorLabel?: string;
  readonly onCheckUpdates?: () => void;
  readonly onUpdateAll?: () => void;
  readonly onBuildCrossLinks?: () => void;
  readonly onOpenImport?: () => void;
  readonly onOpenVersions?: () => void;
  readonly testID?: string;
}

/** Tag dictionary settings overview and action bar. */
export function Tree__PtiloTagDictionarySettingsSectionState_build(
  props: PtiloTagDictionarySettingsSectionProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const activeTab = signal<"lookup" | "user" | "observed">("lookup");

  const installed = () => props.installedCount ?? 0;
  const total = () => props.totalPresets ?? 0;
  const updates = () => props.updatesAvailable ?? 0;
  const checking = () => Boolean(props.checkingUpdates);

  return (
    <View
      testID={props.testID ?? "ptilo_tag_dictionary_settings_section"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            标签词典
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {`${total() === 0 ? "暂无词典预设" : `已下载 ${installed()}/${total()}`}${props.mirrorLabel ? ` · 线路 ${props.mirrorLabel}` : ""}`}
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Button
            variant="outlined"
            size="extraSmall"
            shape="round"
            disabled={checking()}
            accessibilityLabel={checking() ? "正在检查上游更新" : "检查上游更新"}
            accessibilityState={{ busy: checking(), disabled: checking() }}
            onPress={() => {
              if (!checking()) props.onCheckUpdates?.();
            }}
          >
            {checking() ? "检查中…" : "检查上游更新"}
          </Button>
          {updates() > 0 ? (
            <Button
              variant="filled"
              size="extraSmall"
              shape="round"
              accessibilityLabel={`更新全部 ${updates()} 项`}
              onPress={() => props.onUpdateAll?.()}
            >
              {`更新全部 (${updates()})`}
            </Button>
          ) : null}
        </View>
      </View>

      {props.statusMessage ? (
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: theme().colors.surfaceContainerHigh,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {props.statusMessage}
          </Text>
        </View>
      ) : null}

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="导入词典"
          onPress={() => props.onOpenImport?.()}
        >
          导入
        </Button>
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          accessibilityLabel="版本管理"
          onPress={() => props.onOpenVersions?.()}
        >
          版本管理
        </Button>
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          accessibilityLabel="构建跨站链接"
          onPress={() => props.onBuildCrossLinks?.()}
        >
          跨站链接
        </Button>
      </View>

      <Divider />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Button
          variant={activeTab() === "lookup" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="查询词典"
          accessibilityState={{ selected: activeTab() === "lookup" }}
          onPress={() => activeTab.set("lookup")}
        >
          查询
        </Button>
        <Button
          variant={activeTab() === "user" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="用户覆盖层"
          accessibilityState={{ selected: activeTab() === "user" }}
          onPress={() => activeTab.set("user")}
        >
          用户层
        </Button>
        <Button
          variant={activeTab() === "observed" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="已观测标签"
          accessibilityState={{ selected: activeTab() === "observed" }}
          onPress={() => activeTab.set("observed")}
        >
          观测
        </Button>
      </View>
    </View>
  );
}
