import { expect, open, test } from "nsh/test";

test("workspace filter accepts text, narrows the grid and clears back to the selected workspace", async () => {
  const app = await open("./WorkspaceSwitcherFilterHarness.tsx", { width: 1200, height: 800 });
  await app.waitFor("id:venire-ws-hero-one");
  await app.type("id:venire-ws-switcher-filter", "SEV");
  await app.waitFor("id:venire-ws-card-seven");
  expect(app.count("id:venire-ws-card-one")).toBe(0);
  await app.press("id:venire-ws-card-seven");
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
