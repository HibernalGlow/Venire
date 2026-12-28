/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_search_ai_stage.dart`.
 *
 * Search v3 defaults preview stage and AI shield & media preview stage.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloSearchV3DefaultsStageState_build(
  props: { readonly testID?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const mode = signal<"tag" | "semantic" | "hybrid">("hybrid");

  return (
    <View
      testID={props.testID ?? "ptilo_settings_search_v3_defaults_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
        搜索默认策略预览
      </Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Button
          variant={mode() === "tag" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          onPress={() => mode.set("tag")}
        >
          精确标签
        </Button>
        <Button
          variant={mode() === "semantic" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          onPress={() => mode.set("semantic")}
        >
          语义检索
        </Button>
        <Button
          variant={mode() === "hybrid" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          onPress={() => mode.set("hybrid")}
        >
          混合模式
        </Button>
      </View>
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

  return (
    <View
      testID={props.testID ?? "ptilo_ai_shield_and_media_stage"}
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
      <View style={{ flexShrink: 1, rowGap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          AI 作品盾与媒体过滤
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          自动识别并折叠或隐藏已标记为 AI 生成的媒体条目
        </Text>
      </View>
      <Switch
        checked={props.aiShieldEnabled !== false}
        accessibilityLabel="AI 作品盾"
        onChange={(event) => props.onToggleAiShield?.(event.checked)}
      />
    </View>
  );
}
