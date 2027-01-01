import { expect, test } from "bun:test";
import { createPageMotion } from "./rossi_page_motion";

function fixture() {
  const options = { duration: 300, width: 1200, direction: "ltr", layout: "paged" };
  let visible = false;
  const sliding = Object.assign(() => visible, { set: (value: boolean) => { visible = value; } });
  const create = (value: number) => ({
    value,
    set(next: number) { this.value = next; },
    moves: [] as [number, number | undefined][],
    async timing(to: number, config?: { duration?: number }) {
      this.moves.push([to, config?.duration]);
      return { finished: true };
    },
  });
  const turn = createPageMotion(create, sliding, () => options.duration, () => options.width,
    () => options.direction, () => options.layout);
  const node = (slot: number) => turn.style(slot).transform[0].translateX;
  return { turn, options, front: node(0), incoming: node(1) };
}

test("horizontal turn follows reading order and reveals the new spread only on enter", async () => {
  for (const rtl of [false, true]) for (const delta of [-2, 1]) {
    const { turn, options, front, incoming } = fixture();
    options.direction = rtl ? "rtl" : "ltr";
    const sign = Math.sign(delta) * (rtl ? -1 : 1);
    turn.begin(delta);
    expect(front.moves).toEqual([[-32 * sign, 100]]);
    expect(turn.style(0).opacity).toBe(1);
    expect(turn.style(1).opacity).toBe(0);
    expect(incoming.value).toBe(1200 * sign);
    await turn.enter();
    expect(turn.style(1).opacity).toBe(1);
    expect(incoming.moves).toEqual([[0, 145]]);
    turn.reset();
    expect(incoming.value).toBe(0);
    expect(front.value).toBe(0);
    expect(turn.style(1).opacity).toBe(0);
    expect(turn.enter()).toBeUndefined();
  }
});

test("disabled motion, vertical scrolling, missing layout and stationary pages never slide", () => {
  for (const change of [{duration: 0}, {layout: "vertical"}, {width: 0}, {}]) {
    const { turn, options, front, incoming } = fixture();
    Object.assign(options, change);
    turn.begin(Object.keys(change).length);
    expect(turn.enter()).toBeUndefined();
    expect(front.moves).toHaveLength(0);
    expect(incoming.value).toBe(0);
  }
});

test("motion preferences are rechecked after a slow decode", () => {
  const { turn, options, incoming } = fixture();
  turn.begin(1);
  options.duration = 0;
  expect(turn.enter()).toBeUndefined();
  turn.reset();
  expect(incoming.value).toBe(0);
  options.duration = 75;
  turn.begin(1);
  void turn.enter();
  expect(incoming.moves).toEqual([[0, 75]]);
});
