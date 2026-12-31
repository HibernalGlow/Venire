import { Image, resource, Scroll, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { PtiloShaftRankChannelId } from "../pages/ptilo_discover_page_shared";
import type { LivePtiloArtwork } from "./ptiloBackend";
import { discoverWidgetSources } from "./discoverWidgetSources";
import { isWorkChannel } from "./shaftRankSources";

export function ShaftRankContent(props: {
  channel: PtiloShaftRankChannelId;
  account?: () => number | null;
  onOpenArtist?: (id: string, name: string) => void;
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const api = discoverWidgetSources();
  const chosen = signal<{id: number; channel: string; value: string} | null>(null);
  const account = () => props.account?.() ?? null;
  const indexed = () => props.channel === "era" || props.channel === "tag";
  const facets = resource(() => {
    const channel = props.channel, id = account();
    return id && (channel === "era" || channel === "tag") ? {channel, id} : null;
  }, async ({channel, id}) => ({channel, id, items: await api.facets(channel)}));
  const options = () => {
    const data = facets();
    return data && data.channel === props.channel && data.id === account() ? data.items : [];
  };
  const choice = () => {
    const value = chosen();
    return value?.channel === props.channel && value.id === account() ? value.value : options()[0]?.value;
  };
  const results = resource(() => {
    const channel = props.channel, id = account(), facet = indexed() ? choice() : undefined;
    if (!id || (indexed() && !facet) || (channel !== "series" && !isWorkChannel(channel))) return null;
    return { channel, id, facet };
  }, async key => ({ ...key, items: key.channel === "series" ? await api.series() : await api.works(key.channel, key.facet) }));
  const items = () => {
    const data = results();
    return data && data.id === account() && data.channel === props.channel &&
      data.facet === (indexed() ? choice() : undefined) ? data.items : [];
  };
  const failed = () => (indexed() && facets.error()) || results.error();
  const busy = () => (indexed() && facets.loading()) || results.loading();
  const c = () => theme().colors;
  return <View style={{paddingHorizontal: 16, paddingBottom: 24, rowGap: 10}}>
    {indexed() ? <Scroll horizontal><View class="flex-row gap-[6px]">
      {options().map(o => <Chip variant="filter" label={o.label} selected={choice() === o.value}
        onPress={() => chosen.set({ channel: props.channel, id: account()!, value: o.value })} />)}
    </View></Scroll> : null}
    {failed() ? <View class="gap-[8px]">
      <Text style={{color: c().error}}>{String(failed())}</Text>
      <Button label={tr("board.retry")} onPress={() => { if (indexed() && facets.error()) facets.refetch(); else results.refetch(); }} />
    </View> : busy() || !items().length ? <Text style={{color: c().onSurfaceVariant}}>
      {tr(busy() ? "board.loading" : "board.noRankings")}
    </Text> : items().map((item, i) => {
      const series = "coverUrl" in item;
      const src = series ? item.coverUrl : item.cover;
      return <View role="button" accessibilityLabel={item.title}
        onPress={() => series ? props.onOpenArtist?.(String(item.userId), item.userName) : (props.onOpenDetail ?? props.onOpenReader)?.(item)}
        onLongPress={() => { if (!series && props.onOpenDetail && props.onOpenReader) props.onOpenReader(item); }}
        class="flex-row gap-[12px] items-center rounded-[16px] p-[10px]" style={{backgroundColor: c().surfaceContainer}}>
        <Text style={{color: c().primary, fontWeight: "800"}}>{"#" + (series ? item.rank : i + 1)}</Text>
        {src ? <Image src={src} style={{width: 78, height: 84, objectFit: "cover", borderRadius: 10}} /> : null}
        <View class="flex-1 gap-[6px]">
          <Text style={{color: c().onSurface, fontWeight: "700"}}>{item.title}</Text>
          <Text style={{color: c().onSurfaceVariant}}>{series ? item.userName : item.artistName}</Text>
          <Text style={{color: c().primary}}>{"♥ " + (series ? item.totalBookmarks : item.bookmarkCount)}</Text>
        </View>
      </View>;
    })}
  </View>;
}
