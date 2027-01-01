// NSH coordinates and lifecycle only. Direction, slop, inertia, snap stops
// and the choice of intent all belong to the per-inspector Rust slice.
import type { GestureResponderEvent, WheelEvent } from "nsh";

/** Native column offsets in logical pixels, or a normalized vertical gesture pose. */
export type DetailScrollListener = (previous: number, offset: number, extent: number, expansion: boolean) => void;

export interface DetailGestureBridge {
  detailGestureCreate(): number;
  detailGestureDispose(handle: number): void;
  detailGesture(handle: number, request: string): string;
  detailGestureSample(handle: number, dx: number, dy: number, time: number, end: boolean): string;
}

type PointerSample = Pick<GestureResponderEvent,
  "pageX" | "pageY" | "identifier" | "pointerType" | "timestamp" | "touches">;
type WheelSample = Pick<WheelEvent, "delta" | "deltaMode" | "modifiers">;
type Zone = "canvas" | "strip" | "content" | "drawer";
export interface DetailAxes {
  x: number;
  y: number;
  flip: number;
  cue: number;
  shift: number;
  claimed: boolean;
  dock_alpha: number;
  media_alpha: number;
  fold_comments: boolean;
  show_restore: boolean;
}
type Action = "reader" | { page: number } | { work: number } | null;
export const restingAxes: DetailAxes = {
  x: 0,
  y: 0,
  flip: 0,
  cue: 0,
  shift: 0,
  claimed: false,
  dock_alpha: 0,
  media_alpha: 1,
  fold_comments: false,
  show_restore: false,
};

export function createDetailGestures(bridge: DetailGestureBridge, port: {
  multi: boolean;
  wheelPages: () => boolean;
  swipeWorks: () => boolean;
  openReader?: () => void;
  changePage: (step: number) => void;
  changeWork: (step: number) => void;
  render: (axes: DetailAxes, settle: boolean) => void;
}) {
  const handle = bridge.detailGestureCreate();
  let size = { width: 390, height: 800, side: false };
  let origin: PointerSample | undefined;
  let claimed = false;
  const apply = (raw: string, settle: boolean) => {
    if (!raw) return;
    const { data } = JSON.parse(raw) as { data: DetailAxes & { action: Action } };
    const { action, ...axes } = data;
    claimed = axes.claimed;
    port.render(axes, settle);
    if (action === "reader") port.openReader?.();
    else if (action && "page" in action) port.changePage(action.page);
    else if (action && "work" in action) port.changeWork(action.work);
  };
  const send = (request: object, settle = false) => {
    apply(bridge.detailGesture(handle, JSON.stringify(request)), settle);
  };
  const cancel = () => {
    if (origin) send({ op: "cancel" }, true);
    origin = undefined;
  };
  const collapse = () => {
    origin = undefined;
    send({ op: "collapse" }, true);
  };
  const context = (zone: Zone, at_top: boolean, mouse: boolean) => ({
    ...size, zone, at_top, mouse, multi: port.multi, wheel_pages: port.wheelPages(),
    swipe_works: port.swipeWorks(), reader: !!port.openReader,
  });
  const sample = (e: PointerSample, end: boolean) => {
    if (!origin) return;
    if (e.touches.length > 1 || origin.identifier !== e.identifier) return cancel();
    const dx = e.pageX - origin.pageX, dy = e.pageY - origin.pageY;
    if (end) origin = undefined;
    apply(bridge.detailGestureSample(handle, dx, dy, e.timestamp, end), end);
  };
  const bindings = (zone: Zone, atTop = () => true) => ({
    // Let an inner horizontal shelf keep its own sequence by stopping
    // the start event. Subsequent samples without an origin are ignored.
    onTouchStart: (e: PointerSample) => {
      cancel();
      if (e.touches.length > 1) return;
      origin = e;
      send({ op: "begin", ctx: context(zone, atTop(), e.pointerType === "mouse"), time: e.timestamp });
    },
    onTouchMoveCapture: (e: PointerSample) => sample(e, false),
    onTouchEndCapture: (e: PointerSample) => sample(e, true),
    onTouchCancelCapture: cancel,
    onMoveShouldSetResponderCapture: () => claimed,
    onResponderGrant: () => true,
    onResponderTerminationRequest: () => false,
    onResponderTerminate: cancel,
    onWheel: (e: WheelSample) => {
      if (e.modifiers.control || e.modifiers.platform) return;
      send({ op: "wheel", ctx: context(zone, atTop(), true), time: Date.now(),
        x: e.delta.x, y: e.delta.y, lines: e.deltaMode === "lines" });
    },
  });
  return {
    bindings,
    layout(width: number, height: number, side: boolean) {
      if (side !== size.side) collapse();
      size = { width, height, side };
    },
    contentScroll(offset: number, maxOffset: number) {
      send({ op: "content_scroll", offset, max_offset: maxOffset, compact: size.width < 640, side: size.side }, true);
    },
    toggleExpand() {
      if (size.side) return false;
      send({ op: "toggle_expand", compact: size.width < 640 }, true);
      return true;
    },
    closeArtist: () => send({ op: "close_artist" }, true),
    toggleArtist() {
      if (size.side) return false;
      send({ op: "toggle_artist", compact: size.width < 640 }, true);
      return true;
    },
    fold: (down: boolean) => { if (!size.side) send({ op: down ? "fold" : "unfold" }, true); },
    collapse,
    dispose() { bridge.detailGestureDispose(handle); },
  };
}
export type DetailGestures = ReturnType<typeof createDetailGestures>;
