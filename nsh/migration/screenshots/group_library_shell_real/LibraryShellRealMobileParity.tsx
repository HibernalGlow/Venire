import { mount, signal, Text, View } from "nsh";
import { PtiloLibraryPage } from "../../../workbench/pages/PtiloLibraryPage";

export function LibraryShellRealMobileParity() {
  const isDark = signal(true);

  const toggleTheme = () => {
    isDark.set(!isDark());
  };

  return (
    <View style={{ width: 390, height: 806, position: "relative" }}>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0.001,
          zIndex: 99,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="toggle-theme"
          onPress={toggleTheme}
        >
          <Text>{`toggle-theme-${isDark() ? "dark" : "light"}`}</Text>
        </View>
      </View>

      <PtiloLibraryPage
        useFixtures={true}
        isDark={isDark()}
        viewportWidth={390}
        isCompact={true}
        showStandaloneShell={true}
        themePreset="ptiloSage"
      />
    </View>
  );
}

mount(LibraryShellRealMobileParity);
