/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_bento_interaction_tiles.dart`.
 *
 * Expressive Bento interaction tiles for Quick Review, Card Stack Review,
 * Notifications Pulse Hub, and Gesture Commands.
 */

import { Shape } from "nsh-m3";
import { withAlpha } from "./settings_tokens";
import { Canvas, Text, View, type JSX } from "nsh";
import { BentoTileSurface } from "../detail/bento_detail_surfaces_parity";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloQuickReviewBentoTileProps {
  readonly scope?: Scope;
  readonly autoAdvance?: boolean;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloQuickReviewBentoTile_build(
  props: PtiloQuickReviewBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const autoAdvance = props.autoAdvance ?? true;

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`快速回顾，${autoAdvance ? "完成后自动切入下一批" : "手动切换回顾批次"}`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.secondaryContainer}
      layout={{
        minWidth: 0,
        padding: 14,
        flex: 1,
        justifyContent: "space-between",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 6,
        }}
      >
        <View style={{ width: 62, height: 46, flexShrink: 0 }}>
          <View style={{ position: "absolute", left: 6, top: 5, width: 32, height: 40,
            borderRadius: 10, backgroundColor: theme().colors.tertiaryContainer, transform: [{rotate: "-10deg"}] }} />
          <View style={{ position: "absolute", left: 21, top: 2, width: 34, height: 42,
            alignItems: "center", justifyContent: "center", borderWidth: 2, borderRadius: 11,
            borderColor: theme().colors.secondaryContainer, backgroundColor: theme().colors.primary, transform: [{rotate: "7deg"}] }}>
            <Shape shape="cookie9Sided" size={20} containerColor="primaryContainer">
              <VenireGlyph name="check" size={12} color={() => theme().colors.onPrimaryContainer} />
            </Shape>
          </View>
        </View>
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            flexShrink: 1,
            backgroundColor: theme().colors.surface,
          }}
        >
          <Text
            style={{
              numberOfLines: 1,
              textOverflow: "ellipsis",
              fontSize: 10,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().colors.onSurface,
            }}
          >
            {autoAdvance ? "自动下一批" : "手动切批"}
          </Text>
        </View>
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
          }}
        >
          快速回顾
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
            opacity: 0.8,
          }}
        >
          {autoAdvance ? "完成后自动切入下一批" : "手动切换回顾批次"}
        </Text>
      </View>
    </BentoTileSurface>
  );
}

export interface PtiloStackReviewBentoTileProps {
  readonly scope?: Scope;
  readonly stackEnabled?: boolean;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloStackReviewBentoTile_build(
  props: PtiloStackReviewBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const enabled = props.stackEnabled ?? true;

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`卡片栈回顾，${enabled ? "已启用" : "未启用"}，空间堆叠与弹簧阻尼`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={withAlpha(theme().colors.tertiaryContainer, 0.72)}
      layout={{
        minWidth: 0,
        padding: 14,
        flex: 1,
        justifyContent: "space-between",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 6,
        }}
      >
        <View style={{ width: 56, height: 46, flexShrink: 0 }}>
          <View style={{ position: "absolute", left: 11, width: 34, height: 18, borderRadius: 7,
            backgroundColor: withAlpha(theme().colors.onTertiaryContainer, 0.18) }} />
          <View style={{ position: "absolute", top: 7, left: 6, width: 44, height: 22, borderRadius: 8,
            backgroundColor: withAlpha(theme().colors.tertiary, 0.45) }} />
          <View style={{ position: "absolute", top: 15, left: 1, width: 54, height: 28, borderRadius: 10,
            backgroundColor: theme().colors.tertiary }}>
            <View style={{ width: 20, height: 4, borderRadius: 2, marginLeft: 7, marginTop: 19, backgroundColor: theme().colors.onTertiary }} />
          </View>
        </View>
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            flexShrink: 1,
            backgroundColor: enabled ? theme().colors.tertiary : theme().colors.surface,
          }}
        >
          <Text
            style={{
              numberOfLines: 1,
              textOverflow: "ellipsis",
              fontSize: 10,
              fontWeight: "700",
              flexShrink: 1,
              color: enabled ? theme().colors.onTertiary : theme().colors.onSurfaceVariant,
            }}
          >
            {enabled ? "已启用" : "未启用"}
          </Text>
        </View>
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onTertiaryContainer,
          }}
        >
          卡片栈回顾
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onTertiaryContainer,
            opacity: 0.8,
          }}
        >
          空间堆叠与弹簧阻尼
        </Text>
      </View>
    </BentoTileSurface>
  );
}

export interface PtiloPulseHubBentoTileProps {
  readonly scope?: Scope;
  readonly pulseEnabled?: boolean;
  readonly pulseAuto?: boolean;
  readonly pulseInterval?: number;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloPulseHubBentoTile_build(
  props: PtiloPulseHubBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const enabled = props.pulseEnabled ?? true;
  const auto = props.pulseAuto ?? true;
  const interval = props.pulseInterval ?? 5;
  const badge = !enabled ? "已关闭" : auto ? `轮播 ${interval} 秒` : "已启用";

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`通知与脉搏中枢，${badge}，微胶囊与轮播提醒`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.surfaceContainerHigh}
      layout={{
        minWidth: 0,
        padding: 14,
        flex: 1,
        justifyContent: "space-between",
      }}
    >
      <View class="flex-row items-center gap-[8px]" style={{ height: 44, paddingHorizontal: 9,
        borderRadius: 16, backgroundColor: theme().colors.surfaceContainerLow }}>
        <Shape shape="sunny" size={24} containerColor={enabled ? "primaryContainer" : "surfaceContainerHighest"}>
          <VenireGlyph name="bell" size={14} color={() => enabled ? theme().colors.primary : theme().colors.onSurfaceVariant} />
        </Shape>
        <View class="flex-1 gap-[5px]">
          <View style={{ height: 6, borderRadius: 3, backgroundColor: theme().colors.primary }} />
          <View class="flex-row gap-[3px]">
            <View style={{ width: "40%", height: 4, borderRadius: 2, backgroundColor: theme().colors.outlineVariant }} />
            {[10, 4, 4].map((width, index) => <View style={{ width, height: 4, borderRadius: 2,
              backgroundColor: index ? theme().colors.outlineVariant : theme().colors.tertiary }} />)}
          </View>
        </View>
      </View>
      <View class="flex-row items-end gap-[6px]">
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text class="truncate" adjustsFontSizeToFit minimumFontScale={0.68} style={{ fontSize: 14, fontWeight: "800", color: theme().colors.onSurface }}>通知与脉搏中枢</Text>
          <Text class="truncate" style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>微胶囊与轮播提醒</Text>
        </View>
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            flexShrink: 1,
            backgroundColor: enabled ? theme().colors.primaryContainer : theme().colors.surfaceContainerHighest,
          }}
        >
          <Text
            style={{
              numberOfLines: 1,
              textOverflow: "ellipsis",
              fontSize: 10,
              fontWeight: "700",
              flexShrink: 1,
              color: enabled ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant,
            }}
          >
            {badge}
          </Text>
        </View>
      </View>
    </BentoTileSurface>
  );
}

export interface PtiloGestureCommandsBentoTileProps {
  readonly scope?: Scope;
  readonly bindingCount?: number;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloGestureCommandsBentoTile_build(
  props: PtiloGestureCommandsBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const count = props.bindingCount ?? 8;

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`手势命令，已绑 ${count} 项，单笔轨迹、右键触发与录制`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.surfaceContainerHigh}
      layout={{
        minWidth: 0,
        padding: 14,
        flex: 1,
        justifyContent: "space-between",
      }}
    >
      <View class="flex-row items-center gap-[8px]" style={{ height: 44, paddingHorizontal: 10,
        borderRadius: 16, backgroundColor: theme().colors.surfaceContainerLow }}>
        <Canvas class="flex-1 h-[32px]" draw={(cx, { width: w, height: h }) => {
          const { primary, tertiary } = theme().colors;
          cx.beginPath();
          cx.moveTo(w * 0.08, h * 0.72);
          cx.bezierCurveTo(w * 0.28, h * 0.08, w * 0.56, h * 0.14, w * 0.44, h * 0.68);
          cx.bezierCurveTo(w * 0.36, h * 0.96, w * 0.74, h * 0.92, w * 0.92, h * 0.28);
          cx.strokeStyle = withAlpha(primary, 0.22);
          cx.lineWidth = 6;
          cx.stroke();
          cx.strokeStyle = primary;
          cx.lineWidth = 2.6;
          cx.stroke();
          for (const [x, y, r, color] of [[0.08, 0.72, 3.2, tertiary], [0.92, 0.28, 3.6, primary]] as const) {
            cx.beginPath();
            cx.arc(w * x, h * y, r, 0, Math.PI * 2);
            cx.fillStyle = color;
            cx.fill();
          }
        }} />
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            flexShrink: 1,
            backgroundColor: theme().colors.primaryContainer,
          }}
        >
          <Text
            style={{
              numberOfLines: 1,
              textOverflow: "ellipsis",
              fontSize: 10,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().colors.onPrimaryContainer,
            }}
          >
            {`已绑 ${count} 项`}
          </Text>
        </View>
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          手势命令
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          单笔轨迹 · 右键触发与录制
        </Text>
      </View>
    </BentoTileSurface>
  );
}
