import { mount, nativeComponent, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";

export const SkwirNativeView = nativeComponent<
  { path?: string; theme?: string },
  { event: { type: string; reason?: string; native?: string } }
>("dev.venire/skwir", {
  props: ["path", "theme"],
  events: ["event"],
});

function App() {
  const status = signal("waiting");
  return (
    <View style={{ flex: 1, backgroundColor: "#161618" }}>
      <View style={{ height: 32, flexDirection: "row", alignItems: "center", paddingHorizontal: 12 }}>
        <Text class="text-foreground" style={{ fontSize: 13 }}>
          {`SKWIR_NATIVE_STATUS=${status()}`}
        </Text>
      </View>
      <SkwirNativeView
        path="/Users/glow/Base/Code/Freya/Venire/tools/skwir"
        onEvent={(e) => {
          if (e.type === "ready" || e.type === "failed") {
            status.set(`${e.type}:${e.reason ?? e.native ?? ""}`.slice(0, 160));
          }
        }}
        style={{ flex: 1, width: "100%" }}
      />
    </View>
  );
}

mount(() => <Window id="main">{App}</Window>);
