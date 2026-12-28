/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_local_ranking_preset_strip.dart`.
 *
 * Compact local ranking preset selector strip with sheet picker trigger.
 */

import { Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloLocalRankingPresetStripItem {
  readonly id: string;
  readonly name: string;
  readonly siteLabel?: string | null;
  readonly unreadNewCount?: number;
}

export interface PtiloLocalRankingPresetStripPickerProps {
  readonly open: boolean;
  readonly presetName: string;
  readonly onClose: () => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export interface PtiloLocalRankingPresetStripProps {
  readonly selected: PtiloLocalRankingPresetStripItem;
  readonly total: number;
  readonly countLabel?: string;
  readonly onOpenPicker: () => void;
  readonly testID?: string;
}

/** Adaptive picker sheet container matching `PtiloLocalRankingPresetStrip._openPicker`. */
export function Tree_PtiloLocalRankingPresetStrip__openPicker(
  props: PtiloLocalRankingPresetStripPickerProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (!props.open) return null;

  return (
    <View
      testID={props.testID ?? "local_ranking_preset_picker_sheet"}
      style={{
        padding: 16,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          {`切换榜单预设 · ${props.presetName}`}
        </Text>
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="关闭预设选择器"
          onPress={props.onClose}
        >
          完成
        </Button>
      </View>
      {props.children ?? null}
    </View>
  );
}

/** Compact strip showing the active ranking preset name, site metadata, and count. */
export function Tree_PtiloLocalRankingPresetStrip_build(
  props: PtiloLocalRankingPresetStripProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const metaParts = () => {
    const parts: string[] = [];
    if (props.selected.siteLabel) parts.push(props.selected.siteLabel);
    parts.push(props.countLabel ?? `${props.total} 项`);
    if ((props.selected.unreadNewCount ?? 0) > 0) {
      parts.push(`+${props.selected.unreadNewCount}`);
    }
    return parts.join(" · ");
  };

  return (
    <View
      role="button"
      testID={props.testID ?? "local_ranking_preset_strip_switch"}
      accessibilityLabel={`切换预设 ${props.selected.name}，${metaParts()}`}
      onPress={props.onOpenPicker}
      style={{
        minHeight: 44,
        paddingHorizontal: 12,
        borderRadius: 999,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
      }}
    >
      <Text style={{ fontSize: 14, color: theme().colors.primary }}>●</Text>
      <Text
        style={{
          flexGrow: 3,
          flexShrink: 1,
          fontSize: 14,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      >
        {props.selected.name}
      </Text>
      <Text
        style={{
          flexGrow: 2,
          flexShrink: 1,
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          textAlign: "right",
        }}
      >
        {metaParts()}
      </Text>
      <Text style={{ fontSize: 14, color: theme().colors.onSurfaceVariant }}>▾</Text>
    </View>
  );
}
