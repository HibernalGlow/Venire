// Flutter references: ptilo_detail_translation_action.dart, _settings.dart
// and ptilo_translation_route_editor.dart. The identity card owns the overlay.
import {DetailDictionaryManager} from "./DetailDictionaryManager";
import {cleanup, effect, signal, Text, View} from "nsh";
import {Button, Chip, Divider, Icon, IconButton, ListItem, Select, Switch, TextField} from "nsh-m3";
import {ARROW_BACK, ARROW_DOWNWARD, ARROW_UPWARD, CHECK, CHEVRON_RIGHT, CLOSE, SETTINGS} from "nsh-m3/icons/rounded";
import {tr} from "../../i18n/nsh_i18n";
import {useVenireExpressiveTheme} from "../expressive/expressive_theme";
import type {
  DetailTranslation, DetailTranslationPreferences, TranslationDisplay,
  TranslationCloudProvider, TranslationField, TranslationModel, TranslationSource,
} from "./detail_translation";

type Props = {translation: DetailTranslation; close: () => void};
const label = (key:string, params?:Record<string,unknown>) => tr("detail.translation."+key,params);
const models: readonly TranslationModel[] = ["Index-Translate-2B","Index-Translate-9B","Index-Translate-35B-A3B"];
const modes: readonly TranslationDisplay[] = ["translatedOnly","translatedAbove","translatedBelow","originalOnly"];
const engines = ["google","index_translate","baidu","microsoft","apple","local_model"];
const cloudEngines: readonly TranslationCloudProvider[] = ["baidu","microsoft"];
const isCloud = (id:string):id is TranslationCloudProvider => id==="baidu" || id==="microsoft";
const available = (t:DetailTranslation, id:string) => {
  const caps = t.capabilities?.();
  if (isCloud(id)) return caps?.cloud===true && (!!t.configure || caps[id]);
  if (id==="apple") return caps?.apple===true;
  return engines.includes(id);
};
const fields: readonly TranslationField[] = ["title","author","tag","body"];
const sources: readonly TranslationSource[] = ["dictionary","official","engine"];
const sourceLabel = (source:string) => label(source==="engine" ? "routeEngine" : source);
const engineLabel = (name:string) => engines.includes(name)
  ? label(name) : name;
const options = (t:DetailTranslation, current:string) => [...new Set([...engines,current])].map(value => ({
  value, label:engineLabel(value), disabled:!available(t,value),
}));

function Note(props:{text:string; heading?:boolean}) {
  const theme = useVenireExpressiveTheme();
  return <Text class={props.heading ? "text-[13px] leading-[18px] font-bold" : "text-[12px] leading-[16px]"}
    style={{color:props.heading ? theme().colors.primary : theme().colors.onSurfaceVariant}}>{props.text}</Text>;
}

function DisplaySelect(props:{mode:TranslationDisplay; change:(mode:TranslationDisplay)=>void}) {
  return <Select testID="ptilo_translation_display" label={label("displayMode")} value={props.mode}
    options={modes.map(value=>({value,label:label(value)}))}
    onChange={event=>props.change(event.value as TranslationDisplay)}/>;
}

export function DetailTranslationMenu(props:Props) {
  const t = props.translation;
  const editing = signal(false);
  const expandModels = signal(false);
  const credentials = signal<TranslationCloudProvider | null>(null);
  const prefs = () => t.preferences?.() ?? {};
  const selectedModel = () => t.choice?.()?.model ?? prefs().model ?? models[0];
  const choose = (engine:string, model?:TranslationModel) => {
    if (t.busy() || !available(t,engine)) return;
    if (t.mode()==="originalOnly" || (engine==="local_model" && (!prefs().localUrl || !prefs().localModel))) {
      editing.set(true);
      return;
    }
    if (isCloud(engine) && !t.capabilities?.()?.[engine]) {
      credentials.set(engine);
      return;
    }
    if (t.choose) t.choose({engine,model});
    else t.update({engine,...(model ? {model} : {})});
    props.close();
  };
  return <View class="p-[12px]" style={{width:"100%"}}>{credentials()
    ? <CloudCredentials translation={t} provider={credentials()!} activate
        cancel={()=>credentials.set(null)} saved={props.close}/>
    : editing()
    ? <TranslationEditor translation={t} close={props.close} back={()=>editing.set(false)}/>
    : <View testID="ptilo_translation_menu" class="flex-col gap-[4px]" style={{width:"100%"}}>
      <Switch label={label("automatic")} checked={t.automatic()}
        onChange={e=>t.update({automatic:e.checked})}/>
      <Note text={label("networkHint")}/>
      <ListItem headline={label("settings")} leading={<Icon source={SETTINGS} size={18}/>}
        trailing={<Icon source={CHEVRON_RIGHT} size={18}/>} onPress={()=>editing.set(true)}/>
      <DisplaySelect mode={t.mode()} change={display=>t.update({display,automatic:display!=="originalOnly"})}/>
      <Divider/>
      {engines.filter(engine=>engine!=="apple" || available(t,engine) || engine===t.engine()).map(engine=>
        <View>
          <ListItem testID={"ptilo_translation_engine_"+engine} headline={engineLabel(engine)}
            supportingText={!available(t,engine) ? label("unsupportedHost")
              : isCloud(engine) && !t.capabilities?.()?.[engine] ? label("setupRequired")
              : engine==="index_translate" && t.engine()===engine ? selectedModel() : undefined}
            selected={t.engine()===engine} disabled={t.busy() || !available(t,engine)}
            trailing={engine==="index_translate" ? <Icon source={CHEVRON_RIGHT} size={18}/>
              : t.engine()===engine ? <Icon source={CHECK} size={18}/> : undefined}
            onPress={()=>engine==="index_translate" ? expandModels.update(v=>!v) : choose(engine)}/>
          {engine==="index_translate" && expandModels() ? models.map(model=>
            <ListItem headline={model} selected={t.engine()===engine && model===selectedModel()}
              disabled={t.busy()} onPress={()=>choose(engine,model)}/>) : null}
        </View>)}
      {!engines.includes(t.engine()) ? <ListItem headline={engineLabel(t.engine())}
        supportingText={label("unsupportedHost")} disabled/> : null}
      {t.failed() ? <Button label={label("retry")} variant="tonal" disabled={t.busy()}
        onPress={()=>{ t.retry(); props.close(); }}/> : null}
      {t.active() ? <Button label={label("original")} variant="text"
        onPress={()=>{ if (t.original) t.original(); else t.toggle(); props.close(); }}/> : null}
    </View>}</View>;
}

// A temporary, unsaved form, discarded on Cancel. Only Rust schedules
// providers, selects the result source and decides whether to retranslate.
function TranslationEditor(props:Props & {back:()=>void}) {
  const t = props.translation;
  const initial = t.preferences?.() ?? {};
  const draft = signal<DetailTranslationPreferences>({...initial,display:t.mode(), automatic:t.automatic()});
  const edit = (patch:DetailTranslationPreferences) => draft.update(d=>({...d,...patch}));
  const engine = () => draft().engine ?? "google";
  const field = signal<TranslationField>("title");
  const preferred = () => draft().preferredEngines?.[field()] ?? "";
  const order = (): readonly TranslationSource[] => draft().routes?.[field()]
    ?? (field()==="tag" ? sources : ["engine","official"]);
  const route = (value:readonly TranslationSource[]) => edit({routes:{...draft().routes,[field()]:value}});
  const prefer = (value:string) => edit({preferredEngines:{...draft().preferredEngines,[field()]:value || undefined}});
  const fallbacks = () => (draft().fallbacks ?? []).filter(id=>id!==engine());
  const parallel = () => draft().parallel ?? [];
  const sharing = () => {
    const list = fallbacks();
    const stop = list.indexOf("apple");
    return engine()==="apple" ? [] : list.slice(0,stop<0 ? list.length : stop);
  };
  const credentials = signal<TranslationCloudProvider | null>(null);
  const local = signal(engine()==="local_model");
  const url = signal(initial.localUrl ?? "http://127.0.0.1:8080/v1");
  const model = signal(initial.localModel ?? models[0]);
  const invalid = signal(false);
  const save = () => {
    const useLocal = local() || engine()==="local_model" || fallbacks().includes("local_model")
      || Object.values(draft().preferredEngines ?? {}).includes("local_model");
    if (useLocal && (!/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?(?:\/[^?#\s]*)?$/i.test(url().trim())
      || !model().trim())) {
      invalid.set(true);
      local.set(true);
      return;
    }
    t.update({...draft(),fallbacks:fallbacks(),parallel:sharing().filter(id=>parallel().includes(id)),
      ...(useLocal ? {localUrl:url().trim(),localModel:model().trim()} : {})});
    props.close();
  };
  return <View testID="ptilo_translation_settings" class="flex-col gap-[10px]" style={{width:"100%"}}>
    <View class="flex-row items-center gap-[4px]">
      <IconButton size="small" variant="text" accessibilityLabel={label("back")} onPress={props.back}>
        <Icon source={ARROW_BACK} size={18}/>
      </IconButton>
      <Note text={label("settings")} heading/>
    </View>
    <Switch label={label("automatic")} checked={draft().automatic===true && draft().display!=="originalOnly"}
      onChange={e=>edit({automatic:e.checked,...(e.checked && draft().display==="originalOnly" ? {display:"translatedOnly"} : {})})}/>
    <Note text={label("automaticHint")}/>
    <DisplaySelect mode={draft().display ?? t.mode()} change={display=>edit({display,automatic:display!=="originalOnly"})}/>
    <Select testID="ptilo_translation_default_engine" label={label("defaultEngine")} value={engine()}
      options={options(t,engine())} onChange={e=>edit({engine:e.value})}/>
    <Note text={label("routeOrder")} heading/>
    <Note text={label("routeHint")}/>
    <View class="flex-row flex-wrap gap-[6px]">
      {fields.map((id,i)=><Chip variant="filter" testID={"ptilo_context_"+id}
        label={label(["routeTitle","routeAuthor","routeTag","routeBody"][i])}
        selected={field()===id} onPress={()=>field.set(id)}/>)}
    </View>
    <PriorityInput items={order()} name={sourceLabel} change={v=>route(v as TranslationSource[])}/>
    <View class="flex-row flex-wrap gap-[6px]">
      {sources.filter(id=>!order().includes(id)).map(id=>
        <Button label={"+ "+sourceLabel(id)} variant="tonal" size="extraSmall" onPress={()=>route([...order(),id])}/>)}
      <Button label={label("routeReset")} variant="text" size="extraSmall" onPress={()=>{
        edit({routes:{...draft().routes,[field()]:undefined}}); prefer("");
      }}/>
    </View>
    {order().includes("engine") ? <Select label={label("preferredEngine")} value={preferred() || "global"}
      options={[{value:"global",label:label("followGlobal")},...options(t,preferred() || "google")]}
      onChange={e=>prefer(e.value==="global" ? "" : e.value)}/> : null}
    <Note text={label("preferredEngineHint")}/>
    <Divider/>
    <DictionaryStatus translation={t}/>
    <Select label={label("indexModel")} value={draft().model ?? models[0]}
      options={models.map(value=>({value,label:value}))} onChange={e=>edit({model:e.value as TranslationModel})}/>
    <Switch testID="ptilo_translation_enable_thinking" label={label("enableThinking")}
      checked={draft().enableThinking === true}
      onChange={e=>edit({enableThinking:e.checked})}/>
    <Note text={label("enableThinkingHint")}/>
    {t.capabilities?.()?.cloud && t.configure ? <View class="flex-col gap-[4px]">
      {credentials() ? <CloudCredentials translation={t} provider={credentials()!} activate={false}
          cancel={()=>credentials.set(null)} saved={()=>credentials.set(null)}/>
        : cloudEngines.map(id=><ListItem headline={engineLabel(id)}
            supportingText={label(t.capabilities?.()?.[id] ? "configured" : "setupRequired")}
            trailing={<Icon source={CHEVRON_RIGHT} size={18}/>} onPress={()=>credentials.set(id)}/>)}
    </View> : null}
    <Button variant="text" label={label("localSetup")} onPress={()=>local.update(v=>!v)}/>
    {local() ? <View class="flex-col gap-[8px]">
      <TextField label={label("endpoint")} value={url()} onChange={e=>url.set(e.value)} keyboardType="url"/>
      <TextField label={label("model")} value={model()} onChange={e=>model.set(e.value)}
        errorText={invalid() ? label("invalidLocal") : null}/>
      <Note text={label("localHint")}/>
    </View> : null}
    <Note text={label("fallbackOrder")} heading/>
    <Note text={label("fallbackHint")}/>
    <PriorityInput items={fallbacks()} name={engineLabel} change={values=>edit({fallbacks:values})}/>
    <View class="flex-row flex-wrap gap-[6px]">
      {engines.filter(id=>available(t,id) && id!==engine() && !fallbacks().includes(id)).map(id=>
        <Button size="extraSmall" variant="tonal" label={"+ "+engineLabel(id)}
          onPress={()=>edit({fallbacks:[...fallbacks(),id]})}/>)}
    </View>
    <Select label={label("concurrency")} value={String(draft().concurrency ?? 3)}
      options={[1,2,3,4,6,8].map(n=>({value:String(n),label:n===1 ? label("serial") : String(n)}))}
      onChange={e=>edit({concurrency:Number(e.value)})}/>
    <Select label={label("segmentLength")} value={String(draft().segmentChars ?? 320)}
      options={[0,160,320,640,1200].map(n=>({value:String(n),label:n ? label("segmentChars",{count:n}) : label("wholeFields")}))}
      onChange={e=>edit({segmentChars:Number(e.value)})}/>
    <Note text={label("parallelEngines")} heading/>
    <Note text={label("parallelHint")}/>
    {sharing().map(id=><Switch label={engineLabel(id)} checked={parallel().includes(id)}
      disabled={!available(t,id)}
      onChange={e=>edit({parallel:e.checked ? [...parallel(),id] : parallel().filter(v=>v!==id)})}/>)}
    <View class="flex-row justify-end gap-[8px]">
      <Button size="small" variant="text" label={label("cancel")} onPress={props.back}/>
      <Button size="small" testID="ptilo_translation_save" label={label("save")} disabled={!!credentials()} onPress={save}/>
    </View>
  </View>;
}

function PriorityInput(props:{items:readonly string[];name:(id:string)=>string;change:(values:string[])=>void}) {
  function move(index:number, delta:number) {
    const next = [...props.items];
    const [item] = next.splice(index,1);
    if (delta) next.splice(index+delta,0,item);
    props.change(next);
  }
  return <View>
    {props.items.map((id,index)=><View class="flex-row items-center gap-[2px]">
      <View style={{flex:1}}><Note text={(index+1)+". "+props.name(id)}/></View>
      {([-1,1,0] as const).map((delta,i)=>
        <IconButton variant="text" size="extraSmall" onPress={()=>move(index,delta)}
          accessibilityLabel={label(["moveUp","moveDown","remove"][i])+" "+props.name(id)}
          disabled={index+delta < 0 || index+delta >= props.items.length}>
          <Icon source={[ARROW_UPWARD,ARROW_DOWNWARD,CLOSE][i]} size={16}/>
        </IconButton>)}
    </View>)}
  </View>;
}

function DictionaryStatus(props:{translation:DetailTranslation}) {
  const managing = signal(false);
  const summary = signal<{sites:number;rows:number}|null|undefined>(undefined);
  let disposed = false;
  cleanup(()=>{disposed=true;});
  effect(()=>{
    if (managing()) return;
    const request = props.translation.dictionaryStatus;
    if (!request) return;
    void request().then(report=>{
      if (!disposed) summary.set({sites:report.siteCount,rows:report.sites.reduce((n,site)=>n+site.rowCount,0)});
    }).catch(()=>{if (!disposed) summary.set(null);});
  });
  return <View class="flex-col gap-[4px]">
    {props.translation.dictionary && managing() ? <DetailDictionaryManager
      dispatch={props.translation.dictionary} close={()=>managing.set(false)}/> : null}
    <Note text={label("tagDictionaryTitle")} heading/>
    <Note text={label("tagDictionaryHint")}/>
    {summary()===undefined ? null : <Note text={summary()===null ? label("lookupFailed") :
      summary()?.sites ? label("tagDictionaryStatus",summary()!) : label("tagDictionaryEmpty")}/>}
    {props.translation.dictionary ? <Button testID="detail-dictionary-manage" variant="tonal" size="small"
      label={label("tagDictionaryManage")} onPress={()=>managing.set(true)}/> : null}
  </View>;
}

// Keys are transient masked input only. This component never reads an
// existing secret, and discards the input even if the host rejects the write.
function CloudCredentials(props:{
  translation:DetailTranslation; provider:TranslationCloudProvider; activate:boolean;
  cancel:()=>void; saved:()=>void;
}) {
  const account = signal(""), secret = signal("");
  const saving = signal(false), failed = signal(false);
  const baidu = props.provider==="baidu";
  const valid = () => !!secret().trim() && (!baidu || !!account().trim());
  let disposed = false;
  cleanup(()=>{disposed=true; secret.set(""); account.set("");});
  async function save() {
    const configure = props.translation.configure;
    if (!valid() || saving() || !configure) return;
    saving.set(true);
    failed.set(false);
    const pending = configure(props.provider,account(),secret(),props.activate);
    secret.set("");
    const ok = await pending.catch(()=>false);
    if (disposed) return;
    saving.set(false);
    if (ok) props.saved();
    else failed.set(true);
  }
  return <View testID={"ptilo_translation_credentials_"+props.provider} class="flex-col gap-[10px]">
    <Note heading text={label("cloudCredentials",{engine:engineLabel(props.provider)})}/>
    <Note text={label("cloudCredentialsHint")}/>
    <TextField label={label(baidu ? "baiduAppId" : "microsoftRegion")} value={account()}
      autoCorrect={false} autoCapitalize="none" disabled={saving()} onChange={e=>account.set(e.value)}/>
    <TextField masked label={label(baidu ? "baiduSecret" : "microsoftKey")} value={secret()}
      autoCorrect={false} autoCapitalize="none" disabled={saving()} onChange={e=>secret.set(e.value)}
      errorText={failed() ? label("credentialSaveFailed") : null}/>
    <View class="flex-row justify-end gap-[8px]">
      <Button size="small" variant="text" label={label("cancel")} disabled={saving()} onPress={props.cancel}/>
      <Button size="small" label={label("save")} disabled={!valid() || saving()} onPress={()=>void save()}/>
    </View>
  </View>;
}
