// Standalone adapter for XPostMediaGallery (`x_post_media_gallery.dart`).
// Uses offline placeholder surfaces (no network requests). Zero hardcoded hex.
import { Canvas, Text, View } from "nsh";
import {
  extractXMediaEntries,
  formatXMediaDuration,
  xRowIdentity,
  type XMediaEntry,
  type XPostLike,
} from "./x_formatters";
import type { XUiScheme } from "./x_tokens";

export interface XPostMediaGalleryPlaceholderProps {
  readonly post: XPostLike;
  readonly scheme: () => XUiScheme;
  readonly onTapMedia?: (index: number) => void;
}

function badgeForEntry(entry: XMediaEntry): string | null {
  const kind = (entry.kind ?? entry.type ?? "photo").toLowerCase();
  if (kind === "animated_gif") return "GIF";
  if (kind === "video" && entry.durationMs != null && entry.durationMs > 0) {
    return formatXMediaDuration(entry.durationMs);
  }
  return null;
}

function drawBrokenImageIcon(
  cx: Parameters<NonNullable<Parameters<typeof Canvas>[0]["draw"]>>[0],
  size: number,
  color: string,
) {
  const u = size / 28;
  cx.strokeStyle = color;
  cx.lineWidth = 2 * u;
  cx.lineCap = "round";
  cx.lineJoin = "round";
  cx.beginPath();
  cx.roundRect(4 * u, 5 * u, 20 * u, 18 * u, 2.5 * u);
  cx.stroke();
  cx.beginPath();
  cx.moveTo(6 * u, 19 * u);
  cx.lineTo(11 * u, 14 * u);
  cx.lineTo(15 * u, 18 * u);
  cx.lineTo(18 * u, 15 * u);
  cx.lineTo(22 * u, 19 * u);
  cx.stroke();
}

function drawPlayCircleIcon(
  cx: Parameters<NonNullable<Parameters<typeof Canvas>[0]["draw"]>>[0],
  size: number,
  scrimColor: string,
  iconColor: string,
) {
  const r = size * 0.42;
  cx.fillStyle = scrimColor;
  cx.beginPath();
  cx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
  cx.fill();
  cx.fillStyle = iconColor;
  cx.beginPath();
  cx.moveTo(size * 0.43, size * 0.34);
  cx.lineTo(size * 0.68, size * 0.5);
  cx.lineTo(size * 0.43, size * 0.66);
  cx.closePath();
  cx.fill();
}

function MediaTile(props: {
  readonly postId: string;
  readonly media: XMediaEntry;
  readonly index: number;
  readonly extraCount?: number;
  readonly height: number;
  readonly scheme: () => XUiScheme;
  readonly onTapMedia?: (index: number) => void;
}) {
  const kind = (props.media.kind ?? props.media.type ?? "photo").toLowerCase();
  const isVideo = kind === "video" || kind === "animated_gif";
  const badge = badgeForEntry(props.media);
  const previewUrl = (props.media.previewUrl ?? props.media.url ?? "").trim();
  const playbackUrl = (props.media.playbackUrl ?? "").trim();
  const hasUrl = previewUrl.length > 0 || playbackUrl.length > 0;
  const tileId = xRowIdentity(`x_post_media_${props.postId}`, props.index, props.index);
  const tileA11y = () => {
    const base = isVideo ? `视频 ${badge ?? "播放"}` : hasUrl ? `图片 ${props.index + 1}` : "媒体占位";
    return (props.extraCount ?? 0) > 0 ? `${base}，还有 ${props.extraCount} 项` : base;
  };

  return (
    <View
      testID={tileId}
      role={props.onTapMedia ? "button" : undefined}
      accessibilityLabel={tileA11y()}
      onPress={props.onTapMedia ? () => props.onTapMedia?.(props.index) : undefined}
      style={{
        flex: 1,
        height: props.height,
        borderRadius: 12,
        overflow: "hidden",
        backgroundColor: hasUrl ? props.scheme().surfaceHigh : props.scheme().surfaceHighest,
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <If when={!hasUrl}>
        <Canvas
          accessibilityLabel="媒体不可用占位图标"
          style={{ width: 28, height: 28 }}
          draw={(cx, sz) =>
            drawBrokenImageIcon(
              cx,
              Math.min(sz.width, sz.height),
              props.scheme().onSurfaceVariant,
            )
          }
        />
      </If>
      <If when={hasUrl && !isVideo}>
        <Text
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: props.scheme().onSurfaceVariant,
          }}
        >
          {`图片 ${props.index + 1}`}
        </Text>
      </If>
      <If when={isVideo}>
        <Canvas
          accessibilityLabel="播放视频图标"
          style={{ width: 44, height: 44 }}
          draw={(cx, sz) =>
            drawPlayCircleIcon(
              cx,
              Math.min(sz.width, sz.height),
              props.scheme().overlayScrim,
              props.scheme().onOverlay,
            )
          }
        />
      </If>
      <If when={badge != null}>
        <View
          style={{
            position: "absolute",
            left: 8,
            bottom: 8,
            backgroundColor: props.scheme().overlayScrim,
            borderRadius: 6,
            paddingHorizontal: 6,
            paddingVertical: 2,
          }}
        >
          <Text style={{ color: props.scheme().onOverlay, fontSize: 11, fontWeight: "600" }}>
            {badge ?? ""}
          </Text>
        </View>
      </If>
      <If when={(props.extraCount ?? 0) > 0}>
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: props.scheme().overlayMask,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: props.scheme().onOverlay, fontSize: 22, fontWeight: "700" }}>
            {`+${props.extraCount}`}
          </Text>
        </View>
      </If>
    </View>
  );
}

export function XPostMediaGalleryPlaceholder(props: XPostMediaGalleryPlaceholderProps) {
  const entries = () => extractXMediaEntries(props.post);
  const postId = () => String(props.post.id ?? "post");

  return (
    <If when={entries().length > 0}>
      <View
        accessibilityLabel={`媒体画廊，共 ${entries().length} 项`}
        style={{ width: "100%", flexDirection: "column", rowGap: 6 }}
      >
        <If when={entries().length === 1}>
          <View style={{ flexDirection: "row", width: "100%" }}>
            <MediaTile
              postId={postId()}
              media={entries()[0]!}
              index={0}
              height={132}
              scheme={props.scheme}
              onTapMedia={props.onTapMedia}
            />
          </View>
        </If>
        <If when={entries().length === 2}>
          <View style={{ flexDirection: "row", columnGap: 6, width: "100%" }}>
            <MediaTile
              postId={postId()}
              media={entries()[0]!}
              index={0}
              height={110}
              scheme={props.scheme}
              onTapMedia={props.onTapMedia}
            />
            <MediaTile
              postId={postId()}
              media={entries()[1]!}
              index={1}
              height={110}
              scheme={props.scheme}
              onTapMedia={props.onTapMedia}
            />
          </View>
        </If>
        <If when={entries().length === 3}>
          <View style={{ flexDirection: "row", columnGap: 6, height: 146, width: "100%" }}>
            <MediaTile
              postId={postId()}
              media={entries()[0]!}
              index={0}
              height={146}
              scheme={props.scheme}
              onTapMedia={props.onTapMedia}
            />
            <View style={{ flex: 1, flexDirection: "column", rowGap: 6 }}>
              <MediaTile
                postId={postId()}
                media={entries()[1]!}
                index={1}
                height={70}
                scheme={props.scheme}
                onTapMedia={props.onTapMedia}
              />
              <MediaTile
                postId={postId()}
                media={entries()[2]!}
                index={2}
                height={70}
                scheme={props.scheme}
                onTapMedia={props.onTapMedia}
              />
            </View>
          </View>
        </If>
        <If when={entries().length >= 4}>
          <View style={{ flexDirection: "column", rowGap: 6, width: "100%" }}>
            <View style={{ flexDirection: "row", columnGap: 6, width: "100%" }}>
              <MediaTile
                postId={postId()}
                media={entries()[0]!}
                index={0}
                height={72}
                scheme={props.scheme}
                onTapMedia={props.onTapMedia}
              />
              <MediaTile
                postId={postId()}
                media={entries()[1]!}
                index={1}
                height={72}
                scheme={props.scheme}
                onTapMedia={props.onTapMedia}
              />
            </View>
            <View style={{ flexDirection: "row", columnGap: 6, width: "100%" }}>
              <MediaTile
                postId={postId()}
                media={entries()[2]!}
                index={2}
                height={72}
                scheme={props.scheme}
                onTapMedia={props.onTapMedia}
              />
              <MediaTile
                postId={postId()}
                media={entries()[3]!}
                index={3}
                extraCount={entries().length - 4}
                height={72}
                scheme={props.scheme}
                onTapMedia={props.onTapMedia}
              />
            </View>
          </View>
        </If>
      </View>
    </If>
  );
}
