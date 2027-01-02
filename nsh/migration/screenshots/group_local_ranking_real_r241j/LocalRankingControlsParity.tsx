import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloLocalRankingRunControls } from "../../../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls";
import { PtiloLocalRankingToolbar } from "../../../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar";
import { setShimIsDark } from "./nsh-m3.shim";

const DARK_EXTRA = {
  surface: "#11141a",
  background: "#11141a",
  surfaceContainerLowest: "#0c0e13",
  surfaceContainerLow: "#191c22",
  surfaceContainer: "#1d2026",
  surfaceContainerHigh: "#272a31",
  surfaceContainerHighest: "#32353c",
  onSurface: "#e1e2e9",
  onSurfaceVariant: "#c3c6cf",
  outlineVariant: "#43474e",
  primary: "#acc7ff",
  onPrimary: "#0e2f60",
  primaryContainer: "#294677",
  onPrimaryContainer: "#d7e2ff",
  secondaryContainer: "#294677",
  onSecondaryContainer: "#d7e2ff",
};

const LIGHT_EXTRA = {
  surface: "#f8f9ff",
  background: "#f8f9ff",
  surfaceContainerLowest: "#ffffff",
  surfaceContainerLow: "#f2f3fa",
  surfaceContainer: "#eceef4",
  surfaceContainerHigh: "#e6e8ee",
  surfaceContainerHighest: "#e0e2e8",
  onSurface: "#191c22",
  onSurfaceVariant: "#43474e",
  outlineVariant: "#c3c6cf",
  primary: "#0d5ec8",
  onPrimary: "#ffffff",
  primaryContainer: "#d7e2ff",
  onPrimaryContainer: "#001b3f",
  secondaryContainer: "#d7e2ff",
  onSecondaryContainer: "#001b3f",
};

const EXTRA_COLORS = {
  surface: { light: LIGHT_EXTRA.surface, dark: DARK_EXTRA.surface },
  background: { light: LIGHT_EXTRA.background, dark: DARK_EXTRA.background },
  surfaceContainerLowest: { light: LIGHT_EXTRA.surfaceContainerLowest, dark: DARK_EXTRA.surfaceContainerLowest },
  surfaceContainerLow: { light: LIGHT_EXTRA.surfaceContainerLow, dark: DARK_EXTRA.surfaceContainerLow },
  surfaceContainer: { light: LIGHT_EXTRA.surfaceContainer, dark: DARK_EXTRA.surfaceContainer },
  surfaceContainerHigh: { light: LIGHT_EXTRA.surfaceContainerHigh, dark: DARK_EXTRA.surfaceContainerHigh },
  surfaceContainerHighest: { light: LIGHT_EXTRA.surfaceContainerHighest, dark: DARK_EXTRA.surfaceContainerHighest },
  onSurface: { light: LIGHT_EXTRA.onSurface, dark: DARK_EXTRA.onSurface },
  onSurfaceVariant: { light: LIGHT_EXTRA.onSurfaceVariant, dark: DARK_EXTRA.onSurfaceVariant },
  outlineVariant: { light: LIGHT_EXTRA.outlineVariant, dark: DARK_EXTRA.outlineVariant },
  primary: { light: LIGHT_EXTRA.primary, dark: DARK_EXTRA.primary },
  onPrimary: { light: LIGHT_EXTRA.onPrimary, dark: DARK_EXTRA.onPrimary },
  primaryContainer: { light: LIGHT_EXTRA.primaryContainer, dark: DARK_EXTRA.primaryContainer },
  onPrimaryContainer: { light: LIGHT_EXTRA.onPrimaryContainer, dark: DARK_EXTRA.onPrimaryContainer },
  secondaryContainer: { light: LIGHT_EXTRA.secondaryContainer, dark: DARK_EXTRA.secondaryContainer },
  onSecondaryContainer: { light: LIGHT_EXTRA.onSecondaryContainer, dark: DARK_EXTRA.onSecondaryContainer },
};

function LocalRankingControlsParity() {
  const isDark = signal(true);
  setShimIsDark(true);
  const busy = signal(true);
  const toggleTheme = () => {
    const next = !isDark();
    isDark.set(next);
    setShimIsDark(next);
  };

  return (
    <VenireExpressiveThemeProvider
      preset="indigoNight"
      extraColors={EXTRA_COLORS}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        style={{
          width: 600,
          height: 180,
          paddingHorizontal: 16,
          paddingTop: 14,
          backgroundColor: isDark() ? DARK_EXTRA.surface : LIGHT_EXTRA.surface,
          flexDirection: "column",
          rowGap: 10,
        }}
      >
        <View style={{ position: "absolute", top: 0, left: 0, opacity: 0.001 }}>
          <View role="button" testID="toggle-theme" accessibilityLabel="toggle-theme" onPress={toggleTheme}>
            <Text>{isDark() ? "theme:dark" : "theme:light"}</Text>
          </View>
        </View>
        <PtiloLocalRankingRunControls
          presetName="星海幻想"
          totalCount={1284}
          siteLabel="Pixiv"
          busy={busy}
          statusText={() => "正在扫描 · 已扫描 4 页 · 新增 128 件 · 更新 16 件"}
          progress={() => 0.62}
          onToggleRun={() => busy.update((v) => !v)}
          isDark={isDark}
        />
        <PtiloLocalRankingToolbar
          sortLabel={() => "收藏数 +1"}
          periodLabel={() => "本周"}
          filterCount={2}
          showReset={() => true}
          isDark={isDark}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(LocalRankingControlsParity);
