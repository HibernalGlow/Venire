import { computed, platform } from "nsh";
import { isAvailable as hasDesktopWindows } from "nsh/desktop";
import { isVenireWindowMaterialSupported } from "../../packages/venire-ui/src/components/chrome/venire_window_chrome_parity";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import type { FreyaSharedStore } from "./freyaSharedStore";

export function supportsSidebarMaterial(): boolean {
  return hasDesktopWindows && isVenireWindowMaterialSupported(platform.os);
}

// Keep the window subscription independent of tint changes and unrelated Freya writes.
export function createSidebarMaterial(
  store: Pick<FreyaSharedStore, "boolValue" | "numberValue">,
  visible: () => boolean = () => true,
) {
  const defaults = FREYA_PTILO_DEFAULTS.appearance;
  const enabled = computed(() => supportsSidebarMaterial() && visible() &&
    store.boolValue("appearance.sidebarMaterial", defaults.sidebarMaterial));
  const opacity = computed(() => Math.max(0, Math.min(100,
    store.numberValue("appearance.sidebarMaterialOpacity", defaults.sidebarMaterialOpacity),
  )));
  return { enabled, opacity };
}
