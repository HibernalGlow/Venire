import { describe, expect, test } from "bun:test";
import {
  ROSSI_HOVER_HIDE_DELAY_DEFAULT_MS,
  ROSSI_HOVER_HIDE_DELAY_MAX_MS,
  ROSSI_HOVER_HIDE_DELAY_MIN_MS,
  ROSSI_HOVER_TRIGGER_HEIGHT,
  clampRossiHoverHideDelayMs,
  createRossiHoverRevealController,
  isHoverRevealLockReleased,
} from "./rossi_hover_reveal";

function createFakeTimers() {
  let nextId = 1;
  const pending = new Map<number, { fn: () => void; ms: number }>();
  return {
    pending,
    setTimer(fn: () => void, ms: number) {
      const id = nextId++;
      pending.set(id, { fn, ms });
      return id;
    },
    clearTimer(handle: unknown) {
      pending.delete(handle as number);
    },
    flushAll() {
      const entries = [...pending.entries()];
      pending.clear();
      for (const [, item] of entries) item.fn();
    },
  };
}

describe("rossi_hover_reveal (1:1 port of reader_hover_reveal_layer.dart)", () => {
  test("clamps hide delay to [100, 3000]ms with 500ms default", () => {
    expect(ROSSI_HOVER_TRIGGER_HEIGHT).toBe(24);
    expect(clampRossiHoverHideDelayMs(Number.NaN)).toBe(ROSSI_HOVER_HIDE_DELAY_DEFAULT_MS);
    expect(clampRossiHoverHideDelayMs(20)).toBe(ROSSI_HOVER_HIDE_DELAY_MIN_MS);
    expect(clampRossiHoverHideDelayMs(9999)).toBe(ROSSI_HOVER_HIDE_DELAY_MAX_MS);
    expect(clampRossiHoverHideDelayMs(650)).toBe(650);
  });

  test("isHoverRevealLockReleased only triggers on lock release edge", () => {
    expect(
      isHoverRevealLockReleased(
        { menuVisible: true, sliderRolling: false },
        { menuVisible: false, sliderRolling: false },
      ),
    ).toBe(true);
    expect(
      isHoverRevealLockReleased(
        { menuVisible: false, sliderRolling: true },
        { menuVisible: false, sliderRolling: false },
      ),
    ).toBe(true);
    expect(
      isHoverRevealLockReleased(
        { menuVisible: false, sliderRolling: false },
        { menuVisible: false, sliderRolling: false },
      ),
    ).toBe(false);
    expect(
      isHoverRevealLockReleased(
        { menuVisible: false, sliderRolling: false },
        { menuVisible: true, sliderRolling: false },
      ),
    ).toBe(false);
  });

  test("two-stage debounced hover keeps bar visible while pointer moves from trigger to bar", () => {
    const timers = createFakeTimers();
    const topEvents: boolean[] = [];
    const bottomEvents: boolean[] = [];
    let locked = false;

    const ctrl = createRossiHoverRevealController({
      isEnabled: () => true,
      isLockedOpen: () => locked,
      getHideDelayMs: () => 400,
      onTopHoveredChange: (v) => topEvents.push(v),
      onBottomHoveredChange: (v) => bottomEvents.push(v),
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    });

    ctrl.enterTopTrigger();
    expect(topEvents).toEqual([true]);

    // Move from trigger into bar: exit trigger schedules hide, enter bar cancels it
    ctrl.exitTopTrigger();
    expect(timers.pending.size).toBe(1);
    ctrl.enterTopBar();
    expect(timers.pending.size).toBe(0);
    expect(topEvents).toEqual([true]);

    // Leaving bar schedules hide after 400ms
    ctrl.exitTopBar();
    expect(timers.pending.size).toBe(1);
    timers.flushAll();
    expect(topEvents).toEqual([true, false]);

    // Bottom bar locked open during slider drag; releasing lock schedules hide
    ctrl.enterBottomTrigger();
    locked = true;
    ctrl.exitBottomTrigger();
    expect(timers.pending.size).toBe(0);
    expect(bottomEvents).toEqual([true]);

    locked = false;
    ctrl.reconcileLockRelease();
    expect(timers.pending.size).toBe(1);
    timers.flushAll();
    expect(bottomEvents).toEqual([true, false]);

    ctrl.dispose();
  });

  test("ignores hover when disabled and cancels timers on dispose", () => {
    const timers = createFakeTimers();
    const events: boolean[] = [];
    let enabled = false;

    const ctrl = createRossiHoverRevealController({
      isEnabled: () => enabled,
      isLockedOpen: () => false,
      onTopHoveredChange: (v) => events.push(v),
      onBottomHoveredChange: (v) => events.push(v),
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    });

    ctrl.enterTopTrigger();
    ctrl.enterBottomTrigger();
    expect(events).toEqual([]);

    enabled = true;
    ctrl.enterTopTrigger();
    ctrl.exitTopTrigger();
    expect(timers.pending.size).toBe(1);
    ctrl.dispose();
    expect(timers.pending.size).toBe(0);
  });

  test("entering bar clears stuck trigger state when exitTrigger is dropped", () => {
    const timers = createFakeTimers();
    const topEvents: boolean[] = [];
    const bottomEvents: boolean[] = [];
    const ctrl = createRossiHoverRevealController({
      isEnabled: () => true,
      isLockedOpen: () => false,
      getHideDelayMs: () => 300,
      onTopHoveredChange: (v) => topEvents.push(v),
      onBottomHoveredChange: (v) => bottomEvents.push(v),
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    });

    ctrl.enterTopTrigger();
    ctrl.enterTopBar();
    ctrl.exitTopBar();
    expect(timers.pending.size).toBe(1);
    timers.flushAll();
    expect(topEvents).toEqual([true, false]);

    ctrl.enterBottomTrigger();
    ctrl.enterBottomBar();
    ctrl.exitBottomBar();
    expect(timers.pending.size).toBe(1);
    timers.flushAll();
    expect(bottomEvents).toEqual([true, false]);

    ctrl.dispose();
  });
});
