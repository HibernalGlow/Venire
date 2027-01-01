import {cleanup, List, Overlay, Scroll, signal, Text, View, windowSize} from "nsh";
import {Button, Divider, Select, TextField} from "nsh-m3";
import {tr} from "../../i18n/nsh_i18n";
import {useVenireExpressiveTheme} from "../expressive/expressive_theme";
import type {DictionaryDispatch,DictionaryEntry,DictionaryInput,DictionaryPreset,DictionarySite} from "./detail_dictionary";

const label=(key:string,params?:Record<string,unknown>)=>tr("detail.translation."+key,params);
const formats=["ffdkj_pixiv_sqlite","ffdkj_danbooru_sqlite","deepghs_site_tags_sqlite","jsonl_patch",
  "po_patch","cross_links_jsonl","tag_metadata_jsonl","danbooru_wiki_pages_csv","danbooru_tag_aliases_csv"];

// The parent settings draft stays mounted while this independent dialog is open.
export function DetailDictionaryManager(props:{dispatch:DictionaryDispatch; close:()=>void}) {
  const theme=useVenireExpressiveTheme();
  const busy=signal(false), message=signal(""), progress=signal<number|null>(null);
  const sites=signal<readonly DictionarySite[]>([]), presets=signal<readonly DictionaryPreset[]>([]);
  const editable=signal(false);
  const entries=signal<readonly DictionaryEntry[]>([]);
  const site=signal("pixiv"), service=signal(""), tag=signal(""), value=signal("");
  const path=signal(""), format=signal(formats[0]);
  const confirmation=signal<DictionaryInput|null>(null);
  const changes=signal<readonly {presetId:string;status:string}[]>([]);
  const width=()=>Math.min(720,windowSize().width-24);
  const height=()=>Math.floor(windowSize().height*0.68);
  let disposed=false;
  let timer:ReturnType<typeof setTimeout>|undefined;
  let generation=0;
  cleanup(()=>{disposed=true;generation++;clearTimeout(timer);});
  async function refresh(){
    const report=await props.dispatch({kind:"status"});
    if(!disposed) sites.set(report.sites);
  }
  async function execute(task:()=>Promise<void>){
    if(busy() || disposed)return;
    busy.set(true); message.set(""); confirmation.set(null);
    try{await task();}
    catch{if(!disposed)message.set(label("dictFailed"));}
    finally{if(!disposed)busy.set(false);}
  }
  function poll(preset:string,token:number){
    timer=setTimeout(async()=>{
      if(disposed || generation!==token)return;
      const result=await props.dispatch({kind:"progress",preset}).catch(()=>null);
      if(disposed || generation!==token)return;
      progress.set(result?.items[0]?.progress??null);
      poll(preset,token);
    },800);
  }
  async function mutate(input:DictionaryInput){
    const preset=input.kind==="sync" ? input.preset : undefined;
    if(preset)poll(preset,++generation);
    try {await props.dispatch(input);}
    finally {generation++;clearTimeout(timer);if(!disposed)progress.set(null);}
    if(disposed)return;
    entries.set([]); changes.set([]);
    message.set(label("dictSaved"));
    await refresh();
  }
  const scope=()=>({site:site().trim(),service:service().trim()});
  function query(kind:"lookup"|"aliases"|"overrides"|"observed"){
    void execute(async()=>{
      entries.set([]);
      const reply=await props.dispatch({kind,...scope(),tag:tag()});
      if(disposed)return;
      editable.set(kind==="aliases" || kind==="overrides");
      entries.set(reply.items);
      if(!reply.items.length)message.set(label("dictEmpty"));
    });
  }
  const button=(key:string,press:()=>void,disabled=false)=><Button size="small" variant="tonal"
    testID={"dictionary-"+key} label={label(key)} disabled={disabled||busy()||(!site().trim() && ["dictLookup","dictOverrides","dictAliases","dictObserved","dict_override","dict_alias","dict_link","dict_import"].includes(key))} onPress={press}/>;
  const field=(key:string,read:typeof site)=><TextField label={label(key)} value={read()}
    disabled={busy()} autoCorrect={false} autoCapitalize="none" onChange={e=>{
      read.set(e.value);confirmation.set(null);entries.set([]);
    }}/>;
  const edit=(kind:DictionaryInput["kind"])=>confirmation.set({kind,...scope(),tag:tag(),value:value()});
  const text=(content:string)=><Text style={{color:theme().colors.onSurface,fontSize:13}}>{content}</Text>;
  const reload=()=>void execute(async()=>{
    await refresh();
    if(disposed)return;
    const result=await props.dispatch({kind:"presets"});
    if(!disposed)presets.set(result.items);
  });
  reload();
  return <Overlay testID="detail-dictionary-manager" onCancel={props.close} onPressOutside={props.close}
    style={{width:width(),height:height(),left:(windowSize().width-width())/2,top:(windowSize().height-height())/2,
      backgroundColor:theme().colors.surfaceContainerHigh,borderRadius:24}}>
    <View class="flex-col p-[16px] gap-[10px]" style={{height:"100%"}}>
      <View class="flex-row items-center justify-between">
        {text(label("tagDictionaryManage"))}
        <Button size="small" variant="text" label={label("back")} onPress={props.close}/>
      </View>
      {busy()?text(progress()===null?label("dictBusy"):Math.round(100*progress()!)+"%"):null}
      {message()?text(message()):null}
      {confirmation()?<View class="flex-row flex-wrap items-center gap-[6px]">
        {text(label("dictConfirm",{action:label("dict_"+confirmation()!.kind),item:confirmation()!.revision
          || confirmation()!.preset || confirmation()!.path || confirmation()!.tag || confirmation()!.value || site()}))}
        {button("cancel",()=>confirmation.set(null))}
        {button("save",()=>{const input=confirmation()!;void execute(()=>mutate(input));})}
      </View>:null}
      <Scroll style={{flex:1,minHeight:0}}>
        <View class="flex-col gap-[10px]">
          <View class="flex-row flex-wrap gap-[6px]">
            {button("dictRefresh",reload)}
            {button("dictCheck",()=>void execute(async()=>{
              const result=await props.dispatch({kind:"check"});
              if(disposed)return;
              changes.set(result.items);
              message.set(label("dictUpdates",{updates:result.updatesAvailable,failed:result.failedCount}));
            }))}
          </View>
          {presets().map(p=><View class="flex-row flex-wrap items-center gap-[6px]">
            {text(p.title+" · "+p.approxSizeMb+" MB")}
            {button(changes().some(c=>c.presetId===p.id && c.status==="update_available")?"dictUpdate":"dict_sync",
              ()=>confirmation.set({kind:"sync",preset:p.id}))}
          </View>)}
          {sites().map(s=><View class="flex-col gap-[6px]">
            {text(s.siteNamespace+" · "+s.rowCount+" · "+s.activeRev)}
            {s.versions?.map(v=>v.revision===s.activeRev?null:<Button size="extraSmall" variant="outlined"
              label={label("dict_rollback")+" · "+v.revision} disabled={busy()}
              onPress={()=>confirmation.set({kind:"rollback",site:s.siteNamespace,revision:v.revision})}/>)}
          </View>)}
          <Divider/>
          {field("dictSite",site)}{field("dictService",service)}{field("dictTag",tag)}{field("dictValue",value)}
          <View class="flex-row flex-wrap gap-[6px]">
            {button("dictLookup",()=>query("lookup"),!tag().trim())}
            {button("dictOverrides",()=>query("overrides"))}
            {button("dictAliases",()=>query("aliases"))}
            {button("dictObserved",()=>query("observed"),!service().trim())}
            {button("dict_override",()=>edit("override"),!tag().trim()||!value().trim())}
            {button("dict_alias",()=>edit("alias"),!tag().trim()||!value().trim())}
            {button("dict_link",()=>edit("link"),!value().trim())}
          </View>
          {entries().length ? <List<DictionaryEntry> testID="detail-dictionary-entries"
            each={entries()} estimatedItemSize={44} style={{height:Math.min(264,entries().length*48)}}>
            {row=><View class="flex-row flex-wrap items-center gap-[6px]" style={{minHeight:44}}>
              {text([row().subScope??row().service, row().rawTag??row().alias??row().tag,
                row().displayName??row().targetCanonical??row().postCount??"—"].filter(v=>v!=null && v!=="").join(" · "))}
              {editable() && (row().alias || row().rawTag) ? button("remove",()=>confirmation.set({
                kind:row().alias?"removeAlias":"removeOverride",...scope(),site:row().siteNamespace??site().trim(),
                service:row().subScope??row().service??service().trim(),
                tag:row().alias??row().rawTag})) : null}
            </View>}
          </List> : null}
          <Divider/>
          {field("dictPath",path)}
          <Select label={label("dictFormat")} value={format()} options={formats.map(value=>({value,label:value}))}
            onChange={e=>{format.set(e.value);confirmation.set(null);}}/>
          {button("dict_import",()=>confirmation.set({kind:"import",...scope(),format:format(),path:path()}),!path().trim())}
        </View>
      </Scroll>
    </View>
  </Overlay>;
}
