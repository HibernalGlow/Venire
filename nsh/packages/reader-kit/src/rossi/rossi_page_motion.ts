// Native page sprites do not support an alpha fade. Move their existing
// boxes on the UI thread, without allocating intermediate image variants.
import type { AnimatedValue } from "nsh";

export function createPageMotion<T extends Pick<AnimatedValue, "set" | "timing">>(
  createValue: (n: number) => T, sliding: { (): boolean; set(value: boolean): void },
  duration: () => number, width: () => number, direction: () => string, layout: () => string,
) {
  const outgoing = createValue(0), incoming = createValue(0);
  let distance = 0;

  function reset() {
    if (!distance) return;
    distance = 0;
    sliding.set(false);
    outgoing.set(0);
    incoming.set(0);
  }

  return {
    reset,
    begin(delta: number) {
      const size = width();
      if (!delta || duration() <= 0 || layout() === "vertical" || !(size > 0)) return;
      const sign = Math.sign(delta) * (direction() === "rtl" ? -1 : 1);
      distance = sign * size;
      // Start on input, even when the new page is still being decoded.
      incoming.set(distance);
      void outgoing.timing(-sign * Math.min(32, size * 0.04), {duration: 100, easing: "easeOut"});
    },
    enter() {
      const ms = Math.min(145, duration());
      if (!distance || ms <= 0 || layout() === "vertical") return;
      sliding.set(true);
      void outgoing.timing(-distance * 0.22, {duration: ms, easing: "easeOut"});
      return incoming.timing(0, {duration: ms, easing: "easeOut"});
    },
    style(slot: number) {
      return {
        backgroundColor: "#121212",
        opacity: slot === 0 || sliding() ? 1 : 0,
        transform: [{translateX: slot === 0 ? outgoing : incoming}],
      };
    },
  };
}
