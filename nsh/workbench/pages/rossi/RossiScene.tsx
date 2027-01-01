import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { computed, Text, View } from "nsh";
import type { createSceneViewport } from "./discoverViewport";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { BreezeSchemeRenderer, type BreezeAction } from "../../../packages/venire-ui/src/components/rossi/BreezeSchemeRenderer";
import { createRecommendLayout } from "../PtiloRecommendPage";
import { BoardSettings } from "../../src/SettingWidgets";
import { normalizeComicSummary, resolveSchemeCover } from "../../src/rossiBackend";

import { RossiFeed, type Comics } from "./RossiFeed";

export function RossiScheme(props: Comics & {
  pluginId: string;
  scheme: Readonly<Record<string, unknown>>;
  data: Readonly<Record<string, unknown>>;
  layout?: ReturnType<typeof createRecommendLayout>;
  showFeedHeader?: boolean;
  onAction: (action: BreezeAction) => void;
}) {
  const layout = props.layout ?? createRecommendLayout(BoardSettings() ?? undefined);
  return <BreezeSchemeRenderer scheme={props.scheme} data={props.data} onAction={props.onAction}
    resolveCover={item => resolveSchemeCover(props.pluginId, item)}
    renderComics={(rows, first) => <RossiFeed layout={layout} showHeader={props.showFeedHeader === false ? false : first}
      items={rows.map(row => normalizeComicSummary(props.pluginId, row)).filter(item => item.comicId)}
      onCover={props.onCover} onOpenComic={props.onOpenComic} onOpenReader={props.onOpenReader} onSearch={props.onSearch} />} />;
}

export function RossiScene(props: Comics & {
  pluginId: string;
  viewport: ReturnType<typeof createSceneViewport>;
  layout?: ReturnType<typeof createRecommendLayout>;
  showFeedHeader?: boolean;
  onAction: (action: BreezeAction) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const layout = props.layout ?? createRecommendLayout(BoardSettings() ?? undefined);
  const {result, pending, error, load, retry} = props.viewport;
  const isList = computed(() => result()?.isList === true);
  return (
    <View testID="rossi-scene" class="flex-col" style={{rowGap: 14}}>
      {isList() ? <RossiFeed anchorTracker={props.anchorTracker} layout={layout} showHeader={props.showFeedHeader} items={result()!.items} onSearch={props.onSearch} onCover={props.onCover} onOpenComic={props.onOpenComic} onOpenReader={props.onOpenReader} /> :
        result() ? <RossiScheme pluginId={props.pluginId} scheme={result()!.scheme} data={result()!.data}
          layout={layout} showFeedHeader={props.showFeedHeader}
          onAction={props.onAction} onCover={props.onCover} onOpenComic={props.onOpenComic} onOpenReader={props.onOpenReader} onSearch={props.onSearch} /> : null}
      {pending() && !result() ? <Text style={{color: theme().colors.onSurfaceVariant}}>{tr("rossi.loading")}</Text> :
        error() ? <View class="flex-col" style={{rowGap: 8}}>
          <Text style={{color: theme().colors.error}}>{error()}</Text>
          <Button label={tr("rossi.retry")} variant="tonal" onPress={() => void retry()} />
        </View> : result()?.more ?
          <Button testID="rossi-scene-next" label={tr(pending() ? "rossi.loading" : "rossi.load_more")}
            disabled={pending()} variant="tonal" onPress={() => void load()} /> :
          result()?.isList && !result()?.items.length ? <Text style={{color: theme().colors.onSurfaceVariant}}>{tr("rossi.empty")}</Text> : null}
    </View>
  );
}
