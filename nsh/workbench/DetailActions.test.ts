import { expect, test } from "nsh/test";
import { StateFacade } from "venire-state-nshm";
import { createDetailActions, type ActionPatch } from "./src/ptilo/detailActions";
import type { LivePtiloArtwork } from "./src/ptiloBackend";

const art = {
  id:"illust:31", authorId:7, title:"31", artistName:"artist", previewUrl:"",
  sourceLabel:"Pixiv", illustId:31,
} as LivePtiloArtwork;

function deferred<T>() {
  let resolve!: (v:T) => void;
  let reject!: (error:Error) => void;
  const promise = new Promise<T>((yes,no) => {resolve=yes; reject=no;});
  return {promise,resolve,reject};
}

async function tick() {
  for (let i=0;i<8;i++) await Promise.resolve();
}

// Real detailPanel Crux runtime. Only transport and mounted views are replaced.
function fixture() {
  const actions = createDetailActions(raw => StateFacade.detailPanel(raw));
  const calls: string[] = [];
  const patches: ActionPatch[] = [];
  const refreshed: string[] = [];
  const errors: string[] = [];
  const reply = deferred<unknown>();
  let later: readonly string[] = [];
  function bind(accountId:number) {
    return actions.bind({
      accountId,
      verify: async () => true,
      rpc: async (method,params) => {
        if (method==="keep.list") return {items:[]};
        if (method==="keep.status") return {...params,kept:false};
        if (method==="watch_later.list") {
          calls.push(method);
          return [{accountId,workId:31,workType:"novel"}];
        }
        calls.push(method);
        return reply.promise;
      },
      apply: p => patches.push(p), follow: () => {}, later: ids => {later=ids;},
      bookmarked: key => patches.some(p => p.action==="bookmark" && p.key===key && p.selected),
      bookmarkPrefs: () => ({privateStar:false,allowUnbookmark:true}),
      failed: () => errors.push("feed"),
      refreshKeep: async key => {refreshed.push(key);},
    })!;
  }
  const session = bind(42);
  const watch = (id: string) => actions.observe({
    work:{...art,id},
    start: action => calls.push("start "+action),
    end: (action,ok) => { if (!ok) errors.push(action+" "+id); },
    reset: () => {},
  });
  return {actions,calls,patches,reply,errors,refreshed,bind,session,watch,later:()=>later};
}

test("detail actions share one ticket across list and inspectors and roll back only its key", async () => {
  const f=fixture();
  const stop=f.watch(art.id);
  f.watch(art.id);
  await tick();
  const running=f.actions.run("bookmark",art,false);
  expect(f.patches.at(-1)?.selected).toBe(true);
  await f.actions.run("bookmark",art,true);
  expect(f.calls.filter(x=>x==="bookmark.add").length).toBe(1);
  stop();
  f.watch("illust:32");
  f.reply.reject(Error("offline"));
  await running;
  expect(f.patches.filter(p=>p.action==="bookmark").map(p=>p.selected)).toEqual([true,false]);
  expect(f.errors).toEqual(["bookmark illust:31"]);
  f.session.dispose();
});

test("reaction Keep backfill never calls toggle and confirmed explicit Keep refreshes the subject", async () => {
  const f=fixture();
  f.watch(art.id);
  await tick();
  f.session.reaction("pixiv:31",true);
  expect(f.patches.at(-1)?.key).toBe(art.id);
  expect(f.calls.includes("keep.toggle")).toBe(false);
  const running=f.actions.run("keep",art,true);
  f.reply.resolve({accountId:42,sourceId:"pixiv",nativeId:"31",kept:true});
  await running;
  expect(f.patches.at(-1)?.selected).toBe(true);
  expect(f.refreshed).toEqual(["pixiv:31"]);
  f.session.dispose();
});

test("automatic star never removes an existing bookmark", async () => {
  const f=fixture();
  const close=f.watch(art.id);
  close(); // The reaction acknowledgement may arrive after unmount.
  f.session.autoBookmark("pixiv:31");
  f.reply.resolve({illustId:31,bookmarked:true});
  await tick();
  f.session.autoBookmark("pixiv:31");
  await tick();
  expect(f.calls.filter(x=>x.startsWith("bookmark."))).toEqual(["bookmark.add"]);
  f.session.dispose();
});

test("rebind discards delayed acknowledgements and readbacks", async () => {
  const f=fixture();
  f.watch(art.id);
  await tick();
  expect(f.later()).toEqual(["novel:31"]);
  const running=f.actions.run("later",art,false);
  expect(f.later()).toEqual(["illust:31","novel:31"]);
  await tick();
  const fresh=f.bind(43);
  f.reply.resolve({accountId:42,status:"added",workId:31});
  f.session.reaction("pixiv:31",true);
  await running;
  expect(f.later()).toEqual(["novel:31"]);
  expect(f.patches.at(-1)?.selected).toBe(false);
  expect(f.errors).toEqual([]);
  fresh.dispose();
});

test("download finishes only after completion and permits retry after failure", async () => {
  const f=fixture();
  f.watch(art.id);
  const task=deferred<void>();
  let count=0;
  const download=async () => { count++; await task.promise; };
  const running=f.actions.run("download",art,false,download);
  await f.actions.run("download",art,false,download);
  expect(count).toBe(1);
  task.reject(Error("offline"));
  await running;
  expect(f.errors).toEqual(["download illust:31"]);
  await f.actions.run("download",art,false,async () => { count++; });
  expect(count).toBe(2);
  f.session.dispose();
});

test("same artist display name never merges follow keys or rollback targets", async () => {
  const f = fixture();
  const other = {...art,id:"illust:32",authorId:8};
  f.actions.hints([{...art,authorFollowed:true},{...other,authorFollowed:false}]);
  const selected = (key:string) => f.patches.filter(p=>p.action==="follow" && p.key===key).at(-1)?.selected;
  expect(selected("pixiv:7")).toBe(true);
  expect(selected("pixiv:8")).toBe(false);
  const next = f.actions.run("follow",other,false);
  expect(selected("pixiv:8")).toBe(true);
  f.reply.reject(Error("offline"));
  await next;
  expect(selected("pixiv:7")).toBe(true);
  expect(selected("pixiv:8")).toBe(false);
  f.session.dispose();
});

test("comment submission is deduplicated and requires a matching positive receipt", async () => {
  for (const [posted,id,expected] of [[true,31,true],[false,31,false],[true,99,false]] as const) {
    const f=fixture();
    f.watch(art.id);
    await tick();
    const post=f.actions.postComment(art," hello ");
    expect(await f.actions.postComment(art," hello ")).toBe(false);
    expect(f.calls.filter(m=>m==="illustration.comment.add").length).toBe(1);
    f.reply.resolve({posted,illustId:id});
    expect(await post).toBe(expected);
    f.session.dispose();
  }
});

test("profile and illustration share one follow ticket, reject wrong profiles and ignore stale hints", async () => {
  const f=fixture();
  const profile={id:"artist:7",authorId:7,artistName:art.artistName};
  f.actions.hints([{...profile,authorFollowed:true,isBookmarked:true}]);
  expect(f.patches.map(p=>[p.action,p.key,p.selected])).toEqual([["follow","pixiv:7",true]]);
  const post=f.actions.run("follow",profile,true);
  await f.actions.run("follow",art,false);
  await f.actions.run("follow",{...profile,id:"artist:8"},false);
  await f.actions.run("bookmark",profile,false);
  expect(f.calls.filter(m=>m.startsWith("user.") || m.startsWith("bookmark."))).toEqual(["user.unfollow"]);
  f.reply.resolve({userId:7,followed:false});
  expect(await post).toBe(true);
  f.actions.hints([{...art,authorFollowed:true}]);
  expect(f.patches.at(-1)?.selected).toBe(false);
  f.session.dispose();
});

test("batch adds do not toggle existing Keep or bookmarks off",async()=>{
  const f=fixture();
  await f.actions.run("keep",art,true,undefined,true);
  await f.actions.run("bookmark",art,true,undefined,true);
  expect(f.patches).toEqual([]);
  expect(f.calls).toEqual(["watch_later.list"]);
  f.session.dispose();
});
