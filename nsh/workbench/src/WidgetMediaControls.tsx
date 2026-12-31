import { View } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { Chip, Switch } from "nsh-m3";
import { VenireReactionSettingsPanel } from "../../packages/venire-ui/src/components/reactions";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { registerReactionsStateFacade, sharedReactionsBridge } from "./reactionsCruxBridge";

registerReactionsStateFacade(StateFacade as unknown as { reactions(requestJson: string): string });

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

export function ReactionControls(props: MediaProps) {
  sharedReactionsBridge.bindFreyaStore(props.store, props.onError);
  return (
    <VenireReactionSettingsPanel
      controller={sharedReactionsBridge}
      errorText={() => sharedReactionsBridge.lastError() ?? ""}
    />
  );
}
