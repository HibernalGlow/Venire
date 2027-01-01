// Run with bun test scripts/detailReactions.test.mjs. No NSH host or database.
import {mock, expect, test} from "bun:test";
const observers=[];
mock.module("../src/freyaSharedStoreHelpers.ts",()=>({
  readNested:(snapshot,key)=>snapshot[key],
  writeNested:(snapshot,key,value)=>({...snapshot,[key]:value}),
}));
mock.module("nsh", () => ({
  computed:fn=>fn, batch:fn=>fn(), effect(fn){observers.push(fn);fn();},
  signal(value) { return Object.assign(() => value,{set(next){value=next;},update(fn){value=fn(value);}}); },
  untracked(fn) {return fn();},
}));
const {createReactionsCruxBridge} = await import("../src/reactionsCruxBridge.ts");

function harness(backend) {
  let undo, revision = 0;
  const effects = [], reads = [], keep = [], bookmarks = [], calls = [];
  const facade = {
    reactions(raw) {
      const {event} = JSON.parse(raw);
      const pending = [];
      if (event) {
        revision++;
        if (event.type === "hydrate_subject_state") reads.push(event.state);
        if (event.type === "toggle_reaction" || event.type === "set_rating") {
          undo = {subject:event.subject,subjectKey:event.subject_key,token:"pending:"+revision};
          pending.push(event.type === "toggle_reaction"
            ? {op:"persist_reaction_toggle",...event,auto_bookmark:true}
            : {op:"persist_reaction_rating",...event,rating_tenths:event.rating === null ? null : event.rating * 10});
        }
        if (event.type === "acknowledge_mutation" && event.local_token === undo?.token)
          undo = event.failed ? undefined : {...undo,token:event.undo_token};
        if (event.type === "undo_last") {
          pending.push({op:"undo_reaction",token:undo.token});
          undo = undefined;
        }
        if (event.type === "reset_subjects") undo = undefined;
        effects.push(event);
      }
      return JSON.stringify({ok:true,revision,view:{lastUndo:undo},effects:pending});
    }
  };
  const bridge = createReactionsCruxBridge({facade,rpcDispatcher:async(method,params) => {
    calls.push([method,params]);
    return backend(method,params);
  }});
  bridge.bindAccount(9,(...args) => keep.push(args),key => bookmarks.push(key));
  return {bridge,reads,calls,keep,bookmarks,effects};
}
const delay = () => new Promise(resolve => setTimeout(resolve,0));
const state = {subjectKey:"pixiv:42",emojiIds:["heart"],rating:7.5,isKept:true,explicitKeep:false};

test("real RPC field names, server undo token and Keep/auto-bookmark callbacks", async () => {
  const {bridge,calls,keep,bookmarks} = harness(method => {
    if (method === "reactions.undo") return {restored:true};
    return {...state,active:true,undoToken:"undo:150_1"};
  });
  bridge.toggleReaction("artwork","pixiv:42","heart");
  await delay();
  expect(calls[0]).toEqual(["reactions.toggle",{subjectType:"artwork",subjectKey:"pixiv:42",accountId:9,emojiId:"heart"}]);
  expect(keep).toEqual([["pixiv:42",true]]);
  expect(bookmarks).toEqual(["pixiv:42"]);
  bridge.undoLast();
  await delay();
  expect(calls[2]).toEqual(["reactions.undo",{undoToken:"undo:150_1"}]);
  expect(calls[3][0]).toBe("reactions.get");
});

test("slow hydration cannot supersede later clicks, writes serialize and clear is null", async () => {
  let resume;
  const {bridge,reads,calls} = harness((method,p) => {
    if (method === "reactions.get" && !resume) return new Promise(resolve => {resume=resolve;});
    return {...state,rating:null,undoToken:"undo:250_2"};
  });
  const opening = bridge.hydrateSubjectFromBackend("artwork","pixiv:42");
  await delay();
  bridge.setRating("artwork","pixiv:42",7.5);
  bridge.setRating("artwork","pixiv:42",null);
  resume(state);
  await opening;
  await delay();
  expect(calls.filter(([m]) => m === "reactions.rating.set").map(([,p]) => p.rating)).toEqual([7.5,null]);
  expect(reads.length).toBe(1);
  expect(reads[0].rating).toBeNull();
});

test("account change discards old reads, queued writes and callbacks", async () => {
  let resume;
  const {bridge,reads,calls,keep} = harness(() => new Promise(resolve => {resume=resolve;}));
  const opening = bridge.hydrateSubjectFromBackend("artwork","pixiv:42");
  await delay();
  bridge.setRating("artwork","pixiv:42",3.4);
  bridge.bindAccount(10);
  resume(state);
  await opening;
  await delay();
  expect(calls.length).toBe(1);
  expect(reads).toEqual([]);
  expect(keep).toEqual([]);
});

test("write error rejects optimistic undo, rehydrates and exposes failure", async () => {
  const {bridge,effects,reads} = harness(method => {
    if (method === "reactions.rating.set") throw Error("test offline");
    return state;
  });
  bridge.setRating("artwork","pixiv:42",8);
  await delay();
  expect(effects.some(e => e.type === "acknowledge_mutation" && e.failed)).toBe(true);
  expect(reads.at(-1).rating).toBe(7.5);
  expect(bridge.lastError()).toContain("test offline");
});

test("confirmed Keep remains visible when readback fails and the error stays on the original work", async () => {
  const {bridge,keep} = harness(method => {
    if (method === "reactions.get") throw Error("could not reread");
    return {...state,active:true};
  });
  bridge.toggleReaction("artwork","pixiv:42","heart");
  await delay();
  expect(keep).toEqual([["pixiv:42",true]]);
  expect(bridge.subjectError("artwork","pixiv:42")).toContain("could not reread");
  expect(bridge.subjectError("artwork","pixiv:43")).toBeNull();
  bridge.bindAccount(17);
  expect(bridge.subjectError("artwork","pixiv:42")).toBeNull();
});

test("artist and artwork with matching numeric IDs have separate queues, Keep and bookmark effects", async () => {
  const {bridge,calls,keep,bookmarks,reads}=harness((_method,params)=>({
    ...state,subjectKey:params.subjectType==="artist" ? "identity:pixiv:42" : "pixiv:42",
    isKept:params.subjectType==="artwork",active:true,undoToken:"undo:42"
  }));
  bridge.toggleReaction("artist","pixiv:42","heart");
  bridge.toggleReaction("artwork","pixiv:42","heart");
  await delay();
  expect(calls.filter(([m])=>m==="reactions.toggle").map(([,p])=>p.subjectType)).toEqual(["artist","artwork"]);
  expect(reads.map(r=>[r.subject,r.subjectKey])).toEqual([["artist","pixiv:42"],["artwork","pixiv:42"]]);
  expect(keep).toEqual([["pixiv:42",true]]);
  expect(bookmarks).toEqual(["pixiv:42"]);
});

test("a sidebar mounted before Freya hydration adopts restored settings and later imports",()=>{
  const {bridge,effects}=harness(()=>{throw Error("unexpected RPC");});
  let loaded=false;
  bridge.bindFreyaStore({stringValue:()=>loaded ? '{"secondRingEnabled":true}' : "",boolValue:()=>loaded});
  loaded=true;
  observers.pop()();
  expect(effects.at(-1)).toEqual({type:"hydrate_config",raw_wheel_json:'{"secondRingEnabled":true}',auto_bookmark_on_react:true});
});

test("a failed wheel write restores both Freya mirrors to the most recent successful edit",async()=>{
  const {reactionPreferenceWriter,wheelKey,autoBookmarkKey}=await import("../src/reactionPreferences.ts");
  const {signal}=await import("nsh");
  const snapshot=signal({[wheelKey]:"A"}), kvCache=signal({[wheelKey]:"encoded A"});
  const pending=[],errors=[];
  const save=reactionPreferenceWriter({snapshot,kvCache,setSettingValue(key,value){
    snapshot.update(s=>({...s,[key]:value}));
    kvCache.update(s=>({...s,[key]:"encoded "+value}));
    return new Promise((ok,fail)=>pending.push({ok,fail}));
  }},e=>errors.push(e));
  const first=save(wheelKey,"B"), second=save(wheelKey,"C"),third=save(wheelKey,"C");
  pending[0].ok(); await first;
  pending[1].fail("old"); await second;
  expect(snapshot()[wheelKey]).toBe("C");
  pending[2].fail("latest"); await third;
  expect(snapshot()[wheelKey]).toBe("B");
  expect(kvCache()[wheelKey]).toBe("encoded B");
  const fourth=save(autoBookmarkKey,true);
  pending[3].fail("auto"); await fourth;
  expect(kvCache()[autoBookmarkKey]).toBeUndefined();
  expect(snapshot()[autoBookmarkKey]).toBeUndefined();
  expect(errors).toEqual(["latest","auto"]);
});
