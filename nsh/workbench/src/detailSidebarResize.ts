import {cleanup, signal} from "nsh";
import {StateFacade} from "venire-state-nshm";
import type {SidebarResizeDragController} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarResizeHandle";

// A dedicated session keeps handle input separate from image gestures.
// Rust decides the threshold, drag direction, clamping and tap suppression.
export function detailSidebarResize(
  side: () => "left" | "right",
  width: () => number,
  viewport: () => number,
  render: (width: number | undefined) => void,
  save: (width:number) => void,
): SidebarResizeDragController {
  const handle = StateFacade.detailGestureCreate();
  cleanup(() => StateFacade.detailGestureDispose(handle));
  const dragging = signal(false);
  let tracking = false;
  const send = (op:string, fields?:object) => {
    const raw = StateFacade.detailGesture(handle,JSON.stringify({op:"sidebar_resize_"+op,...fields}));
    if (!raw) return;
    const state = JSON.parse(raw).data.sidebar_resize;
    if (!state) return;
    tracking = state.tracking;
    dragging.set(state.dragging);
    if (state.dragging) render(state.width);
    else if (state.resize_ended) {
      save(state.width);
      render(undefined);
    } else if (op === "cancel") render(undefined);
    return state.collapse_requested;
  };
  return {
    begin: x => {
      if (!tracking && Number.isFinite(x))
        send("begin",{side:side(),page_x:x,width:width(),viewport_width:viewport()});
    },
    move: x => { if (tracking && Number.isFinite(x)) send("move",{page_x:x}); },
    end: () => { if (tracking) send("end"); },
    cancel: () => { if (tracking) send("cancel"); },
    consumePressShouldCollapse: () => send("press") === true,
    isTracking: () => tracking,
    isDragging: dragging,
  };
}
