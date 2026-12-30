/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_search_ai_stage.dart`.
 *
 * Search v3 defaults preview stage and AI shield & media preview stage.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

const SEARCH_MODE_SUMMARY: Record<"tag" | "semantic" | "hybrid", string> = {
  tag: "当前预览：仅匹配精确标签关键词",
  semantic: "当前预览：基于语义向量联想相关内容",
  hybrid: "当前预览：结合精确标签与语义检索排序",
};

export function Tree__PtiloSearchV3DefaultsStageState_build(
  props: { readonly testID?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const mode = signal<"tag" | "semantic" | "hybrid">("hybrid");

  return (
    <View
      testID={props.testID ?? "ptilo_settings_search_v3_defaults_stage"}
      accessibilityLabel="搜索默认策略预览"
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
        搜索默认策略预览
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Button
          variant={mode() === "tag" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="选择精确标签搜索策略"
          accessibilityState={{ selected: mode() === "tag" }}
          onPress={() => mode.set("tag")}
        >
          精确标签
        </Button>
        <Button
          variant={mode() === "semantic" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="选择语义检索搜索策略"
          accessibilityState={{ selected: mode() === "semantic" }}
          onPress={() => mode.set("semantic")}
        >
          语义检索
        </Button>
        <Button
          variant={mode() === "hybrid" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="选择混合模式搜索策略"
          accessibilityState={{ selected: mode() === "hybrid" }}
          onPress={() => mode.set("hybrid")}
        >
          混合模式
        </Button>
      </View>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        {SEARCH_MODE_SUMMARY[mode()]}
      </Text>
    </View>
  );
}

export function Tree_PtiloAiShieldAndMediaStage_build(
  props: {
    readonly aiShieldEnabled?: boolean;
    readonly onToggleAiShield?: (enabled: boolean) => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const enabled = () => props.aiShieldEnabled !== false;

  return (
    <View
      testID={props.testID ?? "ptilo_ai_shield_and_media_stage"}
      accessibilityLabel="AI 作品盾与媒体过滤"
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
      }}
    >
      <View style={{ flex: 1, flexShrink: 1, rowGap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
          AI 作品盾与媒体过滤
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          自动识别并折叠或隐藏已标记为 AI 生成的媒体条目
        </Text>
      </View>
      <Switch
        checked={enabled()}
        accessibilityLabel="AI 作品盾"
        accessibilityState={{ checked: enabled() }}
        onChange={(event) => props.onToggleAiShield?.(event.checked)}
      />
    </View>
  );
}
