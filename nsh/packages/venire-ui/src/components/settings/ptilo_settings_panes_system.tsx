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

const SYSTEM_SECTION_LABELS: Record<string, string> = {
  network: "网络与代理",
  sync: "同步与备份",
  backup: "备份与恢复",
  permissions: "权限中心",
  media: "媒体播放",
  debug: "调试中心",
  booru: "多图源与 Booru",
  gesture: "手势命令",
  ai: "翻译与 AI",
  translate: "翻译与 AI",
  mute: "收藏与屏蔽",
  favorites: "收藏与标签浏览",
  downloads: "下载与存储",
  plugins: "插件与扩展设置",
  about: "关于",
};

function formatSystemSectionLabel(section?: string): string {
  const key = (section ?? "").trim().toLowerCase();
  if (!key) {
    return "网络与代理";
  }
  return SYSTEM_SECTION_LABELS[key] ?? section!.trim();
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
        minWidth: 0,
      }}
    >
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {props.title ?? "系统设置"}
      </Text>
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {props.subtitle ?? `当前分区：${formatSystemSectionLabel(props.activeSection)}`}
      </Text>
      <Divider />
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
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
        minWidth: 0,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 15,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          多图源与 Booru
        </Text>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="添加图源"
          onPress={props.onAddSource}
        >
          添加图源
        </Button>
      </View>
      {sources.length === 0 ? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          暂无已配置的图源，点击“添加图源”开始
        </Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {sources.map((src) => (
            <Button
              key={src.id}
              variant={src.enabled ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={`${src.name}${src.enabled ? "，已启用" : "，未启用"}`}
              accessibilityState={{ selected: Boolean(src.enabled), checked: Boolean(src.enabled) }}
              onPress={() => props.onSelectSource?.(src.id)}
            >
              {src.name}
            </Button>
          ))}
        </View>
      )}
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
        minWidth: 0,
      }}
    >
      <Text
        style={{
          fontSize: 15,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {props.gestureLabel ? `重绑手势：${props.gestureLabel}` : "重绑手势"}
      </Text>
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        请在画布上绘制新的单笔轨迹以替换当前绑定。
      </Text>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: 8 }}>
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="取消重绑手势"
          onPress={props.onCancel}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="保存手势绑定"
          onPress={props.onConfirm}
        >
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
        minWidth: 0,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ rowGap: 2, flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            手势命令
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            单笔轨迹与右键触发
          </Text>
        </View>
        <Switch
          checked={enabled()}
          accessibilityLabel="手势命令开关"
          accessibilityState={{ checked: enabled() }}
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
        minWidth: 0,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ rowGap: 2, flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            翻译与 AI
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            当前引擎：{props.engineLabel ?? "端侧/云端混合"}
          </Text>
        </View>
        <Switch
          checked={auto()}
          accessibilityLabel="自动翻译开关"
          accessibilityState={{ checked: auto() }}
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
        minWidth: 0,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <View style={{ rowGap: 2, flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            收藏与屏蔽
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            已配置 {props.ruleCount ?? 0} 条屏蔽规则
          </Text>
        </View>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="管理屏蔽规则"
          onPress={props.onManageRules}
        >
          管理规则
        </Button>
      </View>
    </View>
  );
}
