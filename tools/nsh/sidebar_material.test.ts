// Run separately with Bun. Inspect the TSX props without opening a native window.
import { beforeEach, expect, mock, test } from "bun:test";

const platform = { name: "macos", os: "macos" };
const set = mock((_attributes: object) => {});
let syncChrome: () => void;
const jsx = (type: unknown, props: object) => ({ type, props });
for (const name of ["react/jsx-dev-runtime", "nsh/jsx-dev-runtime", "nsh/jsx-runtime"]) {
  mock.module(name, () => ({ jsx, jsxs: jsx, jsxDEV: jsx }));
}
mock.module("nsh", () => ({
  platform, accentColor: () => null, colorScheme: () => "light",
  computed: (read: Function) => read,
  context: (value: unknown) => Object.assign(() => value, { Provider: "Provider", set(next: unknown) { value = next; } }),
  effect: (run: () => void) => { syncChrome = run; run(); },
  signal: (value: unknown) => Object.assign(() => value, { set() {} }),
  untracked: (read: Function) => read(),
  View: "View", Scroll: "Scroll", Text: "Text",
}));
mock.module("nsh/desktop", () => ({ isAvailable: true, currentWindow: () => ({ set }) }));
mock.module("nsh-m3", () => ({
  ThemeProvider: "M3Provider", IconButton: "IconButton",
  M3: { theme: () => ({ cssVars: { light: {}, dark: {} } }) },
}));
mock.module("../../nsh/workbench/src/devReload", () => ({ bindDesktopReload() {} }));
mock.module("../../nsh/workbench/src/flutter_parity/venire_notifications_widgets", () => ({
  VenireNotificationScope: "Notifications", VenireFloatingNotificationHost: "Toast",
}));
const ui = "../../nsh/packages/venire-ui/src";
mock.module(ui + "/i18n/nsh_i18n", () => ({ tr: (key: string) => key }));
mock.module(ui + "/components/expressive/expressive_motion", () => ({
  useVenireMotion: () => () => ({ tier: "off" }), resolveVenireMotionSpec: () => ({ isInstant: true }),
  buildVenireTransitionStyle: () => ({}), configureVenireLayoutSpring() {}, resolveM3MotionToken() {},
}));
mock.module(ui + "/components/chrome/navigation_dock_parity_part2", () => ({ VenireNavigationLayers: class {} }));
mock.module(ui + "/components/icons/VenireGlyph", () => ({ VenireGlyph: "Glyph" }));
for (const part of ["FooterRow", "GroupHeader", "NavItem", "WorkspaceHeader", "WorkspaceQuickStrip"]) {
  const name = "VenireSidebar" + part;
  mock.module(ui + "/components/sidebar/" + name, () => ({ [name]: name }));
}
const { VenireExpressiveThemeProvider } = await import("../../nsh/packages/venire-ui/src/components/expressive/expressive_theme");
const { VenireWindowChromeContext, VenireWindowChromeScope } = await import(
  "../../nsh/packages/venire-ui/src/components/chrome/venire_window_chrome_parity"
);
const { VenireSidebar } = await import("../../nsh/packages/venire-ui/src/components/sidebar/VenireSidebar");
const { createSidebarMaterial } = await import("../../nsh/workbench/src/sidebarMaterial");
const { AppShellChromeScope, createAppNotificationCenter } = await import("../../nsh/workbench/src/appShellChromeHost");

beforeEach(() => {
  platform.name = platform.os = "macos";
  set.mockClear();
});

function fixture() {
  const state = { enabled: false, visible: true, opacity: 15 };
  const readOpacity = mock((key: string, fallback: number) =>
    key === "appearance.sidebarMaterialOpacity" ? state.opacity : fallback);
  const material = createSidebarMaterial({
    boolValue: (key, fallback) => key === "appearance.sidebarMaterial" ? state.enabled : fallback,
    numberValue: readOpacity,
  }, () => state.visible);
  AppShellChromeScope({
    isCompact: false, windowTitle: "Venire", sidebarMaterialEnabled: material.enabled,
    notificationCenter: createAppNotificationCenter(),
  });
  const apply = syncChrome;
  const rail = (dark: boolean) => VenireSidebar({
    destinations: [], workspaces: [], selectedId: () => "", activeWorkspaceId: () => "",
    expanded: () => !dark, isDark: () => dark, onToggleExpand() {}, onSelect() {}, onSelectWorkspace() {},
    materialTranslucent: material.enabled, materialOpacity: material.opacity,
  }).props;
  return { state, material, apply, rail, readOpacity };
}

for (const name of ["macos", "gpui"]) {
  test(name + " on macOS applies both window flags and clears both on disable or hide", () => {
    platform.name = name;
    const { state, apply, rail } = fixture();
    expect(set).toHaveBeenLastCalledWith(expect.objectContaining({ transparent: false, backdrop: "none" }));
    state.enabled = true;
    apply();
    expect(set).toHaveBeenLastCalledWith(expect.objectContaining({
      transparent: true, backdrop: "sidebar", title: "Venire", titleBar: expect.objectContaining({ style: "hidden" }),
    }));
    for (const dark of [false, true]) {
      expect(rail(dark).macos?.backdrop).toBeUndefined();
      expect(rail(dark).style.backgroundColor).toEndWith(",0.150)");
    }
    state.visible = false;
    apply();
    expect(set).toHaveBeenLastCalledWith(expect.objectContaining({ transparent: false, backdrop: "none" }));
    state.visible = true;
    apply();
    expect(rail(false).style.backgroundColor).toEndWith(",0.150)");
    state.enabled = false;
    apply();
    expect(set).toHaveBeenLastCalledWith(expect.objectContaining({ transparent: false, backdrop: "none" }));
    expect(rail(true).style.backgroundColor).not.toStartWith("rgba(");
  });
}

test("the shell clears the outer M3 surface without changing nested theme roles", () => {
  for (const role of [null, undefined, "surfaceContainer"] as const) {
    const host = VenireExpressiveThemeProvider({ containerColor: role }).props.children;
    expect(host.type).toBe("M3Provider");
    expect(host.props.style?.backgroundColor).toBe(role === null ? "transparent" : undefined);
    expect(host.props.containerColor).toBe(role ?? "surface");
  }
});

test("opacity tints the rail alone and stays within 0–100%", () => {
  const { state, apply, rail, readOpacity } = fixture();
  state.enabled = true;
  apply();
  // The window effect must not subscribe to the slider.
  expect(readOpacity).not.toHaveBeenCalled();
  for (const n of [-1, 0, 25, 50, 100, 101]) {
    state.opacity = n;
    const props = rail(false);
    expect(props.style.backgroundColor).toEndWith("," + (Math.min(100, Math.max(0, n)) / 100).toFixed(3) + ")");
    expect(props.style.opacity).toBeUndefined();
  }
  expect(readOpacity).toHaveBeenCalledTimes(6);
  expect(set).toHaveBeenCalledTimes(2);
});

test("an already enabled preference applies at mount and survives hiding the rail", () => {
  const settings = { enabled: true, opacity: 35 };
  let visible = true;
  const material = createSidebarMaterial({
    boolValue: () => settings.enabled, numberValue: () => settings.opacity,
  }, () => visible);
  AppShellChromeScope({
    isCompact: () => !visible, sidebarMaterialEnabled: material.enabled,
    notificationCenter: createAppNotificationCenter(),
  });
  expect(set.mock.lastCall?.[0]).toMatchObject({ transparent: true, backdrop: "sidebar" });
  visible = false;
  syncChrome();
  expect(set.mock.lastCall?.[0]).toMatchObject({ transparent: false, backdrop: "none" });
  visible = true;
  syncChrome();
  expect(set.mock.lastCall?.[0]).toMatchObject({ transparent: true, backdrop: "sidebar" });
  expect(material.opacity()).toBe(35);
});

test("unsupported desktop retains its solid ground and title bar", () => {
  platform.name = platform.os = "linux";
  const { state, material, apply } = fixture();
  state.enabled = true;
  apply();
  expect(material.enabled()).toBe(false);
  expect(set.mock.lastCall?.[0]).toHaveProperty("titleBar");
  expect(set.mock.lastCall?.[0]).not.toHaveProperty("transparent");
  expect(set.mock.lastCall?.[0]).not.toHaveProperty("backdrop");
});

test("the traffic-light spacer is draggable only in fused mode, with or without material", () => {
  const previous = VenireWindowChromeContext();
  try {
    for (const style of ["fused", "transparent", "native"] as const) {
      const { rail, state } = fixture();
      const chrome = VenireWindowChromeScope({
        style, topInset: style === "native" ? 0 : 32, trafficLightsArea: { width: 78, height: 32 },
      }) as any;
      (VenireWindowChromeContext as any).set(chrome.props.value);
      for (const enabled of [false, true]) {
        state.enabled = enabled;
        const pane = rail(false);
        const spacer = pane.children[0].props;
        expect(spacer.desktop?.windowDrag).toBe(style === "fused" ? true : undefined);
        expect(spacer.style.height).toBe(style === "fused" ? 36 : 4);
        expect(pane.desktop?.windowDrag).toBeUndefined();
      }
    }
  } finally {
    (VenireWindowChromeContext as any).set(previous);
  }
});
