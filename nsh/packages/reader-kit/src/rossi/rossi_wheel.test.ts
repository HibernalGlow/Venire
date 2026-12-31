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
