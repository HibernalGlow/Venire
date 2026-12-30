import { mount, signal, View, Text } from "nsh";
import { Button } from "nsh-m3";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { SettingsDynamicStageFrame, stageNodes, stagePin } from "../packages/venire-ui/src/components/settings/SettingsLiveScene";
import { DEFAULT_DISCOVER_WIDGET_PLACEMENTS } from "../packages/venire-ui/src/components/widget_board";
import { FreyaWidgetBoard } from "./src/FreyaWidgetBoard";

function Harness() {
  const mode = signal<"canvas" | "list" | "callout">("callout");
  const pin = stagePin();
  const show = signal(false);
  const writes = signal(0);
  let broken = false;
  let doc: unknown = { widgetBoards: { me: { items: [{ id: "keep" }] } } };
  return <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
    <View style={{ flex: 1, padding: 12, gap: 8 }}>
      <View class="flex-row flex-wrap">
        {(["callout", "list", "canvas"] as const).map(m => <Button label={m} testID={m} onPress={() => mode.set(m)} />)}
        <Button label="board" testID="board" onPress={() => show.update(v => !v)} />
        <Button testID="fail" label="fail" onPress={() => { broken = true; }} />
        <Text style={{color:"#eeeeee"}} testID="writes">{writes()}</Text>
      </View>
      {show() ? <FreyaWidgetBoard boardKey="discover" defaults={DEFAULT_DISCOVER_WIDGET_PLACEMENTS}
        transport={{
          read: async () => { if (broken) { broken = false; return { widgetBoards: [] }; } return doc; },
          write: async next => { doc = next; writes.update(v => v + 1); },
        }}
        render={scope => <Text>{scope.id}</Text>} /> :
        <SettingsDynamicStageFrame mode={mode} compact={false} variant="cards"
          left={<View style={{ height: 200, padding: 10 }}>
            <View ref={pin.ref} onLayout={pin.measure} style={{ height: 64 }}><Text style={{color:"#eeeeee"}}>Preview</Text></View>
          </View>}
          right={stageNodes({ id: "title", target: "stage", pin, content: <View style={{ height: 84 }}><Text style={{color:"#eeeeee"}}>Title</Text></View> })} />}
    </View>
  </VenireExpressiveThemeProvider>;
}
mount(() => <Harness />);
