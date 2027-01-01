/**
 * Two-stage debounced desktop edge hover-reveal controller for Rossi Reader.
 *
 * 1:1 framework-agnostic port of:
 * `vendor/rossi/lib/page/comic_read/widgets/chrome/reader_hover_reveal_layer.dart`
 *
 * Behavior:
 * 1. Entering the top or bottom edge trigger strip immediately reveals that bar.
 * 2. Moving onto the revealed bar cancels any pending hide timer so controls stay open.
 * 3. Leaving both trigger strip and bar schedules hiding after `hideDelayMs` (default 500ms, clamped 100..3000ms).
 * 4. Locked open while manual menu (`menuVisible`) or slider drag (`sliderRolling`) is active;
 *    only reconciles on the lock-release transition (`isHoverRevealLockReleased`).
 */

export const ROSSI_HOVER_TRIGGER_HEIGHT = 24;
export const ROSSI_HOVER_TRIGGER_HEIGHT_MIN = 8;
export const ROSSI_HOVER_TRIGGER_HEIGHT_MAX = 150;
export const ROSSI_HOVER_HIDE_DELAY_MIN_MS = 100;
export const ROSSI_HOVER_HIDE_DELAY_MAX_MS = 3000;
export const ROSSI_HOVER_HIDE_DELAY_DEFAULT_MS = 500;

export function clampRossiHoverTriggerHeight(height: number): number {
  if (!Number.isFinite(height)) return ROSSI_HOVER_TRIGGER_HEIGHT;
  return Math.max(
    ROSSI_HOVER_TRIGGER_HEIGHT_MIN,
    Math.min(ROSSI_HOVER_TRIGGER_HEIGHT_MAX, Math.round(height)),
  );
}

export interface RossiHoverLockState {
  readonly menuVisible: boolean;
  readonly sliderRolling: boolean;
}

export interface RossiHoverRevealOptions {
  readonly isEnabled: () => boolean;
  readonly isLockedOpen: () => boolean;
  readonly getHideDelayMs?: () => number;
  readonly onTopHoveredChange: (hovered: boolean) => void;
  readonly onBottomHoveredChange: (hovered: boolean) => void;
  readonly setTimer?: (fn: () => void, ms: number) => unknown;
  readonly clearTimer?: (handle: unknown) => void;
}

export interface RossiHoverRevealController {
  readonly enterTopTrigger: () => void;
  readonly exitTopTrigger: () => void;
  readonly enterTopBar: () => void;
  readonly exitTopBar: () => void;
  readonly enterBottomTrigger: () => void;
  readonly exitBottomTrigger: () => void;
  readonly enterBottomBar: () => void;
  readonly exitBottomBar: () => void;
  readonly reconcileLockRelease: () => void;
  readonly reset: () => void;
  readonly dispose: () => void;
}

export function clampRossiHoverHideDelayMs(delayMs: number): number {
  if (!Number.isFinite(delayMs)) return ROSSI_HOVER_HIDE_DELAY_DEFAULT_MS;
  return Math.max(
    ROSSI_HOVER_HIDE_DELAY_MIN_MS,
    Math.min(ROSSI_HOVER_HIDE_DELAY_MAX_MS, Math.round(delayMs)),
  );
}

/**
 * Exact 1:1 port of `isHoverRevealLockReleased` from `reader_hover_reveal_layer.dart`:
 * returns true only on the edge where manual menu or slider drag lock just released.
 */
export function isHoverRevealLockReleased(
  previous: RossiHoverLockState,
  current: RossiHoverLockState,
): boolean {
  return (
    (previous.menuVisible && !current.menuVisible) ||
    (previous.sliderRolling && !current.sliderRolling)
  );
}

export function createRossiHoverRevealController(
  options: RossiHoverRevealOptions,
): RossiHoverRevealController {
  const schedule = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const cancel = options.clearTimer ?? ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>));

  let topTriggerHovered = false;
  let topBarHovered = false;
  let bottomTriggerHovered = false;
  let bottomBarHovered = false;

  let topVisible = false;
  let bottomVisible = false;
  let topTimer: unknown = null;
  let bottomTimer: unknown = null;
  let disposed = false;

  const setTop = (next: boolean) => {
    if (topVisible === next) return;
    topVisible = next;
    options.onTopHoveredChange(next);
  };

  const setBottom = (next: boolean) => {
    if (bottomVisible === next) return;
    bottomVisible = next;
    options.onBottomHoveredChange(next);
  };

  const clearTopTimer = () => {
    if (topTimer !== null) {
      cancel(topTimer);
      topTimer = null;
    }
  };

  const clearBottomTimer = () => {
    if (bottomTimer !== null) {
      cancel(bottomTimer);
      bottomTimer = null;
    }
  };

  const delayMs = () =>
    clampRossiHoverHideDelayMs(
      options.getHideDelayMs ? options.getHideDelayMs() : ROSSI_HOVER_HIDE_DELAY_DEFAULT_MS,
    );

  const scheduleHideTop = () => {
    if (disposed || options.isLockedOpen()) return;
    if (topTriggerHovered || topBarHovered) return;
    clearTopTimer();
    topTimer = schedule(() => {
      topTimer = null;
      if (disposed || options.isLockedOpen()) return;
      if (!topTriggerHovered && !topBarHovered) {
        setTop(false);
      }
    }, delayMs());
  };

  const scheduleHideBottom = () => {
    if (disposed || options.isLockedOpen()) return;
    if (bottomTriggerHovered || bottomBarHovered) return;
    clearBottomTimer();
    bottomTimer = schedule(() => {
      bottomTimer = null;
      if (disposed || options.isLockedOpen()) return;
      if (!bottomTriggerHovered && !bottomBarHovered) {
        setBottom(false);
      }
    }, delayMs());
  };

  return {
    enterTopTrigger() {
      if (disposed || !options.isEnabled()) return;
      topTriggerHovered = true;
      clearTopTimer();
      setTop(true);
    },
    exitTopTrigger() {
      if (disposed) return;
      topTriggerHovered = false;
      scheduleHideTop();
    },
    enterTopBar() {
      if (disposed || !options.isEnabled()) return;
      // Hand off ownership when the revealed bar overlays the trigger strip so
      // leaving the bar still hides it even if exitTopTrigger is never sent.
      topTriggerHovered = false;
      topBarHovered = true;
      clearTopTimer();
      setTop(true);
    },
    exitTopBar() {
      if (disposed) return;
      topBarHovered = false;
      scheduleHideTop();
    },
    enterBottomTrigger() {
      if (disposed || !options.isEnabled()) return;
      bottomTriggerHovered = true;
      clearBottomTimer();
      setBottom(true);
    },
    exitBottomTrigger() {
      if (disposed) return;
      bottomTriggerHovered = false;
      scheduleHideBottom();
    },
    enterBottomBar() {
      if (disposed || !options.isEnabled()) return;
      bottomTriggerHovered = false;
      bottomBarHovered = true;
      clearBottomTimer();
      setBottom(true);
    },
    exitBottomBar() {
      if (disposed) return;
      bottomBarHovered = false;
      scheduleHideBottom();
    },
    reconcileLockRelease() {
      if (disposed || options.isLockedOpen()) return;
      if (!topTriggerHovered && !topBarHovered && topVisible) {
        scheduleHideTop();
      }
      if (!bottomTriggerHovered && !bottomBarHovered && bottomVisible) {
        scheduleHideBottom();
      }
    },
    reset() {
      topTriggerHovered = false;
      topBarHovered = false;
      bottomTriggerHovered = false;
      bottomBarHovered = false;
      clearTopTimer();
      clearBottomTimer();
      setTop(false);
      setBottom(false);
    },
    dispose() {
      disposed = true;
      clearTopTimer();
      clearBottomTimer();
    },
  };
}
