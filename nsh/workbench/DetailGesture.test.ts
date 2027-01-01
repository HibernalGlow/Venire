// No platform views required. Replay pointer sequences through the real
// inspector adapter and Crux facade, including live settings changes.
import { expect, test } from "nsh/test";
import { StateFacade } from "venire-state-nshm";
import { createDetailGestures, restingAxes } from "../packages/venire-ui/src/components/detail/detail_gestures.ts";

function fixture(multi = true) {
  let axes = restingAxes;
  const state = { page: 0, work: 2, opened: [] as number[], wheel: true, swipe: false };
  const controls = createDetailGestures(StateFacade, {
    multi,
    wheelPages: () => state.wheel,
    swipeWorks: () => state.swipe,
    changePage: step => { state.page += step; },
    changeWork: step => { state.work += step; },
    openReader: () => state.opened.push(state.page),
    render: next => { axes = next; },
  });
  return { controls, state, axes: () => axes };
}

const pointer = (pageX: number, pageY: number, timestamp: number, pointerType: "touch" | "mouse" = "touch") =>
  ({ pageX, pageY, timestamp, pointerType, touches: [], identifier: 5 });
const wheel = (x: number, y: number) => ({
  delta: { x, y }, deltaMode: "points" as const,
  modifiers: { control: false, shift: false, alt: false, platform: false, altGraph: false },
});

test("wheel setting changes immediately and reader opens once at the selected page", () => {
  const { controls, state, axes } = fixture();
  try {
    const canvas = controls.bindings("canvas");
    const strip = controls.bindings("strip");
    canvas.onWheel(wheel(0, 120));
    expect(state.page).toBe(1);
    expect(axes().y).toBe(0);
    state.wheel = false;
    canvas.onWheel(wheel(0, 120));
    expect(axes().y).toBeGreaterThan(0);
    strip.onWheel(wheel(0, -120));
    expect(axes().y).toBe(0);
    strip.onTouchStart(pointer(280, 350, 0));
    strip.onTouchMoveCapture(pointer(150, 347, 100));
    expect(strip.onMoveShouldSetResponderCapture()).toBe(true);
    expect(axes().cue).toBeGreaterThan(0.42);
    strip.onTouchEndCapture(pointer(120, 345, 150));
    strip.onTouchEndCapture(pointer(120, 345, 155));
    expect(state.opened).toEqual([1]);
    expect(axes().cue).toBe(0);
  } finally { controls.dispose(); }
});

test("cancel restores axes, side layout releases content, horizontal drags use only one owner", () => {
  const { controls, state, axes } = fixture();
  try {
    state.swipe = true;
    const canvas = controls.bindings("canvas");
    const strip = controls.bindings("strip");
    canvas.onTouchStart(pointer(150, 100, 0));
    canvas.onTouchMoveCapture(pointer(149, 236, 130));
    expect(axes().flip).toBeGreaterThan(0.35);
    canvas.onTouchCancelCapture();
    expect(axes()).toEqual(restingAxes);
    canvas.onTouchStart(pointer(280, 120, 200));
    canvas.onTouchMoveCapture(pointer(120, 122, 300));
    expect(canvas.onMoveShouldSetResponderCapture()).toBe(false);
    canvas.onTouchEndCapture(pointer(100, 122, 320));
    canvas.onTouchStart(pointer(280, 120, 400, "mouse"));
    canvas.onTouchMoveCapture(pointer(120, 121, 450, "mouse"));
    expect(canvas.onMoveShouldSetResponderCapture()).toBe(false);
    expect(axes().shift).toBe(0);
    canvas.onTouchEndCapture(pointer(120, 121, 500, "mouse"));
    expect(state.page).toBe(0);
    expect(state.work).toBe(2);
    strip.onTouchStart(pointer(80, 420, 600));
    strip.onTouchEndCapture(pointer(240, 421, 750));
    expect(axes().x).toBe(1);
    controls.closeArtist();
    expect(axes().x).toBe(0);
    controls.fold(true);
    expect(axes().flip).toBe(1);
    controls.layout(1200, 800, true);
    strip.onWheel(wheel(0, 150));
    expect(axes()).toEqual(restingAxes);
  } finally { controls.dispose(); }
});

test("only a single image follows the swipe-to-switch-work preference", () => {
  const { controls, state } = fixture(false);
  try {
    const canvas = controls.bindings("canvas");
    const swipe = () => {
      canvas.onTouchStart(pointer(250, 100, 0));
      canvas.onTouchEndCapture(pointer(80, 101, 120));
    };
    swipe();
    expect(state.work).toBe(2);
    state.swipe = true;
    swipe();
    expect(state.work).toBe(3);
    expect(state.opened).toEqual([]);
  } finally { controls.dispose(); }
});

test("crux coordinates content wheel collapse, dock/media alpha projection, contentScroll, and toggleExpand", () => {
  const { controls, axes } = fixture(false);
  try {
    const content = controls.bindings("content");
    expect(axes().dock_alpha).toBe(0);
    expect(axes().media_alpha).toBe(1);
    expect(axes().show_restore).toBe(false);

    // Toggle expand from resting snaps directly to full collapsed dock state.
    controls.toggleExpand();
    expect(axes().y).toBe(1);
    expect(axes().dock_alpha).toBe(1);
    expect(axes().media_alpha).toBe(0);
    expect(axes().show_restore).toBe(true);

    // Toggle expand again restores full image.
    controls.toggleExpand();
    expect(axes().y).toBe(0);
    expect(axes().dock_alpha).toBe(0);
    expect(axes().media_alpha).toBe(1);
    expect(axes().show_restore).toBe(false);

    // Downward wheel in content collapses the image first before inner scrolling.
    content.onWheel(wheel(0, 140));
    expect(axes().y).toBeGreaterThan(0);
    expect(axes().media_alpha).toBeLessThan(1);

    // Restore via collapse(), then verify native content scroll past threshold auto-snaps collapse in CRUX.
    controls.collapse();
    expect(axes().y).toBe(0);
    controls.contentScroll(80, 400);
    expect(axes().y).toBe(1);
    expect(axes().dock_alpha).toBe(1);
  } finally { controls.dispose(); }
});
