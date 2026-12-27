/**
 * Atomic 1:1 adapter for `PtiloDownloadThumbnail`
 * (`vendor/ptilo/flutter/lib/features/downloads/ptilo_download_thumbnail.dart`).
 *
 * Resolution order (matching Dart):
 * 1. Local image file (or first sorted image inside output directory) via `resolveLocalImage`
 * 2. Network preview URL (`task.mediaUrl`, only when trimmed value starts with `http`)
 * 3. Fallback `placeholder` (never crashes on null/empty paths, invalid extensions, or load errors)
 *
 * Note: In tests and offline previews, supply `resolveLocalImage` with isolated test data
 * so no real filesystem or network download is performed.
 */

import { Canvas, effect, Image, signal, Text, View } from "nsh";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  getDownloadScheme,
  isDownloadImagePath,
  resolveNetworkThumbnailUrl,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";

export interface PtiloThumbnailSize {
  readonly width: number;
  readonly height: number;
}

export interface PtiloResolvedLocalImage {
  readonly path: string;
  readonly width?: number;
  readonly height?: number;
  /** Optional synthetic preview swatch color for offline/isolated rendering without disk images. */
  readonly previewSwatchColor?: string;
}

export interface PtiloDownloadThumbnailProps {
  readonly task: PtiloDownloadTaskSummary | null | undefined | (() => PtiloDownloadTaskSummary | null | undefined);
  readonly isDark: () => boolean;
  readonly width?: number;
  readonly height?: number;
  readonly borderRadius?: number;
  readonly fit?: "cover" | "contain";
  readonly cacheWidth?: number;
  readonly testID?: string;
  /** Isolated resolver mirroring `PtiloDownloadThumbnail.resolveLocalImage`. */
  readonly resolveLocalImage?: (
    rawPath: string,
  ) => PtiloResolvedLocalImage | null | Promise<PtiloResolvedLocalImage | null>;
  /** Simulated network load failure flag for boundary/error fallback testing. */
  readonly simulateLocalError?: boolean | (() => boolean);
  readonly simulateNetworkError?: boolean | (() => boolean);
  readonly placeholderLabel?: string;
  readonly onImageSize?: (size: PtiloThumbnailSize) => void;
  /** Optional observer for tests to inspect which source tier was selected. */
  readonly onResolvedTier?: (tier: "loading" | "local" | "network" | "placeholder", source: string) => void;
}

export function PtiloDownloadThumbnailAdapter(props: PtiloDownloadThumbnailProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const currentTask = () => (typeof props.task === "function" ? props.task() : props.task);
  const w = props.width ?? 60;
  const h = props.height ?? 60;
  const radius = props.borderRadius ?? 12;

  const localState = signal<"loading" | "ready" | "none">("loading");
  const localResolved = signal<PtiloResolvedLocalImage | null>(null);
  const localFailed = signal(false);
  const networkFailed = signal(false);

  let generation = 0;
  let lastReportedKey = "";

  const reportSizeOnce = (key: string, size: PtiloThumbnailSize) => {
    if (!props.onImageSize || key === lastReportedKey) return;
    if (size.width <= 0 || size.height <= 0) return;
    lastReportedKey = key;
    props.onImageSize(size);
  };

  effect(() => {
    const t = currentTask();
    const rawPath = t?.outputPath?.trim() ?? "";
    const status = t?.status ?? "";
    void status;
    const seq = ++generation;
    localFailed.set(false);
    networkFailed.set(false);
    lastReportedKey = "";

    if (!rawPath) {
      localResolved.set(null);
      localState.set("none");
      return;
    }

    const resolver = props.resolveLocalImage;
    if (!resolver) {
      // Without an explicit resolver, only accept valid image path shapes synchronously as mock-local if file://
      if (rawPath.startsWith("file://") && isDownloadImagePath(rawPath)) {
        const res: PtiloResolvedLocalImage = { path: rawPath, width: props.cacheWidth ?? 240, height: props.cacheWidth ?? 240 };
        localResolved.set(res);
        localState.set("ready");
        reportSizeOnce(`local:${rawPath}`, { width: res.width!, height: res.height! });
      } else {
        localResolved.set(null);
        localState.set("none");
      }
      return;
    }

    localState.set("loading");
    let maybePromise: PtiloResolvedLocalImage | null | Promise<PtiloResolvedLocalImage | null>;
    try {
      maybePromise = resolver(rawPath);
    } catch {
      localResolved.set(null);
      localState.set("none");
      return;
    }

    const applyLocal = (res: PtiloResolvedLocalImage | null) => {
      if (seq !== generation) return;
      if (res && res.path.trim().length > 0 && isDownloadImagePath(res.path)) {
        localResolved.set(res);
        localState.set("ready");
        if (res.width && res.height) {
          reportSizeOnce(`local:${res.path}`, { width: res.width, height: res.height });
        }
      } else {
        localResolved.set(null);
        localState.set("none");
      }
    };

    if (maybePromise && typeof (maybePromise as Promise<unknown>).then === "function") {
      (maybePromise as Promise<PtiloResolvedLocalImage | null>)
        .then(applyLocal)
        .catch(() => {
          if (seq === generation) {
            localResolved.set(null);
            localState.set("none");
          }
        });
    } else {
      applyLocal(maybePromise as PtiloResolvedLocalImage | null);
    }
  });

  const simLocalErr = () =>
    typeof props.simulateLocalError === "function"
      ? props.simulateLocalError()
      : Boolean(props.simulateLocalError);

  const simNetErr = () =>
    typeof props.simulateNetworkError === "function"
      ? props.simulateNetworkError()
      : Boolean(props.simulateNetworkError);

  const activeTier = (): "loading" | "local" | "network" | "placeholder" => {
    const t = currentTask();
    if (!t) return "placeholder";
    if (localState() === "ready" && localResolved() && !localFailed() && !simLocalErr()) {
      return "local";
    }
    if (localState() === "loading" && !simLocalErr()) {
      return "loading";
    }
    const netUrl = resolveNetworkThumbnailUrl(t.mediaUrl);
    if (netUrl && !networkFailed() && !simNetErr()) {
      return "network";
    }
    return "placeholder";
  };

  effect(() => {
    const tier = activeTier();
    const t = currentTask();
    const src =
      tier === "local"
        ? localResolved()?.path ?? ""
        : tier === "network"
          ? resolveNetworkThumbnailUrl(t?.mediaUrl) ?? ""
          : "";
    props.onResolvedTier?.(tier, src);
    if (tier === "network" && src) {
      reportSizeOnce(`net:${src}`, { width: props.cacheWidth ?? 240, height: Math.round((props.cacheWidth ?? 240) * 1.25) });
    }
  });

  return (
    <View
      testID={props.testID}
      style={{
        width: w,
        height: h,
        borderRadius: radius,
        overflow: "hidden",
        backgroundColor: scheme().surfaceContainerHighest,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {activeTier() === "local" ? (
        localResolved()?.previewSwatchColor ? (
          <View
            style={{
              width: w,
              height: h,
              backgroundColor: localResolved()!.previewSwatchColor,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Canvas
              style={{ width: w, height: h }}
              draw={(cx, box) => {
                cx.fillStyle = localResolved()!.previewSwatchColor!;
                cx.fillRect(0, 0, box.width, box.height);
                cx.fillStyle = "rgba(255,255,255,0.16)";
                cx.beginPath();
                cx.arc(box.width * 0.72, box.height * 0.28, Math.min(box.width, box.height) * 0.18, 0, Math.PI * 2);
                cx.fill();
                cx.beginPath();
                cx.moveTo(0, box.height * 0.82);
                cx.lineTo(box.width * 0.36, box.height * 0.44);
                cx.lineTo(box.width * 0.64, box.height * 0.7);
                cx.lineTo(box.width * 0.84, box.height * 0.52);
                cx.lineTo(box.width, box.height * 0.78);
                cx.lineTo(box.width, box.height);
                cx.lineTo(0, box.height);
                cx.closePath();
                cx.fill();
              }}
            />
          </View>
        ) : (
          <Image
            src={localResolved()!.path}
            style={{ width: w, height: h }}
          />
        )
      ) : activeTier() === "network" ? (
        <View
          style={{
            width: w,
            height: h,
            backgroundColor: scheme().secondaryContainer,
            alignItems: "center",
            justifyContent: "center",
            rowGap: 2,
          }}
        >
          <DownloadGlyph name="image" size={Math.min(22, Math.round(w * 0.36))} color={() => scheme().onSecondaryContainer} />
          {w >= 72 ? (
            <Text style={{ fontSize: 10, color: scheme().onSecondaryContainer, fontWeight: "600" }}>
              网络预览
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={{ alignItems: "center", justifyContent: "center", rowGap: 2 }}>
          <DownloadGlyph
            name="image"
            size={Math.min(22, Math.round(w * 0.36))}
            color={() => scheme().onSurfaceVariant}
          />
          {props.placeholderLabel ? (
            <Text style={{ fontSize: 10, color: scheme().onSurfaceVariant }}>
              {props.placeholderLabel}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}
