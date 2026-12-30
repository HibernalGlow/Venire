import { mount, signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { PtiloLibraryPage } from "./pages/PtiloLibraryPage";

export type LibraryButtonsHarnessMode =
  | "desktop-wired"
  | "mobile-wired"
  | "desktop-fallback"
  | "mobile-fallback"
  | "desktop-inert"
  | "mobile-inert";

const HARNESS_MODES: readonly LibraryButtonsHarnessMode[] = [
  "desktop-wired",
  "mobile-wired",
  "desktop-fallback",
  "mobile-fallback",
  "desktop-inert",
  "mobile-inert",
];

export default function PtiloLibraryButtonsHarness(): JSX.Element {
  const mode = signal<LibraryButtonsHarnessMode>("desktop-wired");
  const navigated = signal<string[]>([]);
  const settingsOpened = signal(0);
  const quickSettingsOpened = signal(0);
  const sidebarToggled = signal(0);
  const multiWindowOpened = signal(0);

  const resetAndSetMode = (next: LibraryButtonsHarnessMode) => {
    navigated.set([]);
    settingsOpened.set(0);
    quickSettingsOpened.set(0);
    sidebarToggled.set(0);
    multiWindowOpened.set(0);
    mode.set(next);
  };

  const pushNav = (tab: string) => {
    navigated.set([...navigated(), tab]);
  };

  const renderPage = (): JSX.Element => {
    switch (mode()) {
      case "desktop-wired":
        return (
          <PtiloLibraryPage
            showStandaloneShell={true}
            isCompact={false}
            viewportWidth={1280}
            onNavigateTab={pushNav}
            onOpenSettings={() => settingsOpened.set(settingsOpened() + 1)}
            onOpenQuickSettings={() =>
              quickSettingsOpened.set(quickSettingsOpened() + 1)
            }
            onToggleSidebarExpanded={() =>
              sidebarToggled.set(sidebarToggled() + 1)
            }
          />
        );
      case "mobile-wired":
        return (
          <PtiloLibraryPage
            isCompact={true}
            viewportWidth={390}
            onOpenSettings={() => settingsOpened.set(settingsOpened() + 1)}
            onOpenMultiWindow={() =>
              multiWindowOpened.set(multiWindowOpened() + 1)
            }
          />
        );
      case "desktop-fallback":
        return (
          <PtiloLibraryPage
            showStandaloneShell={true}
            isCompact={false}
            viewportWidth={1280}
            onNavigateTab={pushNav}
          />
        );
      case "mobile-fallback":
        return (
          <PtiloLibraryPage
            isCompact={true}
            viewportWidth={390}
            onNavigateTab={pushNav}
          />
        );
      case "desktop-inert":
        return (
          <PtiloLibraryPage
            showStandaloneShell={true}
            isCompact={false}
            viewportWidth={1280}
          />
        );
      case "mobile-inert":
        return <PtiloLibraryPage isCompact={true} viewportWidth={390} />;
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          columnGap: 4,
          rowGap: 4,
          padding: 4,
        }}
      >
        {HARNESS_MODES.map((m) => (
          <Button
            testID={`lib-btn-mode-${m}`}
            variant={mode() === m ? "filled" : "tonal"}
            size="extraSmall"
            label={m}
            onPress={() => resetAndSetMode(m)}
          />
        ))}
        <Text testID="lib-btn-log-nav">{navigated().join(",")}</Text>
        <Text testID="lib-btn-log-settings">{String(settingsOpened())}</Text>
        <Text testID="lib-btn-log-quick">{String(quickSettingsOpened())}</Text>
        <Text testID="lib-btn-log-sidebar">{String(sidebarToggled())}</Text>
        <Text testID="lib-btn-log-multiwindow">
          {String(multiWindowOpened())}
        </Text>
      </View>
      <View style={{ flex: 1 }}>{renderPage()}</View>
    </View>
  );
}

mount(PtiloLibraryButtonsHarness);
