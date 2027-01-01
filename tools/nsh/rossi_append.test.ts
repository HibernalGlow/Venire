// Native scroll events are replayed against the production scene and footer.
// No NSH host or desktop is started.
import { expect, mock, test } from "bun:test";
const jsx = (type:unknown, props:any) => ({type,props});
for (const name of ["react/jsx-dev-runtime","nsh/jsx-dev-runtime","nsh/jsx-runtime"]) {
  mock.module(name,()=>({jsxDEV:jsx,jsx,jsxs:jsx,Fragment:"Fragment"}));
}
function signal<T>(value:T) {
  return Object.assign(()=>value,{set:(v:T)=>{value=v;}});
}
mock.module("nsh",()=>({
  signal, computed:(f:Function)=>f, batch:(f:Function)=>f(), effect:(f:Function)=>f(),
  untracked:(f:Function)=>f(), cleanup(){}, Text:"Text",View:"View",
}));
mock.module("nsh-m3",()=>({Button:"Button"}));
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n",()=>({tr:(key:string)=>key}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_theme",()=>({useVenireExpressiveTheme:()=>()=>({colors:{}})}));
mock.module("../../nsh/packages/venire-ui/src/components/rossi/BreezeSchemeRenderer",()=>({BreezeSchemeRenderer:"Scheme"}));
mock.module("../../nsh/workbench/pages/PtiloRecommendPage",()=>({createRecommendLayout:()=>({})}));
mock.module("../../nsh/workbench/src/SettingWidgets",()=>({BoardSettings:()=>null}));
mock.module("../../nsh/workbench/pages/rossi/RossiFeed",()=>({RossiFeed:"Feed"}));
let reply:(value:unknown)=>void;
let reject:(reason:Error)=>void;
let requests:number[];
mock.module("../../nsh/workbench/src/rossiBackend",()=>({
  fetchBreezeShortcut:async (_id:string,_action:unknown,page:number)=>{
    requests.push(page);
    if(page===1) return data(1);
    return new Promise((ok,fail)=>{reply=ok;reject=fail;});
  },
  fetchBreezeHomeTabs(){},normalizeComicSummary(){},resolveSchemeCover(){},
}));
const {createSceneViewport}=await import("../../nsh/workbench/pages/rossi/discoverViewport");
const {createFeedScroll}=await import("../../nsh/workbench/pages/rossi/feedScroll");
const {RossiScene}=await import("../../nsh/workbench/pages/rossi/RossiScene");

function data(page:number) {
  return {more:page<3,isList:true,items:[{comicId:"first"},{comicId:"book-"+page}]};
}
function find(tree:any,id:string):any {
  if (!tree || typeof tree!=="object") return;
  if (tree.props?.testID===id || tree.props?.label===id) return tree.props;
  for (const item of Array.isArray(tree)?tree:[tree.props?.children]) {
    const match=find(item,id);
    if (match) return match;
  }
}
const layout = (height:number,width=400)=>({bounds:{size:{width,height},origin:{x:0,y:0}}});
const motion = (y:number,height=4000,width=400)=>({
  offset:{x:0,y},size:{width,height:600},contentSize:{width,height},zoomScale:1,
});
async function setup() {
  requests=[];
  const saved:any[]=[];
  const scroll=createFeedScroll(undefined,()=>true,position=>!!saved.push(position));
  const scene=createSceneViewport("a",{type:"openComicList",payload:{}},scroll);
  await Bun.sleep(0);
  const host=scroll.bind(scene.ready);
  const commands:number[]=[];
  const native={y:3400};
  host.scrollRef({scrollTo:({y}:any)=>{native.y=y;commands.push(y);}} as any);
  host.onLayout(layout(600));
  host.onContentLayout(layout(4000));
  host.onWheel();
  host.onScroll(motion(3400));
  const tree=()=>RossiScene({pluginId:"a",viewport:scene,onSearch(){},onOpenComic(){},onAction(){}});
  const more=()=>find(tree(),"rossi-scene-next").onPress();
  return {host,scene,scroll,commands,native,tree,more,saved};
}

test("pressing Load more before wheel end cannot commit a footer clamp or zero",async()=>{
  const {host,scroll,scene,more,saved}=await setup();
  more();
  expect(requests).toEqual([1,2]);
  host.onScroll(motion(3376,3976));
  host.onScroll(motion(0));
  host.onScrollEnd();
  expect(scroll.read().y).toBe(3400);
  reply(data(2));
  await Bun.sleep(0);
  host.onContentLayout(layout(8000));
  expect(saved.at(-1)).toMatchObject({first:1,last:2,y:3400});
  expect(scene.result()?.items.map(row=>row.comicId)).toEqual(["first","book-1","book-2"]);
});

test("silent native reset during append reapplies the old offset once after layout",async()=>{
  const {host,scroll,commands,more,native}=await setup();
  host.onScrollEnd();
  more();
  reply(data(2));
  await Bun.sleep(0);
  native.y=0;
  host.onContentLayout(layout(8000));
  expect(native.y).toBe(3400);
  expect(commands.at(-1)).toBe(3400);
  const count=commands.length;
  for(let i=0;i<50;i++) host.onContentLayout(layout(8000));
  expect(commands).toHaveLength(count);
  host.onScrollDragStart();
  host.onScroll(motion(0,8000));
  host.onScrollEnd();
  expect(scroll.read().y).toBe(0);
});

test("a manual scroll while waiting wins, failed append and retry keep the same page",async()=>{
  const {host,scene,scroll,tree,more,native}=await setup();
  more();
  reject(Error("offline"));
  await Bun.sleep(0);
  expect(scene.page()).toBe(1);
  expect(scroll.read().y).toBe(3400);
  find(tree(),"rossi.retry").onPress();
  host.onScrollDragStart();
  host.onScroll(motion(1200));
  host.onScrollEnd();
  reply(data(2));
  await Bun.sleep(0);
  native.y=0;
  host.onContentLayout(layout(8000));
  expect(requests).toEqual([1,2,2]);
  expect(native.y).toBe(1200);
  expect(scroll.read().last).toBe(2);
});

test("append retains the disabled footer, updates reflow geometry and respects a new drag",async()=>{
  const {host,scroll,tree,more,commands}=await setup();
  host.onScrollEnd();
  more();
  expect(find(tree(),"rossi-scene-next").disabled).toBe(true);
  more();
  expect(requests).toEqual([1,2]);
  reply(data(2));
  await Bun.sleep(0);
  host.onContentLayout(layout(8000));
  expect(scroll.read().height).toBe(8000);
  host.onScroll(motion(3400,8000));
  host.onLayout(layout(600,800));
  host.onContentLayout(layout(4000,800));
  expect(commands.at(-1)).toBe(1700);
  more();
  reply(data(3));
  await Bun.sleep(0);
  const count=commands.length;
  host.onWheel();
  host.onScroll(motion(750,6000,800));
  host.onContentLayout(layout(6000,800));
  expect(commands).toHaveLength(count);
  expect(scroll.read()).toMatchObject({last:3,y:750});
});

test("an active drag across the response is never interrupted by a scroll command",async()=>{
  const {host,scroll,commands,more}=await setup();
  more();
  host.onScrollDragStart();
  host.onScroll(motion(1700));
  reply(data(2));
  await Bun.sleep(0);
  host.onContentLayout(layout(8000));
  host.onScroll(motion(950,8000));
  host.onScrollEnd();
  expect(commands).toEqual([]);
  expect(scroll.read()).toMatchObject({last:2,y:950,height:8000});
});

test("a transient short layout cannot consume restoration for the appended wall",async()=>{
  const {host,scroll,more,native}=await setup();
  more();
  reply(data(2));
  await Bun.sleep(0);
  host.onContentLayout(layout(1600));
  host.onScroll(motion(1000,1600));
  host.onScrollEnd();
  native.y=0;
  host.onContentLayout(layout(8000));
  expect(native.y).toBe(3400);
  expect(scroll.read()).toMatchObject({last:2,y:3400,height:8000});
});

test("an unchanged layout and its scroll echo cannot consume the next page's restore",async()=>{
  const {host,scroll,more,native,commands}=await setup();
  more();
  reply(data(2));
  await Bun.sleep(0);
  host.onContentLayout(layout(4000));
  host.onScroll(motion(3400));
  const count=commands.length;
  for(let i=0;i<50;i++) host.onContentLayout(layout(4000));
  expect(commands).toHaveLength(count);
  native.y=0;
  host.onContentLayout(layout(8000));
  expect(native.y).toBe(3400);
  expect(scroll.read()).toMatchObject({last:2,y:3400,height:8000});
});
