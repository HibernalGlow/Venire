import { cleanup, signal, Text, View, type GestureResponderEvent } from "nsh";
import { Haptics } from "nsh/mobile";
import { VenireWorkspaceBubbleAvatar } from "../../packages/venire-ui/src/components/bubbles/VenireWorkspaceBubbleAvatar";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../../packages/venire-ui/src/components/expressive/expressive_motion";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { AppBubblesController } from "./appBubblesController";

interface Props {
  bubbles: AppBubblesController;
  isDark: () => boolean;
  title: () => string;
  onPull: (progress: number) => void;
}

// The shell samples coordinates and renders the transient feedback. The
// recognizer and all committed workspace transitions run on the Rust side.
export function AppBubbleIsland(props: Props) {
  const b = props.bubbles;
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotionRole("microEffect");
  const hint = signal<string | undefined>(undefined);
  const danger = () => hint() === "drop";
  let pointer: {owner: string; origin: GestureResponderEvent; last: GestureResponderEvent} | undefined;
  let claimed = false;
  let tap: ReturnType<typeof setTimeout> | undefined;
  const stopTap = () => {
    if (tap !== undefined) clearTimeout(tap);
    tap = undefined;
  };
  function reset() {
    pointer = undefined;
    hint.set(undefined);
    props.onPull(0);
  }
  cleanup(() => { stopTap(); reset(); });
  const start = (event: GestureResponderEvent) => {
    const owner = b.activeBubbleId();
    if (!owner || event.touches.length > 1) { reset(); return; }
    b.island(owner);
    claimed = false;
    velocity = {vx:0,vy:0};
    pointer = {owner, origin:event, last:event};
  };
  let velocity = {vx:0,vy:0};
  const sample = (e: GestureResponderEvent, release: boolean) => {
    if (!pointer || pointer.origin.identifier !== e.identifier) return;
    const {owner,origin,last} = pointer;
    const dt = Math.max(1, e.timestamp - last.timestamp);
    if (!release || dt > 75 || e.pageX !== last.pageX || e.pageY !== last.pageY) {
      velocity = {vx:(e.pageX - last.pageX)*1000/dt, vy:(e.pageY - last.pageY)*1000/dt};
    }
    pointer.last = e;
    const response = b.island(owner, {dx:e.pageX - origin.pageX,dy:e.pageY - origin.pageY,...velocity,release});
    claimed = response.claimed;
    if (claimed) stopTap();
    if (response.haptic === "selection") Haptics.selection();
    else if (response.haptic) Haptics.impact(response.haptic);
    if (release) return reset();
    hint.set(response.hint);
    props.onPull(response.progress);
  };
  return <View class="flex-row items-center gap-[6px] px-[8px]" testID="bubble-island" role="button"
    accessibilityLabel={props.title()}
    style={{
      height: 32, maxWidth:"78%", borderRadius: danger() ? 12 : 16,
      backgroundColor: danger() ? theme().colors.error : theme().colors.surfaceContainerHigh,
      ...buildVenireTransitionStyle(motion(),"background-color, border-radius"),
    }}
    onTouchStart={start} onTouchMove={e => sample(e,false)} onTouchEnd={e => sample(e,true)}
    onTouchCancel={reset} onMoveShouldSetResponder={() => claimed} onResponderGrant={() => true}
    onResponderTerminate={reset}
    onPress={e => {
      if (claimed) return;
      if (e.clickCount === 0) return void b.toggleBarExpanded();
      if (tap !== undefined) { stopTap(); b.toggleFloating(); return; }
      const id = b.activeBubbleId();
      tap = setTimeout(() => {
        tap = undefined;
        if (id && b.activeBubbleId() === id) b.toggleBarExpanded();
      }, 240);
    }}
    onLongPress={() => { stopTap(); claimed = true; b.setBarState("expanded"); }}>
    <Each of={b.activeItem() ? [b.activeItem()!] : []}>{item =>
      <VenireWorkspaceBubbleAvatar item={item()} size={24} selected={() => true} isDark={props.isDark} />
    }</Each>
    <Text class="truncate font-bold text-[13px]" style={{flexShrink:1,color:danger() ? theme().colors.onError : theme().colors.onSurface}}>
      {hint() ? tr("bubble." + hint()) : props.title()}
    </Text>
    {b.items().length > 1 && !hint() ? <Text class="text-[11px]" style={{color:theme().colors.primary}}>{String(b.items().length)}</Text> : null}
  </View>;
}
