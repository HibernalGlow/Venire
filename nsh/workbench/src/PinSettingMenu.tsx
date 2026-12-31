import { Scroll, signal, Text, View, type JSX } from "nsh";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { Button, Chip, IconButton } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { DEFAULT_ME_WIDGET_PLACEMENTS } from "../../packages/venire-ui/src/components/widget_board";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { useWidgetBoard } from "./widgetBoardBridge";
import { WidgetPicker } from "./SettingWidgets";

function Destination(props: { id: string; only?: string }) {
  const theme = useVenireExpressiveTheme();
  const port = useWidgetBoard(props.id, props.id === "me" ? DEFAULT_ME_WIDGET_PLACEMENTS : []);
  return <View class="gap-[6px]">
    {port.error() ? <View class="flex-row items-center">
      <Text style={{ flex: 1, color: theme().colors.error }}>{port.error()}</Text>
      <Button size="small" label={tr("board.retry")} onPress={port.retry} />
    </View> : null}
    {port.view() ? <WidgetPicker port={port} inline only={props.only} /> : null}
  </View>;
}

export function PinSettingMenu(props: { only?: string; heading?: JSX.Element } = {}) {
  const theme = useVenireExpressiveTheme();
  const target = signal("me");
  const visible = signal(false);
  return <View style={{ rowGap: 6 }}>
    <View class="flex-row items-center gap-[6px]">
      {props.heading}
      <IconButton accessibilityLabel={tr("board.pin")} accessibilityState={{ expanded: visible() }}
        size="extraSmall" variant={visible() ? "tonal" : "text"}
        testID={props.only ? "settings-pin-" + props.only : "settings-pin-widget"} onPress={() => visible.update(v => !v)}>
        <VenireGlyph name="pin" size={16} color={() => visible() ? theme().colors.primary : theme().colors.onSurfaceVariant} />
      </IconButton>
    </View>
    {visible() ? <Scroll style={{ height: props.only ? 162 : 210 }}>
      <View class="gap-[6px]">
        <View class="flex-row flex-wrap gap-[6px]">
          {["me", "discover", "following", "library", "search"].map(page =>
            <Chip variant="filter" selected={target() === page} label={tr("board." + page)}
              testID={"pin-destination-" + page} onPress={() => target.set(page)} />)}
        </View>
        {(() => {
          const page = target();
          return <Destination only={props.only} id={page === "me" ? page : "pageTop." + page} />;
        })()}
      </View>
    </Scroll> : null}
  </View>;
}
