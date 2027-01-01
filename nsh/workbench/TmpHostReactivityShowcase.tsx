import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { AppNavCustomizationHost } from "./src/AppNavCustomizationHost";
import { createFreyaSharedStore, type FreyaBackendAdapter } from "./src/freyaSharedStore";

const mockAdapter: FreyaBackendAdapter = {
  exportSettingsSnapshot: async () => ({}),
  fetchSetting: async () => null,
  saveSetting: async () => {},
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

export function TmpHostReactivityShowcase() {
  const store = createFreyaSharedStore(mockAdapter);
  const open = signal(false);

  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark" containerColor="surface">
      <View class="flex-1 relative" style={{ width: "100%", height: "100%" }}>
        <Text testID="tmp-open-toggle" onPress={() => open.set(true)}>
          {`open=${open()}`}
        </Text>
        <AppNavCustomizationHost
          open={open}
          onClose={() => open.set(false)}
          store={store}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(TmpHostReactivityShowcase);
