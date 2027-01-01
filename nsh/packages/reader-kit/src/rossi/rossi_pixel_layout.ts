import type { PixelSize } from "nsh";
import type { RossiReaderFitMode } from "./rossi_reader_contract";

/** Layout only. NSH dimensions are points, decoded dimensions are pixels. */
export function originalPoints(pixels: number | undefined, ratio: number) {
  return pixels && pixels > 0 && ratio > 0 ? pixels / ratio : undefined;
}

export type ReaderImageRequest = {
  src: string;
  width: number;
  height: number;
  rotation: number;
  fit: RossiReaderFitMode;
  zoom: number;
  pinch: number;
  density: number;
};

export type HorizontalAlign = "start" | "center" | "end";

// Absolute child of the transformed leaf. Fit in screen axes, then return
// the unrotated box. The parent applies rotation, pan and magnification once.
// Use the original extent even when Rosier supplies a smaller backing texture
// or SR supplies a larger one. Never let intrinsic image size grow the slot.
export function readerImageBox(
  { width, height, rotation, fit, density }: ReaderImageRequest,
  source?: PixelSize,
  align: HorizontalAlign = "center",
) {
  if (!source || !(source.width > 0 && source.height > 0)) {
    return { position: "absolute" as const, left: 0, top: 0, width, height };
  }
  const sideways = rotation % 180 !== 0;
  const sx = width / (sideways ? source.height : source.width);
  const sy = height / (sideways ? source.width : source.height);
  const ratio = density > 0 ? density : 1;
  const scale = fit === "original" ? 1 / ratio : fit === "fit_width" ? sx
    : fit === "fit_height" ? sy : Math.min(sx, sy);
  const w = source.width * scale;
  const h = source.height * scale;
  const snap = (value: number) => fit === "original" ? Math.round(value * ratio) / ratio : value;
  const rawLeft = align === "start" ? 0 : align === "end" ? width - w : (width - w) / 2;
  return {
    position: "absolute" as const,
    left: snap(rawLeft),
    top: snap((height - h) / 2),
    width: w, height: h,
  };
}

// GPUI chooses the decoded texture from the Image frame before ancestor
// transforms. Request the settled zoom here and undo it around the same
// center so the parent still owns all visible pan, rotation and zoom.
const MAX_GPUI_IMAGE_SIDE = 8192;

export function enhancedImageBox(
  request: ReaderImageRequest,
  source?: PixelSize,
  align: HorizontalAlign = "center",
) {
  const box = readerImageBox(request, source, align);
  const zoom = request.zoom * request.pinch;
  const side = Math.max(box.width, box.height) * request.density;
  if (!(zoom > 1 && side > 0 && side < MAX_GPUI_IMAGE_SIDE)) return {...box, scale: 1};

  // The decoder also clamps to the actual file size (including denoise-only
  // pages). No need to wait for onLoad or change the source to request more.
  const factor = Math.min(zoom, MAX_GPUI_IMAGE_SIDE / side);
  const width = box.width * factor;
  const height = box.height * factor;
  return {
    position: box.position,
    left: box.left + (box.width - width) / 2,
    top: box.top + (box.height - height) / 2,
    width, height, scale: 1 / factor,
  };
}
