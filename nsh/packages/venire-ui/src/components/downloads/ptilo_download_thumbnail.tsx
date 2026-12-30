/**
 * PtiloDownloadThumbnail — rewritten NSH TSX component
 * Grounded in `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_thumbnail.dart`.
 *
 * Resolution order mirrors Flutter:
 *   local file / first image in directory -> network preview (`mediaUrl`) -> placeholder.
 */

import { Image, signal, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "gif", "bmp", "avif"]);

export function isDownloadImagePath(rawPath: string): boolean {
  const path = rawPath.trim();
  const dot = path.lastIndexOf(".");
  if (dot < 0 || dot === path.length - 1) return false;
  return IMAGE_EXTENSIONS.has(path.slice(dot + 1).toLowerCase());
}

export interface PtiloDownloadThumbnailSource {
  readonly outputPath?: string | null;
  readonly mediaUrl?: string | null;
  readonly localResolvedPath?: string | null;
  readonly title?: string | null;
}

export interface PtiloDownloadThumbnailProps {
  readonly task: PtiloDownloadThumbnailSource | (() => PtiloDownloadThumbnailSource);
  readonly size?: number;
  readonly width?: number;
  readonly height?: number;
  readonly borderRadius?: number;
  readonly accessibilityLabel?: string;
  readonly onPress?: () => void;
  readonly testID?: string;
}

function readTask(
  input: PtiloDownloadThumbnailSource | (() => PtiloDownloadThumbnailSource),
): PtiloDownloadThumbnailSource {
  return typeof input === "function" ? input() : input;
}

function resolveNetworkUri(task: PtiloDownloadThumbnailSource): string | null {
  const url = (task.mediaUrl ?? "").trim();
  if (!url || (!url.startsWith("http://") && !url.startsWith("https://"))) {
    return null;
  }
  return url;
}

function resolveLocalUri(task: PtiloDownloadThumbnailSource): string | null {
  const direct = (task.localResolvedPath ?? "").trim();
  if (direct && isDownloadImagePath(direct)) return direct;
  const output = (task.outputPath ?? "").trim();
  if (output && isDownloadImagePath(output)) return output;
  return null;
}

function ThumbnailFallback(props: {
  readonly width: number;
  readonly height: number;
  readonly borderRadius: number;
  readonly accessibilityLabel?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? tr("ingest.dl_thumb_placeholder")}
      style={() => ({
        width: props.width,
        height: props.height,
        borderRadius: props.borderRadius,
        flexShrink: 0,
        backgroundColor: theme().colors.surfaceContainerHigh,
        alignItems: "center",
        justifyContent: "center",
      })}
    >
      <DownloadGlyph
        name="image"
        size={Math.max(16, Math.min(28, Math.round(Math.min(props.width, props.height) * 0.42)))}
        color={() => theme().colors.onSurfaceVariant}
      />
    </View>
  );
}

/**
 * Network fallback branch matching `_PtiloDownloadThumbnailState._network`.
 */
export function Tree__PtiloDownloadThumbnailState__network(
  props: PtiloDownloadThumbnailProps,
) {
  const theme = useVenireExpressiveTheme();
  const networkFailed = signal(false);
  const w = () => props.width ?? props.size ?? 56;
  const h = () => props.height ?? props.size ?? 56;
  const radius = () => props.borderRadius ?? 12;
  const networkUri = () => resolveNetworkUri(readTask(props.task));
  const label = () => props.accessibilityLabel ?? readTask(props.task).title ?? tr("ingest.dl_thumb_task");

  return (
    <View
      style={() => ({
        width: w(),
        height: h(),
        borderRadius: radius(),
        flexShrink: 0,
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainerHigh,
      })}
    >
      {networkUri() && !networkFailed() ? (
        <Image
          source={networkUri()!}
          accessibilityLabel={label()}
          style={{ width: w(), height: h(), borderRadius: radius() }}
          onError={() => networkFailed.set(true)}
        />
      ) : (
        <ThumbnailFallback
          width={w()}
          height={h()}
          borderRadius={radius()}
          accessibilityLabel={tr("ingest.dl_thumb_unavailable", { label: label() })}
        />
      )}
    </View>
  );
}

/**
 * Main thumbnail component matching `_PtiloDownloadThumbnailState.build`.
 */
export function Tree__PtiloDownloadThumbnailState_build(
  props: PtiloDownloadThumbnailProps,
) {
  const theme = useVenireExpressiveTheme();
  const localFailed = signal(false);
  const w = () => props.width ?? props.size ?? 56;
  const h = () => props.height ?? props.size ?? 56;
  const radius = () => props.borderRadius ?? 12;
  const localUri = () => resolveLocalUri(readTask(props.task));
  const label = () => props.accessibilityLabel ?? readTask(props.task).title ?? tr("ingest.dl_thumb_local");

  const content = () =>
    localUri() && !localFailed() ? (
      <Image
        source={localUri()!}
        accessibilityLabel={label()}
        style={{ width: w(), height: h(), borderRadius: radius() }}
        onError={() => localFailed.set(true)}
      />
    ) : (
      <Tree__PtiloDownloadThumbnailState__network {...props} />
    );

  if (props.onPress) {
    return (
      <View
        role="button"
        testID={props.testID ?? "download_thumbnail"}
        accessibilityLabel={props.accessibilityLabel ?? readTask(props.task).title ?? tr("ingest.dl_thumb_open_preview")}
        accessibilityState={{ disabled: false }}
        onPress={props.onPress}
        style={() => ({
          width: w(),
          height: h(),
          borderRadius: radius(),
          flexShrink: 0,
          overflow: "hidden",
          backgroundColor: theme().colors.surfaceContainerHigh,
        })}
      >
        {content()}
      </View>
    );
  }

  return (
    <View
      testID={props.testID ?? "download_thumbnail"}
      accessibilityLabel={label()}
      style={() => ({
        width: w(),
        height: h(),
        borderRadius: radius(),
        flexShrink: 0,
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainerHigh,
      })}
    >
      {content()}
    </View>
  );
}
