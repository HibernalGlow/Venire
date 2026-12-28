/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_outline_catalog.dart`.
 *
 * Subsection outline catalog listing for Ptilo settings.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSettingSubsectionItem {
  readonly id: string;
  readonly title: string;
  readonly onPress?: () => void;
}

export interface PtiloSettingSubsectionsProps {
  readonly items?: readonly PtiloSettingSubsectionItem[];
  readonly emptyLabel?: string;
}

export function Tree_ptiloSettingSubsectionsFor(
  props: PtiloSettingSubsectionsProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const items = props.items ?? [];

  if (items.length === 0) {
    return (
      <View style={{ paddingVertical: 4 }}>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.emptyLabel ?? "暂无子分区"}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      {items.map((item) => (
        <View
          key={item.id}
          role="button"
          onPress={item.onPress}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 12,
            backgroundColor: theme().colors.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "500", color: theme().colors.onSurface }}>
            {item.title}
          </Text>
        </View>
      ))}
    </View>
  );
}
