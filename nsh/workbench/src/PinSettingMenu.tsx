import { Scroll, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { DEFAULT_ME_WIDGET_PLACEMENTS } from "../../packages/venire-ui/src/components/widget_board";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { useWidgetBoard } from "./widgetBoardBridge";
import { WidgetPicker } from "./SettingWidgets";

function Destination(props: { id: string }) {
  const theme = useVenireExpressiveTheme();
  const port = useWidgetBoard(props.id, props.id === "me" ? DEFAULT_ME_WIDGET_PLACEMENTS : []);
  return <View class="gap-[6px]">
    {port.error() ? <View class="flex-row items-center">
      <Text style={{ flex: 1, color: theme().colors.error }}>{port.error()}</Text>
      <Button size="small" label={tr("board.retry")} onPress={port.retry} />
    </View> : null}
    {port.view() ? <WidgetPicker port={port} inline /> : null}
  </View>;
}

export function PinSettingMenu() {
  const target = signal("me");
  const visible = signal(false);
  return <View style={{ rowGap: 6 }}>
    <Button label={tr("board.pin")} size="extraSmall" variant={visible() ? "filled" : "tonal"}
      testID="settings-pin-widget" onPress={() => visible.update(v => !v)} />
    {visible() ? <Scroll style={{ maxHeight: 210 }}>
      <View class="gap-[6px]">
        <View class="flex-row flex-wrap gap-[6px]">
          {["me", "discover", "following", "library", "search"].map(page =>
            <Chip variant="filter" selected={target() === page} label={tr("board." + page)}
              testID={"pin-destination-" + page} onPress={() => target.set(page)} />)}
        </View>
        {(() => {
          const page = target();
          return <Destination id={page === "me" ? page : "pageTop." + page} />;
        })()}
      </View>
    </Scroll> : null}
  </View>;
}
