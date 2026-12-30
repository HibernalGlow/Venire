/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_browse_stage.dart`.
 *
 * Interactive browsing sandbox stage letting users click artwork cards to test
 * history tracking, private bookmarks, auto-follow artist, related insertion,
 * and scene-based bookmarked filtering.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloSandboxCardProps {
  readonly scope?: Scope;
  readonly seed?: number;
  readonly bookmarked?: boolean;
  readonly isPrivate?: boolean;
  readonly followed?: boolean;
  readonly viewed?: boolean;
  readonly relatedInserted?: boolean;
  readonly onView?: () => void;
  readonly onToggleBookmark?: () => void;
}

export function Tree__SandboxCard_build(
  props: PtiloSandboxCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const seed = props.seed ?? 0;
  const bookmarked = props.bookmarked ?? false;
  const cardLabel = props.relatedInserted ? "已插入相关作品" : `示例作品 ${seed + 1}`;
  const swatch =
    seed % 3 === 0
      ? theme().colors.primaryContainer
      : seed % 3 === 1
        ? theme().colors.secondaryContainer
        : theme().colors.tertiaryContainer;

  return (
    <View style={{ width: 108, maxWidth: "100%", flexShrink: 1, flexDirection: "column", rowGap: 4 }}>
      <View
        role="button"
        accessibilityLabel={`查看${cardLabel}`}
        accessibilityState={{ selected: Boolean(props.viewed) }}
        onPress={props.onView}
        style={{
          height: 68,
          borderRadius: 14,
          padding: 6,
          backgroundColor: swatch,
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 4 }}>
          {props.viewed ? (
            <View
              style={{
                paddingHorizontal: 5,
                paddingVertical: 1,
                borderRadius: 999,
                backgroundColor: theme().colors.surface,
              }}
            >
              <Text style={{ fontSize: 9, fontWeight: "700", color: theme().colors.onSurface }}>
                足迹
              </Text>
            </View>
          ) : <View />}
          {props.isPrivate ? (
            <SettingsGlyph name="lock" size={12} color={theme().colors.onSurface} />
          ) : null}
        </View>
        {props.followed ? (
          <View
            style={{
              alignSelf: "flex-start",
              paddingHorizontal: 5,
              paddingVertical: 1,
              borderRadius: 999,
              backgroundColor: theme().colors.primary,
            }}
          >
            <Text style={{ fontSize: 9, fontWeight: "700", color: theme().colors.onPrimary }}>
              已关注
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4, minWidth: 0 }}>
        <Text
          style={{
            flex: 1,
            flexShrink: 1,
            minWidth: 0,
            fontSize: 10,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.relatedInserted ? "已插入相关" : `示例 #${seed + 1}`}
        </Text>
        <View
          role="button"
          accessibilityLabel={bookmarked ? `取消收藏${cardLabel}` : `收藏${cardLabel}`}
          accessibilityState={{ selected: bookmarked }}
          onPress={props.onToggleBookmark}
          style={{ padding: 2, flexShrink: 0 }}
        >
          <SettingsGlyph
            name={bookmarked ? "favorite" : "favorite_border"}
            size={15}
            color={bookmarked ? theme().colors.primary : theme().colors.onSurfaceVariant}
          />
        </View>
      </View>
    </View>
  );
}

export function Tree__PtiloBrowseSandboxStageState__buildStageCard(props: {
  readonly scope?: Scope;
  readonly stage?: JSX.Element;
  readonly controls?: JSX.Element;
  readonly onReset?: () => void;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        padding: 14,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minWidth: 0 }}>
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <SettingsGlyph name="travel_explore" size={16} color={theme().colors.primary} />
          <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
              浏览行为交互沙盒
            </Text>
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
              点击卡片记录足迹，点击爱心验证收藏联动
            </Text>
          </View>
        </View>
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="重置浏览行为沙盒"
          onPress={() => props.onReset?.()}
        >
          重置
        </Button>
      </View>
      {props.stage ?? null}
      {props.controls ?? null}
    </View>
  );
}

export function Tree__PtiloBrowseSandboxStageState_build(props: {
  readonly scope?: Scope;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scene = signal<"rank" | "recommend" | "search">("recommend");
  const viewed = signal<number[]>([]);
  const bookmarked = signal<number[]>([1, 3]);
  const recordHistory = signal(true);
  const privateByDefault = signal(false);
  const allowUnbookmark = signal(true);
  const followOnBookmark = signal(false);
  const filterBookmarked = signal(false);
  const blockedNotice = signal(false);

  const cards = [0, 1, 2, 3];

  const reset = () => {
    viewed.set([]);
    bookmarked.set([1, 3]);
    blockedNotice.set(false);
  };

  const toggleBookmark = (seed: number) => {
    blockedNotice.set(false);
    const cur = bookmarked();
    if (cur.includes(seed)) {
      if (!allowUnbookmark()) {
        blockedNotice.set(true);
        return;
      }
      bookmarked.set(cur.filter((x) => x !== seed));
    } else {
      bookmarked.set([...cur, seed]);
    }
  };

  const visibleCards = () =>
    filterBookmarked() ? cards.filter((c) => !bookmarked().includes(c)) : cards;

  return (
    <View testID={props.testID ?? "ptilo_settings_browse_stage"}>
      <Tree__PtiloBrowseSandboxStageState__buildStageCard
        onReset={reset}
        stage={
          <View style={{ rowGap: 8 }}>
            {visibleCards().length === 0 ? (
              <View
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: theme().colors.surfaceContainer,
                  borderWidth: 1,
                  borderColor: theme().colors.outlineVariant,
                }}
              >
                <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
                  当前筛选下暂无作品，可关闭「隐藏已收藏」或点击重置。
                </Text>
              </View>
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {visibleCards().map((seed) => (
                  <Tree__SandboxCard_build
                    seed={seed}
                    bookmarked={bookmarked().includes(seed)}
                    isPrivate={privateByDefault() && bookmarked().includes(seed)}
                    followed={followOnBookmark() && bookmarked().includes(seed)}
                    viewed={viewed().includes(seed)}
                    onView={() => {
                      if (recordHistory() && !viewed().includes(seed)) {
                        viewed.set([...viewed(), seed]);
                      }
                    }}
                    onToggleBookmark={() => toggleBookmark(seed)}
                  />
                ))}
              </View>
            )}
            {blockedNotice() ? (
              <Text style={{ fontSize: 11, color: theme().colors.error, flexShrink: 1 }}>
                已禁止取消收藏，可在下方重新开启「允许取消收藏」。
              </Text>
            ) : null}
          </View>
        }
        controls={
          <View style={{ rowGap: 8 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {([
                ["rank", "榜单"],
                ["recommend", "推荐流"],
                ["search", "搜索"],
              ] as const).map(([key, label]) => (
                <Button
                  variant={scene() === key ? "filled" : "outlined"}
                  size="extraSmall"
                  shape="round"
                  accessibilityLabel={`切换场景为${label}`}
                  accessibilityState={{ selected: scene() === key }}
                  onPress={() => scene.set(key)}
                >
                  {label}
                </Button>
              ))}
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Button
                variant={recordHistory() ? "tonal" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel="切换记录足迹"
                accessibilityState={{ checked: recordHistory() }}
                onPress={() => recordHistory.set(!recordHistory())}
              >
                记录足迹
              </Button>
              <Button
                variant={privateByDefault() ? "tonal" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel="切换默认私密"
                accessibilityState={{ checked: privateByDefault() }}
                onPress={() => privateByDefault.set(!privateByDefault())}
              >
                默认私密
              </Button>
              <Button
                variant={allowUnbookmark() ? "tonal" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel="切换允许取消收藏"
                accessibilityState={{ checked: allowUnbookmark() }}
                onPress={() => allowUnbookmark.set(!allowUnbookmark())}
              >
                允许取消收藏
              </Button>
              <Button
                variant={followOnBookmark() ? "tonal" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel="切换自动关注画师"
                accessibilityState={{ checked: followOnBookmark() }}
                onPress={() => followOnBookmark.set(!followOnBookmark())}
              >
                自动关注画师
              </Button>
              <Button
                variant={filterBookmarked() ? "tonal" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel="切换隐藏已收藏"
                accessibilityState={{ checked: filterBookmarked() }}
                onPress={() => filterBookmarked.set(!filterBookmarked())}
              >
                隐藏已收藏
              </Button>
            </View>
          </View>
        }
      />
    </View>
  );
}
