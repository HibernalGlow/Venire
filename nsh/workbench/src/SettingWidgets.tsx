import { SpotlightControls, ReactionControls } from "./WidgetMediaControls";
import { WidgetTagControl } from "./WidgetTagControl";
import { CardFieldControls, hasCardFields } from "./CardFieldControls";
import { cleanup, context, effect, Scroll, signal, Text, View } from "nsh";
import { Button, Switch } from "nsh-m3";
import { StateFacade } from "venire-state-nshm";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { createWidgetPlacement, type BoardPort } from "../../packages/venire-ui/src/components/widget_board";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { dispatchRpc } from "./ptiloBackend";
import type { FreyaSharedStore } from "./freyaSharedStore";

export const BoardSettings = context<FreyaSharedStore | null>(null);
interface SettingEntry {
  id: string;
  keys: string[];
  key: string;
  fallback?: boolean;
  choices?: string[];
  range?: [number, number, number, number];
}
function catalog(): SettingEntry[] {
  const result = JSON.parse(StateFacade.widgetBoard(JSON.stringify({ op: "settings_catalog" })));
  if (!Array.isArray(result)) throw new Error(result.error ?? "Invalid setting catalog");
  return result;
}
const title = (id: string) => tr("board." + id);

export function WidgetPicker(props: { port: BoardPort; inline?: boolean; only?: string }) {
  const expanded = signal(false);
  const pinned = (id: string) => props.port.view()?.items.some(item => item.id === id) ?? false;
  const choices = props.only ? ["setting:" + props.only] : ["settings:frequent", "settings:recent", ...catalog().map(e => "setting:" + e.id)];
  return <View class="flex-row flex-wrap gap-[6px]">
    {!props.inline ? <Button testID="pin-picker" label={tr("board.pin")} variant={expanded() ? "filled" : "tonal"}
      size="small" onPress={() => expanded.update(v => !v)} /> : null}
    {props.inline || expanded() ? choices.map(id => <Button testID={"pin-" + id}
      label={pinned(id) ? "✓ " + title(id) : title(id)} size="extraSmall" variant={pinned(id) ? "tonal" : "outlined"}
      accessibilityState={{ selected: pinned(id) }} disabled={pinned(id)}
      onPress={() => props.port.dispatch({ op: "add", item: createWidgetPlacement({
        id, span: { cols: 2, rows: id.startsWith("settings:") ? 2 : 1 }, chromeMode: "ambient",
      }) })} />) : null}
  </View>;
}

function SettingControl(props: { store: FreyaSharedStore; entry: SettingEntry }) {
  const { store, entry } = props;
  const { key, range, choices } = entry;
  const label = title("setting:" + entry.id);
  const error = signal("");
  const theme = useVenireExpressiveTheme();
  const value = () => store.numberValue(key, range?.[3] ?? 0);
  const write = (v: unknown) => {
    error.set("");
    void store.setSettingValue(key, v).catch(e => error.set(String(e)));
  };
  return <View style={{ rowGap: 4 }}>
    {choices || range ? <Text style={{ color: theme().colors.onSurface, fontSize: 13 }}>{label}</Text> : null}
    {entry.id === "cards.spotlight" ? <SpotlightControls store={store} onError={e => error.set(e)} /> :
      entry.id === "cards.reactions" ? <ReactionControls store={store} onError={e => error.set(e)} /> :
      entry.id === "cards.tags" ? <WidgetTagControl store={store} onError={message => error.set(message)} /> : choices ? <View class="flex-row flex-wrap gap-[4px]">
      {choices.map(v => <Button label={title(v)} size="extraSmall"
        variant={store.stringValue(key, choices[0]) === v ? "filled" : "tonal"} onPress={() => write(v)} />)}
    </View> : range ? <View class="flex-row items-center gap-[6px]">
      <Button label="−" size="extraSmall" disabled={value() <= range[0]} onPress={() => write(Math.max(range[0], value() - range[2]))} />
      <Text style={{ color: theme().colors.onSurface }}>{value()}</Text>
      <Button label="+" size="extraSmall" disabled={value() >= range[1]} onPress={() => write(Math.min(range[1], value() + range[2]))} />
    </View> : <Switch testID={"setting-switch-" + entry.id} label={label} checked={store.boolValue(key, entry.fallback ?? true)}
      onChange={e => write(e.checked)} />}
    {error() ? <Text style={{ color: theme().colors.error }}>{error()}</Text> : null}
  </View>;
}

export function SettingWidget(props: { id: string; store: FreyaSharedStore; native?: boolean; hasHeader?: boolean }) {
  const theme = useVenireExpressiveTheme();
  const entries = catalog();
  const mode = props.id.startsWith("settings:") ? props.id.slice(9) : "";
  const rows = signal<string[]>(mode ? [] : [props.id.slice(8)]);
  const message = signal("");
  if (mode) {
    let generation = 0;
    cleanup(() => { ++generation; });
    effect(() => {
      props.store.snapshot();
      const current = ++generation;
      void dispatchRpc<{ items: {id: string}[] }>("settings.activity.top", { mode, limit: 5, entries })
        .then(result => {
          if (generation !== current) return;
          rows.set(result.items.map(item => item.id));
          message.set(result.items.length ? "" : tr("board.none"));
        }).catch(err => { if (generation === current) message.set(String(err)); });
    });
  }
  if (props.native && !mode) {
    const entry = entries.find(item => item.id === props.id.slice(8));
    if (entry && hasCardFields(entry.id)) return <Scroll class="flex-1">
      <View style={{ padding: 6, rowGap: 4 }}>
        <CardFieldControls group={entry.id} store={props.store} onError={e => message.set(e ?? "")} />
        {message() ? <Text style={{ color: theme().colors.error }}>{message()}</Text> : null}
      </View>
    </Scroll>;
    if (entry) return <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 6 }}>
      <SettingControl entry={entry} store={props.store} />
    </View>;
  }
  return <Scroll class="flex-1">
    <View style={{ padding: props.hasHeader ? 0 : 12, rowGap: 8 }}>
      {mode && !props.hasHeader ? <Text style={{ color: theme().colors.primary, fontWeight: "700" }}>{title(props.id)}</Text> : null}
      {rows().map(id => {
        const entry = entries.find(item => item.id === id);
        return entry ? <SettingControl entry={entry} store={props.store} /> :
          <Text style={{ color: theme().colors.onSurfaceVariant }}>{tr("board.unavailable")} · {id}</Text>;
      })}
      {message() ? <Text style={{ color: theme().colors.onSurfaceVariant }}>{message()}</Text> : null}
    </View>
  </Scroll>;
}
