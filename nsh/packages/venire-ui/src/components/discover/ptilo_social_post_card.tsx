// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_social_post_card.dart
import { Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSocialPostData {
  readonly id: string;
  readonly title?: string;
  readonly authorName?: string;
  readonly authorHandle?: string;
  readonly kind?: "illust" | "manga" | "novel" | "ugoira" | "series";
  readonly seriesTitle?: string;
  readonly caption?: string;
  readonly followed?: boolean;
  readonly liked?: boolean;
  readonly previewLabel?: string;
}

export function Tree__SocialPostAuthor_build_subtitle(
  props: { readonly subtitle?: string } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
      {props.subtitle ?? ""}
    </Text>
  );
}

export function Tree__SocialPostAuthor_build_buildTrailingPills(
  props: { readonly followed?: boolean; readonly kindLabel?: string; readonly onToggleFollow?: () => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
      {props.kindLabel ? (
        <Badge inline label={props.kindLabel} accessibilityLabel={props.kindLabel} containerColor={scheme().surfaceContainerHigh} contentColor={scheme().onSurfaceVariant} />
      ) : null}
      {props.onToggleFollow ? (
        <Button
          variant={props.followed ? "outlined" : "tonal"}
          size="extraSmall"
          label={props.followed ? "已关注" : "关注"}
          accessibilityLabel={props.followed ? "取消关注作者" : "关注作者"}
          onPress={props.onToggleFollow}
        />
      ) : null}
    </View>
  );
}

export function Tree__SocialPostAuthor_build(
  props: {
    readonly authorName?: string;
    readonly subtitle?: string;
    readonly followed?: boolean;
    readonly kindLabel?: string;
    readonly onOpenAuthor?: () => void;
    readonly onToggleFollow?: () => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 10 }}>
      <View role="button" accessibilityLabel={`查看作者 ${props.authorName ?? ""}`} onPress={() => props.onOpenAuthor?.()} style={{ flex: 1, minWidth: 0, rowGap: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
          {props.authorName ?? "未知作者"}
        </Text>
        {props.subtitle ? <Tree__SocialPostAuthor_build_subtitle subtitle={props.subtitle} /> : null}
      </View>
      <Tree__SocialPostAuthor_build_buildTrailingPills
        followed={props.followed}
        kindLabel={props.kindLabel}
        onToggleFollow={props.onToggleFollow}
      />
    </View>
  );
}

function kindText(post?: PtiloSocialPostData): string {
  if (!post) return "插画作品";
  if (post.seriesTitle) return `系列 · ${post.seriesTitle}`;
  switch (post.kind) {
    case "series":
      return "系列作品";
    case "novel":
      return "小说作品";
    case "manga":
      return "漫画作品";
    case "ugoira":
      return "动图作品";
    default:
      return "插画作品";
  }
}

export function Tree_PtiloSocialIllustPost_build(
  props: {
    readonly post?: PtiloSocialPostData;
    readonly mediaSlot?: VNode;
    readonly onOpen?: (post: PtiloSocialPostData) => void;
    readonly onOpenAuthor?: (post: PtiloSocialPostData) => void;
    readonly onToggleFollow?: (post: PtiloSocialPostData) => void;
    readonly onToggleLike?: (post: PtiloSocialPostData) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const post = props.post;
  if (!post) {
    return (
      <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="暂无预览" style={{ padding: 14 }}>
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>暂无预览</Text>
      </Card>
    );
  }
  const subtitle = post.authorHandle ? `@${post.authorHandle.replace(/^@+/, "")}` : undefined;
  return (
    <Card
      testID={`social_illust_post_${post.id}`}
      variant="outlined"
      shape="large"
      containerColor={scheme().surfaceContainerLow}
      accessibilityLabel={post.title ?? kindText(post)}
      style={{ padding: 14, rowGap: 10 }}
    >
      <Tree__SocialPostAuthor_build
        authorName={post.authorName}
        subtitle={subtitle}
        followed={post.followed}
        kindLabel={kindText(post)}
        onOpenAuthor={() => props.onOpenAuthor?.(post)}
        onToggleFollow={() => props.onToggleFollow?.(post)}
      />
      {props.mediaSlot ? (
        props.mediaSlot
      ) : (
        <View
          role="button"
          accessibilityLabel={`打开作品 ${post.title ?? post.id}`}
          onPress={() => props.onOpen?.(post)}
          style={{ borderRadius: 12, padding: 14, backgroundColor: scheme().surfaceContainerHigh }}
        >
          <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
            {post.previewLabel ?? "暂无预览"}
          </Text>
        </View>
      )}
      {post.title ? <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>{post.title}</Text> : null}
      {post.caption ? <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>{post.caption}</Text> : null}
      <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 6 }}>
        <Button
          variant={post.liked ? "tonal" : "text"}
          size="extraSmall"
          label={post.liked ? "已收藏" : "收藏"}
          accessibilityLabel={post.liked ? "取消收藏" : "收藏作品"}
          onPress={() => props.onToggleLike?.(post)}
        />
      </View>
    </Card>
  );
}

export function Tree_PtiloCompactSocialPostTile_build(
  props: { readonly post?: PtiloSocialPostData; readonly onOpen?: (post: PtiloSocialPostData) => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const post = props.post;
  if (!post) {
    return (
      <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="暂无预览" style={{ padding: 10 }}>
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>暂无预览</Text>
      </Card>
    );
  }
  return (
    <Card
      testID={`compact_social_tile_${post.id}`}
      variant="outlined"
      shape="large"
      containerColor={scheme().surfaceContainerLow}
      accessibilityLabel={post.title ?? post.id}
      style={{ padding: 10, rowGap: 4 }}
    >
      <View role="button" accessibilityLabel={`打开 ${post.title ?? post.id}`} onPress={() => props.onOpen?.(post)} style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>{post.title ?? kindText(post)}</Text>
        <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>{post.authorName ?? "未知作者"}</Text>
      </View>
    </Card>
  );
}

export function Tree_PtiloCompactSocialPostGroup_build(
  props: { readonly posts?: readonly PtiloSocialPostData[]; readonly onOpen?: (post: PtiloSocialPostData) => void } = {},
): VNode {
  const posts = props.posts ?? [];
  return (
    <View style={{ width: "100%", rowGap: 8 }}>
      {posts.map((post) => <Tree_PtiloCompactSocialPostTile_build post={post} onOpen={props.onOpen} />)}
    </View>
  );
}
