/**
 * Extracted secondary feature dialogs from `ptilo_settings_feature_dialog_parts.tsx`.
 *
 * Feature dialogs aligned with original Ptilo sheets:
 * - Ranking Time Machine date picker (`Tree_showPtiloRankingDatePickerDialog`)
 * - Recommended Artists dialog (`Tree_showPtiloRecommendedArtistsDialog`)
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloRankingDatePickerDialogProps {
  readonly scope?: Scope;
  readonly currentDate?: string;
  readonly onDateSelected?: (isoDate: string) => void;
  readonly onCancel?: () => void;
}

export function Tree_showPtiloRankingDatePickerDialog(
  props: PtiloRankingDatePickerDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const initialPreset = signal(props.currentDate ?? "2026-12-28");
  const presets = [
    { label: "今日", value: "2026-12-28" },
    { label: "昨日", value: "2026-12-27" },
    { label: "7天前", value: "2026-12-21" },
    { label: "30天前", value: "2026-11-28" },
    { label: "1年前", value: "2025-12-28" },
    { label: "5年前", value: "2021-12-28" },
  ];
  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  return (
    <View
      accessibilityLabel="排行榜时光机对话框"
      style={{
        padding: 20,
        borderRadius: 28,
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
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 18,
              fontWeight: "800",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            排行榜时光机
          </Text>
          <Text
            style={{
              fontSize: 11,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            选择任意历史日期查看当日 Pixiv 榜单
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().colors.primaryContainer,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "800", color: theme().colors.onPrimaryContainer }}>
            {initialPreset()}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {presets.map((preset) => {
          const active = initialPreset() === preset.value;
          return (
            <View
              key={preset.label}
              role="button"
              accessibilityLabel={`选择${preset.label}榜单`}
              accessibilityState={{ selected: active }}
              onPress={() => initialPreset.set(preset.value)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: active
                  ? theme().colors.primary
                  : theme().colors.surfaceContainerHigh,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: active ? theme().colors.onPrimary : theme().colors.onSurface,
                }}
              >
                {preset.label}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {weekdays.map((day) => (
          <Text key={day} style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
            {day}
          </Text>
        ))}
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Button
          variant="text"
          accessibilityLabel="回到今日榜单"
          onPress={() => initialPreset.set("2026-12-28")}
          label="回今天"
        />
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8 }}>
          <Button
            variant="text"
            accessibilityLabel="取消选择日期"
            onPress={props.onCancel}
            label="取消"
          />
          <Button
            variant="filled"
            accessibilityLabel={`前往 ${initialPreset()} 榜单`}
            onPress={() => props.onDateSelected?.(initialPreset())}
            label="穿越前往"
          />
        </View>
      </View>
    </View>
  );
}

export interface PtiloRecommendedArtistsDialogProps {
  readonly scope?: Scope;
  readonly onClose?: () => void;
  readonly onSelectArtwork?: (id: string) => void;
}

export function Tree_showPtiloRecommendedArtistsDialog(
  props: PtiloRecommendedArtistsDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const artists = [
    { name: "街子まき", handle: "@machiko", count: 6 },
    { name: "sheep", handle: "@sheep_art", count: 6 },
    { name: "チャイ", handle: "@chai_illust", count: 6 },
    { name: "汐月", handle: "@shizuki", count: 6 },
  ];

  return (
    <View
      accessibilityLabel="推荐画师对话框"
      style={{
        padding: 20,
        borderRadius: 28,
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
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 18,
              fontWeight: "800",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            推荐画师
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {`每位画师展示 6 张作品 · 共 ${artists.length} 位`}
          </Text>
        </View>
        <Button
          variant="tonal"
          accessibilityLabel="关闭推荐画师对话框"
          onPress={props.onClose}
          label="关闭"
        />
      </View>

      <View style={{ rowGap: 10 }}>
        {artists.map((artist) => (
          <View
            key={artist.handle}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 18,
              backgroundColor: theme().colors.surfaceBright,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 10,
            }}
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 14,
                backgroundColor: theme().colors.primaryContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: "800", color: theme().colors.onPrimaryContainer }}>
                {artist.name.slice(0, 1)}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0, rowGap: 1 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: theme().colors.onSurface,
                  flexShrink: 1,
                }}
              >
                {artist.name}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  color: theme().colors.onSurfaceVariant,
                  flexShrink: 1,
                }}
              >
                {`${artist.handle} · ${artist.count} 张作品`}
              </Text>
            </View>
            <SettingsGlyph name="chevron_right" size={16} color={theme().colors.onSurfaceVariant} />
          </View>
        ))}
      </View>
    </View>
  );
}
