import { expect, open, test } from "nsh/test";

test("fullscreen switcher releases the native workspace on close and selection", async () => {
  const app = await open("./WorkspaceSwitcherFilterHarness.tsx", { platform: "macos", width: 1200, height: 800 });
  const stage = "id:venire-ws-fullscreen-stage";
  const underlay = "id:workspace-underlay";
  const reopen = "id:workspace-reopen";

  await app.press(reopen);
  await app.waitFor(stage);
  expect(app.viewStyle(underlay)?.effectiveOpacity).toBe(0);
  await app.press("id:venire-ws-switcher-close");
  await app.waitUntil(() => app.count(stage) === 0);
  expect(app.viewStyle(underlay)?.effectiveOpacity).toBe(1);
  expect(app.texts(reopen)).toContain("one");

  await app.press(reopen);
  await app.waitFor("id:venire-ws-companion-two");
  expect(app.viewStyle(underlay)?.effectiveOpacity).toBe(0);
  await app.press("id:venire-ws-companion-two");
  await app.waitUntil(() => app.count(stage) === 0);
  expect(app.viewStyle(underlay)?.effectiveOpacity).toBe(1);
  expect(app.texts(reopen)).toContain("two");

  await app.press(reopen);
  await app.waitFor("id:venire-ws-hero-two");
  await app.press("id:venire-ws-hero-two", { position: { x: 24, y: 24 } });
  await app.waitUntil(() => app.count(stage) === 0);
  expect(app.texts(reopen)).toContain("two");
}, 30000);

test("workspace filter accepts text, narrows the grid and clears back to the selected workspace", async () => {
  const app = await open("./WorkspaceSwitcherFilterHarness.tsx", { platform: "macos", width: 1200, height: 800 });
  await app.press("id:workspace-reopen");
  await app.waitFor("id:venire-ws-hero-one");
  await app.type("id:venire-ws-switcher-filter", "SEV");
  await app.waitFor("id:venire-ws-card-seven");
  expect(app.count("id:venire-ws-card-one")).toBe(0);
  await app.press("id:venire-ws-card-seven");
  await app.waitUntil(() => app.count("id:venire-ws-fullscreen-stage") === 0);
  expect(app.texts("id:workspace-reopen")).toContain("seven");
  await app.press("id:workspace-reopen");
  await app.press("id:venire-ws-switcher-clear");
  await app.waitFor("id:venire-ws-hero-seven");
  expect(app.count("id:venire-ws-switcher-clear")).toBe(0);
}, 30000);

test("only the fused macOS sidebar reserves the traffic light row", async () => {
  const top = async (platform: "macos" | "linux") => {
    const app = await open("./WidgetChromeHarness.tsx", { platform, width: 1200, height: 800 });
    return app.layout("label:Art")!.y - app.layout("id:venire-sidebar")!.y;
  };
  expect((await top("macos")) - (await top("linux"))).toBe(32);
}, 30000);
