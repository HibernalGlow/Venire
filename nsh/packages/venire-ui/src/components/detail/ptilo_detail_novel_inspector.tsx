// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_novel_inspector.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface NovelInspectorProps {
  readonly id?: string;
  readonly title?: string;
  readonly artistName?: string;
  readonly seriesTitle?: string;
  readonly caption?: string;
  readonly tags?: readonly string[];
  readonly textLength?: number;
  readonly bookmarkCount?: number;
  readonly isBookmarked?: boolean;
  readonly isFollowed?: boolean;
  readonly isPhone?: boolean;
  readonly onStartReading?: () => void;
  readonly onOpenArtist?: () => void;
  readonly onOpenSeries?: () => void;
  readonly onToggleFollow?: () => void;
  readonly onToggleBookmark?: () => void;
  readonly onTapTag?: (tag: string) => void;
  readonly onPinToBubble?: () => void;
  readonly onClose?: () => void;
}

export function PtiloNovelInspectorPane(props: NovelInspectorProps) {
  const theme = useVenireExpressiveTheme();
  const localFollowed = signal(Boolean(props.isFollowed));
  const localBookmarked = signal(Boolean(props.isBookmarked));
  const followed = () =>
    props.isFollowed !== undefined ? Boolean(props.isFollowed) : localFollowed();
  const bookmarked = () =>
    props.isBookmarked !== undefined ? Boolean(props.isBookmarked) : localBookmarked();
  const bookmarkCount = () => {
    const base = props.bookmarkCount ?? 0;
    if (props.isBookmarked !== undefined) return base;
    return Math.max(0, base + (localBookmarked() ? 1 : 0));
  };
  const handleToggleFollow = () => {
    if (props.isFollowed === undefined) {
      localFollowed.set(!localFollowed());
    }
    props.onToggleFollow?.();
  };
  const handleToggleBookmark = () => {
    if (props.isBookmarked === undefined) {
      localBookmarked.set(!localBookmarked());
    }
    props.onToggleBookmark?.();
  };
  const tags = props.tags ?? [];
  const rawCaption = props.caption?.trim() ?? "";
  const textLength = props.textLength ?? 0;
  const artistName = props.artistName?.trim() || "未知作者";
  const seriesTitle = props.seriesTitle?.trim() ?? "";

  const heroCard = (
    <Card
      variant="filled"
      radius={22}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 14, flexDirection: "column", gap: 10, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, minWidth: 0 }}>
          <View
            accessibilityLabel="小说封面"
            style={() => ({
              width: 72,
              height: 96,
              flexShrink: 0,
              borderRadius: 18,
              alignItems: "center",
              justifyContent: "flex-end",
              paddingBottom: 6,
              backgroundColor: theme().scheme.secondaryContainer,
            })}
          >
            <View
              style={() => ({
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: theme().scheme.inverseSurface,
              })}
            >
              <Text style={() => ({ fontSize: 10, fontWeight: "600", color: theme().scheme.inverseOnSurface })}>
                封面
              </Text>
            </View>
          </View>
          <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 6 }}>
            <Text
              style={() => ({
                fontSize: 18,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().scheme.onSurface,
              })}
            >
              {props.title?.trim() || "未命名小说"}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
              <Chip
                variant="assist"
                label={artistName}
                onPress={() => props.onOpenArtist?.()}
              />
              <Chip
                variant="filter"
                selected={followed()}
                label={followed() ? "已关注" : "+ 关注"}
                onPress={handleToggleFollow}
              />
            </View>
          </View>
        </View>

        <Show when={() => Boolean(seriesTitle)}>
          <Pressable
            role="button"
            accessibilityLabel={`查看系列：${seriesTitle}`}
            accessibilityState={{ disabled: false }}
            onPress={() => props.onOpenSeries?.()}
            style={() => ({
              alignSelf: "flex-start",
              maxWidth: "100%",
              flexShrink: 1,
              paddingHorizontal: 11,
              paddingVertical: 6,
              borderRadius: 999,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: theme().scheme.tertiaryContainer,
            })}
          >
            <DetailGlyph
              name="book"
              size={14}
              color={() => theme().scheme.onTertiaryContainer}
            />
            <Text
              style={() => ({
                flexShrink: 1,
                minWidth: 0,
                fontSize: 12,
                fontWeight: "700",
                color: theme().scheme.onTertiaryContainer,
              })}
            >
              {`系列 · 《${seriesTitle}》`}
            </Text>
            <DetailGlyph
              name="chevronRight"
              size={14}
              color={() => theme().scheme.onTertiaryContainer}
            />
          </Pressable>
        </Show>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
          <Chip variant="assist" label={textLength > 0 ? `${textLength} 字` : "字数未知"} />
          <Chip variant="assist" label={`收藏 ${bookmarkCount()}`} />
          <Show when={() => Boolean(props.id)}>
            <Chip variant="assist" label={`作品 #${props.id}`} />
          </Show>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, minWidth: 0 }}>
          <View style={{ flex: 1, minWidth: 120 }}>
            <Button variant="filled" onPress={() => props.onStartReading?.()}>
              开始阅读
            </Button>
          </View>
          <Button variant="tonal" onPress={handleToggleBookmark}>
            {bookmarked() ? "已收藏" : "收藏"}
          </Button>
          <Show when={() => Boolean(props.onPinToBubble)}>
            <Button variant="outlined" onPress={() => props.onPinToBubble?.()}>
              气泡
            </Button>
          </Show>
        </View>
      </View>
    </Card>
  );

  const tagsCard = (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, gap: 8, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            标签
          </Text>
          <Show when={() => tags.length > 0}>
            <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
              {`${tags.length} 个`}
            </Text>
          </Show>
        </View>
        <Show
          when={() => tags.length > 0}
          fallback={
            <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
              暂无标签
            </Text>
          }
        >
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
            <Each of={tags} key={(tag, idx) => `novel_tag_${tag}_${idx}`}>
              {(tag) => (
                <Chip variant="assist" label={tag} onPress={() => props.onTapTag?.(tag)} />
              )}
            </Each>
          </View>
        </Show>
      </View>
    </Card>
  );

  const captionCard = (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, gap: 8, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            简介
          </Text>
          <Show when={() => Boolean(rawCaption)}>
            <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
              {`${rawCaption.length} 字`}
            </Text>
          </Show>
        </View>
        <Show
          when={() => Boolean(rawCaption)}
          fallback={
            <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
              暂无简介
            </Text>
          }
        >
          <Text style={() => ({ fontSize: 13, flexShrink: 1, color: theme().scheme.onSurface })}>
            {rawCaption}
          </Text>
        </Show>
      </View>
    </Card>
  );

  return (
    <View
      style={() => ({
        padding: 14,
        flexDirection: "column",
        gap: 10,
        minWidth: 0,
        backgroundColor: theme().scheme.surface,
      })}
    >
      <Show when={() => Boolean(props.onClose)}>
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <Button variant="text" onPress={() => props.onClose?.()}>
            返回
          </Button>
        </View>
      </Show>
      {heroCard}
      {tagsCard}
      {captionCard}
    </View>
  );
}

export function Tree_PtiloNovelInspectorPane_build(props: NovelInspectorProps) {
  return <PtiloNovelInspectorPane {...props} />;
}

export function Tree_PtiloNovelInspectorPane_build_buildContent(
  props: NovelInspectorProps,
) {
  return <PtiloNovelInspectorPane {...props} />;
}
