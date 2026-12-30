import { open, test, expect } from "nsh/test";
import { StateFacade } from "venire-state-nshm";
import { connect, fitScene } from "../packages/venire-ui/src/components/settings/stageGeometry";

test("Flutter board projection and merge retain other pages", () => {
  const key = "test:layout";
  const call = (op: string, extra = {}) => JSON.parse(StateFacade.widgetBoard(JSON.stringify({ key, op, ...extra })));
  const document = { widgetBoards: { me: { items: [{ id: "keep" }] } } };
  const defaults = [{ id: "a" }, { id: "b" }];
  expect(call("open", { defaults, document }).wide[1].col).toBe(2);
  expect(call("stack", { id: "b", target: "a" }).wide[0].members).toEqual([0, 1]);
  expect(call("undo").narrow.length).toBe(2);
  expect(call("redo").narrow.length).toBe(1);
  expect(call("merge", { document }).widgetBoards.me).toEqual(document.widgetBoards.me);
});

test("edges use actual facing bounds and fit includes negative drag offsets", () => {
  const a = { x: -50, y: 0, width: 80, height: 90 };
  const b = { x: 130, y: 70, width: 20, height: 20 };
  expect(connect("a", a, b, "primary")?.from).toEqual({ x: 30, y: 45 });
  expect(connect("b", b, a, "primary")?.to).toEqual({ x: 30, y: 45 });
  expect(connect("a", a, a, "primary")).toBe(null);
  const fitted = fitScene([a, b], 110, 140);
  expect(fitted.x + a.x * fitted.scale).toBeGreaterThan(0);
  expect(fitted.x + 150 * fitted.scale).toBeLessThan(110);
});

test("live nodes switch mode, move and reset on canvas", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", { width: 960, height: 820 });
  await app.waitFor("id:stage-node-stage");
  await app.press("id:canvas");
  await app.press("id:stage-fit");
  const initial = app.layout("id:stage-node-title")!;
  await app.drag("id:stage-drag-title", { x: 24, y: 36 });
  const moved = app.layout("id:stage-node-title")!;
  expect(moved.x).toBeGreaterThan(initial.x + 15);
  expect(moved.y).toBeGreaterThan(initial.y + 25);
  await app.press("id:stage-layers");
  await app.waitFor("id:stage-node-layer-title");
  await app.press("id:stage-reset");
  expect(app.count("id:stage-node-layer-title")).toBe(0);
  expect(Math.abs(app.layout("id:stage-node-title")!.x - initial.x)).toBeLessThan(2);
  await app.press("id:list");
  await app.waitFor("id:settings-stage-list-cards");
  await app.press("id:callout");
  await app.waitFor("id:settings-stage-callout-cards");
});

test("real board edit, hide, undo, redo, restore and remount", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", { width: 1040, height: 1100 });
  await app.press("id:board");
  await app.waitFor("id:widget-board-toggle-edit");
  await app.press("id:widget-board-toggle-edit");
  await app.press("id:widget-remove-hot_tags");
  await app.press("id:widget-board-undo");
  await app.press("id:widget-board-redo");
  await app.press("id:widget-restore-hot_tags");
  await app.press("id:widget-remove-hot_tags");
  await app.press("id:board");
  await app.press("id:board");
  await app.waitFor("id:widget-board-toggle-edit");
  await app.press("id:widget-board-toggle-edit");
  await app.waitFor("id:widget-restore-hot_tags");
});

test("compact callouts switch to paired numbers and retain the same editor", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", { width: 390, height: 844 });
  await app.waitFor("id:stage-link-stage-title");
  expect(app.count("id:settings-live-edges")).toBe(0);
  await app.press("id:stage-link-stage-title");
  expect(app.count("id:stage-link-title-title")).toBe(1);
  await app.press("id:canvas");
  await app.waitFor("id:settings-live-edges");
});

test("vertical release resizes a board item, then undo restores the measured height", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", { width: 1040, height: 1200 });
  await app.press("id:board");
  await app.waitFor("id:widget-board-toggle-edit");
  await app.press("id:widget-board-toggle-edit");
  const height = () => app.layout("id:discover_slot_hot_tags")!.height;
  const before = height();
  await app.drag("id:widget-resize-hot_tags", { x: 0, y: 48 });
  await app.waitFor("id:widget-board-undo");
  expect(height()).toBeGreaterThan(before + 35);
  await app.press("id:widget-board-undo");
  expect(Math.abs(height() - before)).toBeLessThan(2);
});

test("broken board input never replaces the profile and can be retried", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", { width: 960, height: 900 });
  await app.press("id:fail");
  await app.press("id:board");
  await app.waitFor("id:layout-retry");
  expect(app.count("id:widget-board-toggle-edit")).toBe(0);
  expect(app.texts("id:writes")).toEqual(["0"]);
  await app.press("id:layout-retry");
  await app.waitFor("id:widget-board-toggle-edit");
  expect(app.texts("id:writes")).toEqual(["0"]);
});

test("live nodes auto-fit on resize until a manual zoom, and refit on reset", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", { width: 960, height: 900 });
  await app.press("id:canvas");
  const scale = () => Number.parseInt(app.texts("id:stage-scale")[0], 10);
  await app.waitUntil(() => scale() === 100);
  await app.setViewport(390, 844);
  await app.waitUntil(() => scale() < 50);
  await app.press("id:stage-zoom-in");
  const manual = scale();
  await app.setViewport(960, 900);
  expect(scale()).toBe(manual);
  await app.press("id:stage-reset");
  await app.waitUntil(() => scale() === 100);
});

test("dragging the tag handle moves it into the first packed slot", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", { width: 1040, height: 1150, reducedMotion: true });
  await app.press("id:board");
  await app.waitFor("id:widget-board-toggle-edit");
  await app.press("id:widget-board-toggle-edit");
  const tags = () => app.layout("id:discover_slot_hot_tags")!;
  const hero = app.layout("id:discover_slot_hottest")!;
  const start = tags();
  expect(start.x).toBeGreaterThan(hero.x);
  await app.drag("id:widget-drag-hot_tags", { x: hero.x - start.x, y: 10 });
  await app.waitUntil(() => Math.abs(tags().x - hero.x) < 2);
  await app.press("id:widget-board-undo");
  await app.waitUntil(() => Math.abs(tags().x - start.x) < 2);
});

test("desktop wheel pans the canvas and Ctrl-wheel zooms without moving nodes", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", { width: 960, height: 900, platform: "macos" });
  await app.press("id:canvas");
  await app.waitFor("id:stage-pan");
  const scale = () => Number.parseInt(app.texts("id:stage-scale")[0], 10);
  const initial = app.layout("id:stage-node-title")!;
  const before = scale();
  await app.wheel("id:stage-pan", {y: 40});
  await app.waitUntil(() => app.layout("id:stage-node-title")!.y < initial.y - 30);
  expect(scale()).toBe(before);
  await app.keyboard.down("ctrl");
  await app.wheel("id:stage-pan", {y: -60});
  await app.keyboard.up("ctrl");
  await app.waitUntil(() => scale() > before);
  await app.press("id:stage-fit");
  await app.waitUntil(() => Math.abs(app.layout("id:stage-node-title")!.y - initial.y) < 2);
});

test("compact ambient tools stay on one line and can still resize the slot", async () => {
  const app = await open("./WidgetLiveSceneHarness.tsx", {width: 520, height: 1280, reducedMotion: true});
  await app.press("id:board");
  await app.waitFor("id:widget-board-toggle-edit");
  await app.press("id:widget-board-toggle-edit");
  await app.press("id:widget-cycle-span-hottest");
  await app.waitFor("id:widget-compact-tools-hottest");
  const tools = app.layout("id:widget-compact-tools-hottest")!;
  for (const action of ["inspect", "move-up", "move-down", "cycle-span", "remove"]) {
    const bounds = app.layout("id:widget-" + action + "-hottest")!;
    expect(bounds.y).toBeGreaterThan(tools.y - 1);
    expect(bounds.y + bounds.height).toBeLessThan(tools.y + tools.height + 1);
  }
  const width = () => app.layout("id:discover_slot_hottest")!.width;
  const before = width();
  await app.press("id:widget-cycle-span-hottest");
  await app.waitUntil(() => width() > before + 100);
}, 30000);
