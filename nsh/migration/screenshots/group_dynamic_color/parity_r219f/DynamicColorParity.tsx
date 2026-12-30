import { effect, mount, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  LinearProgressIndicator,
  Switch,
} from "nsh-m3";
import { detailSchemeFromExpressiveColors } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "../../../../workbench/src/freyaSharedStore";
import { setShimAppearance } from "./nsh-m3.shim";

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

export function resolveDynamicConfig(input: {
  isDark: boolean;
  preset: VenirePalettePreset;
  useDynamicColor?: boolean;
  systemAccent?: string | null;
  customSeedColor?: string | null;
  amoledBlack?: boolean;
}) {
  const store = createFreyaSharedStore(OFFLINE_ADAPTER);
  store.applySnapshot({
    appearance: {
      themeMode: input.isDark ? "dark" : "light",
      themePackId: input.preset === "energy" ? "venire_energy" : "material_3_expressive",
      activeThemePresetId: input.preset,
      useDynamicColor: Boolean(input.useDynamicColor),
      customSeedColor: input.customSeedColor ?? "",
      blackTheme: Boolean(input.amoledBlack),
    },
  });
  return store.resolveThemeSeedConfig(input.systemAccent ?? null);
}

/** Real detail-page dynamic color verification panel powered by detailSchemeFromExpressiveColors */
function DetailDynamicColorProbe(props: { isDark: () => boolean; amoledBlack: () => boolean }) {
  const theme = useVenireExpressiveTheme();
  const scheme = () =>
    detailSchemeFromExpressiveColors(theme().colors, props.isDark(), props.amoledBlack());

  return (
    <View
      testID="detail-dynamic-probe"
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: scheme().surfaceContainer,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
        <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().onSurface }}>
          详情页动态颜色探针（Detail Scheme）
        </Text>
        <Badge
          inline
          label={`primary ${scheme().primary}`}
          containerColor={scheme().primaryContainer}
          contentColor={scheme().onPrimaryContainer}
        />
      </View>
      <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
        {`surface=${scheme().surface} · container=${scheme().surfaceContainer} · accent=${scheme().primary}`}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: scheme().primaryContainer,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onPrimaryContainer }}>
            收藏 · 已启用动态色
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: scheme().secondaryContainer,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: scheme().onSecondaryContainer }}>
            #風景 标签 Chip
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: scheme().surfaceContainerHigh,
          }}
        >
          <Text style={{ fontSize: 11, color: scheme().onSurface }}>
            画师身份卡表面
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Real search-page dynamic color verification panel powered by useVenireExpressiveTheme */
function SearchDynamicColorProbe() {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <View
      testID="search-dynamic-probe"
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: c().surfaceContainer,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
        <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface }}>
          搜索页动态颜色探针（Search Theme）
        </Text>
        <Badge
          inline
          label={`primary ${c().primary}`}
          containerColor={c().primaryContainer}
          contentColor={c().onPrimaryContainer}
        />
      </View>
      <View
        style={{
          height: 36,
          paddingHorizontal: 12,
          borderRadius: 18,
          backgroundColor: c().surfaceContainerHigh,
          borderWidth: 1,
          borderColor: c().outlineVariant,
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
          搜索插画、画师 ID 或标签（随动态主题着色）
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {["插画 #12345678", "画师 #12345678", "按热度 · 1"].map((label, idx) => (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: idx === 0 ? c().primaryContainer : c().surfaceContainerHigh,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "600",
                color: idx === 0 ? c().onPrimaryContainer : c().onSurface,
              }}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function DynamicColorBody(props: {
  compact: () => boolean;
  isDark: () => boolean;
  preset: () => VenirePalettePreset;
  systemAccent: () => string | null;
  amoledBlack: () => boolean;
  sourceLabel: () => string;
  seedHex: () => string;
  onToggleTheme: () => void;
  onSetPreset: (p: VenirePalettePreset, accent?: string | null, amoled?: boolean) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const sampleToggle = signal(true);
  const sampleChip = signal(true);

  const swatches = () => {
    const col = c();
    return [
      ["primary", col.primary, col.onPrimary],
      ["primaryContainer", col.primaryContainer, col.onPrimaryContainer],
      ["secondaryContainer", col.secondaryContainer, col.onSecondaryContainer],
      ["tertiary", col.tertiary, col.onTertiary],
      ["surface", col.surface, col.onSurface],
      ["surfaceContainer", col.surfaceContainer, col.onSurface],
      ["surfaceContainerHigh", col.surfaceContainerHigh, col.onSurface],
      ["outlineVariant", col.outlineVariant, col.onSurface],
    ] as const;
  };

  return (
    <View
      testID="dynamic-color-parity-root"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: c().surface,
      }}
    >
      <Scroll style={{ flex: 1 }}>
        <View style={{ padding: props.compact() ? 14 : 24, rowGap: props.compact() ? 12 : 16 }}>
          {/* Hidden deterministic control strip for test runner */}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 6,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ rowGap: 2 }}>
              <Text style={{ fontSize: props.compact() ? 18 : 22, fontWeight: "800", color: c().onSurface }}>
                外观与动态颜色 · {props.isDark() ? "暗色" : "浅色"}
              </Text>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
                {`${props.compact() ? "移动 585×1209" : "桌面 1920×1209"} · preset=${props.preset()} · seed=${props.seedHex()} · source=${props.sourceLabel()}`}
              </Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <View
                role="button"
                testID="toggle-theme"
                accessibilityLabel="toggle-theme"
                onPress={props.onToggleTheme}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: c().primaryContainer,
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onPrimaryContainer }}>
                  {props.isDark() ? "切换浅色" : "切换暗色"}
                </Text>
              </View>
              <Badge
                inline
                label={`SEED ${props.seedHex()}`}
                containerColor={c().secondaryContainer}
                contentColor={c().onSecondaryContainer}
              />
            </View>
          </View>

          {/* Preset selector */}
          <ButtonGroup spacing={4}>
            <ButtonGroupItem
              label="苔青绿"
              accessibilityLabel="preset-ptiloSage"
              selected={props.preset() === "ptiloSage" && !props.amoledBlack()}
              onPress={() => props.onSetPreset("ptiloSage", null, false)}
            />
            <ButtonGroupItem
              label="系统蓝"
              accessibilityLabel="preset-systemBlue"
              selected={props.preset() === "system"}
              onPress={() => props.onSetPreset("system", "#1A73E8", false)}
            />
            <ButtonGroupItem
              label="Energy"
              accessibilityLabel="preset-energy"
              selected={props.preset() === "energy"}
              onPress={() => props.onSetPreset("energy", null, false)}
            />
            <ButtonGroupItem
              label="纯黑"
              accessibilityLabel="preset-amoled"
              selected={props.amoledBlack()}
              onPress={() => props.onSetPreset("ptiloSage", null, true)}
            />
          </ButtonGroup>

          {/* Swatches Grid */}
          <Card containerColor={c().surfaceContainer} style={{ padding: 14 }}>
            <View style={{ rowGap: 10 }}>
              <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface }}>
                语义色角色（VenireExpressiveThemeProvider）
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {swatches().map(([role, bg, fg]) => (
                  <View
                    style={{
                      width: props.compact() ? "47%" : "23%",
                      paddingHorizontal: 10,
                      paddingVertical: 10,
                      borderRadius: 12,
                      backgroundColor: bg,
                      borderWidth: 1,
                      borderColor: c().outlineVariant,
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

          {/* Detail + Search Dynamic Color Probes */}
          <View
            style={{
              flexDirection: props.compact() ? "column" : "row",
              gap: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <DetailDynamicColorProbe isDark={props.isDark} amoledBlack={props.amoledBlack} />
            </View>
            <View style={{ flex: 1 }}>
              <SearchDynamicColorProbe />
            </View>
          </View>

          {/* Controls Preview */}
          <Card containerColor={c().surfaceContainer} style={{ padding: 14 }}>
            <View style={{ rowGap: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
                控件动态着色预览
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <Button label="主要操作" variant="filled" onPress={() => {}} />
                <Chip label="筛选 Chip" selected={sampleChip()} onPress={() => sampleChip.update((v) => !v)} />
                <Switch checked={sampleToggle()} onChange={(v) => sampleToggle.set(v)} />
              </View>
              <Divider />
              <LinearProgressIndicator value={0.64} />
            </View>
          </Card>
        </View>
      </Scroll>
    </View>
  );
}

export function DynamicColorParity(props: {
  initialDark?: boolean;
  compact?: boolean;
  initialPreset?: VenirePalettePreset;
  initialSystemAccent?: string | null;
}) {
  const isDark = signal(props.initialDark ?? false);
  const preset = signal<VenirePalettePreset>(props.initialPreset ?? "ptiloSage");
  const systemAccent = signal<string | null>(props.initialSystemAccent ?? null);
  const amoledBlack = signal(false);

  effect(() => {
    setShimAppearance(isDark());
  });

  const resolved = () =>
    resolveDynamicConfig({
      isDark: isDark(),
      preset: preset(),
      useDynamicColor: preset() === "system",
      systemAccent: systemAccent(),
      amoledBlack: amoledBlack(),
    });

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
      customSeedColor={systemAccent() ?? undefined}
    >
      <DynamicColorBody
        compact={() => Boolean(props.compact)}
        isDark={isDark}
        preset={preset}
        systemAccent={systemAccent}
        amoledBlack={amoledBlack}
        sourceLabel={() => resolved().source}
        seedHex={() => resolved().seed}
        onToggleTheme={() => isDark.update((v) => !v)}
        onSetPreset={(p, accent = null, amoled = false) => {
          preset.set(p);
          systemAccent.set(accent);
          amoledBlack.set(amoled);
        }}
      />
    </VenireExpressiveThemeProvider>
  );
}

export function DynamicColorLightDesktop() {
  return <DynamicColorParity initialDark={false} compact={false} />;
}

export function DynamicColorLightMobile() {
  return <DynamicColorParity initialDark={false} compact={true} />;
}

export function DynamicColorDarkDesktop() {
  return <DynamicColorParity initialDark={true} compact={false} />;
}

export function DynamicColorDarkMobile() {
  return <DynamicColorParity initialDark={true} compact={true} />;
}

