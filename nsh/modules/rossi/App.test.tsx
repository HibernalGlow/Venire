import { expect, open, test } from "nsh/test";
import type { ImageRef, Panel, Theme } from "venire-contracts";

const theme: Theme = {
  pack: "material_3_expressive", surface: "#ffffff", ink: "#112233",
  container: "#eeeeee", accent: "#335599", radius: 12, scale: 1,
  locale: "en", rtl: false, title: "Images", cancel: "Cancel", revision: 1,
};
const ticket = { workspaceId: "rossi", viewId: "one", generation: 1,
  requestId: 1, revision: "tab/2" };
const params: Panel = {
  ticket, theme, protocolVersion: 1, capabilities: ["image.single"],
  images: [{ id: "4", name: "01.png" }, { id: "7", name: "02.png" }],
};

function start(
  overrides: Partial<Panel> = {},
  options: { width?: number; height?: number; platform?: "android" | "ios" | "macos" } = {},
) {
  return open("./App.tsx", {
    width: options.width,
    height: options.height,
    platform: options.platform,
    host: {
      params: { ...params, ...overrides },
      handlers: { "panel.event": null },
    },
  });
}

test("layout, theme refresh, stale theme and exactly one image reply", async () => {
  const app = await start();
  expect(app.texts()).toContain("01.png");
  await app.host.send("theme", { ...theme, pack: "venire_energy", title: "Energy", revision: 2 });
  await app.host.send("theme", theme);
  expect(app.texts()).toContain("Energy");
  await app.press("02.png");
  await app.press("01.png");
  const messages = app.host.posts().map(m => m.data as {kind: string; id?: string; ticket: unknown});
  expect(messages.map(m => m.kind)).toEqual(["frame", "select"]);
  expect(messages[1].id).toBe("7");
  expect(messages[1].ticket).toEqual(ticket);
});

test("cancel does not select", async () => {
  const app = await start();
  await app.press("Cancel");
  await app.press("02.png");
  expect(app.host.posts().map(m => (m.data as {kind:string}).kind)).toEqual(["frame", "back"]);
});

test("incompatible host or empty selection fails closed", async () => {
  for (const patch of [{ protocolVersion: 2 }, { capabilities: [] }, { images: [] }]) {
    const app = await start(patch);
    expect(app.host.posts().map(m => (m.data as {kind:string}).kind)).toEqual(["failed"]);
  }
});

test("narrow-screen location navigation, filter, empty recovery and exact id parity", async () => {
  const images: ImageRef[] = [
    { id: "101", name: "10.png", location: "Vol 1" },
    { id: "102", name: "2.png", location: "Vol 1" },
    { id: "201", name: "cover.webp", location: "Vol 2" },
  ];
  const app = await start({ images }, { width: 360, height: 640, platform: "android" });

  expect(app.texts()).toContain("3/3");
  expect(app.shows("id:loc-Vol 1")).toBe(true);
  expect(app.shows("id:loc-Vol 2")).toBe(true);

  await app.press("id:loc-Vol 2");
  expect(app.texts()).toContain("1/3");
  expect(app.texts()).toContain("cover.webp");

  await app.type("id:picker-filter", "nonexistent");
  expect(app.texts()).toContain("0/3");
  expect(app.texts()).toContain("No matching images");

  await app.press("id:empty-clear-filter");
  expect(app.texts()).toContain("3/3");

  await app.type("id:picker-filter", "10.png");
  expect(app.texts()).toContain("1/3");
  await app.press("10.png");

  const messages = app.host.posts().map(m => m.data as { kind: string; id?: string });
  expect(messages.map(m => m.kind)).toEqual(["frame", "select"]);
  expect(messages[1].id).toBe("101");
});

test("grid layout toggle, sort order and preview confirmation flow", async () => {
  const images: ImageRef[] = [
    { id: "11", name: "2.png" },
    { id: "12", name: "10.png" },
    { id: "13", name: "1.jxl" },
  ];
  const app = await start({ images }, { width: 360, height: 640, platform: "android" });

  await app.press("id:mode-grid");
  expect(app.shows("id:picker-grid")).toBe(true);

  await app.press("id:sort-toggle");
  expect(app.texts()).toContain("Z-A");

  await app.press("id:preview-toggle");
  await app.press("10.png");
  expect(app.shows("id:picker-preview-bar")).toBe(true);
  expect(app.texts()).toContain("PNG #12");
  // Preview tap does not emit select until confirmed.
  expect(app.host.posts().map(m => (m.data as { kind: string }).kind)).toEqual(["frame"]);

  await app.press("id:confirm-selection");
  const messages = app.host.posts().map(m => m.data as { kind: string; id?: string });
  expect(messages.map(m => m.kind)).toEqual(["frame", "select"]);
  expect(messages[1].id).toBe("12");
});

test("keyboard navigation selects focused item and escape cancels once", async () => {
  const app = await start(
    {
      images: [
        { id: "a", name: "01.png" },
        { id: "b", name: "02.png" },
        { id: "c", name: "03.png" },
      ],
    },
    { width: 800, height: 600, platform: "macos" },
  );
  await app.keyboard.press("down");
  await app.keyboard.press("enter");
  await app.keyboard.press("escape");
  const messages = app.host.posts().map(m => m.data as { kind: string; id?: string });
  expect(messages.map(m => m.kind)).toEqual(["frame", "select"]);
  expect(messages[1].id).toBe("b");

  const app2 = await start();
  await app2.keyboard.press("escape");
  await app2.press("01.png");
  expect(app2.host.posts().map(m => (m.data as { kind: string }).kind)).toEqual(["frame", "back"]);
});

test("permission revoked recovery restores selection", async () => {
  const app = await start(
    { images: [{ id: "5", name: "05.png" }] },
    { width: 360, height: 640, platform: "android" },
  );
  await app.host.send("permission", { denied: true, reason: "SAF tree access revoked" });
  expect(app.texts()).toContain("Storage access required");
  expect(app.texts()).toContain("SAF tree access revoked");
  expect(app.shows("id:permission-retry")).toBe(true);

  await app.press("id:permission-retry");
  await app.host.send("permission", { denied: false });
  await app.host.send("images", [{ id: "9", name: "recovered.jxl" }]);
  expect(app.texts()).toContain("recovered.jxl");

  await app.press("recovered.jxl");
  const messages = app.host.posts().map(m => m.data as { kind: string; id?: string });
  expect(messages.map(m => m.kind)).toEqual(["frame", "select"]);
  expect(messages[1].id).toBe("9");
});

test("revocation invalidates preview and retry cannot grant access locally", async () => {
  const app = await start();
  await app.press("id:preview-toggle");
  await app.press("02.png");
  await app.host.send("permission", { denied: true });
  expect(app.shows("id:confirm-selection")).toBe(false);
  await app.press("id:permission-retry");
  await app.host.send("permission", { });
  await app.keyboard.press("enter");
  expect(app.shows("id:permission-retry")).toBe(true);
  await app.host.send("permission", { denied: false });
  expect(app.shows("id:confirm-selection")).toBe(false);
  expect(app.host.posts().length).toBe(1);
});

test("preview cannot outlive its filter or image snapshot, escape dismisses one level", async () => {
  const app = await start();
  await app.press("id:preview-toggle");
  await app.press("02.png");
  await app.keyboard.press("escape");
  expect(app.shows("id:confirm-selection")).toBe(false);
  await app.press("01.png");
  await app.host.send("images", [{ id: "4", name: "new.png" }]);
  expect(app.shows("id:confirm-selection")).toBe(false);
  await app.press("new.png");
  await app.type("id:picker-filter", "absent");
  expect(app.shows("id:confirm-selection")).toBe(false);
  expect(app.host.posts().length).toBe(1);
});

test("Android requires matching access check, retry and fresh confirmation", async () => {
  const app = await start({ checkAccess: true }, { width: 360, height: 640, platform: "android" });
  await app.press("02.png");
  await app.press("02.png");
  expect(app.host.posts().length).toBe(2);
  expect(app.host.posts()[1].data).toEqual({
    ticket, protocolVersion: 1, control: "access", id: "7", request: 1, retry: false,
  });
  await app.host.send("permission", { request: 1, denied: true });
  await app.press("id:permission-retry");
  await app.press("id:permission-retry");
  await app.host.send("permission", { request: 1, denied: false });
  expect(app.shows("id:permission-retry")).toBe(true);
  await app.host.send("permission", { request: 2, denied: false });
  expect(app.host.posts().length).toBe(3);
  await app.press("02.png");
  await app.host.send("permission", { request: 3, denied: false });
  const messages = app.host.posts().map(m => m.data as { kind?: string; control?: string });
  expect(messages.map(m => m.kind ?? m.control)).toEqual(["frame", "access", "access", "access", "select"]);
});

test("late read approval cannot open a dismissed or filtered preview", async () => {
  const app = await start({ checkAccess: true });
  await app.press("id:preview-toggle");
  await app.press("02.png");
  await app.press("id:confirm-selection");
  await app.keyboard.press("escape");
  await app.host.send("permission", { request: 1, denied: false });
  await app.press("02.png");
  await app.press("id:confirm-selection");
  await app.type("id:picker-filter", "01");
  await app.host.send("permission", { request: 2, denied: false });
  await app.press("01.png");
  await app.press("id:confirm-selection");
  await app.host.send("permission", { request: 3, denied: false });
  const selections = app.host.posts().map(m => m.data as { kind?: string; id?: string })
    .filter(m => m.kind === "select");
  expect(selections.map(m => m.id)).toEqual(["4"]);
});

test("debug host can locate the real list, grid and confirmation targets", async () => {
  const app = await start({ probe: true }, { width: 360, height: 640, platform: "android" });
  await app.type("id:picker-filter", "zz");
  await app.press("id:empty-clear-filter");
  await app.press("id:mode-grid");
  await app.press("id:preview-toggle");
  await app.press("02.png");
  const targets = app.host.posts().map(m => m.data as {target?: string; x: number; y: number})
    .filter(p => p.x > 0 && p.x < 360 && p.y > 0 && p.y < 640).map(p => p.target);
  for (const name of ["picker-filter", "empty-clear-filter", "list-7", "mode-grid", "preview-toggle", "grid-7", "confirm-selection"]) {
    expect(targets).toContain(name);
  }
});
