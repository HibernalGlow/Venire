/** The expanded extent includes the two half-gaps, as in CenteredMediaCarousel. */
export function centeredFraction(count: number): number {
  return count <= 1 ? 1 : count === 2 ? 8 / 9 : 8 / 10;
}

export const detailCarouselGap = 8;
// Match the leading hero's limit for the portion given to previews.
export const maxPreviewFraction = 0.4;

export function imageRatio(size?: { width?: number; height?: number }): number {
  const ratio = (size?.width ?? 0) / (size?.height ?? 0);
  return Number.isFinite(ratio) && ratio > 0 ? ratio : 0;
}

/** Fit the actual focused photo before allocating the side previews. Only the
 * available stage is bounded. Clamping the source ratio would letterbox tall art. */
export function fitDetailMediaFrame(
  width: number, maxHeight: number, count: number, ratio: number, rotation = 0,
) {
  const fraction = centeredFraction(count);
  // Smallest preview is 1/8 of the main slot. Leave at least half of it
  // visible even for very tall images in a short inspector.
  const slot = Math.max(0, width * fraction);
  const maxGap = count > 1 ? Math.min(detailCarouselGap, slot / 16) : 0;
  const available = slot - maxGap;
  const rotated = Math.abs(rotation % 180) === 90;
  const aspect = rotated ? 1 / ratio : ratio;
  if (available <= 0 || !(aspect > 0) || !Number.isFinite(aspect)) {
    return { width, height: maxHeight, imageWidth: available, rotated: false, gap: maxGap };
  }
  const imageWidth = Math.min(available, maxHeight * aspect);
  const gap = Math.min(maxGap, imageWidth / 15);
  // A height-limited portrait leaves room for a wider peek. Keep that space
  // inside the track while the focused image remains the largest card.
  const extent = imageWidth + gap;
  return {
    width: count > 1 ? Math.min(width, extent / (1 - maxPreviewFraction)) : imageWidth,
    height: imageWidth / aspect,
    imageWidth,
    rotated,
    gap,
  };
}

/** The snapped slot includes half a gap at either edge. */
export function centeredExtent(width: number, count: number, gap: number, imageWidth?: number) {
  if (count <= 1) return width;
  const standard = width * centeredFraction(count);
  if (!imageWidth || !Number.isFinite(imageWidth)) return standard;
  return Math.min(standard, Math.max(width * (1 - maxPreviewFraction), imageWidth + gap));
}

/** At most two visible neighbours on either side during a transition. */
export function carouselPageWindow(count: number, focus: number) {
  const start = Math.max(0, Math.min(count - 5, focus - 2));
  return Array.from({ length: Math.min(count, 5) }, (_, i) => start + i);
}

// A boundary is shared by adjacent masks. Interpolate the same edge for both
// cards so there is no overlap or seam while a large card trades places.
export function carouselBoundary(
  i: number, count: number, width: number, extent: number, position: number, centered: boolean,
) {
  if (i <= 0) return 0;
  if (i >= count) return width;
  const peek = width - extent;
  const edge = (focus: number) => {
    const before = focus === count - 1 ? peek : centered && focus > 0 ? peek / 2 : 0;
    if (i === focus) return before;
    if (i === focus + 1) return before + extent;
    return i < focus ? 0 : width;
  };
  const pos = Math.min(count - 1, Math.max(0, position));
  const from = Math.floor(pos);
  const start = edge(from);
  return start + (edge(from + 1) - start) * (pos - from);
}
