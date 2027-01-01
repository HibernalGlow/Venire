// Pure Bun component traversal. Exercise the real workspace, comic inspector,
// detail page and spatial solver without creating an NSH window.
import { afterEach, expect, mock, test } from "bun:test";

const disposals: Array<()=>void> = [];
const effects:Array<()=>void>=[];
function flush(){effects.forEach(fn=>fn());}
function dispose(keep=0) { effects.length=0; disposals.splice(keep).reverse().forEach(fn=>fn()); }
function signal<T>(value:T) {
  return Object.assign(()=>value,{set(next:T){value=next;},update(fn:(v:T)=>T){value=fn(value);}});
}
const jsx = (type:unknown,props:any)=>({type,props});
for (const name of ["react/jsx-dev-runtime","nsh/jsx-dev-runtime","nsh/jsx-runtime"])
  mock.module(name,()=>({jsxDEV:jsx,jsx,jsxs:jsx,Fragment:"Fragment"}));
mock.module("nsh",()=>({
  signal, computed:(fn:Function)=>fn, batch:(fn:Function)=>fn(), untracked:(fn:Function)=>fn(),
  cleanup:(fn:()=>void)=>disposals.push(fn),effect(fn:()=>void){effects.push(fn);},linkedSignal:signal,
  View:"View",Text:"Text",Image:"Image",Scroll:"Scroll",WebView:"WebView",List:"List",openUrl(){},
}));
const samples:number[][]=[];
let topHidden=false;
mock.module("../../nsh/workbench/src/MobileSiteChrome",()=>({SiteChrome:()=>({
  topHidden:()=>topHidden,dockHidden:()=>false,
  onDetailScroll:(...args:number[])=>samples.push(args),
})}));
mock.module("nsh/base",()=>({ResizablePanel:"Panel",ResizablePanelGroup:"PanelGroup"}));
mock.module("nsh-m3",()=>({Switch:"Switch",Slider:"Slider",ButtonGroup:"Group",ButtonGroupItem:"Item",Icon:"Icon",IconButton:"IconButton",Button:"Button"}));
mock.module("nsh-m3/icons/rounded",()=>({}));
mock.module("venire-reader",()=>({ReaderPreview:{detailStart:()=>1}}));
let handle = 0;
let failNextOpen = false;
const handles = new Set<number>();
mock.module("venire-bubbles-nshm",()=>({BubblesFacade:{
  resolvePlacement(raw:string){
    const {placement:p,topBarCollapsed:hidden}=JSON.parse(raw);
    return JSON.stringify({showInTopBar:p==="inTopBar"&&!hidden,showInBottomDock:p==="inBottomDock",
      showFloatingCapsule:p==="floatingAboveDock"||p==="inTopBar"&&hidden});
  },
  engineCreate(){handles.add(++handle);return handle;},
  engineDispose(key:number){handles.delete(key);},
  imageDetail(key:number,raw:string){
    if(!handles.has(key))throw Error("stale inspector");
    const event=JSON.parse(raw);
    if(failNextOpen && event.op==="open"){failNextOpen=false;throw Error("invalid session");}
    if(event.op==="preview_start")return JSON.stringify({page:0,count:1,preload:[],tags:[],preview:{request:1}});
    if(event.op==="preview_batch")return JSON.stringify({page:0,count:3,preload:[1,2],tags:[],preview:{added:[0,1]}});
    return JSON.stringify({page:event.index ?? 0,count:event.count ?? 0,preload:[],tags:[]});
  },
}}));
let route:any, current:any, revision=0;
let focused=false,fullscreen=false,barState="collapsed";
const id="book-1";
const events:string[]=[];
const StateFacade={
  detailGestureCreate:()=>1,detailGestureDispose(){},detailGesture:()=>"",
  rossiPages(raw:string){
    const e=JSON.parse(raw);
    if(e.op==="route")return JSON.stringify(route);
    events.push(e.op);
    if(e.op==="open"){route=e.route;current={id,badge:"book",title:e.title,pluginId:e.pluginId,detached:false};}
    if(e.op==="cover")current.cover=e.url;
    if(e.op==="rename")current.title=e.title;
    if(e.op==="detach"){current.detached=true;focused=true;}
    if(e.op==="dock"){current.detached=false;focused=false;}
    if(e.op==="bubble"){
      const cmd=e.event;
      if(cmd.op==="selectWorkspace"){focused=true;barState="collapsed";}
      if(cmd.op==="toggleFloatingMode")fullscreen=!fullscreen;
      if(cmd.op==="setWindowMode"||cmd.op==="navigateBackInWorkspace")focused=false;
      if(cmd.op==="toggleBarExpanded")barState=barState==="expanded"?"collapsed":"expanded";
      if(cmd.op==="dismissWorkspace"){current=undefined;focused=false;}
    }
    const detached=!!current?.detached;
    return JSON.stringify({revision:++revision,data:{
      tabs:current && !detached?[current]:[],bubbles:detached?[current]:[],active:current && !detached?id:null,
      mounted:current?[id]:[],floating:detached&&focused?id:null,readerActive:false,fullscreen,barState,
    }});
  },
};
mock.module("venire-state-nshm",()=>({StateFacade}));
mock.module("nsh/mobile",()=>({Haptics:{}}));
mock.module("../../nsh/workbench/src/AppBubblePages",()=>({AppBubblePages:"PixivPages"}));
mock.module("../../nsh/packages/venire-ui/src/components/bubbles/BubbleDrag",()=>({
  BubbleDragScope:Object.assign(()=>null,{Provider:"Provider"}),BubbleDragTarget:"DragTarget",BubbleDragOverlay:"DragOverlay",
  createBubbleDrag:()=>({cancel(){}}),
}));
mock.module("../../nsh/workbench/src/reactionsCruxBridge",()=>({registerReactionsStateFacade(){},sharedReactionsBridge:{}}));
mock.module("../../nsh/workbench/src/ptiloBackend",()=>({}));
mock.module("../../nsh/workbench/src/downloadClient",()=>({}));
mock.module("../../nsh/workbench/src/PtiloReaderHost",()=>({PtiloReaderHost:"Reader"}));
mock.module("../../nsh/workbench/src/ReaderSeriesOverlay",()=>({ReaderSeriesOverlay:"Series"}));
mock.module("../../nsh/workbench/src/DesktopDetailSidebarHostParts",()=>({}));
mock.module("../../nsh/workbench/pages/rossi/RossiDiscoverPage",()=>({RossiDiscoverPage:"Discover"}));
mock.module("../../nsh/workbench/pages/rossi/RossiPluginsPage",()=>({RossiPluginsPage:"Plugins"}));
mock.module("../../nsh/workbench/pages/rossi/RossiPluginForm",()=>({RossiPluginForm:"Form"}));
mock.module("../../nsh/workbench/pages/rossi/RossiSearchPage",()=>({RossiSearchPage:"Search"}));
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n",()=>({tr:(key:string)=>key}));
mock.module("../../nsh/packages/venire-ui/src/components/bubbles",()=>({VenireBubbleInlineEntry:"Bubble",VenireSidebarWorkspaceBubbles:"BubbleRail"}));
mock.module("../../nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceBubbleAvatar",()=>({BubbleImageResolver:{}}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_theme",()=>({
  useVenireExpressiveTheme:()=>()=>({colors:new Proxy({},{get:()=>"#222222"})}),
}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_motion",()=>({
  useVenireMotion:()=>()=>({}),configureVenireLayoutSpring(){},buildVenireTransitionStyle:()=>({}),useVenireMotionRole:()=>()=>({}),
}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/VenireControlDial",()=>({}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer",()=>({
  VenireNonModalSideDrawer:"Drawer",computeVenireSideDrawerWidth:()=>320,
}));
const detailDir="../../nsh/packages/venire-ui/src/components/detail/";
for (const name of ["PtiloDetailSidebarTabsAndOrder","PtiloDetailSidebarModes","PtiloDetailInspectorPanel",
  "VenireDetailBentoSurface","PtiloResponsiveMediaLayout"]) mock.module(detailDir+name,()=>({}));
mock.module(detailDir+"PtiloDetailMediaModules",()=>({PtiloDetailMediaStage:"Media",PtiloDetailModuleCard:"Module"}));
mock.module(detailDir+"PtiloComicChaptersModule",()=>({PtiloComicChaptersModule:"Chapters"}));
mock.module(detailDir+"PtiloImageDetailPageParts",()=>({sideDrawerVariantLabel:()=>"",PtiloDetailMobileInspectorCard:"Inspector",PtiloDetailToolbar:"Toolbar"}));
const {PtiloImageDetailPage}=await import("../../nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage");
mock.module("../../nsh/packages/venire-ui/src/components/detail",()=>({PtiloImageDetailPage}));
const {PtiloDetailSpatialLayout,inspectorGeometry}=await import("../../nsh/packages/venire-ui/src/components/detail/PtiloDetailSpatialLayout");
const {createBubbleShell}=await import("../../nsh/workbench/src/AppBubbleShell");
const {AppBubbleIsland}=await import("../../nsh/workbench/src/AppBubbleIsland");
const {RossiDiscoverWorkspace}=await import("../../nsh/workbench/pages/rossi/RossiDiscoverWorkspace");
const {RossiComicPage}=await import("../../nsh/workbench/pages/rossi/RossiComicPage");
const {RossiPageRail}=await import("../../nsh/workbench/pages/rossi/RossiPageRail");
const {createRossiPages}=await import("../../nsh/workbench/pages/rossi/rossiPages");
const {setBreezeFacadeForRuntime,normalizeComicSummary}=await import("../../nsh/workbench/src/rossiBackend");
const ok=(data:unknown)=>JSON.stringify({ok:true,data});
const title="長いタイトル".repeat(35);
const {createRossiDetailLayouts}=await import("../../nsh/workbench/src/rossiDetailLayouts");
const {RossiDetailSettings}=await import("../../nsh/packages/venire-ui/src/components/detail/RossiDetailSettings");
function setup(previews=false,layouts?:ReturnType<typeof createRossiDetailLayouts>){
  Object.assign(globalThis,{If:"If",Each:"Each"});
  const calls:string[]=[];
  setBreezeFacadeForRuntime({
    initStorage:()=>ok({}),bookshelfQuery:()=>ok([]),
    listPlugins:()=>ok({items:[{uuid:"source",isEnabled:true,getInfoJson:'{"name":"Source"}'}]}),
    callPlugin:async(plugin:string,method:string,raw:string)=>{
      calls.push([plugin,method,JSON.parse(raw).comicId].join("/"));
      if(method==="getPreview")return ok({items:[{path:"01.jpg"},{path:"02.jpg"}]});
      return ok({data:{normal:{comicInfo:{id:"42",title,cover:{path:"cover.jpg"}},eps:[{id:"part-1",name:"One"}],
        preview:{enabled:previews}}}});
    },
    resolvePictureFile:async()=>ok({path:"/sample/cover.jpg"}),
  } as never);
  const pages=createRossiPages(undefined,layouts);
  const workspace=(compact:boolean,withHost=true,detachedOnly=false)=>RossiDiscoverWorkspace({
    detachedOnly,
    pages,compact,detailHost:withHost?{isDark:()=>true,artwork:()=>null,detailData:()=>null} as never:undefined,
    onOpenComic(){throw Error("left local workspace");},onOpenTopBarCustomizer(){},
  });
  const home=find(workspace(false),"Discover");
  home.props.onOpenComic(normalizeComicSummary("source",{id:"42",title}));
  const panel=(tree:any)=>{
    const each=find(tree,"Each");
    expect(each.props.of).toContain(id);
    const entry=each.props.children(()=>id);
    return entry.type(entry.props);
  };
  return {pages,calls,workspace,panel};
}
afterEach(()=>{
  dispose();
  expect(handles.size).toBe(0);
  events.length=0;topHidden=false;samples.length=0;
  failNextOpen=false;
  focused=fullscreen=false;barState="collapsed";
  route=current=undefined;
  setBreezeFacadeForRuntime(null);
  Reflect.deleteProperty(globalThis,"Each");
  Reflect.deleteProperty(globalThis,"If");
});
function find(tree:any,key:any):any {
  if(!tree || typeof tree!=="object")return;
  if(tree.type===key || tree.props?.testID===key || tree.props?.label===key)return tree;
  for(const child of Array.isArray(tree)?tree:[tree.props?.children]){
    const result=find(child,key);
    if(result)return result;
  }
}
const render=(node:any)=>node.type(node.props);
test("Book forwards the clicked preview across failed chapter load and retry, never on explicit chapter opens",async()=>{
  const {pages,workspace,panel}=setup(true);
  const book=render(find(panel(workspace(false)),RossiComicPage));
  await Bun.sleep(0);flush();
  const host=find(book,"If").props.children();
  let attempt=0;
  const opened:any[]=[];
  host.props.rossiReader={active:()=>false,begin:()=>1,start:(_:number,next:any)=>opened.push(next)};
  setBreezeFacadeForRuntime({
    initStorage:()=>ok({}),
    bookshelfQuery:(op:string)=>op==="histories.get"?ok({chapterId:"part-1",pageIndex:0}):ok([]),
    callPlugin:async()=>++attempt===1?ok({pages:[]}):ok({pages:["/one.jpg","/two.jpg"]}),
  } as never);
  host.props.inspector.select(2);
  const detail=find(render(host),PtiloImageDetailPage);
  const spatial=find(render(render(detail)),PtiloDetailSpatialLayout);
  const media=spatial.props.renderMedia(()=>400).props;
  const first=media.onOpenReader(media.safePageIndex());
  host.props.inspector.select(0);
  await first;
  expect(opened).toHaveLength(0);
  detail.props.onRetrySession();
  await Bun.sleep(0);
  expect(opened[0]).toMatchObject({requested:0, count:2,
    preview:{slot:2,covers:1,slots:3,chapters:1,declared:0}});
  const {restoreReaderProgress}=await import("../../nsh/workbench/src/ptilo/readerLaunch");
  const sent:any[]=[];
  const progress=await restoreReaderProgress({
    dispatch(raw:string){sent.push(JSON.parse(raw));return ok({});},
    getViewModel:()=>JSON.stringify({data:{reader_progress:{page:1,bookmarks:[]}}}),
  },opened[0],{getItem:async()=>null,setItem:async()=>{}},()=>true);
  expect(sent[0].payload).toMatchObject({action:"open",requested:0,preview:opened[0].preview});
  expect(progress?.descriptor.page).toBe(1);
  expect(progress?.descriptor).not.toHaveProperty("preview");
  pages.reader.launch.set(opened[0]);
  pages.view().readerPage=0;
  pages.reader.resume();
  expect(pages.reader.launch()?.preview).toBeUndefined();
  expect(pages.reader.launch()?.requested).toBe(0);
  detail.props.onOpenComicChapter(detail.props.artwork.chapters[0],1);
  await Bun.sleep(0);
  expect(opened[1].requested).toBe(1);
  expect(opened[1].preview).toBeUndefined();
});
const measure=(node:any,width:number,height:number)=>node.props.onLayout({bounds:{size:{width,height}}});

test("Book keeps the selected cover, toolbar, actual media and chapters across wide / narrow / wide",async()=>{
  const {pages,calls,workspace,panel}=setup();
  for(const [width,height] of [[990,760],[342,800],[774,798],[1160,750]]) {
    const compact=width<640;
    const tree=workspace(compact);
    const root=panel(tree);
    expect(root.props.style.flexDirection).toBe("column");
    const header=find(root,"rossi-panel-header");
    expect(header.props.style).toMatchObject({height:52,flexShrink:0});
    expect(find(header,"Text").props.children).toBe(title);
    const tabs=find(compact?root:tree,RossiPageRail);
    const rect=find(root,"rossi-panel-body");
    expect(header.props.style).toMatchObject({position:"absolute",left:0,right:0,top:0});
    expect(rect.props.style).toMatchObject({top:52,bottom:0,left:0,right:0,flexDirection:"column"});
    if(compact)expect(rect.props.children[0]).toBe(tabs);
    const rail=render(tabs);
    const list=find(rail,"rossi-open-pages");
    expect(list.props.horizontal).toBe(compact);
    expect(list.props.each[0].id).toBe(id);
    expect(list.props.initialScrollIndex).toBe(0);
    if(compact){
      expect(rail.props.style).toMatchObject({height:56,flexShrink:0});
      expect(list.props.style.alignSelf).toBe("stretch");
      expect(list.props.each[0].cover).toBe("file:///sample/cover.jpg");
    }
    const body=render(find(root,RossiComicPage));
    expect(body.props.style.minHeight).toBe(0);
    const branch=find(body,"If");
    if(width===990){
      expect(branch.props.when).toBeFalse();
      expect(branch.props.else.props.testID).toBe("rossi-comic-loading");
      await Bun.sleep(0);flush();
    }else expect(branch.props.when).toBeTrue();
    const host=branch.props.children();
    const heightLeft=height-header.props.style.height-(compact?rail.props.style.height:0);
    measure(body,width,heightLeft);
    measure(body,0,0);
    const detail=find(render(host),PtiloImageDetailPage);
    expect(detail.props.wideLayout).toBe(!compact);
    expect(detail.props.artwork.comicId).toBe("42");
    const page=render(render(detail));
    expect(!!find(page,"Drawer")).toBe(!compact);
    const layout=find(page,PtiloDetailSpatialLayout);
    const media=layout.props.renderMedia(()=>320);
    expect(media.props.imageAt(0)).toBe("file:///sample/cover.jpg");
    expect(find(layout.props.header(),"Chapters").props.chapters[0].chapterId).toBe("part-1");
    expect(layout.props.toolbar.props.onPopDetail).toBeFunction();
    const spatial=render(layout);
    measure(spatial,width,heightLeft);
    expect(find(spatial,"detail-spatial-media")).toBeDefined();
    expect(find(spatial,"detail-spatial-panel")).toBeDefined();
    const geometry=inspectorGeometry(width,heightLeft,layout.props.resolution,layout.props.count,undefined,layout.props.coverAspectRatio);
    expect(geometry.isSideFirstLayout).toBe(!compact);
    expect(geometry.mediaRect.width).toBeGreaterThan(0);
    expect(geometry.mediaRect.height).toBeGreaterThan(0);
    measure(body,compact?850:450,heightLeft);
    expect(host.props.wideLayout()).toBe(compact);
    dispose(1);
    expect(handles.size).toBe(1);
  }
  expect(events.filter(e=>e==="open")).toHaveLength(1);
  expect(calls).toEqual(["source/getComicDetail/42"]);
});

test("only the active Book forwards column scroll and vertical cover expansion, both rows release space",async()=>{
  const {pages,workspace,panel,calls}=setup();
  const root=panel(workspace(true));
  const book=render(find(root,RossiComicPage));
  await Bun.sleep(0);flush();
  const host=find(book,"If").props.children();
  const detail=find(render(host),PtiloImageDetailPage);
  const layout=find(render(render(detail)),PtiloDetailSpatialLayout);
  const spatial=render(layout);
  const column=find(spatial,"detail-column-all");
  const scroll=(y:number)=>column.props.onScroll({offset:{y},size:{height:300},contentSize:{height:900}});
  scroll(14);scroll(14);scroll(1);
  expect(pages.chromeRoute()).toBe(id);
  expect(samples).toEqual([[0,14,600,false],[14,1,600,false]]);
  const strip=find(spatial,"detail-gesture-strip");
  const bridge=StateFacade.detailGesture;
  try{
    let y=0;
    StateFacade.detailGesture=()=>JSON.stringify({data:{x:0.4,y,flip:0,shift:0,cue:0,claimed:false}});
    const wheel=()=>strip.props.onWheel({modifiers:{},delta:{x:0,y:23},deltaMode:"pixels"});
    wheel();
    expect(samples).toHaveLength(2);
    y=0.7;wheel();
    expect(samples.at(-1)).toEqual([0,0.7,1,true]);
    y=0;wheel();
    expect(samples.at(-1)).toEqual([0.7,0,1,true]);
  } finally {StateFacade.detailGesture=bridge;}
  topHidden=true;
  const hidden=panel(workspace(true));
  expect(find(hidden,"rossi-panel-body").props.style.top).toBe(0);
  expect(find(hidden,"rossi-panel-header").props.style).toMatchObject({height:0,pointerEvents:"none"});
  const rail=render(find(hidden,RossiPageRail));
  expect(rail.props.style).toMatchObject({height:0,pointerEvents:"none"});
  expect(rail.props.accessibilityElementsHidden).toBeTrue();
  topHidden=false;
  const restored=panel(workspace(true));
  expect(find(restored,"rossi-panel-body").props.style.top).toBe(52);
  expect(render(find(restored,RossiPageRail)).props.style.height).toBe(56);
  pages.view().readerActive=true;scroll(50);
  pages.view().readerActive=false;pages.view().active=null;scroll(100);
  pages.send({op:"detach",id});scroll(250);
  expect(samples).toHaveLength(4);
  expect(calls).toEqual(["source/getComicDetail/42"]);
});

test("expanding a long Book title and previewing another default keeps the selected tab and inspector",async()=>{
  const {pages,workspace,panel,calls}=setup();
  const current=panel(workspace(true));
  render(find(current,RossiComicPage));
  await Bun.sleep(0);flush();
  const open=render(find(current,RossiPageRail));
  find(open,"rossi-rail-toggle").props.onPress();
  const expanded=render(find(panel(workspace(true)),RossiPageRail));
  const list=find(expanded,"rossi-open-pages");
  const card=render(list.props.children(()=>pages.view().tabs[0])).props.trigger;
  expect(find(card,"Image").props.style.objectFit).toBe("contain");
  const caption=find(card,"rossi-title-"+id);
  expect(caption.props.style.numberOfLines).toBeUndefined();
  expect(caption.props.children).toBe(title);
  expect(find(expanded,"rossi-expanded-title").props.children.props.children).toContain(title);
  const preview=signal(true);
  const store={topBarDraft:()=>preview()?{}:null,resolveTopBarConfigForPage:()=>({rossiPageStyle:"circle"})};
  const stage=()=>RossiDiscoverWorkspace({pages,compact:true,sharedStore:store as never,onOpenComic(){}});
  const height=()=>render(find(panel(stage()),RossiPageRail)).props.style.height;
  expect(height()).toBe(56);
  preview.set(false);
  expect(height()).toBe(216);
  topHidden=true;expect(height()).toBe(0);
  topHidden=false;expect(height()).toBe(216);
  find(expanded,"rossi-rail-toggle").props.onPress();
  expect(height()).toBe(56);
  expect(pages.view().active).toBe(id);
  expect(calls).toEqual(["source/getComicDetail/42"]);
});

test("a transferred book can detach and dock, and reports a missing host",async()=>{
  const {pages,workspace,panel}=setup();
  render(find(panel(workspace(true)),RossiComicPage));
  await Bun.sleep(0);flush();
  dispose(1);
  pages.send({op:"detach",id});
  expect(find(workspace(true),"Each").props.of).toEqual([]);
  const floating=panel(workspace(true,true,true));
  expect(find(floating,"rossi-panel-body").props.style.top).toBe(0);
  expect(find(floating,"rossi-panel-header")).toBeUndefined();
  const body=render(find(floating,RossiComicPage));
  const host=find(body,"If").props.children();
  expect(host.props.onPopDetail).toBeUndefined();
  expect(host.props.detailData().comicId).toBe("42");
  dispose(1);
  pages.send({op:"dock",id});
  const docked=panel(workspace(true));
  expect(find(docked,RossiPageRail)).toBeDefined();
  expect(find(render(find(docked,RossiComicPage)),"If").props.when).toBeTrue();
  dispose(1);
  expect(render(find(panel(workspace(true,false)),RossiComicPage)).props.testID).toBe("rossi-comic-unavailable");
});

test("a broken inspector open keeps the tabs and offers retry in the same book",async()=>{
  const {pages,panel,workspace}=setup();
  failNextOpen=true;
  const first=render(find(panel(workspace(false)),RossiComicPage));
  expect(find(first,"If").props.when).toBeFalse();
  await Bun.sleep(0);flush();
  dispose(1);
  const root=panel(workspace(true));
  expect(find(root,RossiPageRail)).toBeDefined();
  const branch=find(render(find(root,RossiComicPage)),"If");
  expect(branch.props.when).toBeFalse();
  const error=branch.props.else;
  expect(error.props.testID).toBe("rossi-comic-error");
  expect(find(error,"Text").props.children).toContain("invalid session");
  find(error,"Button").props.onPress();
  await Bun.sleep(0);flush();
  const detail=find(render(branch.props.children()),PtiloImageDetailPage);
  expect(detail.props.artwork.comicId).toBe("42");
  expect(pages.view().active).toBe(id);
  expect(events.filter(e=>e==="open")).toHaveLength(1);
});

test("rail and detail use the shared bubble stage, inline cover, island and original page",async()=>{
  const {pages,workspace,panel,calls}=setup(true);
  const compact=signal(false);
  const placement=signal("IN_TOP_BAR");
  const hidden=signal(false);
  const rossi=signal(true);
  const store={
    boolValue:()=>true,stringValue:()=>"FULLSCREEN",bubblePlacement:placement,
    resolveTopBarConfigForPage:()=>({topBarActions:hidden()?[{id:"bubble",placement:"hidden"}]:[]}),
  };
  const shell=createBubbleShell({
    rossi:{pages,active:rossi,selectedNav:()=>"rossi:discover"},
    bubbles:{dispose(){},loaded:()=>false,items:()=>[],activeBubbleId:()=>null} as never,
    store:store as never, enabled:()=>true,compact,width:()=>compact()?342:1100,height:()=>800,
    shell:{safeTop:()=>0,safeBottom:()=>0,dockBottomOffset:()=>0} as never,isDark:()=>true,sidebarExpanded:()=>false,
  });
  const stage=()=>shell.Stage({pages:{} as never,detail:{isDark:()=>true} as never});
  const tree=workspace(false);
  const root=panel(tree);
  const book=render(find(root,RossiComicPage));
  await Bun.sleep(0);flush();
  const before=find(book,"If").props.children().props.inspector;
  expect(before.data().comicId).toBe("42");
  expect(before.data().pageCount).toBe(3);
  before.select(2);
  const rail=render(find(tree,RossiPageRail));
  render(find(rail,"rossi-detach")).props.onPress();
  expect(pages.chromeRoute()).toBe("bubble/"+id);
  expect(shell.count()).toBe(1);
  expect(find(workspace(false),"Each").props.of).toEqual([]);
  expect(find(stage(),"If").props.when).toBeTrue();
  const box=find(stage(),"workspace-bubble-stage");
  expect(box.props.style).toMatchObject({paddingTop:52,flexDirection:"column",pointerEvents:"auto",borderRadius:24});
  expect(find(box,"PixivPages")).toBeUndefined();
  const detached=render(find(box,RossiDiscoverWorkspace));
  expect(detached.props.testID).toBe("rossi-bubble-pages");
  const bubbleBook=render(find(panel(detached),RossiComicPage));
  const host=find(bubbleBook,"If").props.children();
  expect(host.props.onPopDetail).toBeUndefined();
  expect(host.props.inspector).toBe(before);
  expect(host.props.activePage()).toBe(2);
  expect(handles.size).toBe(1);
  const detail=find(render(host),PtiloImageDetailPage);
  expect(detail.props.artwork.comicId).toBe("42");
  const spatial=find(render(render(detail)),PtiloDetailSpatialLayout);
  expect(spatial.props.renderMedia(()=>400).props.imageAt(0)).toBe("file:///sample/cover.jpg");
  expect(find(spatial.props.header(),"Chapters").props.chapters[0].chapterId).toBe("part-1");
  find(box,"bubble.full").props.onPress();
  expect(find(stage(),"workspace-bubble-stage").props.style.borderRadius).toBe(0);
  find(box,"bubble.collapse").props.onPress();
  expect(find(stage(),"workspace-bubble-stage").props.style.display).toBe("none");
  const home=RossiDiscoverWorkspace({pages,compact:false,sharedStore:store as never,
    bubbleSlot:shell.inlineSlot,onBubbleList:shell.toggleBarExpanded,onOpenComic:pages.openComic});
  const topActions=find(home,"Discover").props.bubbleSlot();
  const configured=render(topActions);
  expect(configured.props.testID).toBe("rossi-top-tools");
  const slotType=(shell.inlineSlot() as any).type;
  const slot=render(find(configured,slotType));
  expect(find(slot,"DragTarget").props.item.avatarUrl).toBe("file:///sample/cover.jpg");
  expect(find(slot,"Bubble").props.item.displayTitle).toContain(title);
  expect(find(slot,"Bubble").props.item.rossiBadge).toBe("book");
  expect(shell.chrome.bubbleTop(false)).toBeNull();
  expect(shell.Rail().props.when).toBeFalse();
  hidden.set(true);
  expect(find(render(topActions),slotType)).toBeUndefined();
  expect(shell.inlineSlot()).toBeNull();
  expect(shell.Rail().props.when).toBeTrue();
  hidden.set(false);
  compact.set(true);
  placement.set("inBottomDock");
  expect(shell.dockSlot()).toBeTruthy();
  expect(shell.inlineSlot()).toBeNull();
  placement.set("floatingAboveDock");
  expect(shell.chrome.bubbleFloating(false)).toBeTruthy();
  placement.set("inTopBar");
  find(slot,"bubble.list").props.onPress();
  expect(find(stage(),"Scroll")).toBeDefined();
  find(stage(),"Bubble").props.onSelect(id);
  const island=render(find(stage(),AppBubbleIsland));
  expect(island.props.testID).toBe("bubble-island");
  expect(island.props.accessibilityLabel).toContain(title);
  render(find(stage(),"rossi-dock")).props.onPress();
  expect(pages.view().active).toBe(id);
  expect(shell.count()).toBe(0);
  expect(find(stage(),"If").props.when).toBeFalse();
  const restored=render(find(panel(workspace(true)),RossiComicPage));
  const dockedHost=find(restored,"If").props.children();
  expect(dockedHost.props.inspector).toBe(before);
  expect(dockedHost.props.activePage()).toBe(2);
  const dockedDetail=find(render(dockedHost),PtiloImageDetailPage);
  find(render(render(dockedDetail)),PtiloDetailSpatialLayout).props.toolbar.props.onPopDetail();
  expect(pages.view().floating).toBe(id);
  expect(shell.back()).toBeTrue();
  rossi.set(false);
  expect(shell.count()).toBe(0);
  rossi.set(true);
  find(render(shell.inlineSlot()),"Bubble").props.onDismiss(id);
  expect(shell.count()).toBe(0);
  expect(handles.size).toBe(0);
  expect(events.filter(e=>e==="open")).toHaveLength(1);
  expect(calls).toEqual(["source/getComicDetail/42","source/getPreview/42"]);
});

test("Rossi settings change the attached page and preview without detaching or overwriting a different source",async()=>{
  const values=new Map<string,string>();
  let writes=0;
  const store={
    stringValue:(key:string,fallback:string)=>values.get(key) ?? fallback,
    async setSettingValue(key:string,value:unknown){writes++;values.set(key,JSON.stringify(value));},
  };
  const layouts=createRossiDetailLayouts(store);
  const {pages,workspace,panel,calls}=setup(true,layouts);
  const root=panel(workspace(true));
  const book=render(find(root,RossiComicPage));
  await Bun.sleep(0);flush();
  const host=find(book,"If").props.children();
  const detail=find(render(host),PtiloImageDetailPage);
  detail.props.artwork={...detail.props.artwork,tags:[{label:"sample"}],pageCount:24};
  const layout=find(render(render(detail)),PtiloDetailSpatialLayout);
  const rows=()=>layout.props.header().props.children.filter((n:any)=>n?.type==="Module"||n?.type==="Chapters")
    .map((n:any)=>n.props.moduleId ?? n.type);
  expect(rows()).toEqual(["Chapters","tags"]);
  expect(layout.props.order()).not.toContain("tags");
  expect(find(layout.props.header(),"Chapters").props.compact).toBeTrue();
  layout.props.toolbar.props.onOpenInspector("customize");
  const settings=()=>render(find(find(layout.props.header(),"Inspector").props.content,RossiDetailSettings));
  const slider=find(settings(),"rossi-preview-height");
  expect(slider.props.value).toBe(28);
  slider.props.onChange({value:35});
  expect(writes).toBe(0);
  expect(find(render(layout),"detail-spatial-media").props.style.maxHeight).toBe(280);
  slider.props.onChangeEnd({value:35});
  expect(writes).toBe(1);
  expect(layouts.read("other").previewPercent).toBe(35);
  find(settings(),"rossi-tags-first").props.onPress();
  expect(rows()).toEqual(["tags","Chapters"]);
  find(settings(),"rossi-independent").props.onChange({checked:true});
  find(settings(),"rossi-fullscreen").props.onChange({checked:true});
  expect(pages.fullscreenDetail()).toBeTrue();
  expect(pages.view().floating).toBeNull();
  expect(pages.view().fullscreen).toBeFalse();
  expect(find(panel(workspace(true)),"rossi-panel-header")).toBeUndefined();
  expect(find(panel(workspace(true)),"rossi-panel-body").props.style.top).toBe(0);
  expect(find(workspace(false),"Panel").props.visible).toBeFalse();
  expect(layouts.read("other").fullscreen).toBeFalse();
  expect(createRossiDetailLayouts(store).read("source")).toMatchObject({fullscreen:true,tagsFirst:true,previewPercent:35});
  find(settings(),"rossi-independent").props.onChange({checked:false});
  expect(pages.fullscreenDetail()).toBeFalse();
  expect(find(panel(workspace(true)),"rossi-panel-header")).toBeDefined();
  find(settings(),"rossi-independent").props.onChange({checked:true});
  expect(pages.fullscreenDetail()).toBeTrue();
  pages.send({op:"detach",id});
  const floating=render(find(panel(workspace(true,true,true)),RossiComicPage));
  const next=find(render(find(floating,"If").props.children()),PtiloImageDetailPage);
  expect(next.props.detached).toBeTrue();
  const bubble=find(render(render(next)),PtiloDetailSpatialLayout);
  bubble.props.toolbar.props.onOpenInspector("customize");
  const controls=find(find(bubble.props.header(),"Inspector").props.content,RossiDetailSettings);
  expect(find(render(controls),"rossi-fullscreen")).toBeUndefined();
  expect(pages.fullscreenDetail()).toBeFalse();
  expect(calls.filter(c=>c.includes("getComicDetail"))).toHaveLength(1);
});
