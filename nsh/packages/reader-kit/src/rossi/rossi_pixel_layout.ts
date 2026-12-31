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

// Absolute child of the transformed leaf. Fit in screen axes, then return
// the unrotated box. The parent applies rotation, pan and magnification once.
// Use the original extent even when Rosier supplies a smaller backing texture
// or SR supplies a larger one. Never let intrinsic image size grow the slot.
export function readerImageBox(
  { width, height, rotation, fit, density }: ReaderImageRequest,
  source?: PixelSize,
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
  const align = (value: number) => fit === "original" ? Math.round(value * ratio) / ratio : value;
  return {
    position: "absolute" as const,
    left: align((width - w) / 2),
    top: align((height - h) / 2),
    width: w, height: h,
  };
}
