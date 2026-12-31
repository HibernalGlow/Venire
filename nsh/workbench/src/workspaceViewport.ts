import { batch, computed, signal } from "nsh";

/**
 * The Reader owns its own full-window Overlay and measures its native viewport.
 * Its launch owner lives in the workspace below. Defer restructuring that owner
 * until the last overlay closes, including during progress restore and retry.
 */
export function createWorkspaceViewport(mobile: boolean, reading: () => boolean) {
  const measuredWidth = signal(mobile ? 390 : 1180);
  const measuredHeight = signal(mobile ? 844 : 760);
  const behindReader = (measure: () => number) =>
    computed<number>(previous => reading() && previous !== undefined ? previous : measure());
  const viewportWidth = behindReader(measuredWidth);
  const viewportHeight = behindReader(measuredHeight);
  const isCompact = computed(() => viewportWidth() < 760);
  function measure(width: number, height: number) {
    // Keep the last positive bounds even when a minimised window reports zero.
    batch(() => {
      if (Number.isFinite(width) && width > 0) measuredWidth.set(width);
      if (Number.isFinite(height) && height > 0) measuredHeight.set(height);
    });
  }
  return {viewportWidth, viewportHeight, isCompact, measure};
}
