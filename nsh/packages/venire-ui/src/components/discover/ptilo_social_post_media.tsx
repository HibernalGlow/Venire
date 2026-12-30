// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_social_post_media.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__SocialMiniBadge_build(
  props: { readonly label?: string } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Badge
      inline
      label={props.label ?? "BADGE"}
      accessibilityLabel={props.label ?? "徽标"}
      containerColor={scheme().secondaryContainer}
      contentColor={scheme().onSecondaryContainer}
    />
  );
}

export function Tree__SocialPostBadges_build(
  props: { readonly badges?: readonly string[] } = {},
): VNode {
  const badges = props.badges ?? [];
  if (badges.length === 0) return <View style={{ display: "none" }} />;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
      {badges.map((badge) => <Tree__SocialMiniBadge_build label={badge} />)}
    </View>
  );
}

export function Tree__SocialPostCaptionBelow_build(
  props: { readonly caption?: string } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  if (!props.caption) return <View style={{ display: "none" }} />;
  return (
    <Text style={{ fontSize: 12.5, lineHeight: 18, color: scheme().onSurfaceVariant }}>
      {props.caption}
    </Text>
  );
}

export function Tree__SocialPostFooter_build(
  props: {
    readonly bookmarked?: boolean;
    readonly onToggleBookmark?: () => void;
    readonly onQuickDownload?: () => void;
  } = {},
): VNode {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", columnGap: 6 }}>
      {props.onQuickDownload ? (
        <Button variant="text" size="extraSmall" label="快捷下载" accessibilityLabel="快捷下载" onPress={props.onQuickDownload} />
      ) : null}
      <Button
        variant={props.bookmarked ? "tonal" : "text"}
        size="extraSmall"
        label={props.bookmarked ? "取消收藏" : "收藏"}
        accessibilityLabel={props.bookmarked ? "取消收藏" : "收藏"}
        onPress={() => props.onToggleBookmark?.()}
      />
    </View>
  );
}

export function Tree__SocialPostMediaState_build_buildImageTile(
  props: { readonly label?: string; readonly index?: number; readonly onPress?: () => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <View
      role="button"
      testID={`social_post_media_tile_${props.index ?? 0}`}
      accessibilityLabel={`媒体项 ${props.label ?? (props.index ?? 0) + 1}`}
      onPress={() => props.onPress?.()}
      style={{
        borderRadius: 12,
        padding: 14,
        backgroundColor: scheme().surfaceContainerHigh,
        alignItems: "center",
      }}
    >
      <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>{props.label ?? "暂无预览"}</Text>
    </View>
  );
}

export function Tree__SocialPostMediaState_build(
  props: {
    readonly items?: readonly string[];
    readonly badges?: readonly string[];
    readonly caption?: string;
    readonly collapsible?: boolean;
    readonly bookmarked?: boolean;
    readonly onOpenIndex?: (idx: number) => void;
    readonly onToggleBookmark?: () => void;
    readonly onQuickDownload?: () => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const collapsed = signal(false);
  const items = props.items ?? [];
  return (
    <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="社交帖子媒体" style={{ padding: 12, rowGap: 8 }}>
      <Tree__SocialPostBadges_build badges={props.badges} />
      {!collapsed() ? (
        <View style={{ rowGap: 6 }}>
          {items.map((lbl, idx) => <Tree__SocialPostMediaState_build_buildImageTile label={lbl} index={idx} onPress={() => props.onOpenIndex?.(idx)} />)}
        </View>
      ) : null}
      {props.collapsible && items.length > 0 ? (
        <View style={{ alignItems: "flex-start" }}>
          <Button
            variant="text"
            size="extraSmall"
            label={collapsed() ? "展开图片" : "收起图片"}
            accessibilityLabel={collapsed() ? "展开图片" : "收起图片"}
            onPress={() => collapsed.set(!collapsed())}
          />
        </View>
      ) : null}
      <Tree__SocialPostCaptionBelow_build caption={props.caption} />
      <Tree__SocialPostFooter_build
        bookmarked={props.bookmarked}
        onToggleBookmark={props.onToggleBookmark}
        onQuickDownload={props.onQuickDownload}
      />
    </Card>
  );
}
