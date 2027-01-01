import { mount, signal, Text, View } from "nsh";
import { ThemeProvider } from "nsh-m3";
import { VenireExpressiveThemeProvider, useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { getSettingsScheme } from "../../../packages/venire-ui/src/components/settings/settings_tokens";
import { SystemMaterialSettings } from "../../../workbench/pages/SystemMaterialSettings";
import { createSystemMaterial, MaterialPreferences } from "../../../workbench/src/systemMaterial";
import { createFreyaSharedStore, type FreyaBackendAdapter } from "../../../workbench/src/freyaSharedStore";
import { Card as M3Card, Button, Chip as M3Chip } from "nsh-m3";

function makeHarness(appearance: "dark" | "light") {
  const initialProfile = JSON.stringify({
    revision: 3,
    enabled: true,
    preset: "custom",
    custom: {
      global: 15,
      zones: {
        window: { mode: "follow", opacity: 15 },
        sidebar: { mode: "follow", opacity: 15 },
        content: { mode: "independent", opacity: 35 },
        canvas: { mode: "independent", opacity: 60 },
        inspector: { mode: "independent", opacity: 25 },
        overlay: { mode: "independent", opacity: 75 },
      },
    },
  });
  const kv = signal<Record<string, string>>({
    "appearance.themeMode": appearance,
    "appearance.brightness": appearance,
    "appearance.themePackId": "material_3_expressive",
    "appearance.activeThemePresetId": "ptiloSage",
    "appearance.systemMaterialDark": initialProfile,
    "appearance.systemMaterialLight": initialProfile,
  });
  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() { return { ...kv() }; },
    async fetchSetting(k) { return kv()[k] ?? null; },
    async saveSetting(k, v) { kv.update(prev => ({ ...prev, [k]: typeof v === "string" ? v : JSON.stringify(v) })); },
    async fetchWorkspaces() { return { activeWorkspaceId: "ptilo", workspaces: [] }; },
    async switchWorkspace() { return { activeWorkspaceId: "ptilo", workspaces: [] }; },
    async fetchWorkspaceSession() { return {}; },
    async saveWorkspaceSession() {},
  };
  const store = createFreyaSharedStore(adapter);
  // Seed cache synchronously so initial render has full 6-zone state
  store.kvCache.set(kv());
  const material = createSystemMaterial(store, () => true, () => true, () => true, () => "fused");
  material.editingBrightness.set(appearance);
  material.selectedZone.set("canvas");
  return { store, material };
}

function InnerShowcase(props: { appearance: "dark" | "light" }) {
  const theme = useVenireExpressiveTheme();
  const isDark = props.appearance === "dark";
  const sc = () => getSettingsScheme(isDark, "expressive");
  const { store } = makeHarness(props.appearance);
  const Card = (opt: any) => (
    <M3Card containerColor="surfaceContainer" style={{ padding: 16, gap: 10 }}>
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>{opt.title}</Text>
      {opt.subtitle ? <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>{opt.subtitle}</Text> : null}
      {opt.children}
    </M3Card>
  );
  const Pill = (opt: any) => (
    <Button testID={opt.testID} label={opt.label} variant={opt.active ? "tonal" : "outlined"} onPress={opt.onPress} />
  );
  const Chip = (opt: any) => (
    <M3Chip testID={opt.testID} label={opt.label} selected={opt.active} onPress={opt.onPress} />
  );
  const ctx: any = {
    store,
    scheme: sc,
    tc: () => theme().colors,
    writeSetting: (k: string, v: unknown) => { void store.setSettingValue(k, v); },
    Card, Pill, Chip,
  };
  return (
    <View style={{ flex: 1, padding: 24, backgroundColor: theme().colors.surface }}>
      <SystemMaterialSettings ctx={ctx} />
    </View>
  );
}

export function SystemMaterialDarkShowcase() {
  const { material } = makeHarness("dark");
  return (
    <ThemeProvider appearance="dark" style={{ flex: 1 }}>
      <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark" containerColor={null}>
        <MaterialPreferences.Provider value={material}>
          <InnerShowcase appearance="dark" />
        </MaterialPreferences.Provider>
      </VenireExpressiveThemeProvider>
    </ThemeProvider>
  );
}

mount(SystemMaterialDarkShowcase);
