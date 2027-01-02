import { mount, signal, Text, View } from "nsh";
import {
  ENERGY_THEME_PACK_ID,
  EXPRESSIVE_THEME_PACK_ID,
  YOIN_THEME_PACK_ID,
  VenireThemeGallery,
} from "../../../packages/venire-ui/src/components/theme";

const PACK_CYCLE = [
  { id: YOIN_THEME_PACK_ID, preset: "system" as const, seed: "#6750A4" as string | null, label: "Yoin" },
  { id: EXPRESSIVE_THEME_PACK_ID, preset: "ptiloSage" as const, seed: null, label: "M3E" },
  { id: ENERGY_THEME_PACK_ID, preset: "energy" as const, seed: null, label: "EnergyUI" },
] as const;

export function GalleryApp() {
  const packIdx = signal(0);
  const dark = signal(true);
  const page = signal<1 | 2 | 3 | 4>(1);
  const active = () => PACK_CYCLE[packIdx()];

  return (
    <View style={{ width: 1280, height: 800, position: "relative" }}>
      <VenireThemeGallery
        themePackId={active().id}
        preset={active().preset}
        customSeedColor={active().seed}
        appearanceOverride={dark() ? "dark" : "light"}
        page={page()}
        width={1280}
        height={800}
      />
      <View
        style={{
          position: "absolute",
          top: 19,
          right: 185,
          flexDirection: "row",
          columnGap: 6,
        }}
      >
        <View
          role="button"
          testID="gallery-toggle-page"
          accessibilityLabel="gallery-toggle-page"
          onPress={() => page.set(page() === 4 ? 1 : ((page() + 1) as 1 | 2 | 3 | 4))}
          style={{
            height: 28,
            paddingHorizontal: 11,
            borderRadius: 999,
            backgroundColor: dark() ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: dark() ? "#FFFFFF" : "#181A1F" }}>
            {`P${page()}`}
          </Text>
        </View>
        <View
          role="button"
          accessibilityLabel="gallery-toggle-mode"
          onPress={() => dark.update((v) => !v)}
          style={{
            height: 28,
            paddingHorizontal: 11,
            borderRadius: 999,
            backgroundColor: dark() ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: dark() ? "#FFFFFF" : "#181A1F" }}>
            {dark() ? "Light" : "Dark"}
          </Text>
        </View>
        <View
          role="button"
          accessibilityLabel="gallery-next-pack"
          onPress={() => packIdx.update((i) => (i + 1) % PACK_CYCLE.length)}
          style={{
            height: 28,
            paddingHorizontal: 11,
            borderRadius: 999,
            backgroundColor: dark() ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: dark() ? "#FFFFFF" : "#181A1F" }}>
            {`Pack: ${active().label}`}
          </Text>
        </View>
      </View>
    </View>
  );
}

mount(GalleryApp);
