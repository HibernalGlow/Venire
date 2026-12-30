import { mount, signal, Text, View } from "nsh";
import { PtiloLibraryPage } from "../../../workbench/pages/PtiloLibraryPage";

export function HistoryLightRealParity() {
  const isDark = signal(false);
  const isCompact = signal(false);

  const width = () => (isCompact() ? 585 : 1920);
  const height = () => 1209;

  return (
    <View style={{ width: width(), height: height(), position: "relative" }}>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0.001,
          zIndex: 99,
          flexDirection: "row",
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="toggle-theme"
          onPress={() => isDark.set(!isDark())}
        >
          <Text>{`toggle-theme-${isDark() ? "dark" : "light"}`}</Text>
        </View>
        <View
          role="button"
          testID="toggle-viewport"
          accessibilityLabel="toggle-viewport"
          onPress={() => isCompact.set(!isCompact())}
        >
          <Text>{`toggle-viewport-${isCompact() ? "mobile" : "desktop"}`}</Text>
        </View>
      </View>

      <PtiloLibraryPage
        useFixtures={true}
        isDark={isDark()}
        initialSection="history"
        viewportWidth={width()}
        isCompact={isCompact()}
        showStandaloneShell={true}
        themePreset="ptiloSage"
      />
    </View>
  );
}

mount(HistoryLightRealParity);
