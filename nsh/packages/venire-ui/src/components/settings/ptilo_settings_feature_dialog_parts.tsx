/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_feature_dialog_parts.dart`.
 *
 * Feature dialogs aligned with original Ptilo sheets:
 * - Artist dialog (`Tree_showPtiloArtistDialog`)
 * - Prime Tags catalog dialog (`Tree_showPtiloPrimeTagsDialog`)
 * - Ranking Time Machine date picker (`Tree_showPtiloRankingDatePickerDialog`)
 * - Recommended Artists dialog (`Tree_showPtiloRecommendedArtistsDialog`)
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloArtistDialogArtwork {
  readonly id: string;
  readonly title: string;
  readonly pageCount?: number;
  readonly bookmarkCount?: number;
}

export interface PtiloArtistDialogProps {
  readonly scope?: Scope;
  readonly artistId?: string;
  readonly artistName?: string;
  readonly handle?: string;
  readonly bio?: string;
  readonly initialFollowed?: boolean;
  readonly artworks?: readonly PtiloArtistDialogArtwork[];
  readonly onClose?: () => void;
  readonly onSelectArtwork?: (id: string) => void;
}

export function Tree_showPtiloArtistDialog(
  props: PtiloArtistDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const followed = signal(props.initialFollowed ?? true);
  const activeTab = signal(0);
  const artistName = props.artistName ?? "街子まき";
  const artistId = props.artistId ?? "10086";
  const handle = props.handle ?? "@machiko_art";
  const bio =
    props.bio ?? "自由插画师，专注透明感海岸风景与少女日常插画。约稿与委托请看置顶说明。";
  const works: readonly PtiloArtistDialogArtwork[] = props.artworks ?? [
    { id: "w1", title: "夏末海岸线" },
    { id: "w2", title: "午后窗边" },
    { id: "w3", title: "雨夜街角" },
    { id: "w4", title: "晴空电车" },
  ];

  const tabs = [
    { id: 0, label: `插画/漫画 (${works.length})` },
    { id: 1, label: "小说" },
    { id: 2, label: "画师收藏 (0)" },
  ];

  return (
    <View
      style={{
        padding: 20,
        borderRadius: 28,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 12 }}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 18,
            backgroundColor: theme().colors.primaryContainer,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "800", color: theme().colors.onPrimaryContainer }}>
            {artistName.slice(0, 1) || "A"}
          </Text>
        </View>
        <View style={{ flex: 1, rowGap: 2 }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: theme().colors.onSurface }}>
            {artistName}
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            {`UID ${artistId} · ${handle} · 插画 128 · 关注 0`}
          </Text>
        </View>
        <Button
          variant="tonal"
          onPress={() => followed.set(!followed())}
          label={followed() ? "已关注 ✓" : "关注"}
        />
        <Button variant="tonal" onPress={props.onClose} label="关闭" />
      </View>

      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>{bio}</Text>

      <View style={{ flexDirection: "row", columnGap: 6 }}>
        {tabs.map((tab) => {
          const isActive = activeTab() === tab.id;
          return (
            <View
              key={tab.id}
              role="button"
              onPress={() => activeTab.set(tab.id)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 999,
                alignItems: "center",
                backgroundColor: isActive
                  ? theme().colors.primaryContainer
                  : theme().colors.surfaceContainerHigh,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: isActive
                    ? theme().colors.onPrimaryContainer
                    : theme().colors.onSurfaceVariant,
                }}
              >
                {tab.label}
              </Text>
            </View>
          );
        })}
      </View>

      {activeTab() === 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {works.map((work) => (
            <View
              key={work.id}
              role="button"
              onPress={() => props.onSelectArtwork?.(work.id)}
              style={{
                width: "48%",
                height: 110,
                borderRadius: 18,
                backgroundColor: theme().colors.surfaceContainerHigh,
                padding: 10,
                justifyContent: "flex-end",
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                {work.title}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
            暂无公开条目
          </Text>
        </View>
      )}
    </View>
  );
}

export interface PtiloPrimeTagItem {
  readonly tag: string;
  readonly zhName: string;
}

export interface PtiloPrimeTagsDialogProps {
  readonly scope?: Scope;
  readonly items?: readonly PtiloPrimeTagItem[];
  readonly onSelectTag?: (tag: string) => void;
}

export function Tree_showPtiloPrimeTagsDialog(
  props: PtiloPrimeTagsDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const items: readonly PtiloPrimeTagItem[] = props.items ?? [
    { tag: "オリジナル", zhName: "原创" },
    { tag: "風景", zhName: "风景" },
    { tag: "女の子", zhName: "女孩子" },
    { tag: "水着", zhName: "泳装" },
  ];

  return (
    <View
      style={{
        padding: 20,
        borderRadius: 28,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 14,
      }}
    >
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 18, fontWeight: "800", color: theme().colors.onSurface }}>
          热度标签目录
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {`精选 ${items.length} 个离线策展主题标签`}
        </Text>
      </View>

      <View
        style={{
          height: 44,
          paddingHorizontal: 14,
          borderRadius: 999,
          backgroundColor: theme().colors.surfaceContainerHigh,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
        }}
      >
        <SettingsGlyph name="search" size={16} color={theme().colors.onSurfaceVariant} />
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          搜索标签或译名...
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {items.map((item, idx) => {
          const swatchBg =
            idx === 1
              ? theme().colors.tertiaryContainer
              : idx === 2
                ? theme().colors.primaryContainer
                : theme().colors.secondaryContainer;
          return (
            <View
              key={item.tag}
              role="button"
              onPress={() => props.onSelectTag?.(item.tag)}
              style={{ width: "47%", rowGap: 6 }}
            >
              <View style={{ height: 56, flexDirection: "row", columnGap: 4 }}>
                <View style={{ flex: 1, borderRadius: 8, backgroundColor: swatchBg }} />
                <View
                  style={{
                    flex: 1,
                    borderRadius: 8,
                    backgroundColor: theme().colors.surfaceContainerHigh,
                  }}
                />
                <View
                  style={{
                    flex: 1,
                    borderRadius: 8,
                    backgroundColor: theme().colors.surfaceContainerHighest,
                  }}
                />
              </View>
              <View style={{ rowGap: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: theme().colors.onSurface }}>
                  {item.zhName}
                </Text>
                <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
                  {item.tag}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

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
      style={{
        padding: 20,
        borderRadius: 28,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flex: 1, rowGap: 2 }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: theme().colors.onSurface }}>
            排行榜时光机
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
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

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Button variant="text" onPress={() => initialPreset.set("2026-12-28")} label="回今天" />
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Button variant="text" onPress={props.onCancel} label="取消" />
          <Button
            variant="filled"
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
      style={{
        padding: 20,
        borderRadius: 28,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: theme().colors.onSurface }}>
            推荐画师
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {`每位画师展示 6 张作品 · 共 ${artists.length} 位`}
          </Text>
        </View>
        <Button variant="tonal" onPress={props.onClose} label="关闭" />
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
            <View style={{ flex: 1, rowGap: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: "800", color: theme().colors.onSurface }}>
                {artist.name}
              </Text>
              <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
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
