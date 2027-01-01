import { expect, test } from "bun:test";
import {
  publishActiveBindings, readActiveBindings, readActiveWheelPaging, resolveOperationBindingBridge,
  type OperationBindingEntry,
} from "./rossi_operation_binding";
import { createWheelDispatcher } from "./rossi_wheel";

const entries: readonly OperationBindingEntry[] = [{
  id: "custom", action: "reader.page-right", context: "reader", enabled: true,
  input: { device: "wheel", direction: "left" },
}];
const config = { threshold: 36, intervalMs: 480, reverseMs: 160 };

function fixture() {
  const actions: string[] = [];
  const samples: unknown[][] = [];
  let resolutions = 0;
  const bridge = resolveOperationBindingBridge({
    resolveInput(_: string, descriptor: string, contexts: string, direction: string) {
      resolutions++;
      const input = JSON.parse(descriptor);
      const match = input.ctrl ? { matched: true, action: "reader.zoom-in" }
        : input.direction === "left" && JSON.parse(contexts)[0] === "reader"
        ? { matched: true, action: "reader.page-right", pageTurn: direction === "rtl" ? "previous" : "next" }
        : { matched: false };
      return JSON.stringify({ok: true, data: match});
    },
    acceptWheelPage(...args: unknown[]) {
      samples.push(args);
      return samples.length === 1;
    },
  });
  const dispatch = createWheelDispatcher();
  const handlers = {
    onNextPage() { actions.push("next"); }, onPrevPage() { actions.push("prev"); },
    onZoomIn() { actions.push("zoom"); }, onZoomOut() {}, onResetView() {}, onToggleControls() {},
  };
  return { dispatch, bridge, handlers: () => handlers, actions, samples, resolutions: () => resolutions };
}

test("wheel burst gates resolved page actions and reuses one binding lookup", () => {
  const f = fixture();
  const event = { delta: { x: 32, y: 2 }, deltaMode: "points" } as const;
  for (let i = 0; i < 1000; i++) {
    f.dispatch(event, 5, f.bridge, entries, ["reader"], "rtl", true, config, f.handlers);
  }
  expect(f.resolutions()).toBe(1);
  expect(f.samples).toHaveLength(1000);
  expect(f.samples[0]).toEqual([5, -32, false, 36, 480, 160]);
  expect(f.actions).toEqual(["prev"]);
  f.dispatch(event, 5, f.bridge, entries, ["reader"], "ltr", true, config, f.handlers);
  expect(f.samples.at(-1)).toEqual([5, 32, false, 36, 480, 160]);
  f.dispatch(event, 5, f.bridge, [...entries], ["reader"], "ltr", true, config, f.handlers);
  expect(f.resolutions()).toBe(3);
});

test("disabled, unbound, modal, invalid and zoom input never consume the page cooldown", () => {
  const f = fixture();
  const wheel = (x: number, ctrl = false, ctx = "reader", list = entries) =>
    f.dispatch({delta: {x}, modifiers: {ctrl}, deltaMode: "lines"}, 8, f.bridge, list,
      [ctx], "ltr", false, undefined, f.handlers);
  wheel(-1, false, "reader", []);
  wheel(1);
  wheel(-1, false, "modal");
  wheel(NaN);
  wheel(0);
  wheel(-1, true);
  wheel(-1, true);
  wheel(-1);
  expect(f.samples).toEqual([[8, 1, true, 0, 0, 0]]);
  expect(f.actions).toEqual(["zoom", "zoom", "next"]);
});

test("updated binding preferences reach a live wheel dispatcher without remounting", () => {
  const f = fixture();
  const saved = readActiveBindings();
  const previous = readActiveWheelPaging();
  try {
    for (const intervalMs of [280, 720]) {
      publishActiveBindings(entries, {...config, intervalMs});
      f.dispatch({delta: {x: -1}, deltaMode: "lines"}, 8, f.bridge, readActiveBindings(),
        ["reader"], "ltr", false, readActiveWheelPaging(), f.handlers);
    }
    expect(f.samples.map(args => args[4])).toEqual([280, 720]);
  } finally {
    publishActiveBindings(saved, previous);
  }
});

test("wheel paging falls back to JS gate when native acceptWheelPage is absent", () => {
  const actions: string[] = [];
  const handlers = () => ({
    onNextPage() { actions.push("next"); }, onPrevPage() { actions.push("prev"); },
    onZoomIn() { actions.push("zoom"); }, onZoomOut() {}, onResetView() {}, onToggleControls() {},
  });
  // Both camelCase and snake_case bridges without acceptWheelPage / accept_wheel_page
  const legacyBridge = resolveOperationBindingBridge({
    resolve_input(_: string, descriptor: string) {
      const input = JSON.parse(descriptor);
      const match = input.direction === "down"
        ? { matched: true, action: "reader.next-page", pageTurn: "next" }
        : input.direction === "up"
        ? { matched: true, action: "reader.previous-page", pageTurn: "previous" }
        : { matched: false };
      return JSON.stringify({ ok: true, data: match });
    },
  });
  expect(legacyBridge?.acceptWheelPage).toBeUndefined();

  let now = 1000;
  const dispatch = createWheelDispatcher(() => now);
  const wheelEntries: readonly OperationBindingEntry[] = [
    { id: "down", action: "reader.next-page", context: "global", enabled: true, input: { device: "wheel", direction: "down" } },
    { id: "up", action: "reader.previous-page", context: "global", enabled: true, input: { device: "wheel", direction: "up" } },
  ];

  // Lines mode turns immediately, then respects interval cooldown
  expect(dispatch({ delta: { y: 1 }, deltaMode: "lines" }, 1, legacyBridge, wheelEntries, ["global"], "ltr", false, undefined, handlers)).toBe(true);
  now += 50;
  expect(dispatch({ delta: { y: 1 }, deltaMode: "lines" }, 1, legacyBridge, wheelEntries, ["global"], "ltr", false, undefined, handlers)).toBe(false);
  now += 300;
  // Points mode accumulates within gesture gap until threshold (24) is reached
  expect(dispatch({ delta: { y: 15 }, deltaMode: "points" }, 1, legacyBridge, wheelEntries, ["global"], "ltr", false, undefined, handlers)).toBe(false);
  now += 20;
  expect(dispatch({ delta: { y: 15 }, deltaMode: "points" }, 1, legacyBridge, wheelEntries, ["global"], "ltr", false, undefined, handlers)).toBe(true);
  expect(actions).toEqual(["next", "next"]);
});

test("NSH Modifiers control/platform map to ctrl/meta for wheel shortcuts", () => {
  const f = fixture();
  const dispatched = f.dispatch(
    { delta: { x: -1 }, modifiers: { control: true }, deltaMode: "lines" },
    8, f.bridge, entries, ["reader"], "ltr", false, undefined, f.handlers,
  );
  expect(dispatched).toBe(true);
  expect(f.actions).toEqual(["zoom"]);
});
