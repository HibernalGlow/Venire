import {cleanup,computed,effect,signal} from "nsh";
import {dictionaryRevision} from "./dictionaryRevision";
import {StateFacade} from "venire-state-nshm";
import {tr} from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type {DetailTagProjection} from "../../packages/venire-ui/src/components/detail/PtiloDetailTagGroups";
import {dispatchRpc} from "./ptiloBackend";
import type {PtiloDetailViewHostProps} from "./detailViewHostProps";

export const planTagLayout: import("../../packages/venire-ui/src/components/detail/ptilo_detail_tag_auto_pack").PlanTagLayout =
  (width,selectable,items) => JSON.parse(StateFacade.detailPanel(JSON.stringify({
    op:"tag_layout",input:{width,selectable,items},
  }))).output?.bands;

type Card = {categories?:string[]; description?:string; preferredDisplay?:{displayName?:string}; canonicalTag?:string};
type Lookup = {tag:string;card?:Card};
export function detailTagActions(props:PtiloDetailViewHostProps) {
  const tagMeaningBanner = signal<string | null>(null);
  const effectiveFavoriteTags = () => props.favoriteTags?.() ?? [];
  const effectiveMutedTags = () => props.mutedTags?.() ?? [];
  const identity = computed(() => props.artwork()?.id);
  const site = computed(() => props.detailData()?.sourceId || props.artwork()?.sourceId ||
    (identity()?.startsWith("booru:") ? identity()!.split(":")[1] : (props.artwork()?.sourceLabel || "pixiv").toLowerCase()));
  const locale = () => (props.detailStore?.stringValue("novelReader.translateTargetLang","zh-CN") || "zh-CN").replaceAll("-","_");
  const plugin = computed(() => props.detailData()?.breezePluginId);
  const names = computed(() => JSON.stringify(props.detailData()?.tags.map(t=>t.label) ?? []));
  const cards = signal<Lookup[]>([]);
  let generation = 0, notice = 0;
  cleanup(() => {generation++; notice++;});
  effect(() => {
    dictionaryRevision();
    const token = ++generation;
    notice++;
    tagMeaningBanner.set(null);
    cards.set([]);
    const tags = JSON.parse(names()) as string[];
    if (!identity() || !tags.length || props.backendReady?.() === false || plugin()) return;
    void dispatchRpc<{items?:Lookup[]}>("tags.translate_batch", {
      site:site(),tags,locale:locale(),allowOnlineLookup:false,allowLlmFallback:false,
    }).then(reply => {
      if (generation === token && Array.isArray(reply?.items)) cards.set(reply.items);
    }).catch(() => { /* dictionary is optional, original labels stay available */ });
  });
  const tagProjection = computed(():DetailTagProjection|undefined => {
    if (plugin()) return;
    const input = {names:JSON.parse(names()),favorites:effectiveFavoriteTags(),muted:effectiveMutedTags(),
      cards:cards().map(({tag,card})=>({tag,categories:card?.categories ?? []}))};
    return JSON.parse(StateFacade.detailPanel(JSON.stringify({op:"tags",input}))).output ?? undefined;
  });
  const handleInspectTag = (tag:string) => {
    if (props.onInspectTagMeaning) return props.onInspectTagMeaning(tag);
    const seq = ++notice;
    void dispatchRpc<Lookup>("tags.lookup",{site:site(),tag,locale:locale()}).then(({card}) => {
      if (seq !== notice) return;
      const value = card?.description?.trim() || card?.preferredDisplay?.displayName || card?.canonicalTag;
      tagMeaningBanner.set(tag + " · " + (value || tr("detail.no_tag_meaning")));
    }).catch(() => {if (seq === notice) tagMeaningBanner.set(tr("detail.tag_lookup_failed"));});
  };
  return {effectiveFavoriteTags,effectiveMutedTags,tagMeaningBanner,tagProjection,handleInspectTag,
    handleFavoriteTag:props.onToggleFavoriteTag,handleMuteTag:props.onToggleMuteTag,
    handleBatchFavorite:props.onBatchFavoriteTags,handleBatchMute:props.onBatchMuteTags};
}
