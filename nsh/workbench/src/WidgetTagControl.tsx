import { StateFacade } from "venire-state-nshm";
import { signal, Text, View } from "nsh";
import { Badge, Slider } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { FreyaSharedStore } from "./freyaSharedStore";

function tagControl(store: FreyaSharedStore): {mode: string; next: string; enabled: boolean} {
  return JSON.parse(StateFacade.widgetBoard(JSON.stringify({
    op: "tag_control", mode: store.stringValue("cards.cardTagDisplayMode", ""),
    legacy: store.cardShowTags(),
  })));
}
export function cardTagMode(store: FreyaSharedStore) {
  return tagControl(store).mode;
}

export function WidgetTagControl(props: { store: FreyaSharedStore; onError: (message: string) => void }) {
  const theme = useVenireExpressiveTheme();
  const details = signal(false);
  const mode = () => cardTagMode(props.store);
  const limit = () => props.store.numberValue("cards.cardMaxVisibleTags", 3);
  const cycle = async () => {
    const { next, enabled } = tagControl(props.store);
    try {
      await Promise.all([props.store.setCardTagDisplayMode(next), props.store.setSettingValue("cards.cardShowTags", enabled)]);
    } catch (err) { props.onError(String(err)); }
  };
  return <View class="gap-[4px]">
    <View testID="widget-tag-mode" role="button" accessibilityLabel={tr("board.tags")}
      accessibilityHint={tr("board.tagHint")} accessibilityState={{ expanded: details() }}
      class="flex-row items-center gap-[8px]" style={{ minHeight: 36 }}
      onPress={() => void cycle()} onLongPress={() => details.update(v => !v)}
      onContextMenu={() => details.update(v => !v)}>
      <Text style={{ color: theme().colors.onSurface }}>{tr("board.tags")}</Text>
      <Badge inline label={tr("board." + mode())} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
    </View>
    {details() ? <View class="gap-[4px]">
      <Text style={{ color: theme().colors.onSurfaceVariant }}>{tr("board.maxTags")} · {limit()}</Text>
      <Slider testID="widget-tag-limit" min={1} max={8} step={1} value={limit()} size="extraSmall"
        accessibilityLabel={tr("board.maxTags")} onChange={e => {
          const v = Array.isArray(e.value) ? e.value[0] : e.value;
          void props.store.setSettingValue("cards.cardMaxVisibleTags", Number(v)).catch(err => props.onError(String(err)));
        }} />
    </View> : null}
  </View>;
}
