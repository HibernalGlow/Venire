// Rewrite of vendor/ptilo/flutter/lib/features/x/ptilo_x_work.dart
import { Each, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree__buildXVideoSurface } from "./ptilo_x_video.gen";

export interface XWorkMediaEntry {
  readonly kind?: string;
  readonly previewUrl?: string;
  readonly playbackUrl?: string;
  readonly width?: number;
  readonly height?: number;
}

export interface XWorkDetailItem {
  readonly id?: string;
  readonly authorId?: string;
  readonly authorName?: string;
  readonly authorHandle?: string;
  readonly text?: string;
  readonly createdAt?: string;
  readonly replyCount?: number;
  readonly retweetCount?: number;
  readonly favoriteCount?: number;
  readonly media?: readonly XWorkMediaEntry[];
}

export interface XWorkDetailTabItem {
  readonly id: string;
  readonly label: string;
}

export interface XWorkLiveMediaProps {
  readonly postId?: string;
  readonly media?: XWorkMediaEntry;
  readonly pageIndex?: number;
  readonly onOpenReader?: () => void;
}

export interface XWorkDetailPaneProps {
  readonly item?: XWorkDetailItem;
  readonly initialPage?: number;
  readonly liked?: boolean;
  readonly followed?: boolean;
  readonly canLike?: boolean;
  readonly canFollow?: boolean;
  readonly sidebarPinned?: boolean;
  readonly onToggleLike?: () => void;
  readonly onToggleFollow?: () => void;
  readonly onTogglePinned?: () => void;
  readonly onClose?: () => void;
}

export interface XWorkHostWrapperProps {
  readonly background?: VNode;
  readonly activeItem?: XWorkDetailItem | null;
  readonly tabs?: readonly XWorkDetailTabItem[];
  readonly activeTabId?: string;
  readonly liked?: boolean;
  readonly followed?: boolean;
  readonly onSelectTab?: (id: string) => void;
  readonly onCloseTab?: (id: string) => void;
  readonly onCloseAll?: () => void;
  readonly onToggleLike?: () => void;
  readonly onToggleFollow?: () => void;
}

/**
 * Single-page live media renderer matching `_buildXLiveMedia`.
 */
export function Tree__buildXLiveMedia(props: XWorkLiveMediaProps = {}): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const media = props.media;
  const kind = (media?.kind ?? "photo").toLowerCase();
  const playbackUrl = (media?.playbackUrl ?? "").trim();
  const previewUrl = (media?.previewUrl ?? "").trim();
  const postId = props.postId ?? "post";
  const pageIndex = props.pageIndex ?? 0;

  if ((kind === "video" || kind === "animated_gif") && playbackUrl) {
    return (
      <Tree__buildXVideoSurface
        postId={postId}
        pageIndex={pageIndex}
        playbackUrl={playbackUrl}
        compactControls
        onFullscreenToggle={props.onOpenReader}
      />
    );
  }

  return (
    <Card
      testID={`x_live_detail_image_${postId}_${pageIndex}`}
      variant="filled"
      shape="large"
      containerColor="surfaceContainerHighest"
      accessibilityLabel={previewUrl ? "预览帖子图片" : "暂无可用图片"}
      style={{ padding: 16, alignItems: "center", justifyContent: "center", rowGap: 8 }}
    >
      <View
        role="button"
        accessibilityLabel="在阅读器中打开媒体"
        onPress={() => props.onOpenReader?.()}
        style={{ alignItems: "center", rowGap: 6 }}
      >
        <Badge
          inline
          label={previewUrl ? "PHOTO" : "NO MEDIA"}
          accessibilityLabel={previewUrl ? "图片媒体" : "无媒体"}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
          {previewUrl ? previewUrl.slice(0, 64) : "未提供媒体预览地址"}
        </Text>
      </View>
    </Card>
  );
}

/**
 * Active media viewer inside the standalone X detail pane matching `_XWorkDetailPaneState._buildActiveMedia`.
 */
export function Tree__XWorkDetailPaneState__buildActiveMedia(
  props: XWorkLiveMediaProps = {},
): VNode {
  return <Tree__buildXLiveMedia {...props} />;
}

/**
 * Metadata & actions column matching `_XWorkDetailPaneState._buildMetadata`.
 */
export function Tree__XWorkDetailPaneState__buildMetadata(
  props: XWorkDetailPaneProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const item = props.item;
  const handle = (item?.authorHandle ?? "").trim().replace(/^@+/, "");
  const name = (item?.authorName ?? "").trim() || (handle ? `@${handle}` : "未知作者");
  const mediaCount = item?.media?.length ?? 0;

  return (
    <View style={{ padding: 14, rowGap: 10 }}>
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel={`作者信息 ${name}`}
        style={{ padding: 14, rowGap: 8 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 10 }}>
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
              {name}
            </Text>
            {handle ? (
              <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
                {`@${handle}`}
              </Text>
            ) : null}
          </View>
          {item?.authorId ? (
            <Button
              variant={props.followed ? "outlined" : "tonal"}
              size="extraSmall"
              label={props.followed ? "已关注" : "关注"}
              accessibilityLabel={props.followed ? `取消关注 ${name}` : `关注 ${name}`}
              disabled={props.canFollow === false}
              onPress={() => props.onToggleFollow?.()}
            />
          ) : null}
        </View>

        {item?.createdAt ? (
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
            {item.createdAt}
          </Text>
        ) : null}

        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          {item?.replyCount !== undefined ? (
            <Badge
              inline
              label={`${item.replyCount} 回复`}
              accessibilityLabel={`${item.replyCount} 条回复`}
              containerColor="surfaceContainerHigh"
              contentColor="onSurfaceVariant"
            />
          ) : null}
          {item?.retweetCount !== undefined ? (
            <Badge
              inline
              label={`${item.retweetCount} 转推`}
              accessibilityLabel={`${item.retweetCount} 次转推`}
              containerColor="surfaceContainerHigh"
              contentColor="onSurfaceVariant"
            />
          ) : null}
          {item?.favoriteCount !== undefined ? (
            <Badge
              inline
              label={`${item.favoriteCount} 点赞`}
              accessibilityLabel={`${item.favoriteCount} 次点赞`}
              containerColor="surfaceContainerHigh"
              contentColor="onSurfaceVariant"
            />
          ) : null}
          {mediaCount > 1 ? (
            <Badge
              inline
              label={`${mediaCount}P`}
              accessibilityLabel={`共 ${mediaCount} 项媒体`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          ) : null}
        </View>
      </Card>

      {item?.text ? (
        <Card
          variant="outlined"
          shape="large"
          containerColor="surfaceContainerLow"
          accessibilityLabel="帖子正文"
          style={{ padding: 14 }}
        >
          <Text style={{ fontSize: 14.5, lineHeight: 22, color: scheme().onSurface }}>
            {item.text}
          </Text>
        </Card>
      ) : null}

      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="帖子互动"
        style={{ padding: 12, flexDirection: "row", alignItems: "center", columnGap: 8 }}
      >
        <Button
          variant={props.liked ? "filled" : "tonal"}
          size="small"
          label={props.liked ? "已赞" : "点赞"}
          accessibilityLabel={props.liked ? "取消点赞" : "点赞帖子"}
          disabled={props.canLike === false}
          onPress={() => props.onToggleLike?.()}
        />
      </Card>
    </View>
  );
}

/**
 * Standalone X work detail pane matching `_XWorkDetailPaneState.build`.
 */
export function Tree__XWorkDetailPaneState_build(
  props: XWorkDetailPaneProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const mediaList = props.item?.media ?? [];
  const localPage = signal(
    mediaList.length === 0 ? 0 : Math.max(0, Math.min(props.initialPage ?? 0, mediaList.length - 1)),
  );
  const page = () =>
    mediaList.length === 0 ? 0 : Math.max(0, Math.min(localPage(), mediaList.length - 1));
  const title = (props.item?.text ?? "").split("\n")[0].trim().slice(0, 48) || "X 详情";

  return (
    <View
      testID="x_work_detail_pane"
      accessibilityLabel={`作品详情：${title}`}
      style={{
        flex: 1,
        width: "100%",
        backgroundColor: scheme().surfaceContainerLow,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingVertical: 10,
          columnGap: 8,
        }}
      >
        <Text style={{ flex: 1, fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
          {title}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          {props.onTogglePinned ? (
            <Button
              testID="x_work_pin_toggle"
              variant={props.sidebarPinned ? "tonal" : "text"}
              size="extraSmall"
              label={props.sidebarPinned ? "已固定" : "固定"}
              accessibilityLabel={props.sidebarPinned ? "取消固定详情栏" : "固定详情栏"}
              onPress={props.onTogglePinned}
            />
          ) : null}
          <Button
            testID="x_detail_close_btn"
            variant="text"
            size="extraSmall"
            label="关闭"
            accessibilityLabel="关闭详情面板"
            onPress={() => props.onClose?.()}
          />
        </View>
      </View>

      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

      <Scroll style={{ flex: 1, width: "100%" }}>
        <View style={{ paddingBottom: 24 }}>
          {mediaList.length > 0 ? (
            <View style={{ padding: 14, rowGap: 8 }}>
              <Tree__XWorkDetailPaneState__buildActiveMedia
                postId={props.item?.id}
                media={mediaList[page()]}
                pageIndex={page()}
              />
              {mediaList.length > 1 ? (
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", columnGap: 10 }}>
                  <Button
                    variant="outlined"
                    size="extraSmall"
                    label="上一页"
                    accessibilityLabel="切换到上一页媒体"
                    disabled={page() <= 0}
                    onPress={() => localPage.set(Math.max(0, page() - 1))}
                  />
                  <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
                    {`${page() + 1} / ${mediaList.length}`}
                  </Text>
                  <Button
                    variant="outlined"
                    size="extraSmall"
                    label="下一页"
                    accessibilityLabel="切换到下一页媒体"
                    disabled={page() >= mediaList.length - 1}
                    onPress={() => localPage.set(Math.min(mediaList.length - 1, page() + 1))}
                  />
                </View>
              ) : null}
            </View>
          ) : null}

          <Tree__XWorkDetailPaneState__buildMetadata {...props} />
        </View>
      </Scroll>
    </View>
  );
}

/**
 * Multi-tab overlay host wrapping background feed with X work detail pane.
 */
export function Tree__PtiloXWorkHost__wrapWithWorkDetail(
  props: XWorkHostWrapperProps = {},
): VNode {
  if (!props.activeItem) {
    return <View style={{ flex: 1, width: "100%" }}>{props.background ?? null}</View>;
  }
  const tabs = props.tabs ?? [];
  return (
    <View testID="x_work_host" style={{ flex: 1, width: "100%", flexDirection: "row" }}>
      <View style={{ flex: 1, minWidth: 0 }}>{props.background ?? null}</View>
      <View style={{ width: 420, rowGap: 0 }}>
        {tabs.length > 1 ? (
          <Scroll horizontal style={{ width: "100%" }}>
            <View style={{ flexDirection: "row", columnGap: 6, padding: 8 }}>
              <Each items={tabs} key={(t) => t.id}>
                {(tab) => (
                  <Chip
                    variant="filter"
                    label={tab.label}
                    selected={props.activeTabId === tab.id}
                    accessibilityLabel={`切换到标签 ${tab.label}`}
                    onPress={() => props.onSelectTab?.(tab.id)}
                  />
                )}
              </Each>
            </View>
          </Scroll>
        ) : null}
        <Tree__XWorkDetailPaneState_build
          item={props.activeItem}
          liked={props.liked}
          followed={props.followed}
          onToggleLike={props.onToggleLike}
          onToggleFollow={props.onToggleFollow}
          onClose={props.onCloseAll}
        />
      </View>
    </View>
  );
}
