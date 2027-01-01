// Bun-only transport tests. No NSH host, actual download, or desktop APIs.
import {expect, mock, test} from "bun:test";
const subscriptions = new Set();
const release = [];
const requests = [];
const revealed = [];
let implementation;
mock.module("nsh", () => ({
  signal(value) {return Object.assign(()=>value,{set(next){value=next;}});},
  cleanup(fn){release.push(fn);}, untracked:f=>f(), computed:f=>f, effect:f=>f(),
}));
mock.module("nsh/desktop",()=>({revealPath:async path=>revealed.push(path)}));
mock.module("../src/downloadClient",()=>({
  artworkRequest:art=>({sourceId:art.site,nativeId:art.id,files:["must not be forwarded"]}),
  downloadRequest:async request=>{requests.push(request);return implementation();},
}));
mock.module("../../packages/venire-ui/src/components/downloads/shared_download_parity",()=>({
  SharedDownloadSiteRegistry:{instance:{onChanged(fn){subscriptions.add(fn);return ()=>subscriptions.delete(fn);}}},
}));
mock.module("../../packages/venire-ui/src/i18n/nsh_i18n",()=>({tr:key=>key}));
const {observeDetailDownload} = await import("../src/detailDownload.ts");
const observer = (id,receipt="idle") => observeDetailDownload({
  artwork:()=>({site:"pixiv",id}),backendReady:()=>true,
  inspector:{canDownload:()=>true,download:()=>receipt},
});
const flush = () => new Promise(resolve=>setTimeout(resolve,0));

test("reopen projects completed work and resolves only its output path", async()=>{
  implementation=()=>({state:"ready",taskId:"pixiv:17",outputPath:"file-17"});
  const result=observer("17");
  await flush();
  expect(requests.at(-1)).toEqual({op:"artworkStatus",sourceId:"pixiv",nativeId:"17"});
  expect(result.state()).toBe("ready");
  await result.reveal(result.task().outputPath);
  expect(revealed).toEqual(["file-17"]);
  release.pop()();
  expect(subscriptions.size).toBe(0);
});
test("queue bursts coalesce and disposed work cannot repopulate a panel",async()=>{
  let complete;
  const before=requests.length;
  implementation=()=>new Promise(done=>{complete=done;});
  const result=observer("18");
  for (let i=0;i<250;i++) for(const fn of subscriptions) void fn();
  expect(requests.length-before).toBe(1);
  complete({state:"pending",taskId:"pixiv:18"});
  await flush();
  expect(requests.length-before).toBe(2);
  expect(result.task()).toBeNull();
  release.pop()();
  complete({state:"ready",taskId:"pixiv:18"});
  await flush();
  expect(result.task()).toBeNull();
  expect(subscriptions.size).toBe(0);
});
test("a queue lookup failure cannot erase an acknowledged download",async()=>{
  implementation=()=>{throw Error("queue unavailable");};
  const result=observer("19","ready");
  await flush();
  expect(result.state()).toBe("ready");
  release.pop()();
});
