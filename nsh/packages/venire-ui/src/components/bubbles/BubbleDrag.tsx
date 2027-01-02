// Flutter workspace_bubble_drag_dismiss.dart. Only coordinates, hit testing and
// feedback live here. The host supplies the shared Rust gesture classifier.
import { cleanup, computed, context, signal, Text, View, type GestureResponderEvent, type JSX } from "nsh";
import { Haptics } from "nsh/mobile";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../expressive/expressive_motion";
import { tr } from "../../i18n/nsh_i18n";
import type { WorkspaceBubbleItem } from "./types";
import { VenireWorkspaceBubbleAvatar } from "./VenireWorkspaceBubbleAvatar";

type Edge = "left" | "right" | "up" | "down";
type DragActions = Pick<BubbleDragPort, "dismiss" | "cycle">;
type Feedback = "idle" | "dragging" | "overDropZone" | "previous" | "next";
interface Preview {
  item: WorkspaceBubbleItem;
  x: number; y: number;
  zone: { left: number; top: number; width: number; height: number };
  hot: boolean;
  dismissing?: boolean;
}
export interface BubbleDragPort {
  width: () => number;
  height: () => number;
  classify: (sample: object) => string;
  dismiss: (id: string) => void;
  cycle: (step: number) => void;
}

export function createBubbleDrag(port: BubbleDragPort) {
  const preview = signal<Preview | null>(null);
  const dragging = computed(() => preview()?.item.workspaceId);
  let pointer: { event: GestureResponderEvent; item: WorkspaceBubbleItem; edge: Edge; actions: DragActions } | null = null;
  let exitTimer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    if (exitTimer !== undefined) clearTimeout(exitTimer);
    exitTimer = undefined;
    pointer = null;
    preview.set(null);
  };
  let claimed = false;
  let lastDrag: string | undefined;
  const canPress = (id: string) => lastDrag !== id;
  const dismissDuration = signal(0);
  const start = (item: WorkspaceBubbleItem, edge: Edge, e: GestureResponderEvent, actions: DragActions = port) => {
    cancel();
    claimed = false;
    lastDrag = undefined;
    if (e.touches.length > 1) return;
    pointer = { item, edge, event: e, actions };
  };
  function move(e: GestureResponderEvent, release: boolean) {
    if (!pointer || pointer.event.identifier !== e.identifier) return;
    const { event, edge, item, actions } = pointer;
    const dx = e.pageX - event.pageX, dy = e.pageY - event.pageY;
    const width = Math.min(184, Math.max(0, port.width() - 24));
    const clamp = (v: number, max: number) => Math.max(12, Math.min(max - 12, v));
    const zone = {
      width, height: 52,
      left: clamp(event.pageX - (edge === "left" ? width + 20 : edge === "right" ? -20 : width / 2), port.width() - width),
      top: clamp(event.pageY + (edge === "up" ? -72 : edge === "down" ? 20 : -26), port.height() - 52),
    };
    const inDropZone = e.pageX >= zone.left - 24 && e.pageX < zone.left + width + 24 &&
      e.pageY >= zone.top - 24 && e.pageY < zone.top + 76;
    const feedback = port.classify({ edge, dx, dy, inDropZone,
      wasDragging: !!preview(), elapsedMs: e.timestamp - event.timestamp }) as Feedback;
    const hot = feedback === "overDropZone";
    if (feedback !== "idle") claimed = true;
    if (release) {
      pointer = null;
      if (claimed) {
        lastDrag = item.workspaceId;
        queueMicrotask(() => { lastDrag = undefined; });
      }
      if (hot) {
        if (dismissDuration() > 0) {
          preview.set({ item, zone, x: e.pageX - 22, y: e.pageY - 22, hot, dismissing: true });
          exitTimer = setTimeout(cancel, dismissDuration());
        } else cancel();
        actions.dismiss(item.workspaceId);
        Haptics.impact("medium");
        return;
      }
      cancel();
      if (feedback === "next" || feedback === "previous") actions.cycle(feedback === "next" ? 1 : -1);
    } else if (feedback === "dragging" || hot) {
      preview.set({ item, zone, x: e.pageX - 22, y: e.pageY - 22, hot });
    }
  }
  return { preview, dragging, start, move, cancel, canPress, dismissDuration, claimed: () => claimed };
}
export const BubbleDragScope = context<ReturnType<typeof createBubbleDrag> | null>(null);

export function BubbleDragTarget(props: { item: WorkspaceBubbleItem; edge: Edge; actions?: DragActions; style?: Record<string, unknown>; children?: JSX.Element }) {
  const drag = BubbleDragScope();
  if (!drag) return <View style={{ flexShrink: 0, ...props.style }}>{props.children}</View>;
  return <View testID={"bubble-drag-" + props.item.workspaceId}
    style={{ flexShrink: 0, ...props.style, opacity: drag.dragging() === props.item.workspaceId ? 0.24 : 1 }}
    onTouchStartCapture={e => drag.start(props.item, props.edge, e, props.actions)}
    onMoveShouldSetResponderCapture={drag.claimed}
    onResponderGrant={() => true}
    onResponderTerminationRequest={() => false}
    onResponderTerminate={drag.cancel}
    onTouchMoveCapture={e => drag.move(e, false)}
    onTouchEndCapture={e => drag.move(e, true)}
    onTouchCancelCapture={drag.cancel}>
    {props.children}
  </View>;
}

export function BubbleDragOverlay(props: { isDark: () => boolean }) {
  const drag = BubbleDragScope();
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotionRole("microEffect");
  if (drag) {
    drag.dismissDuration.set(motion().durationMs);
    cleanup(drag.cancel);
  }
  return <If when={drag?.preview()}>{p =>
    <View class="absolute inset-0" style={{ pointerEvents: "none" }}>
      <View class="absolute items-center justify-center" style={{
        ...p().zone, opacity: p().dismissing ? 0 : 1, borderRadius: 16, borderWidth: 1, borderColor: theme().colors.error,
        backgroundColor: p().hot ? theme().colors.error : theme().colors.surfaceContainerHigh,
        transform: [{ scale: p().hot ? 1.06 : 1 }],
        ...buildVenireTransitionStyle(motion(), "background-color, transform, opacity"),
      }}>
        <Text class="font-bold" style={{ color: p().hot ? theme().colors.onError : theme().colors.error }}>
          {tr(p().hot ? "bubble.drop" : "bubble.drag")}
        </Text>
      </View>
      <View
        class="absolute"
        style={{
          left: p().x,
          top: p().y,
          borderRadius: p().dismissing ? 16 : 999,
          opacity: p().dismissing || p().hot ? 0.72 : 0.96,
          transform: [{ scale: p().dismissing || p().hot ? 0.9 : 1.08 }],
          ...(p().dismissing
            ? {
                elevation: 8,
                shadowColor: theme().colors.shadow,
                shadowOpacity: 0.24,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
              }
            : null),
          ...buildVenireTransitionStyle(motion(), "transform, opacity, border-radius"),
        }}
      >
        <VenireWorkspaceBubbleAvatar item={p().item} selected={() => true} size={44} isDark={props.isDark} />
      </View>
    </View>
  }</If>;
}
