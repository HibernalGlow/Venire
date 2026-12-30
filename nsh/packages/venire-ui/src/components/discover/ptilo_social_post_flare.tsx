// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_social_post_flare.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__FlareStatusHeader_build(
  props: {
    readonly authorName?: string;
    readonly authorHandle?: string;
    readonly timeLabel?: string;
    readonly followed?: boolean;
    readonly onToggleFollow?: () => void;
    readonly onOpenAuthor?: () => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const handle = (props.authorHandle ?? "").trim().replace(/^@+/, "");
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 10 }}>
      <View role="button" accessibilityLabel={`查看 ${props.authorName ?? handle}`} onPress={() => props.onOpenAuthor?.()} style={{ flex: 1, minWidth: 0, rowGap: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
          {props.authorName ?? (handle ? `@${handle}` : "未知作者")}
        </Text>
        <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
          {[handle ? `@${handle}` : "", props.timeLabel ?? "刚刚"].filter(Boolean).join(" · ")}
        </Text>
      </View>
      {props.onToggleFollow ? (
        <Button
          variant={props.followed ? "outlined" : "tonal"}
          size="extraSmall"
          label={props.followed ? "已关注" : "关注"}
          accessibilityLabel={props.followed ? "取消关注" : "关注"}
          onPress={props.onToggleFollow}
        />
      ) : null}
    </View>
  );
}

export function Tree__FlareCollapsibleBodyState_build(
  props: { readonly text?: string; readonly maxCollapsedChars?: number } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const expanded = signal(false);
  const full = props.text ?? "";
  const limit = props.maxCollapsedChars ?? 160;
  const needsCollapse = full.length > limit;
  const shown = () => (expanded() || !needsCollapse ? full : `${full.slice(0, limit)}…`);

  return (
    <View style={{ rowGap: 4 }}>
      <Text style={{ fontSize: 13.5, lineHeight: 20, color: scheme().onSurface }}>{shown()}</Text>
      {needsCollapse ? (
        <View style={{ alignItems: "flex-start" }}>
          <Button
            variant="text"
            size="extraSmall"
            label={expanded() ? "收起" : "展开全文"}
            accessibilityLabel={expanded() ? "收起正文" : "展开全文"}
            onPress={() => expanded.set(!expanded())}
          />
        </View>
      ) : null}
    </View>
  );
}

export function Tree__FlareMediaCollage__tile(
  props: { readonly label?: string; readonly index?: number; readonly onPress?: () => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <View
      role="button"
      testID={`flare_media_tile_${props.index ?? 0}`}
      accessibilityLabel={`预览媒体 ${props.label ?? (props.index ?? 0) + 1}`}
      onPress={() => props.onPress?.()}
      style={{
        flex: 1,
        minWidth: 0,
        borderRadius: 12,
        padding: 12,
        backgroundColor: scheme().surfaceContainerHigh,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Badge inline label={props.label ?? `P${(props.index ?? 0) + 1}`} accessibilityLabel={`媒体 ${props.label ?? ""}`} containerColor={scheme().secondaryContainer} contentColor={scheme().onSecondaryContainer} />
    </View>
  );
}

export function Tree__FlareMediaCollage_build(
  props: { readonly items?: readonly string[]; readonly onOpenIndex?: (idx: number) => void } = {},
): VNode {
  const items = (props.items ?? []).slice(0, 4);
  if (items.length === 0) return <View style={{ display: "none" }} />;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
      {items.map((lbl, idx) => <Tree__FlareMediaCollage__tile label={lbl} index={idx} onPress={() => props.onOpenIndex?.(idx)} />)}
    </View>
  );
}

export function Tree__FlareSocialPostCard_build(
  props: {
    readonly id?: string;
    readonly authorName?: string;
    readonly authorHandle?: string;
    readonly timeLabel?: string;
    readonly text?: string;
    readonly mediaLabels?: readonly string[];
    readonly followed?: boolean;
    readonly liked?: boolean;
    readonly onToggleFollow?: () => void;
    readonly onToggleLike?: () => void;
    readonly onOpenAuthor?: () => void;
    readonly onOpenMedia?: (idx: number) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Card
      testID={`flare_social_post_${props.id ?? "default"}`}
      variant="outlined"
      shape="large"
      containerColor={scheme().surfaceContainerLow}
      accessibilityLabel={`动态卡片 ${props.authorName ?? ""}`}
      style={{ padding: 14, rowGap: 10 }}
    >
      <Tree__FlareStatusHeader_build
        authorName={props.authorName}
        authorHandle={props.authorHandle}
        timeLabel={props.timeLabel}
        followed={props.followed}
        onToggleFollow={props.onToggleFollow}
        onOpenAuthor={props.onOpenAuthor}
      />
      {props.text ? <Tree__FlareCollapsibleBodyState_build text={props.text} /> : null}
      <Tree__FlareMediaCollage_build items={props.mediaLabels} onOpenIndex={props.onOpenMedia} />
      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Button
          variant={props.liked ? "tonal" : "text"}
          size="extraSmall"
          label={props.liked ? "取消点赞" : "点赞"}
          accessibilityLabel={props.liked ? "取消点赞" : "点赞"}
          onPress={() => props.onToggleLike?.()}
        />
      </View>
    </Card>
  );
}
