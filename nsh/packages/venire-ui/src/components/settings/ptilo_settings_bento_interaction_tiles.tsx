/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_bento_interaction_tiles.dart`.
 *
 * Expressive Bento interaction tiles for Quick Review, Card Stack Review,
 * Notifications Pulse Hub, and Gesture Commands.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloQuickReviewBentoTileProps {
  readonly scope?: Scope;
  readonly autoAdvance?: boolean;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloQuickReviewBentoTile_build(
  props: PtiloQuickReviewBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const autoAdvance = props.autoAdvance ?? true;
  const selected = props.selected ?? false;

  return (
    <View
      role="button"
      onPress={props.onPress}
      style={{
        padding: 14,
        borderRadius: 24,
        backgroundColor: theme().colors.secondaryContainer,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : "transparent",
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <SettingsGlyph name="style" size={20} color={theme().colors.onSecondaryContainer} />
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: theme().colors.surface,
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: "700", color: theme().colors.onSurface }}>
            {autoAdvance ? "自动下一批" : "手动切批"}
          </Text>
        </View>
      </View>
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSecondaryContainer }}>
          快速回顾
        </Text>
        <Text style={{ fontSize: 11, color: theme().colors.onSecondaryContainer, opacity: 0.8 }}>
          {autoAdvance ? "完成后自动切入下一批" : "手动切换回顾批次"}
        </Text>
      </View>
    </View>
  );
}

export interface PtiloStackReviewBentoTileProps {
  readonly scope?: Scope;
  readonly stackEnabled?: boolean;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloStackReviewBentoTile_build(
  props: PtiloStackReviewBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const enabled = props.stackEnabled ?? true;
  const selected = props.selected ?? false;

  return (
    <View
      role="button"
      onPress={props.onPress}
      style={{
        padding: 14,
        borderRadius: 24,
        backgroundColor: theme().colors.tertiaryContainer,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.tertiary : "transparent",
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <SettingsGlyph name="layers" size={20} color={theme().colors.onTertiaryContainer} />
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: enabled ? theme().colors.tertiary : theme().colors.surface,
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: "700",
              color: enabled ? theme().colors.onTertiary : theme().colors.onSurfaceVariant,
            }}
          >
            {enabled ? "已启用" : "未启用"}
          </Text>
        </View>
      </View>
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onTertiaryContainer }}>
          卡片栈回顾
        </Text>
        <Text style={{ fontSize: 11, color: theme().colors.onTertiaryContainer, opacity: 0.8 }}>
          空间堆叠与弹簧阻尼
        </Text>
      </View>
    </View>
  );
}

export interface PtiloPulseHubBentoTileProps {
  readonly scope?: Scope;
  readonly pulseEnabled?: boolean;
  readonly pulseAuto?: boolean;
  readonly pulseInterval?: number;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloPulseHubBentoTile_build(
  props: PtiloPulseHubBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const enabled = props.pulseEnabled ?? true;
  const auto = props.pulseAuto ?? true;
  const interval = props.pulseInterval ?? 5;
  const selected = props.selected ?? false;
  const badge = !enabled ? "已关闭" : auto ? `轮播 ${interval}s` : "已启用";

  return (
    <View
      role="button"
      onPress={props.onPress}
      style={{
        padding: 14,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <SettingsGlyph name="notifications" size={20} color={enabled ? theme().colors.primary : theme().colors.onSurfaceVariant} />
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: enabled ? theme().colors.primaryContainer : theme().colors.surfaceContainerHighest,
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: "700",
              color: enabled ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant,
            }}
          >
            {badge}
          </Text>
        </View>
      </View>
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSurface }}>
          通知与脉搏中枢
        </Text>
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          微胶囊与轮播提醒
        </Text>
      </View>
    </View>
  );
}

export interface PtiloGestureCommandsBentoTileProps {
  readonly scope?: Scope;
  readonly bindingCount?: number;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloGestureCommandsBentoTile_build(
  props: PtiloGestureCommandsBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const count = props.bindingCount ?? 0;
  const selected = props.selected ?? false;

  return (
    <View
      role="button"
      onPress={props.onPress}
      style={{
        padding: 14,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <SettingsGlyph name="gesture" size={20} color={theme().colors.primary} />
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: theme().colors.primaryContainer,
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: "700", color: theme().colors.onPrimaryContainer }}>
            {`已绑定 ${count}`}
          </Text>
        </View>
      </View>
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSurface }}>
          手势命令
        </Text>
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          单笔轨迹 · 右键触发与录制
        </Text>
      </View>
    </View>
  );
}
