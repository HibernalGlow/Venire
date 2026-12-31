// Flutter workspace_bubble_drag_dismiss.dart. Only coordinates, hit testing and
// feedback live here. The host supplies the shared Rust gesture classifier.
import { context, signal, Text, View, type GestureResponderEvent, type JSX } from "nsh";
import { Haptics } from "nsh/mobile";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../expressive/expressive_motion";
import { tr } from "../../i18n/nsh_i18n";
import type { WorkspaceBubbleItem } from "./types";
import { VenireWorkspaceBubbleAvatar } from "./VenireWorkspaceBubbleAvatar";

type Edge = "left" | "up" | "down";
type Feedback = "idle" | "dragging" | "overDropZone" | "previous" | "next";
interface Preview {
  item: WorkspaceBubbleItem;
  x: number; y: number;
  zone: { left: number; top: number; width: number; height: number };
  hot: boolean;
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
  let pointer: { event: GestureResponderEvent; item: WorkspaceBubbleItem; edge: Edge } | null = null;
  const cancel = () => { pointer = null; preview.set(null); };
  const start = (item: WorkspaceBubbleItem, edge: Edge, e: GestureResponderEvent) => {
    if (e.touches.length > 1) return cancel();
    pointer = { item, edge, event: e };
  };
  function move(e: GestureResponderEvent, release: boolean) {
    if (!pointer || pointer.event.identifier !== e.identifier) return;
    const { event, edge, item } = pointer;
    const dx = e.pageX - event.pageX, dy = e.pageY - event.pageY;
    const width = Math.min(184, Math.max(0, port.width() - 24));
    const clamp = (v: number, max: number) => Math.max(12, Math.min(max - 12, v));
    const zone = {
      width, height: 52,
      left: clamp(event.pageX - (edge === "left" ? width + 42 : width / 2), port.width() - width),
      top: clamp(event.pageY + (edge === "up" ? -94 : edge === "down" ? 42 : -26), port.height() - 52),
    };
    const inDropZone = e.pageX >= zone.left - 24 && e.pageX < zone.left + width + 24 &&
      e.pageY >= zone.top - 24 && e.pageY < zone.top + 76;
    const feedback = port.classify({ edge, dx, dy, inDropZone,
      wasDragging: !!preview(), elapsedMs: e.timestamp - event.timestamp }) as Feedback;
    const hot = feedback === "overDropZone";
    if (release) {
      cancel();
      if (hot) { Haptics.impact("medium"); port.dismiss(item.workspaceId); }
      else if (feedback === "next" || feedback === "previous") port.cycle(feedback === "next" ? 1 : -1);
    } else if (feedback === "dragging" || hot) {
      preview.set({ item, zone, x: e.pageX - 22, y: e.pageY - 22, hot });
    }
  }
  return { preview, start, move, cancel };
}
export const BubbleDragScope = context<ReturnType<typeof createBubbleDrag> | null>(null);

export function BubbleDragTarget(props: { item: WorkspaceBubbleItem; edge: Edge; children?: JSX.Element }) {
  const drag = BubbleDragScope();
  if (!drag) return props.children;
  return <View testID={"bubble-drag-" + props.item.workspaceId}
    style={{ opacity: drag.preview()?.item.workspaceId === props.item.workspaceId ? 0.24 : 1 }}
    onTouchStartCapture={e => drag.start(props.item, props.edge, e)}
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
  return <If when={drag?.preview()}>{p =>
    <View class="absolute inset-0" style={{ pointerEvents: "none" }}>
      <View class="absolute items-center justify-center" style={{
        ...p().zone, borderRadius: 16, elevation: p().hot ? 8 : 4,
        backgroundColor: p().hot ? theme().colors.error : theme().colors.surfaceContainerHigh,
        transform: [{ scale: p().hot ? 1.06 : 1 }],
        ...buildVenireTransitionStyle(motion(), "background-color, transform"),
      }}>
        <Text class="font-bold" style={{ color: p().hot ? theme().colors.onError : theme().colors.error }}>
          {tr(p().hot ? "bubble.drop" : "bubble.drag")}
        </Text>
      </View>
      <View class="absolute" style={{ left: p().x, top: p().y, opacity: p().hot ? 0.72 : 0.96,
        transform: [{ scale: p().hot ? 0.9 : 1.08 }], ...buildVenireTransitionStyle(motion(), "transform, opacity") }}>
        <VenireWorkspaceBubbleAvatar item={p().item} selected={() => true} size={44} isDark={props.isDark} />
      </View>
    </View>
  }</If>;
}
