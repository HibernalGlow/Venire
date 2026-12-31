import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { cleanup, effect, signal, Text, untracked, View } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { BreezeSchemeRenderer, type BreezeAction } from "../../../packages/venire-ui/src/components/rossi/BreezeSchemeRenderer";
import { createRecommendLayout } from "../PtiloRecommendPage";
import { BoardSettings } from "../../src/SettingWidgets";
import { fetchBreezeScene, normalizeComicSummary, resolveSchemeCover } from "../../src/rossiBackend";

import { RossiFeed, type Comics } from "./RossiFeed";

export function RossiScheme(props: Comics & {
  pluginId: string;
  scheme: Readonly<Record<string, unknown>>;
  data: Readonly<Record<string, unknown>>;
  onAction: (action: BreezeAction) => void;
}) {
  const layout = createRecommendLayout(BoardSettings() ?? undefined);
  return <BreezeSchemeRenderer scheme={props.scheme} data={props.data} onAction={props.onAction}
    resolveCover={item => resolveSchemeCover(props.pluginId, item)}
    renderComics={(rows, first) => <RossiFeed layout={layout} showHeader={first}
      items={rows.map(row => normalizeComicSummary(props.pluginId, row)).filter(item => item.comicId)}
      onOpenComic={props.onOpenComic} onSearch={props.onSearch} />} />;
}

export function RossiScene(props: Comics & {
  pluginId: string;
  scene: Readonly<Record<string, unknown>>;
  onAction: (action: BreezeAction) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const layout = createRecommendLayout(BoardSettings() ?? undefined);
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
      {result()?.isList ? <RossiFeed layout={layout} items={result()!.items} onSearch={props.onSearch} onOpenComic={props.onOpenComic} /> :
        result() ? <RossiScheme pluginId={props.pluginId} scheme={result()!.scheme} data={result()!.data}
          onAction={props.onAction} onOpenComic={props.onOpenComic} onSearch={props.onSearch} /> : null}
      {pending() ? <Text style={{color: theme().colors.onSurfaceVariant}}>{tr("rossi.loading")}</Text> :
        error() ? <View class="flex-col" style={{rowGap: 8}}>
          <Text style={{color: theme().colors.error}}>{error()}</Text>
          <Button label={tr("rossi.retry")} variant="tonal" onPress={() => void load(page + 1)} />
        </View> : result()?.more ?
          <Button testID="rossi-scene-next" label={tr("rossi.load_more")} variant="tonal" onPress={() => void load(page + 1)} /> :
          result()?.isList && !result()?.items.length ? <Text style={{color: theme().colors.onSurfaceVariant}}>{tr("rossi.empty")}</Text> : null}
    </View>
  );
}
