import { computed, Text, View } from "nsh";
import { Chip, Switch } from "nsh-m3";
import { StateFacade } from "venire-state-nshm";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { FreyaSharedStore } from "./freyaSharedStore";

interface MediaProps { store: FreyaSharedStore; onError: (message: string) => void }
function writer(props: MediaProps) {
  return (key: string, value: unknown) => {
    props.onError("");
    void props.store.setSettingValue(key, value).catch(e => props.onError(String(e)));
  };
}

export function SpotlightControls(props: MediaProps) {
  const store = props.store;
  const write = writer(props);
  const dock = "cards.detailMediaSpotlightToolbarDock";
  const enabled = "cards.detailMediaSpotlightDefault";
  const overflow = "cards.detailMediaSpotlightOverflowSidebar";
  return <View class="gap-[6px]">
    <Switch testID="spotlight-default" label={tr("board.setting:cards.spotlight")}
      checked={store.boolValue(enabled, false)} onChange={e => write(enabled, e.checked)} />
    <View class="flex-row flex-wrap gap-[4px]">
      {(["ABOVE_RESTORE", "LEFT", "RIGHT"] as const).map(pos =>
        <Chip testID={"spotlight-" + pos} variant="filter"
          label={tr("board." + (pos === "ABOVE_RESTORE" ? "bottom" : pos.toLowerCase()))}
          selected={store.stringValue(dock, "ABOVE_RESTORE") === pos}
          onPress={() => write(dock, pos)} />)}
      <Chip testID="spotlight-overflow" variant="filter" label={tr("board.overflow")}
        selected={store.boolValue(overflow, false)} onPress={() => write(overflow, !store.boolValue(overflow, false))} />
    </View>
  </View>;
}

type WheelOption = "secondRingEnabled" | "useTwitterEmojiFont" | "showSlotLabels";
type Wheel = Record<WheelOption, boolean> & { slots: number; encoded: string; error?: string };

export function ReactionControls(props: MediaProps) {
  const store = props.store;
  const theme = useVenireExpressiveTheme();
  const write = writer(props);
  const key = "reactions.wheelConfig";
  const bookmark = "reactions.autoBookmarkOnReact";
  const project = (option?: WheelOption, enabled?: boolean): Wheel =>
    JSON.parse(StateFacade.widgetBoard(JSON.stringify({ op: "wheel", raw: store.stringValue(key, ""), option, enabled })));
  const view = computed(() => project());
  const toggle = (option: WheelOption) => {
    const next = project(option, !view()[option]);
    if (next.error) return props.onError(next.error);
    write(key, next.encoded);
  };
  return <View class="gap-[6px]">
    <Switch testID="reaction-bookmark" label={tr("board.autoBookmark")}
      checked={store.boolValue(bookmark, false)} onChange={e => write(bookmark, e.checked)} />
    {view().error ? <Text style={{color: theme().colors.error}}>{view().error}</Text> :
      <View class="flex-row flex-wrap items-center gap-[4px]">
        {(["useTwitterEmojiFont", "showSlotLabels", "secondRingEnabled"] as const).map(option =>
          <Chip testID={"wheel-" + option} variant="filter" selected={view()[option]}
            label={tr("board." + option)} onPress={() => toggle(option)} />)}
        <Text testID="wheel-count" style={{color: theme().colors.onSurfaceVariant}}>{tr("board.slots")} · {view().slots}</Text>
      </View>}
  </View>;
}
