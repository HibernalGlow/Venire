import { expect, open, test } from "nsh/test";

test("V28-R62-NSH9 desktop left rail IconButtons dispatch real navigation/settings/sidebar callbacks", async () => {
  const app = await open("./PtiloLibraryButtonsHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await app.press("id:lib-btn-mode-desktop-wired");
  await app.press("id:lib-rail-recommend");
  await app.press("id:lib-rail-discover");
  await app.press("id:lib-rail-ranking");
  await app.press("id:lib-rail-search");
  await app.press("id:lib-rail-me");
  await app.press("id:lib-rail-settings");
  await app.press("id:lib-rail-quick-settings");
  await app.press("id:lib-rail-expand-sidebar");

  expect(app.texts("id:lib-btn-log-nav")).toEqual([
    "recommend,discover,ranking,search,me",
  ]);
  expect(app.texts("id:lib-btn-log-settings")).toEqual(["1"]);
  expect(app.texts("id:lib-btn-log-quick")).toEqual(["1"]);
  expect(app.texts("id:lib-btn-log-sidebar")).toEqual(["1"]);
});

test("V28-R62-NSH9 mobile header settings and multi-window IconButtons dispatch real callbacks", async () => {
  const app = await open("./PtiloLibraryButtonsHarness.tsx", {
    width: 390,
    height: 844,
  });

  await app.press("id:lib-btn-mode-mobile-wired");
  await app.press("id:lib-header-settings-btn");
  await app.press("id:lib-header-multiwindow-btn");

  expect(app.texts("id:lib-btn-log-settings")).toEqual(["1"]);
  expect(app.texts("id:lib-btn-log-multiwindow")).toEqual(["1"]);
});

test("V28-R62-NSH9 settings and quick-settings fallback to onNavigateTab('settings') when omitted", async () => {
  const desktop = await open("./PtiloLibraryButtonsHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await desktop.press("id:lib-btn-mode-desktop-fallback");
  await desktop.press("id:lib-rail-settings");
  await desktop.press("id:lib-rail-quick-settings");
  expect(desktop.texts("id:lib-btn-log-nav")).toEqual(["settings,settings"]);

  const mobile = await open("./PtiloLibraryButtonsHarness.tsx", {
    width: 390,
    height: 844,
  });

  await mobile.press("id:lib-btn-mode-mobile-fallback");
  await mobile.press("id:lib-header-settings-btn");
  expect(mobile.texts("id:lib-btn-log-nav")).toEqual(["settings"]);
});

test("V28-R62-NSH9 every IconButton in PtiloLibraryPage stays safely inert when callbacks are omitted", async () => {
  const desktop = await open("./PtiloLibraryButtonsHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await desktop.press("id:lib-btn-mode-desktop-inert");
  expect(desktop.shows("id:lib-rail-recommend")).toBe(true);
  expect(desktop.shows("id:lib-rail-quick-settings")).toBe(true);
  expect(desktop.shows("id:lib-rail-expand-sidebar")).toBe(true);

  const mobile = await open("./PtiloLibraryButtonsHarness.tsx", {
    width: 390,
    height: 844,
  });

  await mobile.press("id:lib-btn-mode-mobile-inert");
  expect(mobile.shows("id:lib-header-settings-btn")).toBe(true);
  expect(mobile.shows("id:lib-header-multiwindow-btn")).toBe(true);
});
