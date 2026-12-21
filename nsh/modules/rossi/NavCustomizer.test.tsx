import { expect, open, test } from "nsh/test";
import type { Panel, Theme } from "venire-contracts";

const theme: Theme = {
  pack: "material_3_expressive",
  surface: "#ffffff",
  ink: "#112233",
  container: "#eeeeee",
  accent: "#335599",
  radius: 12,
  scale: 1,
  locale: "en",
  rtl: false,
  title: "Customize Navigation",
  cancel: "Cancel",
  revision: 1,
};

const ticket = {
  workspaceId: "shared",
  viewId: "nav.customize",
  generation: 1,
  requestId: 1,
  revision: "v1",
};

const basePayload: Record<string, unknown> = {
  entries: [
    { id: "home", label: "Home", isAction: false },
    { id: "bookshelf", label: "Bookshelf", isAction: false },
    { id: "discover", label: "Discover", isAction: false },
    { id: "search", label: "Search", isAction: true },
    { id: "sync", label: "Sync", isAction: true },
  ],
  desktop: {
    main: ["home", "bookshelf"],
    actions: ["search"],
    layeredIcons: false,
  },
  mobile: {
    main: ["home", "discover"],
    actions: ["sync"],
    layeredIcons: false,
  },
  defaultDesktop: {
    main: ["home", "bookshelf", "discover"],
    actions: ["search"],
    layeredIcons: false,
  },
  defaultMobile: {
    main: ["home", "bookshelf"],
    actions: ["search"],
    layeredIcons: false,
  },
  minMainPages: 1,
  showActionsSection: true,
  hasLayers: true,
  hasSave: true,
  labels: {
    title: "Customize Navigation",
    hint: "Reorder, hide, or move quick actions.",
    desktopTab: "Desktop Sidebar",
    mobileTab: "Mobile Dock",
    mainSection: "Main Navigation",
    actionsSection: "Quick Actions",
    actionsHint: "Quick actions only.",
    available: "Available to Add",
    actionTag: "Action",
    moveToActions: "Move to quick actions",
    moveToMain: "Move to main navigation",
    hide: "Hide",
    reset: "Reset Defaults",
    cancel: "Cancel",
    save: "Save",
    done: "Done",
    layeredIcons: "Layered icons",
  },
};

function start(
  overrides: Partial<Panel> = {},
  payloadOverrides: Record<string, unknown> = {},
) {
  const params: Panel = {
    ticket,
    theme,
    protocolVersion: 1,
    capabilities: ["ui.panel"],
    images: [],
    component: "nav.customize",
    payload: { ...basePayload, ...payloadOverrides },
    ...overrides,
  };
  return open("./App.tsx", {
    width: 520,
    height: 640,
    platform: "macos",
    host: {
      params,
      handlers: { "panel.event": null },
    },
  });
}

test("reorder, move action, hide with minMainPages guard, add, toggle layeredIcons and save once", async () => {
  const app = await start();
  expect(app.shows("id:nav-customizer-root")).toBe(true);
  expect(app.texts()).toContain("Home");
  expect(app.texts()).toContain("Bookshelf");

  await app.press("id:nav-up-desktop-main-bookshelf");
  await app.press("id:nav-move-desktop-actions-search");
  await app.press("id:nav-add-desktop-discover");
  await app.press("id:nav-layered-icons");

  await app.press("id:nav-tab-mobile");
  await app.press("id:nav-hide-mobile-main-discover");
  let blocked = false;
  try {
    await app.press("id:nav-hide-mobile-main-home");
  } catch {
    blocked = true;
  }
  expect(blocked).toBe(true);

  await app.press("id:nav-save");
  await app.press("id:nav-save");

  const messages = app.host.posts().map(
    (m) => m.data as { kind: string; id?: string; ticket: unknown; capabilities: string[] },
  );
  expect(messages.map((m) => m.kind)).toEqual(["frame", "select"]);
  expect(messages[1].capabilities).toEqual(["ui.panel"]);
  expect(messages[1].ticket).toEqual(ticket);
  const saved = JSON.parse(messages[1].id!) as {
    desktop: { main: string[]; actions: string[]; layeredIcons: boolean };
    mobile: { main: string[]; actions: string[]; layeredIcons: boolean };
  };
  expect(saved.desktop).toEqual({
    main: ["bookshelf", "home", "search", "discover"],
    actions: [],
    layeredIcons: true,
  });
  expect(saved.mobile).toEqual({
    main: ["home"],
    actions: ["sync"],
    layeredIcons: true,
  });
});

test("reset defaults restores both desktop and mobile drafts and live theme updates", async () => {
  const app = await start();
  await app.host.send("theme", { ...theme, pack: "venire_energy", title: "Energy Nav", revision: 2 });
  expect(app.texts()).toContain("Energy Nav");

  await app.press("id:nav-hide-desktop-main-bookshelf");
  await app.press("id:nav-reset");
  await app.press("id:nav-save");

  const messages = app.host.posts().map((m) => m.data as { kind: string; id?: string });
  expect(messages.map((m) => m.kind)).toEqual(["frame", "select"]);
  const saved = JSON.parse(messages[1].id!) as {
    desktop: { main: string[]; actions: string[]; layeredIcons: boolean };
    mobile: { main: string[]; actions: string[]; layeredIcons: boolean };
  };
  expect(saved.desktop).toEqual(basePayload.defaultDesktop);
  expect(saved.mobile).toEqual(basePayload.defaultMobile);
});

test("cancel and escape emit back once without saving", async () => {
  const app = await start();
  await app.press("id:nav-cancel");
  await app.press("id:nav-save");
  expect(app.host.posts().map((m) => (m.data as { kind: string }).kind)).toEqual(["frame", "back"]);

  const app2 = await start();
  await app2.keyboard.press("escape");
  await app2.press("id:nav-save");
  expect(app2.host.posts().map((m) => (m.data as { kind: string }).kind)).toEqual(["frame", "back"]);
});

test("incompatible protocol or empty entries fails closed", async () => {
  for (const [override, payloadOverride] of [
    [{ protocolVersion: 2 }, {}],
    [{ capabilities: [] }, {}],
    [{}, { entries: [] }],
  ] as [Partial<Panel>, Record<string, unknown>][]) {
    const app = await start(override, payloadOverride);
    expect(app.host.posts().map((m) => (m.data as { kind: string }).kind)).toEqual(["failed"]);
  }
});
