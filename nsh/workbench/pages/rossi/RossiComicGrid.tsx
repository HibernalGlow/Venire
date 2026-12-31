import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { cleanup, effect, Image, signal, Text, untracked, View } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { BreezeSchemeRenderer, type BreezeAction } from "../../../packages/venire-ui/src/components/rossi/BreezeSchemeRenderer";
import { fetchBreezeScene, resolveBreezeCover, resolveSchemeCover, type BreezeComicSummary } from "../../src/rossiBackend";

interface Comics {
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
}

function ComicCard(props: Comics & { comic: BreezeComicSummary }) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const cover = signal("");
  effect(() => {
    const url = props.comic.coverUrl;
    let active = true;
    cleanup(() => { active = false; });
    void resolveBreezeCover(url).then(src => { if (active) cover.set(src); });
  });
  return (
    <View role="button" testID={`rossi-comic-${props.comic.pluginId}-${props.comic.comicId}`}
      accessibilityLabel={props.comic.title} onPress={() => props.onOpenComic(props.comic)}
      class="flex-col" style={{ width: 136, rowGap: 5 }}>
      <View class="items-center justify-center overflow-hidden rounded-[14px]"
        style={{ width: 136, height: 188, backgroundColor: c().surfaceContainerHigh }}>
        {cover() ? <Image src={cover()} style={{width: 136, height: 188}} /> :
          <Text style={{fontSize: 28, color: c().onSurfaceVariant}}>{props.comic.title.slice(0, 1)}</Text>}
      </View>
      <Text style={{fontSize: 14, fontWeight: "700", numberOfLines: 2, color: c().onSurface}}>{props.comic.title}</Text>
      {props.comic.author ? <Text style={{fontSize: 12, numberOfLines: 1, color: c().onSurfaceVariant}}>{props.comic.author}</Text> : null}
    </View>
  );
}

export function RossiComicGrid(props: Comics & { items: readonly BreezeComicSummary[] }) {
  return <View class="flex-row flex-wrap" style={{columnGap: 14, rowGap: 18}}>
    {props.items.map(comic => <ComicCard comic={comic} onOpenComic={props.onOpenComic} />)}
  </View>;
}

export function RossiScene(props: Comics & {
  pluginId: string;
  scene: Readonly<Record<string, unknown>>;
  onAction: (action: BreezeAction) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const result = signal<Awaited<ReturnType<typeof fetchBreezeScene>> | null>(null);
  const pending = signal(false);
  const error = signal("");
  let page = 0;
  let generation = 0;
  const load = async (next: number) => {
    const ticket = ++generation;
    pending.set(true);
    error.set("");
    try {
      const res = await fetchBreezeScene(props.pluginId, props.scene, next);
      if (generation !== ticket) return;
      const previous = next === 1 ? [] : result()?.items ?? [];
      const seen = new Set(previous.map(c => c.comicId));
      const fresh = res.items.filter(item => !seen.has(item.comicId) && seen.add(item.comicId));
      page = next;
      result.set({...res, items: [...previous, ...fresh], more: res.more && fresh.length > 0});
    } catch (e) {
      if (generation === ticket) error.set(String(e));
    } finally {
      if (generation === ticket) pending.set(false);
    }
  };
  effect(() => {
    const source = props.pluginId;
    const scene = props.scene;
    cleanup(() => { generation++; });
    untracked(() => {
      page = 0;
      result.set(null);
      if (scene && source) void load(1);
    });
  });
  return (
    <View testID="rossi-scene" class="flex-col" style={{rowGap: 14}}>
      {result()?.isList ? <RossiComicGrid items={result()!.items} onOpenComic={props.onOpenComic} /> :
        result() ? <BreezeSchemeRenderer scheme={result()!.scheme} data={result()!.data} resolveCover={item => resolveSchemeCover(props.pluginId, item)} onAction={props.onAction} /> : null}
      {pending() ? <Text style={{color: theme().colors.onSurfaceVariant}}>{tr("rossi.loading")}</Text> :
        error() ? <View class="flex-col" style={{rowGap: 8}}>
          <Text style={{color: theme().colors.error}}>{error()}</Text>
          <Button label={tr("rossi.retry")} variant="tonal" onPress={() => void load(page + 1)} />
        </View> : result()?.more ?
          <Button testID="rossi-scene-next" label={tr("rossi.load_more")} variant="tonal" onPress={() => void load(page + 1)} /> :
          result()?.isList && !result()?.items.length ? <Text style={{color: theme().colors.onSurfaceVariant}}>此页暂无漫画</Text> : null}
    </View>
  );
}
