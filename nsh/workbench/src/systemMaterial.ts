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
      // Preview every sample without dispatching an RPC for every pointer move.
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
  const commit = (brightness: Brightness, change: Edit, write: Write) => {
    const next = resolve(brightness, change);
    write(key(brightness), JSON.stringify(next.profile));
  };

  // A cancelled NSH drag can omit ChangeEnd. Save during the interaction
  // and drain the final sample before switching controls or leaving the page.
  let pending: { value: Draft; write: Write } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    const job = pending;
    if (!job) return;
    pending = undefined;
    const { brightness, target, opacity } = job.value;
    commit(brightness, target === "global" ? { op: "global", opacity }
      : { op: "opacity", zone: target, opacity }, job.write);
    if (!pending) draft.set(null);
  };
  const changeOpacity = (value: Draft, write: Write) => {
    if (pending && (pending.value.target !== value.target || pending.value.brightness !== value.brightness)) flush();
    pending = { value, write };
    if (timer === undefined) timer = setTimeout(flush, 120);
    draft.set(value);
  };
  const finishOpacity = (value: Draft, write: Write) => {
    const v = view(value.brightness);
    const shown = value.target === "global" ? v.global : v.effective[value.target];
    if (value.opacity !== shown) changeOpacity(value, write);
    flush();
  };
  const edit = (brightness: Brightness, change: Edit, write: Write) => {
    flush();
    commit(brightness, change, write);
  };
  // Preserve the user's editing position across settings route remounts.
  const selectedZone = signal<MaterialZone>("canvas");
  const editingBrightness = signal<Brightness | null>(null);
  return { current, view, surfaces, windowEnabled, edit, changeOpacity, finishOpacity, flush, selectedZone, editingBrightness };
}

export const MaterialPreferences = context<ReturnType<typeof createSystemMaterial> | null>(null);
