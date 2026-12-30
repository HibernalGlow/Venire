/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_feature_dialog_parts.dart`.
 *
 * Feature dialogs aligned with original Ptilo sheets:
 * - Artist dialog (`Tree_showPtiloArtistDialog`)
 * - Prime Tags catalog dialog (`Tree_showPtiloPrimeTagsDialog`)
 * - Ranking Time Machine date picker (`Tree_showPtiloRankingDatePickerDialog`, re-exported)
 * - Recommended Artists dialog (`Tree_showPtiloRecommendedArtistsDialog`, re-exported)
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export {
  Tree_showPtiloRankingDatePickerDialog,
  Tree_showPtiloRecommendedArtistsDialog,
  type PtiloRankingDatePickerDialogProps,
  type PtiloRecommendedArtistsDialogProps,
} from "./ptilo_settings_feature_dialog_extra";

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
      accessibilityLabel={`${artistName} 画师详情对话框`}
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
          columnGap: 12,
          rowGap: 8,
        }}
      >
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
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 18,
              fontWeight: "800",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            {artistName}
          </Text>
          <Text
            style={{
              fontSize: 11,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {`UID ${artistId} · ${handle} · 插画 128 · 关注 0`}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6, flexShrink: 0 }}>
          <Button
            variant="tonal"
            accessibilityLabel={followed() ? `取消关注 ${artistName}` : `关注 ${artistName}`}
            onPress={() => followed.set(!followed())}
            label={followed() ? "已关注 ✓" : "关注"}
          />
          <Button
            variant="tonal"
            accessibilityLabel="关闭画师详情对话框"
            onPress={props.onClose}
            label="关闭"
          />
        </View>
      </View>

      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        {bio}
      </Text>

      <View style={{ flexDirection: "row", columnGap: 6 }}>
        {tabs.map((tab) => {
          const isActive = activeTab() === tab.id;
          return (
            <View
              key={tab.id}
              role="button"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
              onPress={() => activeTab.set(tab.id)}
              style={{
                flex: 1,
                minWidth: 0,
                paddingVertical: 8,
                paddingHorizontal: 6,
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
                  flexShrink: 1,
                }}
              >
                {tab.label}
              </Text>
            </View>
          );
        })}
      </View>

      {activeTab() === 0 ? (
        works.length > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {works.map((work) => (
              <View
                key={work.id}
                role="button"
                accessibilityLabel={`查看作品 ${work.title}`}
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
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                    flexShrink: 1,
                  }}
                >
                  {work.title}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={{ paddingVertical: 32, alignItems: "center" }}>
            <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
              暂无公开作品
            </Text>
          </View>
        )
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
      accessibilityLabel="热度标签目录对话框"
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
        <Text
          style={{
            fontSize: 18,
            fontWeight: "800",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          热度标签目录
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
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
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          搜索标签或译名...
        </Text>
      </View>

      {items.length > 0 ? (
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
                accessibilityLabel={`选择标签 ${item.zhName}（${item.tag}）`}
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
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "800",
                      color: theme().colors.onSurface,
                      flexShrink: 1,
                    }}
                  >
                    {item.zhName}
                  </Text>
                  <Text
                    style={{
                      fontSize: 10,
                      color: theme().colors.onSurfaceVariant,
                      flexShrink: 1,
                    }}
                  >
                    {item.tag}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={{ paddingVertical: 28, alignItems: "center" }}>
          <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
            暂无匹配标签
          </Text>
        </View>
      )}
    </View>
  );
}
