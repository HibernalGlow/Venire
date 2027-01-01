// Run separately under Bun. No application or native window is started.
import { afterEach, expect, mock, test } from "bun:test";
import { openReaderSession, type RossiReaderFacade } from "../../nsh/packages/reader-kit/src/rossi/rossi_native_session";

function signal<T>(value: T) {
  return Object.assign(() => value, {
    set(next: T) { value = next; },
    update(change: (previous: T) => T) { value = change(value); },
  });
}
function computed<T>(read: (prev?: T) => T) {
  let value = read();
  return () => value = read(value);
}
const jsx = (type: unknown, props: unknown) => ({type, props});
for (const name of ["react/jsx-dev-runtime","nsh/jsx-dev-runtime","nsh/jsx-runtime"]) {
  mock.module(name, () => ({jsxDEV:jsx, jsx, jsxs:jsx, Fragment:"Fragment"}));
}
const cleanups: Array<() => void> = [];
let dragScope: unknown;
let observeEffect: ((f:()=>void)=>void) | undefined;
let restore: () => void;
let progressOpens = 0;
mock.module("nsh", () => ({
  context:(initial:unknown)=>Object.assign(()=>dragScope ?? initial,{Provider:"Provider"}),
  signal, computed, batch:(f:Function)=>f(), untracked:(f:Function)=>f(),
  Text:"Text", Image:"Image", View:"View", Scroll:"Scroll", List:"List", Overlay:"Overlay",
  safeArea:()=>({top:0,bottom:0}), effect:(f:()=>void)=>observeEffect?.(f), windowSize:()=>({width:1200,height:800}),
  cleanup:(fn:()=>void)=>cleanups.push(fn),
  Storage:{getItem:()=>new Promise<void>(resolve => { restore=resolve; })},
}));
const StateFacade = {
  rossiPages: (_request:string):string => {throw Error("unexpected page action");},
  dispatch:(raw:string) => {
    if (JSON.parse(raw).payload.action === "open") progressOpens++;
    return JSON.stringify({ok:true});
  },
  getViewModel:()=>JSON.stringify({data:{reader_progress:{page:11,bookmarks:[]}}}),
};
mock.module("nsh/base",()=>({ResizablePanel:"Panel",ResizablePanelGroup:"PanelGroup",ContextMenu:"ContextMenu",MenuItem:"MenuItem",MenuSeparator:"MenuSeparator"}));
mock.module("nsh/mobile",()=>({Haptics:{impact(){}}}));
mock.module("venire-bubbles-nshm",()=>({BubblesFacade:{dragFeedback:()=> "idle"}}));
mock.module("../../nsh/workbench/src/downloadClient",()=>({}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_motion",()=>({
  configureVenireLayoutSpring(){},useVenireMotion:()=>()=>({}),buildVenireTransitionStyle:()=>({}),useVenireMotionRole:()=>()=>({}),
}));
mock.module("venire-state-nshm", () => ({StateFacade}));
mock.module("nsh-m3", () => ({Icon:"Icon", IconButton:"IconButton", Chip:"Chip", Button:"Button", Card:"Card", ButtonGroup:"Group", ButtonGroupItem:"Item"}));
mock.module("nsh-m3/icons/rounded",()=>({BOOK:"book-icon",HISTORY:"history",UPDATE:"update",EMOJI_EVENTS:"trophy",KEYBOARD_ARROW_DOWN:"down",KEYBOARD_ARROW_UP:"up",KEYBOARD_ARROW_LEFT:"left",KEYBOARD_ARROW_RIGHT:"right",DARK_MODE:"dark",SETTINGS:"settings",TUNE:"tune",SEARCH:"search",MENU_BOOK:"book",CLOSE:"close",HOME:"home",MENU_OPEN:"menu",PICTURE_IN_PICTURE:"pip",VIEW_SIDEBAR:"sidebar"}));
mock.module("../../nsh/packages/venire-ui/src/components/bubbles",()=>({VenireBubbleInlineEntry:"Bubble"}));
mock.module("../../nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceBubbleAvatar",()=>({BubbleImageResolver:{}}));
mock.module("../../nsh/workbench/src/MobileSiteChrome", () => ({
  SiteChrome:()=>null,SiteScroll:"SiteScroll", SiteTitle:"SiteTitle", SiteTitleWorkspaceAnchor:"Anchor",
}));
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n", () => ({tr:(s:string)=>s}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_theme", () => ({
  useVenireExpressiveTheme:() => () => ({colors:{outlineVariant:"#778899",error:"#990000"}}),
}));
mock.module("../../nsh/workbench/pages/rossi/RossiScene", () => ({RossiScene:"Scene", RossiScheme:"Scheme"}));
mock.module("../../nsh/packages/venire-ui/src/components/icons/VenireGlyph", () => ({AppGlyphs:{}, VenireGlyph:"Glyph"}));
mock.module("../../nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid", () => ({nextPtiloFeedLayoutMode:()=> "stream"}));
mock.module("../../nsh/workbench/src/SettingWidgets", () => ({BoardSettings:()=>null}));
mock.module("../../nsh/workbench/pages/PtiloRecommendPage", () => ({createRecommendLayout:()=>({layoutMode:()=> "masonry"})}));
mock.module("../../nsh/workbench/pages/ptilo_recommend_page_shared", () => ({ASPECT_MODE_LABELS:{},INFO_STYLE_LABELS:{}}));
mock.module("../../nsh/workbench/src/topBarZoneAdapter", () => ({TopBarConfiguredActions:"Actions",TopBarInlineSearchSlot:"Search"}));
mock.module("../../nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface",()=>({coverDetailPlayback(){}}));
mock.module("../../nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter",()=>({PtiloReaderDetailAdapter:"Adapter"}));
mock.module("../../nsh/packages/venire-ui/src/components/detail",()=>({
  createMediaDescriptor(){}, isVideoMediaUrl:()=>false, VenireUnifiedMediaSurface:"Media",
}));
mock.module("../../nsh/packages/reader-kit/src/rossi/RossiNativeReader",()=>({RossiNativeReader:"NativeReader"}));
mock.module("../../nsh/workbench/src/ptiloBackend",()=>({resolveOriginalMedia(){},resolvePtiloUgoiraPlayback(){}}));
const {PtiloReaderHost} = await import("../../nsh/workbench/src/PtiloReaderHost");
const {readerLayerVisible, acquireReaderLayer} = await import("../../nsh/workbench/src/readerLayer");
const {createWorkspaceViewport} = await import("../../nsh/workbench/src/workspaceViewport");
const {createDiscoverViewport} = await import("../../nsh/workbench/pages/rossi/discoverViewport");
const {createRossiPages} = await import("../../nsh/workbench/pages/rossi/rossiPages");
const {RossiPageRail,pluginShortName} = await import("../../nsh/workbench/pages/rossi/RossiPageRail");
const {RossiDiscoverPage} = await import("../../nsh/workbench/pages/rossi/RossiDiscoverPage");
const {RossiPluginHome} = await import("../../nsh/workbench/pages/rossi/RossiPluginHome");
const backend = await import("../../nsh/workbench/src/rossiBackend");
const ok = (data: unknown) => JSON.stringify({ok:true, data});
const shortcut = (id:string) => ({id,title:id,action:{type:"openComicList",payload:{scene:{body:{request:{fnPath:id}}}}}});
const sources = ["one","two"].map(uuid => ({
  uuid,isEnabled:true,getInfoJson:JSON.stringify({name:uuid,haveHome:true}),shortcuts:[shortcut("ranking"),shortcut("latest")],
}));
function setup(callPlugin: Function, resolvePictureFile?: Function) {
  backend.setBreezeFacadeForRuntime({
    initStorage:() => ok({}), listPlugins:() => ok({items:sources}),
    bookshelfQuery:() => ok({}), callPlugin, resolvePictureFile,
  } as unknown as Parameters<typeof backend.setBreezeFacadeForRuntime>[0]);
}
afterEach(() => {
  observeEffect = undefined;
  dragScope = undefined;
  cleanups.splice(0).reverse().forEach(dispose=>dispose());
  backend.setBreezeFacadeForRuntime(null);
});

function find(tree:any, id:string):any {
  if (!tree || typeof tree !== "object") return;
  if (tree.type === id || tree.props?.testID === id) return tree;
  if (tree.type === "ContextMenu") return find(tree.props.trigger,id);
  if (tree.type === "Actions") return find(tree.props.actions.map((props:any)=>({type:"Button",props})),id);
  if (tree.type === RossiPluginHome) return find(RossiPluginHome(tree.props), id);
  const children = tree.type === "List" ? tree.props.each.map((p:any) => tree.props.children(() => p))
    : Array.isArray(tree) ? tree : [tree.props?.children];
  for (const node of children) {
    const match = find(node,id);
    if (match) return match;
  }
}

test("Reader host protects progress restoration and ignores a late result after close", async () => {
  const shell = createWorkspaceViewport(false,readerLayerVisible);
  for (const cancel of [true,false]) {
    shell.measure(1280,820);
    expect(shell.isCompact()).toBe(false);
    let closes = 0;
    const tree = PtiloReaderHost({launch:{title:"A",source:{kind:"local",path:"/book.cbz"}},
      onClose:()=>{closes++;}});
    expect(find(tree,"ptilo-rossi-reader-loading")).toBeDefined();
    shell.measure(420,700);
    expect(readerLayerVisible()).toBe(true);
    expect(shell.isCompact()).toBe(false);
    expect(closes).toBe(0);
    if (cancel) {
      find(tree,"ptilo-rossi-reader-close-btn").props.onPress();
      expect(closes).toBe(1);
      cleanups.splice(0).reverse().forEach(dispose=>dispose());
    }
    restore();
    await Bun.sleep(0);
    expect(progressOpens).toBe(cancel ? 0 : 1);
    expect(shell.isCompact()).toBe(cancel);
    cleanups.splice(0).reverse().forEach(dispose=>dispose());
    expect(shell.isCompact()).toBe(true);
    expect(readerLayerVisible()).toBe(false);
  }
});

test("reader keeps the launching shell and progress through repeated resizes in both directions", () => {
  for (const mobile of [false,true]) {
    const shell = createWorkspaceViewport(mobile, readerLayerVisible);
    shell.measure(mobile ? 390 : 1400, 800);
    const origin = [shell.isCompact(),shell.viewportWidth(),shell.viewportHeight()];
    let opens = 0, closes = 0, current = 0;
    const facade = {open:()=>++opens, close:()=>closes++, setFit(){},zoomTo(){}} as unknown as RossiReaderFacade;
    const release = acquireReaderLayer();
    const nested = acquireReaderLayer();
    nested();
    nested();
    expect(readerLayerVisible()).toBe(true);
    const reader = openReaderSession(facade,{kind:"local",path:"/sample.cbz"})!;
    reader.receive({session:reader.session, page:11, sourcePage:11, pageCount:43}, p => current=p);
    for (const width of [1399,1395,1366,1050,761,760,759,500,0,1120,500,mobile ? 1200 : 400]) {
      shell.measure(width, width ? 700 : 0);
      // The desktop panel and compact shell own their launch separately.
      if (shell.isCompact() !== origin[0]) reader.dispose();
      expect([shell.isCompact(),shell.viewportWidth(),shell.viewportHeight()]).toEqual(origin);
      expect(reader.owns(reader.session)).toBe(true);
    }
    expect([opens,closes,current]).toEqual([1,0,11]);
    reader.dispose();
    release();
    expect(readerLayerVisible()).toBe(false);
    expect([shell.isCompact(),shell.viewportWidth(),shell.viewportHeight(),closes]).toEqual([!mobile,mobile ? 1200 : 400,700,1]);
  }
});

test("home opens second source's second tab directly, preserves pagination, scroll and in-flight work on remount", async () => {
  const calls:string[] = [];
  const searches:string[] = [];
  setup(async (id:string, fn:string, raw:string) => {
    const page = JSON.parse(raw).page;
    calls.push([id,fn,page].join("/"));
    await Bun.sleep(1);
    return ok({data:{items:[{id:"book"+page}],paging:{totalPages:2}}});
  });
  const viewport = createDiscoverViewport();
  const render = (compact:boolean) => RossiDiscoverPage({compact,viewport,onOpenPlugins(){},onOpenComic(){},
    onOpenSearch:id => searches.push(id!)});
  const home = render(false);
  find(home,"rossi-home-search-two").props.onPress();
  expect(searches).toEqual(["two"]);
  expect(calls).toEqual([]);
  find(home,"rossi-home-link-two-latest").props.onPress();
  const original = viewport.scene()!;
  for (const compact of [true,false,true,false]) expect(find(render(compact),"Scene").props.viewport).toBe(original);
  await Bun.sleep(8);
  await Promise.all([original.load(),original.load()]);
  find(render(false),"SiteScroll").props.onScroll({offset:{y:410}});
  viewport.railExpanded.set(false);
  const after = render(true);
  expect(find(after,"SiteScroll").props.contentOffset.y).toBe(410);
  expect(viewport.scene()!.result()!.items.map(b=>b.comicId)).toEqual(["book1","book2"]);
  find(after,"rossi-shortcut-tab-1").props.onPress();
  expect(calls).toEqual(["two/latest/1","two/latest/2"]);
  find(after,"rossi-refresh-current").props.onPress();
  expect(calls).toEqual(["two/latest/1","two/latest/2","two/latest/1"]);
  find(render(true),"rossi-return-home").props.onPress();
  await Bun.sleep(8);
  expect(find(render(false),"rossi-plugin-home")).toBeDefined();
  expect(viewport.scene()).toBeNull();
});

test("old bundle cannot replace a newer shortcut, including id-only function pages", async () => {
  let finish!: (v:string)=>void;
  const delayed=new Promise<string>(resolve => finish=resolve);
  const calls:string[]=[];
  setup(async (id:string,fn:string,raw:string) => {
    calls.push(id+"/"+fn);
    if(fn==="getPluginHomePagesBundle") return delayed;
    expect(JSON.parse(raw)).toEqual({id:"categories",extern:{}});
    return ok({scheme:{type:"chip-list"},data:{items:[]}});
  });
  const view=createDiscoverViewport();
  const older=view.loadPluginHome("one");
  view.openShortcut("two",{id:"categories",title:"Categories",action:{type:"openPluginFunction",payload:{id:"categories"}}});
  finish(ok({data:{tabs:[{title:"Old",scene:{fnPath:"never"}}]}}));
  await older;
  await Bun.sleep(0);
  expect(view.selectedPluginId()).toBe("two");
  expect(view.scene()!.result()!.scheme.type).toBe("chip-list");
  expect(calls).toEqual(["one/getPluginHomePagesBundle","two/getFunctionPage"]);
});

test("cover work is shared by recycled rows, failures retry and refresh uses fresh rows",async () => {
  let requests=0;
  setup(async()=>ok({}),async()=> ++requests===1 ? JSON.stringify({ok:false}) : ok({path:"/local/file"}));
  const book={...backend.normalizeComicSummary("p",{id:"book"}),coverUrl:"venire-breeze://sample"};
  expect(await backend.resolveCardCover(book)).toBe("");
  const covers=await Promise.all(Array.from({length:80},()=>backend.resolveCardCover(book)));
  expect(new Set(covers)).toEqual(new Set(["file:///local/file"]));
  expect(requests).toBe(2);
  await backend.resolveCardCover({...book});
  expect(requests).toBe(3);
});

test("retained shortcut survives returning home and remounting the compact workspace", async () => {
  const calls:string[] = [];
  const events:string[] = [];
  let route:unknown;
  let position:unknown;
  const id = "rossi-page-1";
  StateFacade.rossiPages = raw => {
    const event = JSON.parse(raw);
    if (event.op === "route") return JSON.stringify(route);
    events.push(event.op);
    if (event.op === "checkpoint") position = event.position;
    if (event.op === "open") route = event.route;
    return JSON.stringify({revision:events.length, data:{
      active:event.op === "home" ? null : id, mounted:[id],
      tabs:[{id,pluginId:"two",title:"latest (2)"}],bubbles:[],
    }});
  };
  setup(async (plugin:string, fn:string) => {
    calls.push(plugin+"/"+fn);
    return ok({data:{items:[{id:"a"}],paging:{totalPages:1}}});
  });
  const pages = createRossiPages();
  const props = {pages,compact:false,onOpenPlugins(){},onOpenComic(){},onOpenSearch(){}};
  find(RossiDiscoverPage(props),"rossi-home-link-two-latest").props.onPress();
  const viewport = pages.mount(id,"two").viewport!;
  await Bun.sleep(0);
  const rendered = RossiDiscoverPage({...props,viewport});
  expect(find(rendered,"rossi-shortcut-tabs-group")).toBeUndefined();
  expect(find(rendered,"rossi-nav-group")).toBeUndefined();
  expect(find(rendered,"rossi-source-rail")).toBeUndefined();
  expect(find(rendered,"rossi-page-title").props.children).toBe("two · latest (2)");
  find(rendered,"SiteScroll").props.onScroll(motion(210));
  const rail = (width:number) => RossiPageRail({pages,plugins:new Map(),width,icons:true,horizontal:false,
    expanded:pages.expanded() ?? true,edge:"left",onToggle:()=>pages.expanded.set(false)});
  find(rail(180),"rossi-rail-toggle").props.onPress();
  expect(pages.expanded()).toBe(false);
  expect(pages.mount(id,"two").viewport).toBe(viewport);
  find(rail(68),"rossi-home").props.onPress();
  expect(pages.owner()).toBeNull();
  pages.send({op:"select",id});
  const restored = pages.mount(id,"two").viewport!;
  expect(restored).toBe(viewport);
  expect(find(RossiDiscoverPage({...props,compact:true,viewport:restored}),"SiteScroll").props.contentOffset.y).toBe(210);
  expect(restored.scene()?.result()?.items[0].comicId).toBe("a");
  expect(events).toEqual(["open","checkpoint","home","select"]);
  expect(position).toEqual({first:1,last:1,y:210,width:400,height:4000});
  expect(calls).toEqual(["two/latest"]);
});

test("bundle failure and retry preserve the requested tab without changing bookshelf cloud", async () => {
  const calls:string[] = [];
  setup(async (_id:string, fn:string) => {
    calls.push(fn);
    if (calls.length === 2) return JSON.stringify({ok:false,error:"offline"});
    return ok({data:{tabs:[{id:"ranking"},{id:"latest"}]}});
  });
  const cloud = createDiscoverViewport(true);
  const discover = createDiscoverViewport();
  await cloud.loadPluginHome("one");
  await discover.loadPluginHome("two","latest");
  expect(discover.error()).toBe("offline");
  discover.refresh();
  await Bun.sleep(0);
  expect(discover.error()).toBe("");
  expect(discover.activeTabIdx()).toBe(1);
  expect(cloud.activeTabIdx()).toBe(0);
  expect(cloud.selectedPluginId()).toBe("one");
  expect(calls).toEqual(["getPluginCloudFavoritePagesBundle","getPluginHomePagesBundle","getPluginHomePagesBundle"]);
});

test("a remounted search restores its page, ignores loading offsets and resets on a new query", async () => {
  mock.module("../../nsh/packages/venire-ui/src/components/detail/detail_tokens",()=>({detailSchemeFromExpressiveColors:()=>({})}));
  mock.module("../../nsh/packages/venire-ui/src/components/search_workspace",()=>({
    PtiloSearchBar:"SearchBar",PtiloSearchSourceScopeStrip:"Scope",
  }));
  mock.module("../../nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters",()=>({PtiloSearchHistoryCardAdapter:"History"}));
  mock.module("../../nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchFavoriteTagsCardAdapter",()=>({PtiloSearchFavoriteTagsCardAdapter:"Tags"}));
  mock.module("../../nsh/workbench/pages/rossi/RossiFeed",()=>({RossiFeed:"Feed"}));
  const {RossiSearchPage} = await import("../../nsh/workbench/pages/rossi/RossiSearchPage");
  const requests:string[] = [];
  backend.setBreezeFacadeForRuntime({
    initStorage:()=>ok({}),bookshelfQuery:()=>ok([]),
    aggregateSearch:async (raw:string)=>{
      const request=JSON.parse(raw);
      requests.push([request.pluginIds[0],request.keyword,request.page].join("/"));
      return ok({outcomes:[{pluginId:"one",ok:true,items:[{id:"book"}]}]});
    },
  } as unknown as Parameters<typeof backend.setBreezeFacadeForRuntime>[0]);
  observeEffect = f => f();
  const saved:any[] = [];
  const position = createFeedScroll({first:4,last:4,y:810,width:400,height:4000},()=>true,p=>!!saved.push(p));
  const tree = RossiSearchPage({scroll:position,source:sources[0] as any,compact:true,
    search:()=>({keyword:"flowers",pluginId:"one"}),onOpenComic(){},onSearch(){}});
  const props = find(tree,"SiteScroll").props;
  expect(props.contentOffset.y).toBe(810);
  expect(props.onScroll(motion(0))).toBe(false);
  await Bun.sleep(0);
  expect(requests).toEqual(["one/flowers/4"]);
  expect(saved).toHaveLength(0);
  const bar = find(tree,"SearchBar").props;
  bar.onQueryChange("birds");
  bar.onSubmit();
  await Bun.sleep(0);
  expect(requests).toEqual(["one/flowers/4","one/birds/1"]);
  expect(saved).toEqual([{first:1,last:1,y:0,width:0,height:0}]);
});

test("desktop and compact home issue one immediate open for each press, including repeats and non-list routes", async () => {
  mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_motion",()=>({
    configureVenireLayoutSpring(){},useVenireMotion:()=>()=>({}),buildVenireTransitionStyle:()=>({}),useVenireMotionRole:()=>()=>({}),
  }));
  mock.module("../../nsh/workbench/pages/rossi/RossiComicPage",()=>({RossiComicPage:"Comic"}));
  mock.module("../../nsh/workbench/pages/rossi/RossiPluginsPage",()=>({RossiPluginsPage:"Manage"}));
  mock.module("../../nsh/workbench/pages/rossi/RossiPluginForm",()=>({RossiPluginForm:"Settings"}));
  mock.module("../../nsh/workbench/pages/rossi/RossiSearchPage",()=>({RossiSearchPage:"SearchPage"}));
  Object.assign(globalThis,{If:"If",Each:"Each"});
  try {
    const {RossiDiscoverWorkspace} = await import("../../nsh/workbench/pages/rossi/RossiDiscoverWorkspace");
    const calls:string[] = [];
    const links = [
      {id:"web",title:"Web",action:{type:"openWeb",payload:{url:"https://example.org/"}}},
      {id:"cloud",title:"Cloud",action:{type:"openCloudFavorite"}},
      {id:"function",title:"Categories",action:{type:"openPluginFunction",payload:{id:"categories"}}},
      {id:"comic",title:"Book",action:{type:"openComicInfo",payload:{comicId:"42",title:"A"}}},
      {id:"search",title:"Tag",action:{type:"openSearch",payload:{keyword:"sun",extern:{mode:"a"}}}},
    ];
    backend.setBreezeFacadeForRuntime({
      initStorage:()=>ok({}),bookshelfQuery:()=>ok({}),
      listPlugins:()=>ok({items:[{...sources[0],shortcuts:[...sources[0].shortcuts,...links]},sources[1]]}),
      callPlugin:(_:string,method:string)=>{calls.push(method);throw Error("Unexpected plugin call");},
    } as unknown as Parameters<typeof backend.setBreezeFacadeForRuntime>[0]);
    for (const compact of [false,true]) {
      const actions:any[] = [];
      StateFacade.rossiPages = raw => {
        actions.push(JSON.parse(raw));
        return JSON.stringify({revision:actions.length,data:{mounted:[],active:null,tabs:[],bubbles:[]}});
      };
      const unexpected = () => {throw Error("left discover");};
      const tree = RossiDiscoverWorkspace({compact, pages:createRossiPages(), detailHost:{} as never,
        onOpenComic:unexpected});
      expect(!!find(tree,"PanelGroup")).toBe(!compact);
      const home = RossiDiscoverPage(find(tree,RossiDiscoverPage as any).props);
      expect(find(home,"rossi-source-rail")).toBeUndefined();
      expect(actions.shift().op).toBe("reconcile");
      for (const key of ["link-one-ranking","link-one-latest","link-one-ranking","link-one-cloud",
        "link-one-function","link-one-comic","link-one-search","settings-two","search-two","browse-two","search","manage","link-one-web"]) {
        const count = actions.length;
        find(home,"rossi-home-" + key).props.onPress();
        expect(actions.length).toBe(count+1);
        expect(actions.at(-1).op).toBe("open");
      }
      expect(actions.map(e=>e.route.kind)).toEqual(["shortcut","shortcut","shortcut","shortcut","shortcut",
        "comic","search","settings","search","bundle","search","manage","web"]);
      expect(actions[0]).toEqual(actions[2]);
      expect(actions[1].route.action.payload.scene.body.request.fnPath).toBe("latest");
      expect(actions[5].route.comicId).toBe("42");
      expect(actions[6].route.externArgs).toEqual({mode:"a"});
      expect(actions[8].pluginId).toBe("two");
      expect(actions[10].pluginId).toBe("");
      expect(calls).toEqual([]);
    }
  } finally {
    Reflect.deleteProperty(globalThis,"Each");
    Reflect.deleteProperty(globalThis,"If");
  }
});

test("dynamic bundle links start at the selected page without fetching the first scene", async () => {
  const calls:string[] = [];
  setup(async (_id:string, method:string) => {
    calls.push(method);
    return ok({data:{items:[],hasReachedMax:true}});
  });
  const pages = createRossiPages();
  const id = "rossi-page-9";
  const events:any[] = [];
  StateFacade.rossiPages = raw => {
    const e = JSON.parse(raw);
    if (e.op === "route") return JSON.stringify(events[0].route);
    events.push(e);
    return JSON.stringify({revision:events.length,data:{
      tabs:[{id,title:"Latest",pluginId:"one"}],bubbles:[],active:id,mounted:[id],
    }});
  };
  const tab = {title:"Latest",id:"latest",isScene:true,scene:{fnPath:"recent"},pageScheme:{},pageData:{},
    headerActions:[{title:"More",action:{type:"openCloudFavorite"}}]};
  pages.openTab("one",tab);
  expect(events[0].route).toEqual({kind:"bundle",tabId:"latest"});
  const viewport = pages.mount(id,"one").viewport!;
  await Bun.sleep(0);
  const tree = RossiDiscoverPage({pages,viewport,compact:false,onOpenPlugins(){},onOpenComic(){},onOpenSearch(){}});
  expect(find(tree,"rossi-home-tabs-group")).toBeUndefined();
  expect(find(tree,"rossi-page-title").props.children).toBe("one · Latest");
  expect(find(tree,"rossi-search-source")).toBeDefined();
  const withField=RossiDiscoverPage({pages,viewport,compact:false,onOpenPlugins(){},onOpenComic(){},onOpenSearch(){},
    sharedStore:{resolveTopBarConfigForPage:()=>({showSearchBox:true})} as never});
  expect(find(withField,"rossi-search-source")).toBeUndefined();
  expect(find(withField,"Search").props.zoneConfig().showSearchBox).toBeTrue();
  expect(calls).toEqual(["recent"]);
  find(tree,"rossi-plugin-header-action-0").props.onPress();
  expect(events.at(-1)).toMatchObject({op:"open",pluginId:"one",route:{kind:"shortcut",action:{type:"openCloudFavorite"}}});
});

test("page rail connects cover selection, drop location, keyboard and detach for both axes", () => {
  const tabs = ["one","two"].map(id=>({id,title:id,pluginId:"one",cover:"file:///"+id,detached:false}));
  for (const horizontal of [false,true]) {
    const events:any[] = [];
    const pages = createRossiPages();
    StateFacade.rossiPages = raw => {
      events.push(JSON.parse(raw));
      return JSON.stringify({revision:events.length,data:{tabs,mounted:["one","two"],active:"two",bubbles:[]}});
    };
    pages.send({op:"view"});
    const rail = RossiPageRail({pages,plugins:new Map(),width:160,icons:true,horizontal,edge:horizontal?"top":"left",expanded:true,onToggle(){}});
    const list = find(rail,"rossi-open-pages");
    expect(list.props.horizontal).toBe(horizontal);
    const row = list.props.children(()=>tabs[0]);
    const cover = find(row.type(row.props),"rossi-cover-one");
    expect(find(cover,"Image").props.src).toBe("file:///one");
    expect(find(cover,"Image").props.style.objectFit).toBe("contain");
    expect(find(cover,"rossi-title-one").props.children).toBe("one");
    expect(cover.props.canDrop("one")).toBe(false);
    expect(cover.props.canDrop("two")).toBe(true);
    expect(cover.props.canDrop("home")).toBe(false);
    cover.props.onDrop({value:"two",x:20,y:80,width:100,height:100});
    expect(events.at(-1)).toEqual({op:"move",id:"two",target:"one",after:!horizontal});
    const select = find(cover,"rossi-select-one");
    select.props.onKeyDown({key:"ArrowRight",modifiers:{shift:true}});
    expect(events.at(-1)).toEqual({op:"move",id:"one",target:"two",after:true});
    select.props.onPress();
    expect(events.at(-1)).toEqual({op:"select",id:"one"});
    find(rail,"rossi-detach").props.onPress();
    expect(events.at(-1)).toEqual({op:"detach",id:"two"});
    find(cover,"rossi-close-one").props.onPress();
    expect(events.at(-1)).toEqual({op:"close",id:"one"});
  }
});


test("same image gets different type markers, one active close and adjacent pinned controls",async()=>{
  const {RossiPageAvatar}=await import("../../nsh/packages/venire-ui/src/components/bubbles/RossiPageAvatar");
  const tabs=["book","ranking","recent","latest"].map(badge=>({
    id:badge,badge,pluginId:"one",cover:"file:///same",title:"Title "+badge,detached:false,
  }));
  const events:any[]=[];
  StateFacade.rossiPages=raw=>{
    events.push(JSON.parse(raw));
    return JSON.stringify({revision:events.length,data:{tabs,active:"recent",mounted:[],bubbles:[]}});
  };
  const pages=createRossiPages();
  pages.send({op:"view"});
  for(const horizontal of [true,false]){
    const rail=RossiPageRail({pages,plugins:new Map(),horizontal,edge:horizontal?"top":"left",width:60,
      expanded:false,icons:true,onToggle(){}});
    const pinned=find(rail,"rossi-pinned");
    expect(pinned.props.children.map((v:any)=>v.props.testID)).toEqual(["rossi-home","rossi-reader"]);
    for(const button of pinned.props.children)expect(button.props.style).toMatchObject({height:44,minWidth:44});
    const list=find(rail,"rossi-open-pages");
    expect(list.props.estimatedItemSize).toBe(50);
    const icons=tabs.map(tab=>{
      const node=list.props.children(()=>tab);
      const cover=node.type(node.props);
      const select=find(cover,"rossi-select-"+tab.id);
      expect(find(select,"Text")).toBeUndefined();
      expect(select.props.tooltip).toContain(tab.title);
      const circle=RossiPageAvatar(find(cover,RossiPageAvatar as any).props);
      expect(find(circle,"Image").props.src).toBe("file:///same");
      expect(find(circle,"rossi-circle-"+tab.id).props.style.borderWidth).toBe(tab.id==="recent"?3:1);
      return find(find(circle,"rossi-badge-"+tab.id),"Icon").props.source;
    });
    expect(icons).toEqual(["book-icon","trophy","history","update"]);
    find(rail,"rossi-close-active").props.onPress();
    expect(events.at(-1)).toEqual({op:"close",id:"recent"});
  }
});

test("cover labels use the same source abbreviations as Flutter", () => {
  expect(["绅士漫画","e-hentai","BikaACG","😀Web",""].map(pluginShortName)).toEqual(["绅士","eh","Bik","😀We",""]);
});

test("the pinned Reader survives book closure, a different open and an out-of-order response", () => {
  const pages=createRossiPages();
  let readerTicket=0,readerActive=false,readerPage:number|undefined,revision=0;
  const events:string[]=[];
  StateFacade.rossiPages=raw=>{
    const e=JSON.parse(raw);
    events.push(e.op);
    if(e.op==="beginReading")readerTicket++;
    if(e.op==="startReader"){readerActive=true;readerPage=undefined;readerTicket++;}
    if(e.op==="suspendReader"){readerActive=false;readerPage=e.page;readerTicket++;}
    if(e.op==="resumeReader")readerActive=true;
    return JSON.stringify({revision:++revision,data:{mounted:[],tabs:[],bubbles:[],readerActive,readerTicket,readerPage}});
  };
  pages.send({op:"view"});
  const {reader}=pages;
  const old=reader.begin()!,latest=reader.begin()!;
  const book={title:"Book",source:{kind:"local" as const,path:"a.cbz"},requested:2};
  reader.start(latest,book);
  reader.start(old,{...book,title:"Late"});
  expect(reader.launch()?.title).toBe("Book");
  reader.close(16);
  pages.send({op:"close",id:"book-a"});
  pages.open("new","Book B",{kind:"comic",comicId:"b"});
  for(const horizontal of [true,false]){
    const rail=RossiPageRail({pages,plugins:new Map(),horizontal,width:60,icons:true,edge:horizontal?"top":"left",expanded:false,onToggle(){}});
    expect(find(rail,"rossi-home")).toBeDefined();
    find(rail,"rossi-reader").props.onPress();
    expect(reader.active()).toBeTrue();
    expect(reader.launch()).toMatchObject({title:"Book",requested:16});
    reader.close(16);
  }
  expect(events.filter(e=>e==="startReader")).toHaveLength(1);
});

test("actual Rossi home puts the cover list below its header or on the chosen edge",async()=>{
  Object.assign(globalThis,{If:"If",Each:"Each"});
  try {
    setup(()=>{throw Error("unexpected request");});
    const {RossiDiscoverWorkspace}=await import("../../nsh/workbench/pages/rossi/RossiDiscoverWorkspace");
    StateFacade.rossiPages=()=>JSON.stringify({revision:1,data:{mounted:[],active:null,tabs:[],bubbles:[]}});
    for(const edge of ["auto","top","bottom","left","right"]){
      const store={resolveTopBarConfigForPage:()=>({rossiPageEdge:edge,topBarActions:[]}),bubblePlacement:()=>"inTopBar"};
      const pages=createRossiPages();
      const workspace=()=>RossiDiscoverWorkspace({compact:true,pages,sharedStore:store as never,onOpenComic(){}});
      const tree=workspace();
      const page=RossiDiscoverPage(find(tree,RossiDiscoverPage as any).props);
      const home=RossiPluginHome(find(page,RossiPluginHome as any).props);
      const header=home.props.children[0];
      expect(header.type).toBe("SiteTitle");
      const top=edge==="top" || edge==="auto";
      expect(!!find(home,RossiPageRail as any)).toBe(top);
      if(top)expect(home.props.children[1].type).toBe(RossiPageRail);
      const group=find(tree,"PanelGroup");
      expect(!!group).toBe(edge==="left" || edge==="right");
      if(group)expect(group.props.children[edge==="left"?0:2].props.fixed).toBeTrue();
      if(edge==="bottom")expect(find(tree,RossiPageRail as any).props.horizontal).toBeTrue();
      const bar=(root:any)=>{
        const node=top?find(RossiDiscoverPage(find(root,RossiDiscoverPage as any).props),RossiPageRail as any)
          :find(root,RossiPageRail as any);
        return RossiPageRail(node.props);
      };
      const directions:any={top:["down","up"],bottom:["up","down"],left:["right","left"],right:["left","right"]};
      const [open,close]=directions[top?"top":edge];
      const first=bar(tree);
      const button=find(first,"rossi-rail-toggle");
      expect(button.props.icon).toBe(open);
      if(group)expect(group.props.disabled).toBeTrue();
      else expect(first.props.style.height).toBe(56);
      button.props.onPress();
      expect(pages.expanded()).toBeTrue();
      const next=workspace();
      const expanded=bar(next);
      if(group){
        const panes=find(next,"PanelGroup");
        expect(panes.props.disabled).toBeFalse();
        expect(panes.props.children[edge==="left"?0:2].props.size).toBeGreaterThanOrEqual(144);
      } else {
        expect(expanded.props.style.height).toBeGreaterThan(56);
        expect(expanded.props.style.flexDirection).toBe(top?"column":"column-reverse");
      }
      if(top || edge==="bottom"){
        const small=RossiPageRail({pages,plugins:new Map(),horizontal:true,edge:top?"top":"bottom",
          width:160,expanded:true,shelfCover:48,icons:true,onToggle(){}});
        expect(small.props.style.height).toBe(116);
        expect(find(small,"rossi-short-tools")).toBeDefined();
        expect(find(small,"rossi-rail-toggle").props.icon).toBe(close);
      }
      const collapse=find(expanded,"rossi-rail-toggle");
      expect(collapse.props.icon).toBe(close);
      collapse.props.onPress();
      expect(pages.expanded()).toBeFalse();
      expect(find(bar(workspace()),"rossi-rail-toggle").props.icon).toBe(open);
    }
  } finally {
    Reflect.deleteProperty(globalThis,"Each");
    Reflect.deleteProperty(globalThis,"If");
  }
});

const frame = (width:number,height:number) => ({bounds:{size:{width,height}}});
const motion = (y:number,width=400,content=4000) => ({
  size:{width,height:600}, contentSize:{width,height:content}, offset:{x:0,y}, zoomScale:1,
});
const {createFeedScroll} = await import("../../nsh/workbench/pages/rossi/feedScroll");

test("rankings survive a book, zero-sized hidden layouts, reflow and a stale dock host", () => {
  const commits:any[] = [], commands:number[] = [];
  let active = true;
  const scroll = createFeedScroll(undefined,()=>active,position=>!!commits.push(position));
  const dock = scroll.bind();
  dock.onScrollDragStart();
  for (let y=1;y<=1200;y++) dock.onScroll(motion(y));
  expect(commits).toHaveLength(0);
  dock.onScrollEnd();
  dock.onMomentumEnd();
  expect(commits).toEqual([{first:1,last:1,y:1200,width:400,height:4000}]);
  active = false;
  expect(dock.onScroll(motion(0))).toBe(false);
  dock.onLayout(frame(0,0) as any);
  active = true;
  dock.scrollRef({scrollTo:({y}:any)=>commands.push(y)} as any);
  dock.onContentLayout(frame(400,200) as any);
  dock.onLayout(frame(400,600) as any);
  dock.onScroll(motion(0,400,200));
  expect(commands).toEqual([]);
  dock.onContentLayout(frame(400,4000) as any);
  expect(commands).toEqual([1200]);
  dock.onScroll(motion(1200));
  dock.onLayout(frame(800,600) as any);
  dock.onContentLayout(frame(800,2000) as any);
  expect(commands.at(-1)).toBe(600);
  dock.onScroll(motion(600,800,2000));
  dock.onScrollEnd();
  const bubble = scroll.bind();
  dock.onWheel();
  expect(dock.onScroll(motion(3))).toBe(false);
  expect(bubble.contentOffset.y).toBe(1200);
  bubble.onScroll(motion(0));
  bubble.onScrollEnd();
  expect(commits).toHaveLength(1);
  bubble.onWheel();
  expect(bubble.onScroll(motion(0))).toBe(true);
  bubble.onScrollEnd();
  expect(commits.at(-1).y).toBe(0);
});

test("evicted ranking resumes its jumped range, retries only the missing page and ignores old hosts", async () => {
  const calls:number[] = [];
  let saved:any;
  const id = "ranking";
  let revision = 0;
  StateFacade.rossiPages = raw => {
    const e = JSON.parse(raw);
    if (e.op === "route") return JSON.stringify({kind:"shortcut",action:shortcut("ranking").action});
    if (e.op === "checkpoint") { saved=e.position; return JSON.stringify({revision:++revision}); }
    const hidden = e.op === "home";
    return JSON.stringify({revision:++revision,data:{tabs:[{id,pluginId:"one",title:"Ranking",position:saved}],
      active:hidden ? null : id, mounted:hidden ? [] : [id], bubbles:[]}});
  };
  let offline = false;
  setup(async (_plugin:string,_fn:string,raw:string) => {
    const page = JSON.parse(raw).page;
    calls.push(page);
    if (offline && page === 6) return JSON.stringify({ok:false,error:"offline"});
    return ok({data:{items:[{id:"book"+page}],paging:{totalPages:10}}});
  });
  const pages = createRossiPages();
  pages.send({op:"view"});
  const original = pages.mount(id,"one").viewport!;
  await Bun.sleep(0);
  expect(await original.scene()!.jumpToPage(5)).toBe(true);
  await original.scene()!.load();
  const old = original.scroll.bind();
  old.onScroll(motion(2134));
  pages.home();
  expect(saved).toEqual({first:5,last:6,y:2134,width:400,height:4000});
  offline = true;
  pages.send({op:"select",id});
  const restored = pages.mount(id,"one").viewport!;
  const scene = restored.scene()!;
  const props = find(RossiDiscoverPage({compact:true,viewport:restored,pages,
    onOpenPlugins(){},onOpenSearch(){},onOpenComic(){}}),"SiteScroll").props;
  expect(props.contentOffset.y).toBe(2134);
  props.onScroll(motion(0));
  await Bun.sleep(0);
  expect(scene.error()).toContain("offline");
  expect(saved.y).toBe(2134);
  expect(old.onScroll(motion(1))).toBe(false);
  offline = false;
  await scene.retry();
  expect(calls).toEqual([1,5,6,5,6,6]);
  expect(scene.result()!.items.map(i=>i.comicId)).toEqual(["book5","book6"]);
  const commands:any[]=[];
  props.scrollRef({scrollTo:(cmd:any)=>commands.push(cmd)});
  props.onLayout(frame(400,600));
  props.children.props.onLayout(frame(400,4000));
  expect(commands).toEqual([{y:2134,animated:false}]);
  offline = true;
  expect(await scene.jumpToPage(6)).toBe(false);
  expect(restored.scroll.read().y).toBe(2134);
  expect(await scene.jumpToPage(7)).toBe(true);
  expect(saved).toEqual({first:7,last:7,y:0,width:0,height:0});
  expect(commands.at(-1)).toEqual({y:0,animated:false});
});

test("reflow corrects the proportional estimate using the same visible comic and offset within it", async () => {
  const commands:number[] = [], saved:any[] = [];
  const measureAt = (y:number) => async () => ({pagePosition:{y},bounds:{size:{height:200}}});
  const position = createFeedScroll(undefined,()=>true,p=>!!saved.push(p));
  const scroll = position.bind();
  scroll.scrollRef({measure:measureAt(80),scrollTo:({y}:any)=>commands.push(y)} as any);
  scroll.onLayout(frame(400,600) as any);
  scroll.onContentLayout(frame(400,4000) as any);
  scroll.tracker.cell(()=>"breeze:a:27")({measure:measureAt(56)} as any);
  scroll.tracker.firstVisible("breeze:a:27");
  scroll.onWheel();
  scroll.onScroll(motion(1200));
  scroll.onScrollEnd();
  await Bun.sleep(0);
  expect(saved[0].anchor).toEqual({key:"breeze:a:27",inset:24});
  const remounted = createFeedScroll(saved[0]).bind();
  remounted.contentRef({measure:measureAt(-520)} as any);
  remounted.scrollRef({scrollTo:({y}:any)=>commands.push(y)} as any);
  remounted.onLayout(frame(800,600) as any);
  remounted.onContentLayout(frame(800,2000) as any);
  expect(commands).toEqual([600]);
  remounted.tracker.cell(()=>"breeze:a:27")({measure:measureAt(155)} as any);
  await Bun.sleep(0);
  expect(commands).toEqual([600,699]);
  remounted.onContentLayout(frame(800,2010) as any);
  remounted.onScrollDragStart();
  remounted.onScroll(motion(80,800,2010));
  await Bun.sleep(0);
  expect(commands).toEqual([600,699]);
});

test("same-size activation reapplies after a native reset without creating a scroll feedback loop", () => {
  let active = true;
  let refresh!: ()=>void;
  observeEffect = f => { refresh=f; f(); };
  const commands:number[]=[];
  const position = createFeedScroll(undefined,()=>active);
  const bound = position.bind();
  bound.scrollRef({scrollTo:({y}:any)=>commands.push(y)} as any);
  bound.onLayout(frame(400,600) as any);
  bound.onContentLayout(frame(400,4000) as any);
  bound.onScrollDragStart();
  bound.onScroll(motion(1920));
  active = false;
  refresh();
  bound.onScroll(motion(0));
  bound.onScrollEnd();
  expect(commands).toEqual([]);
  active = true;
  refresh();
  expect(commands).toEqual([1920]);
  for (let i=0;i<100;i++) bound.onScroll(motion(0));
  expect(commands).toEqual([1920,1920]);
  expect(position.read().y).toBe(1920);
  bound.onScroll(motion(1920));
  bound.onScrollDragStart();
  bound.onScroll(motion(0));
  expect(position.read().y).toBe(0);
});

test("a late ranking jump cannot reset the latest list or its checkpoint", async () => {
  let release!: (v:string)=>void;
  const held = new Promise<string>(done=>{release=done;});
  setup(async (_id:string,fn:string,raw:string) => {
    if (fn === "ranking" && JSON.parse(raw).page === 8) return held;
    return ok({data:{items:[{id:fn}],paging:{totalPages:10}}});
  });
  const view=createDiscoverViewport();
  view.openShortcut("one",shortcut("ranking"));
  await Bun.sleep(0);
  const late = view.scene()!.jumpToPage(8);
  view.openShortcut("one",shortcut("latest"));
  await Bun.sleep(0);
  view.scroll.bind().onScroll(motion(1111));
  release(ok({data:{items:[{id:"stale"}]}}));
  expect(await late).toBe(false);
  expect(view.scene()?.result()?.items[0].comicId).toBe("latest");
  expect(view.scroll.read()).toEqual({first:1,last:1,y:1111,width:400,height:4000});
});

test("shared bubble drag routes a top tab swipe and dismissal separately from floating bubbles", async()=>{
  const {createBubbleDrag,BubbleDragTarget} = await import("../../nsh/packages/venire-ui/src/components/bubbles/BubbleDrag");
  const pages=createRossiPages();
  const events:any[]=[];
  const tab={id:"rank",pluginId:"one",title:"Ranking",badge:"ranking",cover:null,detached:false};
  StateFacade.rossiPages=raw=>{
    events.push(JSON.parse(raw));
    return JSON.stringify({revision:events.length,data:{tabs:[tab],active:"rank",mounted:["rank"],bubbles:[]}});
  };
  pages.send({op:"view"});
  const floating:any[]=[];
  let feedback="idle";
  const drag=createBubbleDrag({width:()=>400,height:()=>700,classify:()=>feedback,
    cycle:step=>floating.push(step),dismiss:id=>floating.push(id)});
  dragScope=drag;
  const rail=RossiPageRail({pages,plugins:new Map(),horizontal:true,edge:"top",width:400,
    expanded:false,icons:true,onToggle(){}});
  const row=find(rail,"rossi-open-pages").props.children(()=>tab);
  const target=find(row.type(row.props),BubbleDragTarget as any);
  expect(target.props.edge).toBe("down");
  const touch=(x:number,y:number)=>({identifier:0,pageX:x,pageY:y,touches:[],timestamp:80});
  const handlers=(target.type(target.props) as any).props;
  handlers.onTouchStartCapture(touch(200,30));
  feedback="next";
  handlers.onTouchEndCapture(touch(130,30));
  expect(events.at(-1)).toEqual({op:"cycleTabs",step:1});
  handlers.onTouchStartCapture(touch(200,30));
  feedback="overDropZone";
  handlers.onTouchMoveCapture(touch(200,110));
  expect(drag.preview()?.hot).toBe(true);
  handlers.onTouchCancelCapture();
  expect(events).toHaveLength(2);
  handlers.onTouchStartCapture(touch(200,30));
  handlers.onTouchEndCapture(touch(200,110));
  expect(events.at(-1)).toEqual({op:"close",id:"rank"});
  expect(floating).toEqual([]);
  drag.start({...target.props.item,workspaceId:"bubble"},"down",touch(200,30) as any);
  drag.move(touch(200,110) as any,true);
  expect(floating).toEqual(["bubble"]);
});
