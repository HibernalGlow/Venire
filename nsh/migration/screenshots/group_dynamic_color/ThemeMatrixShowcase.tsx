/**
 * Standalone `ThemeMatrixShowcase` — NSH-37 Dynamic Color & EnergyUI verification matrix.
 *
 * Tests all 6 required theme states through the real `freyaSharedStore.resolveThemeSeedConfig()` +
 * `nsh-m3@0.3.3` `ThemeProvider` + `M3.theme()` + `buildVenireM3ThemeOptions()` bridge:
 *   1. 苔青绿 (`ptiloSage`, dark)
 *   2. 系统动态蓝 (`system`, simulated `systemAccent = #1A73E8`, dark)
 *   3. 系统动态红 (`system`, simulated `systemAccent = #D93025`, dark)
 *   4. EnergyUI 深色 (`energy`, dark)
 *   5. EnergyUI 浅色 (`energy`, light)
 *   6. AMOLED 纯黑 (`ptiloSage` + `amoledBlack = true`, dark)
 *
 * Seed resolution delegates directly to `createFreyaSharedStore().resolveThemeSeedConfig()`:
 *   `customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44)`
 */

import { Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  LinearProgressIndicator,
  M3,
  Shape,
  Slider,
  Switch,
  ThemeProvider,
} from "nsh-m3";
import {
  buildVenireM3ThemeOptions,
  resolveVenireThemeColors,
  type VenirePalettePreset,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "../../../workbench/src/freyaSharedStore";

export type ThemeMatrixId =
  | "ptiloSage"
  | "systemBlue"
  | "systemRed"
  | "energyDark"
  | "energyLight"
  | "amoledBlack";

export interface ThemeMatrixCase {
  readonly id: ThemeMatrixId;
  readonly label: string;
  readonly subtitle: string;
  readonly preset: VenirePalettePreset;
  readonly themePackId?: string;
  readonly useDynamicColor?: boolean;
  readonly appearance: "light" | "dark";
  readonly amoledBlack: boolean;
  readonly customSeedColor?: string | null;
  readonly simulatedSystemAccent?: string | null;
  readonly expectedSource: "customSeedColor" | "preset" | "systemAccent" | "ptiloSage";
}

export const THEME_MATRIX_CASES: readonly ThemeMatrixCase[] = [
  {
    id: "ptiloSage",
    label: "苔青绿",
    subtitle: "ptiloSage · 默认预设种子 #5D7A44",
    preset: "ptiloSage",
    useDynamicColor: false,
    appearance: "dark",
    amoledBlack: false,
    expectedSource: "preset",
  },
  {
    id: "systemBlue",
    label: "系统动态蓝",
    subtitle: "system · 模拟系统强调色 #1A73E8",
    preset: "system",
    useDynamicColor: true,
    appearance: "dark",
    amoledBlack: false,
    simulatedSystemAccent: "#1A73E8",
    expectedSource: "systemAccent",
  },
  {
    id: "systemRed",
    label: "系统动态红",
    subtitle: "system · 模拟系统强调色 #D93025",
    preset: "system",
    useDynamicColor: true,
    appearance: "dark",
    amoledBlack: false,
    simulatedSystemAccent: "#D93025",
    expectedSource: "systemAccent",
  },
  {
    id: "energyDark",
    label: "EnergyUI 深色",
    subtitle: "energy · 极简中性灰度基底 + 能量蓝",
    preset: "energy",
    themePackId: "venire_energy",
    useDynamicColor: false,
    appearance: "dark",
    amoledBlack: false,
    expectedSource: "preset",
  },
  {
    id: "energyLight",
    label: "EnergyUI 浅色",
    subtitle: "energy · 浅色中性灰度基底 + 能量蓝",
    preset: "energy",
    themePackId: "venire_energy",
    useDynamicColor: false,
    appearance: "light",
    amoledBlack: false,
    expectedSource: "preset",
  },
  {
    id: "amoledBlack",
    label: "AMOLED 纯黑",
    subtitle: "ptiloSage · blackTheme=true (#000000 基底)",
    preset: "ptiloSage",
    useDynamicColor: false,
    appearance: "dark",
    amoledBlack: true,
    expectedSource: "preset",
  },
];

export interface FreyaThemeKeySnapshot {
  readonly themeMode?: string;
  readonly themePackId?: string;
  readonly activeThemePresetId?: string;
  readonly useDynamicColor?: boolean;
  readonly customSeedColor?: string | null;
  readonly blackTheme?: boolean;
  readonly systemAccent?: string | null;
}

const OFFLINE_ADAPTER: FreyaBackendAdapter = {
  async exportSettingsSnapshot() {
    return {};
  },
  async fetchSetting() {
    return null;
  },
  async saveSetting() {},
  async fetchWorkspaces() {
    return {
      activeWorkspaceId: "ptilo",
      workspaces: [],
      orderedWorkspaces: [],
      categoryOrder: [],
      hiddenSiteKeys: [],
    };
  },
  async switchWorkspace(workspaceId) {
    return {
      activeWorkspaceId: workspaceId,
      workspaces: [],
      orderedWorkspaces: [],
      categoryOrder: [],
      hiddenSiteKeys: [],
    };
  },
  async fetchWorkspaceSession() {
    return {};
  },
  async saveWorkspaceSession() {},
};

/**
 * Resolves `~/.freya/` appearance keys through the real `createFreyaSharedStore().resolveThemeSeedConfig()`.
 */
export function resolveFreyaThemeConfig(input: FreyaThemeKeySnapshot) {
  const store = createFreyaSharedStore(OFFLINE_ADAPTER);
  store.applySnapshot({
    appearance: {
      themeMode: input.themeMode ?? "dark",
      themePackId: input.themePackId ?? "material_3_expressive",
      activeThemePresetId: input.activeThemePresetId ?? "ptiloSage",
      useDynamicColor: Boolean(input.useDynamicColor),
      customSeedColor: input.customSeedColor ?? "",
      blackTheme: Boolean(input.blackTheme),
    },
  });

  const resolved = store.resolveThemeSeedConfig(input.systemAccent ?? null);
  const preset = resolved.preset as VenirePalettePreset;
  const appearance: "light" | "dark" = resolved.isDark ? "dark" : "light";

  return {
    preset,
    seed: resolved.seed,
    source: resolved.source,
    appearance,
    isDark: resolved.isDark,
    isEnergy: resolved.isEnergy,
    useDynamicColor: resolved.useDynamicColor,
    amoledBlack: resolved.amoledBlack,
    options: buildVenireM3ThemeOptions({
      preset,
      customSeedColor: resolved.customSeedColor,
      systemAccent: input.systemAccent ?? null,
      amoledBlack: resolved.amoledBlack,
    }),
  };
}

export interface ThemeMatrixShowcaseProps {
  readonly initialCaseId?: ThemeMatrixId;
  readonly testID?: string;
}

export function ThemeMatrixShowcase(props: ThemeMatrixShowcaseProps = {}) {
  const activeId = signal<ThemeMatrixId>(props.initialCaseId ?? "ptiloSage");
  const sampleToggle = signal(true);
  const sampleSlider = signal(64);
  const sampleChip = signal(true);

  const activeCase = (): ThemeMatrixCase =>
    THEME_MATRIX_CASES.find((c) => c.id === activeId()) ?? THEME_MATRIX_CASES[0];

  const resolvedConfig = () => {
    const item = activeCase();
    return resolveFreyaThemeConfig({
      themeMode: item.appearance,
      themePackId: item.themePackId ?? "material_3_expressive",
      activeThemePresetId: item.preset,
      useDynamicColor: Boolean(item.useDynamicColor),
      customSeedColor: item.customSeedColor ?? null,
      blackTheme: item.amoledBlack,
      systemAccent: item.simulatedSystemAccent ?? null,
    });
  };

  const resolvedOptions = () => resolvedConfig().options;
  const resolvedTheme = () => M3.theme(resolvedOptions());
  const colors = () => resolveVenireThemeColors(resolvedTheme(), resolvedConfig().appearance);
  const seedHex = () => resolvedConfig().seed;

  const swatches = () => {
    const c = colors();
    return [
      ["primary", c.primary, c.onPrimary],
      ["primaryContainer", c.primaryContainer, c.onPrimaryContainer],
      ["secondaryContainer", c.secondaryContainer, c.onSecondaryContainer],
      ["tertiary", c.tertiary, c.onTertiary],
      ["surface", c.surface, c.onSurface],
      ["surfaceContainer", c.surfaceContainer, c.onSurface],
      ["surfaceContainerHigh", c.surfaceContainerHigh, c.onSurface],
      ["outlineVariant", c.outlineVariant, c.onSurface],
    ] as const;
  };

  return (
    <ThemeProvider
      seed={resolvedOptions().seed ?? null}
      scheme={resolvedOptions().scheme ?? "tonalSpot"}
      contrast={resolvedOptions().contrast ?? 0}
      colors={resolvedOptions().colors ?? null}
      shapes={resolvedOptions().shapes ?? null}
      components={resolvedOptions().components ?? null}
      containerColor="surface"
    >
      <View
        testID={props.testID ?? "theme-matrix-showcase"}
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          backgroundColor: colors().surface,
        }}
      >
        <Scroll style={{ flex: 1 }}>
          <View style={{ padding: 20, rowGap: 14 }}>
            {/* Header */}
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
                <Shape shape="clover4Leaf" size={32} containerColor="primary" contentColor="onPrimary">
                  <Text style={{ fontSize: 12, fontWeight: "800", color: colors().onPrimary }}>M3</Text>
                </Shape>
                <View style={{ rowGap: 2 }}>
                  <Text style={{ fontSize: 20, fontWeight: "800", color: colors().onSurface }}>
                    NSH-37 主题与动态色矩阵
                  </Text>
                  <Text testID="theme-active-subtitle" style={{ fontSize: 11.5, color: colors().onSurfaceVariant }}>
                    {activeCase().subtitle}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
                <Badge inline label={`SEED ${seedHex()}`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
                <Badge inline label={resolvedConfig().appearance.toUpperCase()} containerColor="surfaceContainerHigh" contentColor="onSurface" />
                <Badge inline label={`SRC ${resolvedConfig().source}`} containerColor="tertiaryContainer" contentColor="onTertiaryContainer" />
              </View>
            </View>

            {/* 6-State Switcher */}
            <ButtonGroup variant="connected" size="small">
              {THEME_MATRIX_CASES.map((item) => (
                <ButtonGroupItem
                  testID={`theme-switch-${item.id}`}
                  label={item.label}
                  selected={activeId() === item.id}
                  onPress={() => activeId.set(item.id)}
                />
              ))}
            </ButtonGroup>

            {/* Priority Rule Summary */}
            <Card variant="filled" radius={18} containerColor="surfaceContainerLow">
              <View style={{ padding: 14, rowGap: 6 }}>
                <Text style={{ fontSize: 12.5, fontWeight: "800", color: colors().onSurface }}>
                  动态色解析优先级（freyaSharedStore.resolveThemeSeedConfig）
                </Text>
                <Text style={{ fontSize: 11.5, color: colors().onSurfaceVariant }}>
                  customSeedColor &gt; explicit preset（非 system）&gt; systemAccent（macOS accentColor()）&gt; ptiloSage（#5D7A44）
                </Text>
                <Text testID="theme-active-meta" style={{ fontSize: 11, fontWeight: "700", color: colors().primary }}>
                  {`当前激活：${activeCase().label} · preset=${resolvedConfig().preset} · seed=${seedHex()} · source=${resolvedConfig().source} · amoled=${String(resolvedConfig().amoledBlack)}`}
                </Text>
              </View>
            </Card>

            {/* Semantic Color Role Swatches */}
            <Card variant="outlined" radius={18} containerColor="surfaceContainer">
              <View style={{ padding: 14, rowGap: 10 }}>
                <Text style={{ fontSize: 13, fontWeight: "800", color: colors().onSurface }}>
                  语义色角色实时映射（M3.theme() cssVars）
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {swatches().map(([role, bg, fg]) => (
                    <View
                      style={{
                        minWidth: 168,
                        flex: 1,
                        paddingHorizontal: 10,
                        paddingVertical: 10,
                        borderRadius: 12,
                        backgroundColor: bg,
                        borderWidth: 1,
                        borderColor: colors().outlineVariant,
                        rowGap: 2,
                      }}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: "800", color: fg }}>{role}</Text>
                      <Text style={{ fontSize: 10, color: fg }}>{bg}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </Card>

            {/* Interactive nsh-m3 Controls Preview */}
            <Card variant="filled" radius={18} containerColor="surfaceContainer">
              <View style={{ padding: 14, rowGap: 12 }}>
                <Text style={{ fontSize: 13, fontWeight: "800", color: colors().onSurface }}>
                  nsh-m3@0.3.3 控件实测
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <Button label="Filled 主要" variant="filled" size="small" shape="round" onPress={() => {}} />
                  <Button label="Tonal 次级" variant="tonal" size="small" shape="round" onPress={() => {}} />
                  <Button label="Outlined 描边" variant="outlined" size="small" shape="round" onPress={() => {}} />
                  <Chip variant="filter" label="筛选 Chip" selected={sampleChip()} onPress={() => sampleChip.update((v) => !v)} />
                  <Switch label="开关预览" icons checked={sampleToggle()} onChange={(e) => sampleToggle.set(e.checked)} />
                </View>
                <Divider orientation="horizontal" inset="fullWidth" />
                <View style={{ rowGap: 6 }}>
                  <Text style={{ fontSize: 11, color: colors().onSurfaceVariant }}>
                    {`进度与滑块 · ${sampleSlider()}%`}
                  </Text>
                  <LinearProgressIndicator value={sampleSlider() / 100} thickness={4} accessibilityLabel="主题示例进度条" />
                  <Slider
                    value={sampleSlider()}
                    min={0}
                    max={100}
                    step={4}
                    size="extraSmall"
                    accessibilityLabel="主题示例滑块"
                    onChange={(e) => sampleSlider.set(Array.isArray(e.value) ? e.value[0] : e.value)}
                  />
                </View>
              </View>
            </Card>
          </View>
        </Scroll>
      </View>
    </ThemeProvider>
  );
}
