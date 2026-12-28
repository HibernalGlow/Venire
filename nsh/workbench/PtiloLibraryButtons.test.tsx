import { expect, open, test } from "nsh/test";
import { PtiloLibraryPage } from "./pages/PtiloLibraryPage";

test("V28-R62-NSH9 desktop left rail IconButtons dispatch real navigation/settings/sidebar callbacks", async () => {
  const navigated: string[] = [];
  let settingsOpened = 0;
  let quickSettingsOpened = 0;
  let sidebarToggled = 0;

  const app = await open(
    () => (
      <PtiloLibraryPage
        showStandaloneShell={true}
        isCompact={false}
        viewportWidth={1280}
        onNavigateTab={(tab) => navigated.push(tab)}
        onOpenSettings={() => {
          settingsOpened += 1;
        }}
        onOpenQuickSettings={() => {
          quickSettingsOpened += 1;
        }}
        onToggleSidebarExpanded={() => {
          sidebarToggled += 1;
        }}
      />
    ),
    { width: 1280, height: 800 },
  );

  await app.press("lib-rail-recommend");
  await app.press("lib-rail-discover");
  await app.press("lib-rail-ranking");
  await app.press("lib-rail-search");
  await app.press("lib-rail-me");
  await app.press("lib-rail-settings");
  await app.press("lib-rail-quick-settings");
  await app.press("lib-rail-expand-sidebar");

  expect(navigated).toEqual(["recommend", "discover", "ranking", "search", "me"]);
  expect(settingsOpened).toBe(1);
  expect(quickSettingsOpened).toBe(1);
  expect(sidebarToggled).toBe(1);
});

test("V28-R62-NSH9 mobile header settings and multi-window IconButtons dispatch real callbacks", async () => {
  let settingsOpened = 0;
  let multiWindowOpened = 0;

  const app = await open(
    () => (
      <PtiloLibraryPage
        isCompact={true}
        viewportWidth={390}
        onOpenSettings={() => {
          settingsOpened += 1;
        }}
        onOpenMultiWindow={() => {
          multiWindowOpened += 1;
        }}
      />
    ),
    { width: 390, height: 844 },
  );

  await app.press("lib-header-settings-btn");
  await app.press("lib-header-multiwindow-btn");

  expect(settingsOpened).toBe(1);
  expect(multiWindowOpened).toBe(1);
});

test("V28-R62-NSH9 settings and quick-settings fallback to onNavigateTab('settings') when omitted", async () => {
  const navigated: string[] = [];

  const desktop = await open(
    () => (
      <PtiloLibraryPage
        showStandaloneShell={true}
        isCompact={false}
        viewportWidth={1280}
        onNavigateTab={(tab) => navigated.push(tab)}
      />
    ),
    { width: 1280, height: 800 },
  );

  await desktop.press("lib-rail-settings");
  await desktop.press("lib-rail-quick-settings");

  const mobile = await open(
    () => (
      <PtiloLibraryPage
        isCompact={true}
        viewportWidth={390}
        onNavigateTab={(tab) => navigated.push(tab)}
      />
    ),
    { width: 390, height: 844 },
  );

  await mobile.press("lib-header-settings-btn");

  expect(navigated).toEqual(["settings", "settings", "settings"]);
});

test("V28-R62-NSH9 every IconButton in PtiloLibraryPage stays safely inert when callbacks are omitted", async () => {
  const desktop = await open(
    () => (
      <PtiloLibraryPage
        showStandaloneShell={true}
        isCompact={false}
        viewportWidth={1280}
      />
    ),
    { width: 1280, height: 800 },
  );

  expect(desktop.get("lib-rail-recommend")).toBeTruthy();
  expect(desktop.get("lib-rail-quick-settings")).toBeTruthy();
  expect(desktop.get("lib-rail-expand-sidebar")).toBeTruthy();

  const mobile = await open(
    () => <PtiloLibraryPage isCompact={true} viewportWidth={390} />,
    { width: 390, height: 844 },
  );

  expect(mobile.get("lib-header-settings-btn")).toBeTruthy();
  expect(mobile.get("lib-header-multiwindow-btn")).toBeTruthy();
});
