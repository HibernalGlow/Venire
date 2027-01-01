import {expect, test} from "bun:test";
import {detailTextInput, projectText, readCapabilities, saveTranslationCredential, sendDetailTranslation, translationPreferences, type TranslationInput} from "./detailTranslationTransport";
import type {RpcDispatcher} from "./ptiloBackendCodec";
import {DICT_DETAIL_TRANSLATION_EN, DICT_DETAIL_TRANSLATION_ZH_CN} from "../../packages/venire-ui/src/i18n/dict_detail_translation";

const work = {
  id:"illust:42", title:"Title", artistName:"Artist", artistInitial:"A",
  resolution:"", publishDate:"", pageCount:1, bookmarks:0, views:0,
  sourceId:"pixiv", translatedTitle:"Official", translatedArtistName:"Artist name",
  description:"Body", tags:[{label:"猫",translatedLabel:"Cat"}],
  comments:[{id:"c",author:"One",text:"Hi",timestamp:"1",
    replies:[{id:"r",author:"Two",text:"Hello",timestamp:"2"}]}],
};
const request:TranslationInput = {
  key:"detail:1",settings:{engine:"google",automatic:true},source:detailTextInput(work),
  target:"zh-CN",bilingual:false,previous:undefined,intent:"sync",
};

test("projection preserves original interaction keys, tag labels, author and reply IDs",()=>{
  expect(request.source.fields.map(f=>f.kind)).toEqual(["title","author","body","tag","author","body","author","body"]);
  expect(request.source.fields.map(f=>f.official)).toEqual(["Official","Artist name",undefined,"Cat",undefined,undefined,undefined,undefined]);
  const translated = projectText(work,{complete:8,active:true,failed:false,session:null,
    texts:["标题","作者","正文","猫 / Cat","甲","你好","乙","您好"],
    origins:[null,null,null,{source:"official"}]});
  expect(translated?.comments?.[0].replies?.[0]).toMatchObject({id:"r",author:"乙",text:"您好",timestamp:"2"});
  expect(translated?.tags[0]).toEqual({label:"猫",translatedLabel:"猫 / Cat"});
  expect(work.tags[0].translatedLabel).toBe("Cat");
  expect(work.comments[0].author).toBe("One");
  expect(translated?.id).toBe("illust:42");
});

test("offline RPC projects only dictionary metadata and preserves nullable provider results",async()=>{
  const calls:string[]=[];
  const rpc:RpcDispatcher = async <T>(method:string,params?:Record<string,unknown>)=>{
    calls.push(method);
    if (method==="tags.translate_batch") {
      expect(params).toEqual({site:"pixiv",tags:["猫"]});
      return {items:[{tag:"猫",displayName:"Cat",card:{preferredDisplay:{source:"user_manual"},other:"large"}}]} as T;
    }
    expect(params).toEqual({texts:["A","B"]});
    return {texts:["甲",null],providers:[1,null]} as T;
  };
  const reply = await sendDetailTranslation(request,event=>{
    if (event.op==="translated") {
      expect(event.ticket).toBe(2);
      expect(event.replies).toEqual([{texts:["甲",null],providers:[1,null]}]);
      return {complete:1};
    }
    if (!event.dictionary) return {ticket:1,plans:[{dictionary:{site:"pixiv",tags:["猫"]}}]};
    expect(event.dictionary).toEqual([{tag:"猫",displayName:"Cat",source:"user_manual"}]);
    return {ticket:2,plans:[{texts:["A","B"]}]};
  },rpc,()=>true);
  expect(calls).toEqual(["tags.translate_batch","translation.translate"]);
  expect(reply?.complete).toBe(1);
});

test("a stale dictionary or engine completion cannot dispatch the next step",async()=>{
  for (const plan of [{dictionary:{tags:["term"]}},{texts:["term"]}]) {
    let current = true, dispatched = 0;
    const reply=await sendDetailTranslation(request,()=>{
      dispatched++;
      return {ticket:1,plans:[plan,{texts:["other"]}]};
    },async <T>()=>{current=false;return {} as T;},()=>current);
    expect(reply).toBeNull();
    expect(dispatched).toBe(1);
  }
});

test("offline errors allow configured engine fallback, unavailable plans keep their slots",async()=>{
  const methods:string[]=[];
  const result=await sendDetailTranslation(request,event=>{
    if (event.op==="translated") {
      expect(event.replies).toEqual([null,null]);
      return {failed:true};
    }
    if (!event.dictionary) return {ticket:1,plans:[{dictionary:{}}]};
    expect(event.dictionary).toEqual([]);
    return {ticket:2,plans:[null,{texts:["Title"]}]};
  },async method=>{methods.push(method);throw Error("offline");},()=>true);
  expect(methods).toEqual(["tags.translate_batch","translation.translate"]);
  expect(result?.failed).toBe(true);
});

test("menu dictionaries contain matching labels and interpolation tokens",()=>{
  expect(Object.keys(DICT_DETAIL_TRANSLATION_EN)).toEqual(Object.keys(DICT_DETAIL_TRANSLATION_ZH_CN));
  for(const [key,text] of Object.entries(DICT_DETAIL_TRANSLATION_EN)) {
    const tokens = (s:string) => (s.match(/%\{\w+\}/g) ?? []).sort();
    expect(tokens(text)).toEqual(tokens(DICT_DETAIL_TRANSLATION_ZH_CN[key]));
  }
});

test("missing native support and malformed capability replies fail closed",async()=>{
  const absent={apple:false,cloud:false,baidu:false,microsoft:false};
  expect(await readCapabilities(async()=>{throw Error("unknown method");})).toEqual(absent);
  expect(await readCapabilities(async<T>()=>({apple:"true",cloud:1,baidu:true,microsoft:true} as T))).toEqual(absent);
  const rpc:RpcDispatcher = async ()=>{throw Error("must not call credentials.set");};
  expect(await saveTranslationCredential(rpc,absent,"baidu","id","secret")).toBeNull();
  expect(await saveTranslationCredential(rpc,{...absent,cloud:true},"baidu"," ","secret")).toBeNull();
  expect(await saveTranslationCredential(rpc,{...absent,cloud:true},"microsoft",""," ")).toBeNull();
});

test("only the credential setter receives the masked input and a fresh capability check confirms changes",async()=>{
  const calls:unknown[]=[];
  const rpc:RpcDispatcher = async<T>(method:string,params?:Record<string,unknown>)=>{
    calls.push({method,params});
    if(method==="translation.credentials.set") return {configured:true} as T;
    return {apple:true,cloud:true,microsoft:true,baidu:true,ignored:"fixture-secret"} as T;
  };
  const caps={apple:true,cloud:true,microsoft:false,baidu:true};
  const next=await saveTranslationCredential(rpc,caps,"microsoft"," ", " fixture-secret ");
  expect(next).toEqual({...caps,microsoft:true});
  expect(calls).toEqual([
    {method:"translation.credentials.set",params:{provider:"microsoft",account:"",key:"fixture-secret"}},
    {method:"translation.capabilities",params:{}},
  ]);
  expect(await saveTranslationCredential(async()=>{throw Error("unavailable");},caps,"baidu","id","key")).toBeNull();
  expect(await saveTranslationCredential(async<T>()=>({configured:false} as T),caps,"baidu","id","key")).toBeNull();
  expect(await saveTranslationCredential(async<T>()=>({ok:false} as T),caps,"baidu","id","key")).toBeNull();
});

test("only Rust continuations can authorize Apple and subsequent fallback calls",async()=>{
  const capabilities={apple:true,cloud:true,baidu:true,microsoft:false};
  const calls:unknown[]=[];
  const rpc:RpcDispatcher=async<T>(method:string,params?:Record<string,unknown>)=>{
    calls.push([method,params]);
    if(method==="translation.apple") throw Error("pack missing");
    if(method==="tags.translate_batch") return {items:[]} as T;
    return {texts:calls.length===2 ? ["甲",null] : ["乙"]} as T;
  };
  const first={texts:["A","B"],providers:[{provider:"baidu",useStoredCredentials:true}]};
  const apple={source:"ja",target:"zh-CN",texts:["B"]};
  const last={texts:["B"],providers:[{provider:"google"}]};
  const result=await sendDetailTranslation({...request,capabilities},event=>{
    if(event.op==="translate") {
      const {detailSession} = event.settings as {detailSession:{capabilities:unknown;phase?:{index:number}}};
      expect(detailSession.capabilities).toEqual(capabilities);
      if(!event.dictionary) return {ticket:1,plans:[{dictionary:{tags:["A"]}}]};
      expect(event.dictionary).toEqual([]);
      if(!detailSession.phase) return {ticket:2,plans:[first]};
      if(detailSession.phase.index===1) return {ticket:3,plans:[{apple}]};
      expect(detailSession.phase.index).toBe(2);
      return {ticket:4,plans:[last]};
    }
    if(event.ticket===2) {
      expect(event.replies).toEqual([{texts:["甲",null]}]);
      return {next:{index:1}};
    }
    if(event.ticket===3) {
      expect(event.replies).toEqual([null]);
      return {next:{index:2}};
    }
    expect(event.ticket).toBe(4);
    expect(event.replies).toEqual([{texts:["乙"]}]);
    return {complete:2};
  },rpc,()=>true);
  expect(result?.complete).toEqual(2);
  expect(calls).toEqual([["tags.translate_batch",{tags:["A"]}],["translation.translate",first],
    ["translation.apple",apple],["translation.translate",last]]);
});

test("a stale Apple response cannot start another phase",async()=>{
  let current=true, dispatched=0;
  const result=await sendDetailTranslation({...request,capabilities:{apple:true,cloud:false,baidu:false,microsoft:false}},
    ()=>{dispatched++;return {ticket:1,plans:[{apple:{source:"ja",target:"zh-CN",texts:["A"]}}]};},
    async<T>()=>{current=false;return {texts:["甲"]} as T;},()=>current);
  expect(dispatched).toBe(1);
  expect(result).toBeNull();
});

test("persistent settings and Crux input exclude credentials and transient host state",async()=>{
  const prefs={engine:"microsoft",automatic:true,localModel:"m",concurrency:6,segmentChars:640,
    parallel:["google"],fallbacks:["google"],display:"translatedAbove" as const,enableThinking:true,
    routes:{tag:["official" as const]},preferredEngines:{title:"apple"}};
  const old={...prefs,key:"fixture",account:"fixture",credentials:{microsoft:"fixture"},
    capabilities:{cloud:true},detailSession:{work:"fixture"},preferredEngines:{title:"apple",key:"fixture"}};
  expect(translationPreferences(old)).toEqual(prefs);
  expect(translationPreferences(null)).toEqual({});
  await sendDetailTranslation({...request,settings:old},event=>{
    expect(JSON.stringify(event)).not.toContain("fixture");
    return event.op==="translate" ? {ticket:1,plans:[]} : {complete:0};
  },async()=>{throw Error("no requests expected");},()=>true);
});

import {buildBaseDetailData,decodeReply,mapIllustSummary,mapArtworkDetail} from "./ptiloBackendCodec";

test("official translations and the provider id survive feed and detail decoding",()=>{
  const art=mapIllustSummary({id:42,title:"Original",authorName:"Artist",translatedArtistName:"作者",
    translatedTitle:"标题",tagDetails:[{name:"猫",translatedName:"Cat"}]},"");
  const base=buildBaseDetailData(art);
  expect(base.sourceId).toBe("pixiv");
  expect(detailTextInput(base).fields.map(f=>f.official)).toEqual(["标题","作者",undefined,"Cat"]);
  const {data}=mapArtworkDetail(art,{summary:{id:42,translatedTitle:"更新标题",sourceId:"pixiv:illust"}});
  expect(data.sourceId).toBe("pixiv:illust");
  expect(data.translatedTitle).toBe("更新标题");
  expect(data.translatedArtistName).toBe("作者");
  expect(data.title).toBe("Original");
});

test("translation failures retain typed codes and never echo malformed native data",()=>{
  let error:unknown;
  try { decodeReply("translation.apple",JSON.stringify({ok:false,error:{code:"NOT_INSTALLED",message:"Unavailable"}})); }
  catch(e){ error=e; }
  expect(error).toMatchObject({code:"NOT_INSTALLED",message:"Unavailable"});
  try { decodeReply("translation.credentials.set","secret"); }
  catch(e){ error=e; }
  expect(error).toMatchObject({message:"Invalid translation response"});
});

test("multiple offline dictionaries are relayed in plan order, engine fields stay under Rust control",async()=>{
  const queries:string[]=[];
  const result=await sendDetailTranslation(request,event=>{
    if(event.op==="translated") return {complete:2};
    if(!event.dictionary)return {ticket:1,plans:["a","b"].map(tag=>({dictionary:{tag}}))};
    expect((event.dictionary as {tag:string}[]).map(i=>i.tag)).toEqual(["a","b"]);
    return {ticket:2,plans:[]};
  },(async (_method:string,query:{tag:string})=>{queries.push(query.tag);return {items:[query]};}) as RpcDispatcher,()=>true);
  expect(queries).toEqual(["a","b"]);
  expect(result?.complete).toBe(2);
});
