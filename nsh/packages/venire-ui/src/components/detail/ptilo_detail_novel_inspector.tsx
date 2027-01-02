import { SystemMaterial } from "../chrome/system_material";
// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_novel_inspector.dart

import { Image, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { detailSchemeFromExpressiveColors } from "./detail_tokens";

export interface NovelInspectorProps {
  readonly id?: string;
  readonly title?: string;
  readonly coverUrl?: string | null;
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
  const material = SystemMaterial();
  const theme = useVenireExpressiveTheme();
  const scheme = () =>
    detailSchemeFromExpressiveColors(theme().colors, theme().isDark, theme().amoledBlack);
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
      containerColor="surfaceContainerLow"
    >
      <View style={{ padding: 14, flexDirection: "column", gap: 10, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, minWidth: 0 }}>
          <View
            accessibilityLabel="小说封面"
            style={{
              position: "relative",
              width: 72,
              height: 96,
              flexShrink: 0,
              borderRadius: 18,
              borderCurve: "continuous",
              overflow: "hidden",
              alignItems: "center",
              justifyContent: "flex-end",
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            {props.coverUrl?.trim() ? (
              <Image
                src={props.coverUrl!}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : null}
            <View
              style={{
                marginBottom: 6,
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: scheme().mediaScrim,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "600", color: scheme().onMediaScrim }}>
                封面
              </Text>
            </View>
          </View>
          <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 6 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().colors.onSurface,
              }}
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

        {seriesTitle ? (
          <View
            accessibilityLabel={`查看系列：${seriesTitle}`}
            accessibilityState={{ disabled: false }}
            onPress={() => props.onOpenSeries?.()}
            style={{
              cursor: "pointer",
              alignSelf: "flex-start",
              maxWidth: "100%",
              flexShrink: 1,
              paddingHorizontal: 11,
              paddingVertical: 6,
              borderRadius: 999,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: theme().colors.tertiaryContainer,
            }}
          >
            <DetailGlyph
              name="book"
              size={14}
              color={() => theme().colors.onTertiaryContainer}
            />
            <Text
              style={{
                flexShrink: 1,
                minWidth: 0,
                fontSize: 12,
                fontWeight: "700",
                color: theme().colors.onTertiaryContainer,
              }}
            >
              {`系列 · 《${seriesTitle}》`}
            </Text>
            <DetailGlyph
              name="chevronRight"
              size={14}
              color={() => theme().colors.onTertiaryContainer}
            />
          </View>
        ) : null}

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
          <Chip variant="assist" label={textLength > 0 ? `${textLength} 字` : "字数未知"} />
          <Chip variant="assist" label={`收藏 ${bookmarkCount()}`} />
          {props.id ? (
            <Chip variant="assist" label={`作品 #${props.id}`} />
          ) : null}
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
          {props.onPinToBubble ? (
            <Button variant="outlined" onPress={() => props.onPinToBubble?.()}>
              气泡
            </Button>
          ) : null}
        </View>
      </View>
    </Card>
  );

  const tagsCard = (
    <Card
      variant="filled"
      radius={20}
      containerColor="surfaceContainerLow"
    >
      <View style={{ padding: 12, gap: 8, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
            标签
          </Text>
          {tags.length > 0 ? (
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
              {`${tags.length} 个`}
            </Text>
          ) : null}
        </View>
        {tags.length > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
            {tags.map((tag) => (
              <Chip variant="assist" label={tag} onPress={() => props.onTapTag?.(tag)} />
            ))}
          </View>
        ) : (
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            暂无标签
          </Text>
        )}
      </View>
    </Card>
  );

  const captionCard = (
    <Card
      variant="filled"
      radius={20}
      containerColor="surfaceContainerLow"
    >
      <View style={{ padding: 12, gap: 8, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
            简介
          </Text>
          {rawCaption ? (
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
              {`${rawCaption.length} 字`}
            </Text>
          ) : null}
        </View>
        {rawCaption ? (
          <Text style={{ fontSize: 13, flexShrink: 1, color: theme().colors.onSurface }}>
            {rawCaption}
          </Text>
        ) : (
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            暂无简介
          </Text>
        )}
      </View>
    </Card>
  );

  return (
    <Scroll style={{ flex: 1, minHeight: 0, backgroundColor: material.paint("inspector", theme().colors.surface) }}>
      <View
        testID="ptilo_novel_inspector_pane"
        style={{
          padding: 14,
          flexDirection: "column",
          gap: 10,
          minWidth: 0,
          backgroundColor: material.detail(theme().colors.surface),
        }}
      >
        {props.onClose ? (
          <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
            <Button variant="text" onPress={() => props.onClose?.()}>
              返回
            </Button>
          </View>
        ) : null}
        {heroCard}
        {tagsCard}
        {captionCard}
      </View>
    </Scroll>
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
