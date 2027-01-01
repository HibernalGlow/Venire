import { computed, context, signal } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { MATERIAL_ZONES, materialSurfaces, type MaterialZone } from "../../packages/venire-ui/src/components/chrome/system_material";
import { createSidebarMaterial, supportsSidebarMaterial } from "./sidebarMaterial";
import type { FreyaSharedStore } from "./freyaSharedStore";

export type Brightness = "light" | "dark";
export type MaterialPreset = "classic" | "native" | "clear" | "immersive" | "custom";
export type MaterialMode = "follow" | "independent" | "opaque";
type Edit =
  | { op: "enable" | "sidebar"; enabled: boolean }
  | { op: "choose"; preset: MaterialPreset }
  | { op: "followAll" }
  | { op: "mode"; zone: MaterialZone; mode: MaterialMode }
  | { op: "global"; opacity: number }
  | { op: "opacity"; zone: MaterialZone; opacity: number };
export type SliderTarget = MaterialZone | "global";
type Draft = { brightness: Brightness; target: SliderTarget; opacity: number };
type MaterialView = {
  profile: { revision: number; enabled: boolean; preset: MaterialPreset };
  zones: Record<MaterialZone, { mode: MaterialMode; opacity: number }>;
  global: number;
  effective: Record<MaterialZone, number>;
};
type Write = (key: string, value: unknown) => void;
const key = (brightness: Brightness) => brightness === "dark" ? "appearance.systemMaterialDark" : "appearance.systemMaterialLight";

export function createSystemMaterial(
  store: Pick<FreyaSharedStore, "boolValue" | "numberValue" | "stringValue" | "isDark">,
  desktop: () => boolean, sidebarVisible: () => boolean, detailVisible: () => boolean,
  titleBar: () => "native" | "transparent" | "fused",
) {
  const current = computed<Brightness>(() => store.isDark() ? "dark" : "light");
  const legacy = createSidebarMaterial(store);
  const draft = signal<Draft | null>(null);
  const read = (brightness: Brightness) => computed(() => store.stringValue(key(brightness), ""));
  const profiles = { light: read("light"), dark: read("dark") };
  const resolve = (brightness: Brightness, edit?: Edit): MaterialView => {
    const saved = profiles[brightness]();
    const result = JSON.parse(StateFacade.systemMaterial(JSON.stringify({
      saved, legacyEnabled: !saved && legacy.enabled(), legacyOpacity: saved ? 15 : legacy.opacity(), edit,
    })));
    if (result.error) throw Error(result.error);
    return result;
  };
  const project = (brightness: Brightness) => {
    const saved = computed(() => resolve(brightness));
    return computed(() => {
      const v = saved(), preview = draft();
      if (!preview || preview.brightness !== brightness) return v;
      // Keep pointer motion local. The reducer receives one edit on release.
      const { target, opacity } = preview;
      const effective = { ...v.effective };
      if (target === "global") {
        for (const zone of MATERIAL_ZONES) if (v.zones[zone].mode === "follow") effective[zone] = opacity;
      } else effective[target] = opacity;
      return { ...v, effective, global: target === "global" ? opacity : v.global };
    });
  };
  const views = { light: project("light"), dark: project("dark") };
  const view = (brightness: Brightness = current()) => views[brightness]();
  const surfaces = materialSurfaces(zone => {
    if (!supportsSidebarMaterial() || !desktop() || !view().profile.enabled) return null;
    if (zone === "window" && titleBar() === "native") return null;
    if (zone === "sidebar" && !sidebarVisible()) return null;
    return view().zones[zone].mode === "opaque" ? null : view().effective[zone];
  }, () => titleBar() === "fused");
  const windowEnabled = computed(() => MATERIAL_ZONES.some(zone => {
    if (zone === "overlay") return false; // Overlays blend with the underlying page.
    if ((zone === "canvas" || zone === "inspector") && !detailVisible()) return false;
    return surfaces.active(zone) && surfaces.opacity(zone) < 100;
  }));
  const edit = (brightness: Brightness, change: Edit, write: Write) => {
    const next = resolve(brightness, change);
    write(key(brightness), JSON.stringify(next.profile));
    draft.set(null);
  };
  return { current, view, surfaces, windowEnabled, edit,
    preview: (value: Draft | null) => draft.set(value),
  };
}

export const MaterialPreferences = context<ReturnType<typeof createSystemMaterial> | null>(null);
