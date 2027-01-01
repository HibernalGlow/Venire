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

/** Mirrors Flutter `VenireCarouselSwipeConfig` (`venire_carousel_physics.dart`). */
export interface VenireCarouselSwipeConfig {
  /**
   * When `false` (default), a single swipe/drag changes at most 1 page.
   * When `true`, drag distance continuously drives multi-page switching based
   * on `distanceThresholdPercent` (10..100, default 35% of viewport width per page).
   */
  readonly distancePaging: boolean;
  readonly distanceThresholdPercent?: number;
}

export const DEFAULT_CAROUSEL_SWIPE_CONFIG: VenireCarouselSwipeConfig = {
  distancePaging: false,
  distanceThresholdPercent: 35,
};

/** Clamp distance-per-page threshold percent to Flutter's [0.10, 1.00] fraction range. */
export function clampCarouselDistanceFraction(thresholdPercent?: number): number {
  const raw = (thresholdPercent ?? 35) / 100;
  if (!Number.isFinite(raw)) return 0.35;
  return Math.max(0.1, Math.min(1.0, raw));
}

/**
 * Mirrors Flutter `VenireCarouselScrollPhysics.applyPhysicsToUserOffset`.
 * Maps pointer horizontal drag delta (`pointerDx`) to the carousel scroll offset.
 */
export function resolveCarouselMouseDragOffset(
  startOffset: number,
  pointerDx: number,
  viewportWidth: number,
  extent: number,
  count: number,
  swipeConfig?: VenireCarouselSwipeConfig,
): number {
  if (count <= 1 || !(extent > 0)) return 0;
  const maxOffset = (count - 1) * extent;
  const width = viewportWidth > 0 ? viewportWidth : extent;
  const firstWeightFraction = extent / width;
  const dragScale = swipeConfig?.distancePaging
    ? firstWeightFraction / clampCarouselDistanceFraction(swipeConfig.distanceThresholdPercent)
    : firstWeightFraction;
  return Math.max(0, Math.min(maxOffset, startOffset - pointerDx * dragScale));
}

/**
 * Mirrors Flutter `VenireCarouselScrollPhysics._targetPixels` when releasing a
 * desktop mouse drag on a weighted carousel.
 */
export function resolveCarouselMouseSnap(
  startOffset: number,
  currentOffset: number,
  velocityX: number,
  extent: number,
  count: number,
  swipeConfig?: VenireCarouselSwipeConfig,
): number {
  if (count <= 1 || !(extent > 0)) return 0;
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));
  const startPage = clamp(Math.round(startOffset / extent));
  const currentItem = currentOffset / extent;
  const flickThreshold = 350;

  let targetItem: number;
  if (velocityX < -flickThreshold) {
    const ceiled = Math.ceil(currentItem - 1e-4);
    targetItem = ceiled <= startPage ? startPage + 1 : ceiled;
  } else if (velocityX > flickThreshold) {
    const floored = Math.floor(currentItem + 1e-4);
    targetItem = floored >= startPage ? startPage - 1 : floored;
  } else {
    const deltaOffset = currentOffset - startOffset;
    if (!swipeConfig?.distancePaging && Math.abs(deltaOffset) < extent * 0.5) {
      if (deltaOffset > extent * 0.22 && velocityX <= 80) targetItem = startPage + 1;
      else if (deltaOffset < -extent * 0.22 && velocityX >= -80) targetItem = startPage - 1;
      else targetItem = startPage;
    } else {
      targetItem = Math.round(currentItem);
    }
  }

  if (!swipeConfig?.distancePaging) {
    targetItem = Math.max(startPage - 1, Math.min(startPage + 1, targetItem));
  }
  return clamp(targetItem);
}

interface HorizontalMouseDragEvent {
  readonly identifier: number;
  readonly pageX: number;
  readonly pageY: number;
  readonly pointerType: string;
  readonly touches: readonly unknown[];
}

/**
 * Desktop mouse-drag horizontal scroll bindings for `<List horizontal>` surfaces
 * (uncontained shelves and thumbnail strips), mirroring Flutter's
 * `ScrollBehavior(dragDevices: {touch, mouse, trackpad, stylus})`.
 */
export function createHorizontalListMouseDrag(
  getScroll: () => { scrollTo: (opts: { x: number; animated?: boolean }) => void } | undefined,
  options?: { readonly disabled?: () => boolean },
) {
  let scrollOffset = 0;
  let maxScroll = 0;
  let drag: {
    id: number;
    startX: number;
    startY: number;
    startOffset: number;
    active: boolean;
    rejected: boolean;
  } | null = null;

  const clampX = (x: number) => (maxScroll > 0 ? Math.max(0, Math.min(maxScroll, x)) : Math.max(0, x));
  const move = (e: HorizontalMouseDragEvent) => {
    if (!drag || !drag.active) return;
    const next = clampX(drag.startOffset - (e.pageX - drag.startX));
    scrollOffset = next;
    getScroll()?.scrollTo({ x: next, animated: false });
  };
  const end = () => {
    drag = null;
  };

  return {
    onScroll(e: { offset: { x: number }; contentSize?: { width: number }; size?: { width: number } }) {
      if (!drag?.active) scrollOffset = Math.max(0, e.offset.x);
      if (e.contentSize && e.size) {
        maxScroll = Math.max(0, e.contentSize.width - e.size.width);
      }
    },
    onTouchStart(e: HorizontalMouseDragEvent) {
      if (options?.disabled?.() || e.pointerType !== "mouse" || e.touches.length > 1) {
        drag = null;
        return;
      }
      drag = {
        id: e.identifier,
        startX: e.pageX,
        startY: e.pageY,
        startOffset: scrollOffset,
        active: false,
        rejected: false,
      };
    },
    onMoveShouldSetResponderCapture(e: HorizontalMouseDragEvent) {
      if (!drag || drag.rejected || e.identifier !== drag.id) return false;
      if (!drag.active) {
        const dx = e.pageX - drag.startX;
        const dy = e.pageY - drag.startY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return false;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          drag.active = true;
          move(e);
        } else {
          drag.rejected = true;
          return false;
        }
      }
      return drag.active;
    },
    onResponderGrant: () => true,
    onResponderTerminationRequest: () => false,
    onResponderMove: move,
    onResponderRelease: end,
    onResponderTerminate: end,
    onTouchEnd: end,
    onTouchCancel: end,
  };
}
