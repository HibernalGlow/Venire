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
  const caption = props.caption?.trim() || "傍晚六点的防波堤，风声穿过旧灯塔。";
  const textLength = props.textLength ?? 12400;
  const artistName = props.artistName?.trim() || "作者";

  const heroCard = (
    <Card
      variant="filled"
      radius={22}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 14, flexDirection: "column", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
          <View
            style={() => ({
              width: 72,
              height: 96,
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
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={() => ({ fontSize: 18, fontWeight: "800", color: theme().scheme.onSurface })}>
              {props.title?.trim() || "未命名小说"}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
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

        <Show when={() => Boolean(props.seriesTitle?.trim())}>
          <Pressable
            onPress={() => props.onOpenSeries?.()}
            style={() => ({
              alignSelf: "flex-start",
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
            <Text style={() => ({ fontSize: 12, fontWeight: "700", color: theme().scheme.onTertiaryContainer })}>
              {`系列 · 《${props.seriesTitle ?? ""}》`}
            </Text>
            <DetailGlyph
              name="chevronRight"
              size={14}
              color={() => theme().scheme.onTertiaryContainer}
            />
          </Pressable>
        </Show>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Chip variant="assist" label={`${textLength} 字`} />
          <Chip variant="assist" label={`收藏 ${bookmarkCount()}`} />
          <Show when={() => Boolean(props.id)}>
            <Chip variant="assist" label={`#${props.id}`} />
          </Show>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ flex: 1 }}>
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
      <View style={{ padding: 12, gap: 8 }}>
        <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
          标签
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={tags} key={(tag, idx) => `novel_tag_${tag}_${idx}`}>
            {(tag) => (
              <Chip variant="assist" label={tag} onPress={() => props.onTapTag?.(tag)} />
            )}
          </Each>
        </View>
      </View>
    </Card>
  );

  const captionCard = (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            简介
          </Text>
          <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
            {`${caption.length} 字`}
          </Text>
        </View>
        <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
          {caption}
        </Text>
      </View>
    </Card>
  );

  return (
    <View style={{ padding: 14, flexDirection: "column", gap: 10 }}>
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
