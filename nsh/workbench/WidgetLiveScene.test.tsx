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
  await app.press("id:stage-layers");
  await app.drag("id:stage-drag-title", { x: 24, y: 36 });
  await app.press("id:stage-reset");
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
