import {cleanup, computed, effect, signal, untracked} from "nsh";
import type {PtiloArtworkDetailData} from "../../packages/venire-ui/src/components/detail/detail_tokens";
import type {DetailTranslation,TranslationDisplay} from "../../packages/venire-ui/src/components/detail/detail_translation";
import type {FreyaSharedStore} from "./freyaSharedStore";
import {dispatchRpc} from "./ptiloBackend";
import {panel} from "./detailPanel";

const preference = "ptiloExtensions.detailTranslation";
let nextSession = 0;
type Preferences = Record<string,unknown> & { automatic?:boolean; display?:TranslationDisplay; engine?:string };
function read(raw:string):Preferences {
  try { const data = JSON.parse(raw); if (data && typeof data === "object") return data; } catch {}
  return {};
}

export function createDetailTranslation(store:FreyaSharedStore, data:()=>PtiloArtworkDetailData|null,
    loading:()=>boolean, fail:()=>void):DetailTranslation {
  const key = "detail:" + ++nextSession;
  const encoded = computed(() => store.stringValue(preference,"{}"));
  const settings = computed(() => read(encoded()));
  const target = computed(() => store.stringValue("novelReader.translateTargetLang","zh-CN"));
  const mode = () => settings().display ?? "translatedOnly";
  const automatic = () => settings().automatic === true;
  const engine = () => settings().engine ?? "google";
  const busy = signal(false);
  const failed = signal(false);
  const visible = signal(false);
  const rendered = signal<readonly string[] | null>(null);
  const fields = computed(() => {
    const a = data();
    if (!a || a.breezePluginId || a.id.startsWith("novel:") || loading()) return "";
    return JSON.stringify([a.id,a.title,a.artistName,a.description,a.tags,a.comments]);
  });
  const displayed = computed(() => {
    const a = data(), values = rendered();
    if (!visible() || !values || !a) return undefined;
    const start = 3+a.tags.length;
    return {...a,title:values[0],artistName:values[1],description:values[2],
      tags:a.tags.map((tag,i)=>({...tag,translatedLabel:values[i+3]})),
      comments:a.comments?.map((c,i)=>({...c,author:values[start+2*i],text:values[start+2*i+1]}))};
  });
  let generation=0;
  function cancel() {
    generation++;
    panel({op:"cancel",key});
    busy.set(false);
  }
  async function run(auto:boolean) {
    const a = data();
    if (!a || a.breezePluginId || (auto && (!automatic() || mode()==="originalOnly"))) return;
    cancel();
    const session=generation;
    busy.set(true); failed.set(false);
    const prefs=settings(), lang=target();
    const fields = [
      {kind:"title",text:a.title},{kind:"author",text:a.artistName},{kind:"body",text:a.description??""},
      ...a.tags.map(tag=>({kind:"tag",text:tag.label,official:tag.translatedLabel})),
      ...(a.comments??[]).flatMap(c=>[{kind:"author",text:c.author},{kind:"body",text:c.text}]),
    ];
    try {
      const dict = a.tags.length ? await dispatchRpc<{items?:{tag:string;displayName?:string}[]}>("tags.translate_batch",{
        site:(a.sourceLabel||"pixiv").toLowerCase(),tags:a.tags.map(t=>t.label),locale:lang,
        allowOnlineLookup:false,allowLlmFallback:false,
      }).catch(()=>null) : null;
      if(session!==generation)return;
      const dictionary=Object.fromEntries((dict?.items??[]).map(i=>[i.tag,i.displayName]));
      const job=panel({op:"translate",key,settings:prefs,target:lang,fields,automatic:auto,dictionary});
      if(!job){failed.set(true);return}
      const replies=[];
      for(const plan of job.plans) {
        if(session!==generation)return;
        const result=plan ? await dispatchRpc<{texts:(string|null)[]}>("translation.translate",plan).catch(()=>null) : null;
        replies.push(result?.texts ?? []);
      }
      if(session!==generation)return;
      const result=panel({op:"translated",ticket:job.ticket,replies,display:mode()==="originalOnly"?"translatedOnly":mode()});
      if(!result)return;
      rendered.set(result.texts);
      visible.set(result.complete>0);
      failed.set(result.missing>0 || !result.complete);
    } catch {
      if(session===generation){cancel();failed.set(true)}
    } finally {if(session===generation)busy.set(false)}
  }
  effect(()=>{
    const source=fields();
    encoded();target();
    untracked(()=>{
      cancel();rendered.set(null);visible.set(false);failed.set(false);
      if(source)void run(true);
    });
  });
  cleanup(cancel);
  return {displayed,busy,failed,active:visible,mode,automatic,engine,
    retry:()=>void run(false),
    toggle:()=>{
      if(busy()){cancel();visible.set(false)}
      else if(visible())visible.set(false);
      else if(rendered() && !failed())visible.set(true);
      else void run(false);
    },
    update:patch=>{
      void store.setSettingValue(preference,{...settings(),...patch}).catch(fail);
      if(patch.display==="originalOnly"){cancel();visible.set(false)}
      else if(patch.display || patch.engine) void run(false);
    }};
}
