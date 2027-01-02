/**
 * Standalone showcase for `AppNavCustomizationHost` + `VenireNavigationCustomizationDialog`
 * replicating Flutter `showPtiloDockCustomizationDialog` + `_NavigationLayerPicker`.
 */

import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { AppNavCustomizationHost } from "./src/AppNavCustomizationHost";
import { createFreyaSharedStore, type FreyaBackendAdapter } from "./src/freyaSharedStore";

const savedLog: Array<{ key: string; value: unknown }> = [];

const mockAdapter: FreyaBackendAdapter = {
  exportSettingsSnapshot: async () => ({}),
  fetchSetting: async () => null,
  saveSetting: async (key, value) => {
    savedLog.push({ key, value });
  },
  fetchWorkspaces: async () => ({
    activeWorkspaceId: "ptilo",
    workspaces: [],
    orderedWorkspaces: [],
    categoryOrder: [],
    hiddenSiteKeys: [],
  }),
  switchWorkspace: async () => ({
    activeWorkspaceId: "ptilo",
    workspaces: [],
    orderedWorkspaces: [],
    categoryOrder: [],
    hiddenSiteKeys: [],
  }),
  fetchWorkspaceSession: async () => ({}),
  saveWorkspaceSession: async () => {},
};

export function NavCustomizationShowcase() {
  const store = createFreyaSharedStore(mockAdapter);
  const open = signal(true);
  const closedCount = signal(0);

  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark" containerColor="surface">
      <View class="flex-1 relative" style={{ width: "100%", height: "100%" }}>
        <Text testID="nav-showcase-status">
          {`open=${open()} closed=${closedCount()} layered=${store.boolValue("navigation.layeredIcons", false)} material=${store.boolValue("appearance.sidebarMaterial", false)} order=${store.resolveDesktopDestinations(undefined, false).map((d) => d.id).join(",")}`}
        </Text>
        <Text testID="nav-showcase-groups">
          {store.resolveDesktopDestinations(undefined, false).map(row => row.id + "=" + row.group).join(",")}
        </Text>
        <AppNavCustomizationHost
          open={open}
          onClose={() => {
            open.set(false);
            closedCount.update((n) => n + 1);
          }}
          store={store}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(NavCustomizationShowcase);
