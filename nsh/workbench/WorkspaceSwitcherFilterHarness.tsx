import { mount, signal, View } from "nsh";
import { VenireWorkspaceSwitcherStage } from "../packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherStage";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";

function Harness() {
  const current = signal("one");
  const workspaces = ["one", "two", "three", "four", "five", "six", "seven"].map(id => ({
    id, name: id, iconText: id[0], subtitle: "", accentColor: "#669977",
  }));
  return <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
    <View class="flex-1">
      <VenireWorkspaceSwitcherStage workspaces={workspaces} activeWorkspaceId={current}
        viewportWidth={() => 1200} viewportHeight={() => 800} open={() => true}
        mode={() => "fullscreen"} isDark={() => true} onDismiss={() => {}}
        onSelectWorkspace={id => current.set(id)} />
    </View>
  </VenireExpressiveThemeProvider>;
}

mount(() => <Harness />);
