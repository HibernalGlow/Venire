// Run separately with Bun. No desktop window or NSH host is created.
import { expect, mock, test } from "bun:test";

const platform = { name: "macos", os: "macos" };
const signal = <T>(value: T) => Object.assign(() => value, {
  set(next: T) { value = next; },
  update(fn: (prev: T) => T) { value = fn(value); },
});
const jsx = (type: unknown, props: object) => ({ type, props });
for (const name of ["react/jsx-dev-runtime", "nsh/jsx-dev-runtime", "nsh/jsx-runtime"]) {
  mock.module(name, () => ({ jsx, jsxs: jsx, jsxDEV: jsx, Fragment: "Fragment" }));
}
mock.module("nsh", () => ({
  platform, computed: (read: Function) => read, signal, cleanup() {},
  context: (value: unknown) => Object.assign(signal(value), { Provider: "Provider" }),
  View: "View", Text: "Text",
}));
mock.module("nsh/desktop", () => ({ isAvailable: true }));
mock.module("nsh-m3", () => ({ Slider: "Slider", Switch: "Switch", Button: "Button", Divider: "Divider" }));
const ui = "../../nsh/packages/venire-ui/src";
mock.module(ui + "/i18n/nsh_i18n", () => ({ tr: (key: string) => key, isFreyaLanguageKey: () => false,
  readFreyaLanguagePreference: () => null }));
mock.module(ui + "/components/expressive", () => ({}));
mock.module(ui + "/components/discover/PtiloMasonryGrid", () => ({}));
mock.module(ui + "/components/chrome", () => ({}));
mock.module(ui + "/components/detail/detail_customizer_contract", () => ({}));
const src = "../../nsh/workbench/src/";
for (const file of ["directSiteCatalog", "siteArchetype"]) mock.module(src + file, () => ({}));
mock.module(src + "specialWorkspaces", () => ({ workspaceList: (rows: unknown[]) => rows }));
mock.module(src + "ptiloBackend", () => ({
  normalizeWorkspaceRecord: (value: unknown) => value,
  encodeSettingValue: (v: any) => typeof v === "object" ? JSON.stringify(v) : String(v),
}));

// Fixed projections exercise the view contract. Reducer transitions are tested in Rust.
const effective = { window: 15, sidebar: 15, content: 35, canvas: 60, inspector: 25, overlay: 75 };
const projection = {
  global: 15, effective, profile: { enabled: true, preset: "native", revision: 1 },
  zones: Object.fromEntries(Object.entries(effective).map(([id, opacity]) =>
    [id, { mode: opacity === 15 ? "follow" : "independent", opacity }])),
};
const bridge = mock((raw: string) => {
  const { saved, edit } = JSON.parse(raw);
  const profile = saved ? JSON.parse(saved) : { ...projection.profile, enabled: false };
  return JSON.stringify({ ...projection, profile: edit ? projection.profile : profile });
});
mock.module("venire-state-nshm", () => ({ StateFacade: { systemMaterial: bridge } }));
const { createFreyaKvReaders, createFreyaStorePersistence } = await import("../../nsh/workbench/src/freyaSharedStorePersistence");
const { MaterialPreferences, createSystemMaterial } = await import("../../nsh/workbench/src/systemMaterial");
const { SystemMaterialSettings } = await import("../../nsh/workbench/pages/SystemMaterialSettings");
const { SystemMaterial } = await import("../../nsh/packages/venire-ui/src/components/chrome/system_material");
const { DesktopMaterialGround } = await import("../../nsh/workbench/src/DesktopMaterialGround");

function fixture() {
  const snapshot = signal({}), kvCache = signal({});
  const readers = createFreyaKvReaders(snapshot, kvCache);
  const saveSetting = mock(async (_key: string, _value: unknown) => {});
  const store = createFreyaStorePersistence({ saveSetting } as any, { ...readers, snapshot, kvCache } as any);
  const dark = signal(false), desktop = signal(true), sidebar = signal(false);
  const material = createSystemMaterial({ ...readers, isDark: dark }, desktop, sidebar, () => true, () => "fused");
  const write = store.setSettingValue;
  material.edit("light", { op: "enable", enabled: true }, write);
  return { material, store, saveSetting, dark, desktop, sidebar, write };
}

for (const host of ["macos", "gpui"]) {
  test(host + " keeps the backdrop with a hidden sidebar and paints distinct backgrounds", () => {
    platform.name = host;
    const { material, desktop, sidebar } = fixture();
    const m = material.surfaces;
    expect(m.active("sidebar")).toBe(false);
    expect(material.windowEnabled()).toBe(true);
    sidebar.set(true);
    expect(m.opacity("sidebar")).toBe(15);
    expect(m.detail("#ffffff")).toBe("transparent");
    expect(m.content("#ffffff")).toBe("transparent");
    for (const [key, n] of Object.entries(effective)) {
      expect(m.paint(key as keyof typeof effective, "#102030")).toBe(`rgba(16,32,48,${(n / 100).toFixed(3)})`);
    }
    (SystemMaterial as any).set(m);
    const ground = DesktopMaterialGround({ color: () => "#102030", windowColor: () => "#ffffff" }) as any;
    const [top, bottom] = ground.props.children.map((node: any) => node.props.style);
    expect(top.height).toBe(bottom.top);
    expect(top.backgroundColor).toBe("rgba(255,255,255,0.150)");
    expect(bottom.backgroundColor).toBe("rgba(16,32,48,0.350)");
    expect(top.opacity).toBeUndefined();
    desktop.set(false);
    expect(material.windowEnabled()).toBe(false);
    expect(m.paint("canvas", "#abcdef")).toBe("#abcdef");
    expect(m.content("#ffffff")).toBe("#ffffff");
  });
}

test("Freya export hydration accepts decoded objects and isolates light and dark settings", () => {
  const { material, store, saveSetting, dark, write } = fixture();
  const [key, value] = saveSetting.mock.calls[0];
  expect(key).toBe("appearance.systemMaterialLight");
  store.applySnapshot({ appearance: { systemMaterialLight: JSON.parse(String(value)) } });
  expect(material.windowEnabled()).toBe(true);
  dark.set(true);
  expect(material.windowEnabled()).toBe(false);
  material.edit("dark", { op: "enable", enabled: true }, write);
  expect(saveSetting.mock.calls[1][0]).toBe("appearance.systemMaterialDark");
  expect(material.windowEnabled()).toBe(true);
});

test("the settings controls preview background-only tints and commit once on release", () => {
  const { material, saveSetting, write, sidebar } = fixture();
  sidebar.set(true);
  (MaterialPreferences as any).set(material);
  const card = SystemMaterialSettings({ ctx: {
    Card: "Card", Chip: "Chip", Pill: "Pill", scheme: () => ({}), writeSetting: write,
  } as any });
  const controls = new Map<string, any>();
  function collect(node: any) {
    if (Array.isArray(node)) return node.forEach(collect);
    if (typeof node?.type === "function") return collect(node.type(node.props));
    if (node?.props?.testID) controls.set(node.props.testID, node.props);
    if (node?.props?.children) collect(node.props.children);
  }
  collect(card);
  for (const id of Object.keys(effective)) expect(controls.has("material-zone-" + id)).toBe(true);
  const slider = controls.get("material-slider-global");
  for (let value = 0; value < 100; value++) slider.onChange({ value });
  expect(material.surfaces.opacity("sidebar")).toBe(99);
  expect(material.surfaces.opacity("content")).toBe(35);
  expect(saveSetting).toHaveBeenCalledTimes(1);
  slider.onChangeEnd({ value: 99 });
  expect(JSON.parse(bridge.mock.lastCall![0]).edit).toEqual({ op: "global", opacity: 99 });
  expect(saveSetting).toHaveBeenCalledTimes(2);
  controls.get("material-slider-canvas").onChange({ value: [0] });
  expect(material.surfaces.opacity("canvas")).toBe(0);
  expect(material.surfaces.opacity("inspector")).toBe(25);
  controls.get("material-slider-canvas").onChangeEnd({ value: [0] });
  expect(JSON.parse(bridge.mock.lastCall![0]).edit).toEqual({ op: "opacity", zone: "canvas", opacity: 0 });
});
