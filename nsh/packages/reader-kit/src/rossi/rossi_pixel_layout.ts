/** Layout only. NSH dimensions are points, decoded dimensions are pixels. */
export function originalPoints(pixels: number | undefined, ratio: number) {
  return pixels && pixels > 0 && ratio > 0 ? pixels / ratio : undefined;
}
