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
  readonly disabled?: boolean;
  readonly onPress?: () => void;
}

export interface PtiloSettingSubsectionsProps {
  readonly items?: readonly PtiloSettingSubsectionItem[];
  readonly selectedId?: string;
  readonly emptyLabel?: string;
  readonly isLoading?: boolean;
  readonly errorMessage?: string;
  readonly onRetry?: () => void;
}

export function Tree_ptiloSettingSubsectionsFor(
  props: PtiloSettingSubsectionsProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const items = props.items ?? [];

  if (props.isLoading) {
    return (
      <View
        accessibilityLabel="正在加载子分区"
        style={{ paddingVertical: 6, minWidth: 0 }}
      >
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          正在加载子分区…
        </Text>
      </View>
    );
  }

  if (props.errorMessage) {
    return (
      <View
        accessibilityLabel={`加载子分区失败：${props.errorMessage}`}
        style={{
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 12,
          backgroundColor: theme().colors.surfaceContainerLow,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          rowGap: 6,
          minWidth: 0,
        }}
      >
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          {props.errorMessage}
        </Text>
        {props.onRetry ? (
          <View
            role="button"
            accessibilityLabel="重试加载子分区"
            onPress={props.onRetry}
            style={{
              alignSelf: "flex-start",
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: theme().colors.primary,
              flexShrink: 0,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.primary }}>
              重试
            </Text>
          </View>
        ) : null}
      </View>
    );
  }

  if (items.length === 0) {
    const emptyText = props.emptyLabel ?? "暂无子分区，可切换其他设置分类查看";
    return (
      <View
        accessibilityLabel={emptyText}
        style={{ paddingVertical: 4, minWidth: 0 }}
      >
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          {emptyText}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flexDirection: "column", rowGap: 6, minWidth: 0 }}>
      {items.map((item) => {
        const selected = props.selectedId === item.id;
        const disabled = Boolean(item.disabled || !item.onPress);
        return (
          <View
            key={item.id}
            role="button"
            accessibilityLabel={item.title}
            accessibilityState={{ selected, disabled }}
            onPress={disabled ? undefined : item.onPress}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: theme().colors.surfaceContainerLow,
              borderWidth: 1,
              borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
              opacity: disabled ? 0.6 : 1,
              minWidth: 0,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: selected ? "600" : "500",
                color: selected ? theme().colors.primary : theme().colors.onSurface,
                flexShrink: 1,
              }}
            >
              {item.title}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
