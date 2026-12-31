import { mount, signal, Text, View } from "nsh";
import { nativeWorkspaceViewStyle } from "./src/nativeWorkspaceView";
import { VenireWorkspaceSwitcherStage } from "../packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherStage";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";

function Harness() {
  const current = signal("one");
  const open = signal(false);
  const dismiss = () => open.set(false);
  const workspaces = ["one", "two", "three", "four", "five", "six", "seven"].map(id => ({
    id, name: id, iconText: id[0], subtitle: "", accentColor: "#669977",
  }));
  return <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
    <View class="flex-1">
      <View testID="workspace-underlay" style={nativeWorkspaceViewStyle(open())}>
        <View testID="workspace-reopen" role="button" onPress={() => open.set(true)}>
          <Text>{current()}</Text>
        </View>
      </View>
      <VenireWorkspaceSwitcherStage workspaces={workspaces} activeWorkspaceId={current}
        viewportWidth={() => 1200} viewportHeight={() => 800} open={open}
        mode={() => "fullscreen"} isDark={() => true} onDismiss={dismiss}
        onSelectWorkspace={id => {
          dismiss();
          current.set(id);
        }} />
    </View>
  </VenireExpressiveThemeProvider>;
}

mount(() => <Harness />);
