/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_system.dart`.
 *
 * System settings detail panes: Booru sources, gesture commands, AI translation, and mute rules.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface SystemDetailPaneProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly activeSection?: string;
}

export function Tree__PtiloSystemSettingsDetailPaneState_build(
  props: SystemDetailPaneProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "系统设置"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? `当前分区：${props.activeSection ?? "network"}`}
      </Text>
      <Divider />
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        支持网络与代理、同步与备份、权限中心、媒体播放与调试中心。
      </Text>
    </View>
  );
}

export interface BooruSourceEntry {
  readonly id: string;
  readonly name: string;
  readonly enabled?: boolean;
}

export function Tree__PtiloSystemSettingsDetailPaneState__buildBooruPane(
  props: {
    readonly sources?: readonly BooruSourceEntry[];
    readonly onAddSource?: () => void;
    readonly onSelectSource?: (id: string) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const sources = props.sources ?? [
    { id: "danbooru", name: "Danbooru", enabled: true },
    { id: "gelbooru", name: "Gelbooru", enabled: true },
    { id: "konachan", name: "Konachan", enabled: false },
  ];

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          多图源与 Booru
        </Text>
        <Button variant="tonal" size="extraSmall" shape="round" onPress={props.onAddSource}>
          添加图源
        </Button>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {sources.map((src) => (
          <Button
            key={src.id}
            variant={src.enabled ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            onPress={() => props.onSelectSource?.(src.id)}
          >
            {src.name}
          </Button>
        ))}
      </View>
    </View>
  );
}

export function Tree__PtiloSystemSettingsDetailPaneState__showGestureRebindDialog(
  props: {
    readonly gestureLabel?: string;
    readonly onConfirm?: () => void;
    readonly onCancel?: () => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.gestureLabel ? `重绑手势：${props.gestureLabel}` : "重绑手势"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        请在画布上绘制新的单笔轨迹以替换当前绑定。
      </Text>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <Button variant="text" size="extraSmall" shape="round" onPress={props.onCancel}>
          取消
        </Button>
        <Button variant="filled" size="extraSmall" shape="round" onPress={props.onConfirm}>
          保存绑定
        </Button>
      </View>
    </View>
  );
}

export function Tree__PtiloSystemSettingsDetailPaneState__buildGesturePane(
  props: {
    readonly enabled?: boolean;
    readonly onToggle?: (enabled: boolean) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const enabled = signal(props.enabled !== false);

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ rowGap: 2, flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            手势命令
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            单笔轨迹与右键触发
          </Text>
        </View>
        <Switch
          checked={enabled()}
          onChange={(event) => {
            enabled.set(event.checked);
            props.onToggle?.(event.checked);
          }}
        />
      </View>
    </View>
  );
}

export function Tree__PtiloSystemSettingsDetailPaneState__buildAiTranslatePane(
  props: {
    readonly engineLabel?: string;
    readonly autoTranslate?: boolean;
    readonly onToggleAuto?: (enabled: boolean) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const auto = signal(props.autoTranslate !== false);

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ rowGap: 2, flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            翻译与 AI
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            当前引擎：{props.engineLabel ?? "端侧/云端混合"}
          </Text>
        </View>
        <Switch
          checked={auto()}
          onChange={(event) => {
            auto.set(event.checked);
            props.onToggleAuto?.(event.checked);
          }}
        />
      </View>
    </View>
  );
}

export function Tree__PtiloSystemSettingsDetailPaneState__buildMutePane(
  props: {
    readonly ruleCount?: number;
    readonly onManageRules?: () => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ rowGap: 2, flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            收藏与屏蔽
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            已配置 {props.ruleCount ?? 0} 条屏蔽规则
          </Text>
        </View>
        <Button variant="tonal" size="extraSmall" shape="round" onPress={props.onManageRules}>
          管理规则
        </Button>
      </View>
    </View>
  );
}
