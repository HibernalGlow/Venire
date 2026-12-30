import { mount, View } from "nsh";
import { VenireSidebar } from "../packages/venire-ui/src/components/sidebar/VenireSidebar";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { AppShellChromeScope, createAppNotificationCenter } from "./src/appShellChromeHost";

function Harness() {
  const center = createAppNotificationCenter();
  return <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
    <AppShellChromeScope isCompact={false} notificationCenter={center}>
      <View class="flex-1 flex-row">
        <VenireSidebar destinations={[]} selectedId={() => ""} onSelect={() => {}}
          workspaces={[{id: "art", name: "Art", iconText: "A", subtitle: "", accentColor: "#569977"}]}
          activeWorkspaceId={() => "art"} onSelectWorkspace={() => {}}
          expanded={() => true} onToggleExpand={() => {}} isDark={() => true} />
      </View>
    </AppShellChromeScope>
  </VenireExpressiveThemeProvider>;
}

mount(() => <Harness />);
