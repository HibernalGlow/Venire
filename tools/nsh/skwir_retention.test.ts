// Pure Bun replay. No NSH application or native window is started.
import {beforeEach, expect, mock, test} from "bun:test";
const jsx = (type: unknown, props: any) => ({type,props});
for (const name of ["react/jsx-dev-runtime","nsh/jsx-dev-runtime","nsh/jsx-runtime"]) {
  mock.module(name,()=>({jsxDEV:jsx,jsx,jsxs:jsx,Fragment:"Fragment"}));
}
function signal<T>(value:T) {
  return Object.assign(()=>value,{
    set:(v:T)=>{value=v;},update:(change:(v:T)=>T)=>{value=change(value);},
  });
}
function computed<T>(read:(prev?:T)=>T){
  let previous:T|undefined;
  return ()=>previous=read(previous);
}
const platform={os:"macos",name:"macos"};
Object.assign(globalThis,{If:"If"});
mock.module("nsh",()=>({
  signal,computed,platform,View:"View",Text:"Text",Image:"Image",Scroll:"Scroll",nativeComponent:(name:string)=>name,
  effect:(fn:Function)=>fn(),untracked:(fn:Function)=>fn(),cleanup(){},
}));
let roots=0, scans=0, resets=0, scrolls=0, opens=0;
let directory:(result:unknown)=>void;
mock.module("venire-wulfperl-native",()=>({WulfperlBridge:{}}));
mock.module("venire-skwir-native",()=>({SkwirNative:{available:()=>true}}));
mock.module("../../nsh/workbench/src/MobileSiteChrome",()=>({
  SiteScroll:"SiteScroll",SiteTitle:"SiteTitle",SiteTitleWorkspaceAnchor:"Anchor",
  SiteChrome:()=>({reset(){resets++},onScroll(){scrolls++}}),
}));
mock.module("../../nsh/workbench/src/PtiloReaderHost",()=>({readerLayerVisible:()=>false,PtiloReaderHost:"ReaderHost"}));
mock.module("../../nsh/workbench/src/WulfperlSkwirReaderPane",()=>({WulfperlSkwirReaderPane:"Reader"}));
mock.module("nsh/base",()=>({Input:"Input"}));
mock.module("../../nsh/packages/venire-ui/src/components/icons/VenireGlyph",()=>({VenireGlyph:"Glyph"}));
mock.module("../../nsh/packages/venire-ui/src/tokens/venire_theme",()=>({VENIRE_EXPRESSIVE_SURFACES:{}}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive",()=>({
  useVenireExpressiveTheme:()=>()=>({colors:{}}),
}));
mock.module("../../nsh/workbench/src/rossiBackend",()=>({
  loadRossiShelf:()=>({rows:[]}),recordBreezeReadingProgress(){opens++},
}));
mock.module("../../nsh/workbench/src/wulfperlBackend",()=>({
  getWulfperlStatus:()=>({available:true,skwirEnabled:true}),
  fetchAvailableRoots:async()=>{roots++;return [{kind:"folder",path:"/Pictures"}];},
  listLocalDirectory:()=>{scans++;return new Promise(resolve=>{directory=resolve;});},
  fetchSkwirTagIndex:async()=>({facets:[]}),editLocalTag(){},openWulfperlSource(){},
}));
// Leave the actual route, Skwir workspace, search controls and file filtering in place.
for (const page of ["PtiloDiscoverPage","PtiloFollowingPage","PtiloLibraryPage","PtiloMePage",
  "PtiloRecommendPage","PtiloQuickReviewShellPage","PtiloSettingsPage"]) {
  mock.module("../../nsh/workbench/pages/"+page,()=>({[page]:page}));
}
mock.module("../../nsh/workbench/pages/rossi/RossiWorkspaceHost",()=>({RossiWorkspaceHost:"Rossi"}));
mock.module("../../nsh/workbench/PtiloSearchBoardView",()=>({PtiloSearchBoardView:"Search"}));
for (const [name,exports] of Object.entries({
  DownloadWorkspace:{DownloadWorkspace:"Downloads"},quillMedia:{quillMedia:null},
  rossiDownloads:{bindRossiDownloadAutomationStore(){},registerRossiDownloads(){}},
  SettingWidgets:{BoardSettings:{Provider:"Provider"}},WidgetStatsPage:{WidgetStatsPage:"Stats"},
  "ptilo/readerLaunch":{artworkReaderLaunch:null},ptiloBackend:{fetchArtworkDetail:null},
  QuillTelegramTabView:{QuillTelegramTabView:"Telegram"},rossiArtwork:{asArtwork:null},
  appFallbackData:{FALLBACK_COVERS:[]},
  ptiloDownloadQueue:{EMPTY_DOWNLOAD_QUEUE_SNAPSHOT:{},fetchLiveDownloadQueue:null,retryFailedDownloadTasks:null},
})) mock.module("../../nsh/workbench/src/"+name,()=>exports);
const {AppWorkspacePages}=await import("../../nsh/workbench/src/AppWorkspacePages");
const {WulfperlSkwirBrowserPane}=await import("../../nsh/workbench/src/WulfperlSkwirSections");
const skwir=await import("../../nsh/workbench/WulfperlSkwirTabView");
const render=(active:()=>boolean)=>skwir.WulfperlSkwirTabView({
  compact:false,isDark:()=>false,onToggleTheme(){},active,
});
function find(tree:any,type:unknown):any {
  if (!tree || typeof tree!=="object") return;
  if (tree.type===type) return tree.props;
  if (tree.type==="If") {
    const branch=tree.props.when?tree.props.children:tree.props.else;
    return find(typeof branch==="function"?branch():branch,type);
  }
  for(const child of Array.isArray(tree)?tree:[tree.props?.children]){
    const match=find(child,type);
    if (match) return match;
  }
}
beforeEach(()=>{
  roots=scans=resets=scrolls=opens=0;
  platform.name="macos";
});

test("a native query cannot be overwritten by a late fallback default directory",async()=>{
  const native=find(render(()=>true),"dev.venire/skwir");
  native.onEvent({type:"ready",location:"/library"});
  native.onEvent({type:"location",location:"query:forest"});
  await Bun.sleep(0);
  expect([roots,scans]).toEqual([0,0]);
});

test("a parked browser cannot scroll the active page or launch a reader",()=>{
  const active=signal(true);
  const native=find(render(active),"dev.venire/skwir");
  active.set(false);
  native.onEvent({type:"scroll",offsetY:140});
  native.onEvent({type:"location",location:"/library"});
  native.onEvent({type:"open",source:"/library/a.cbz"});
  expect([resets,scrolls,opens]).toEqual([0,0,0]);
  active.set(true);
  native.onEvent({type:"scroll",offsetY:170});
  native.onEvent({type:"open",source:"/library/b.cbz"});
  expect([scrolls,opens]).toEqual([1,1]);
});

test("first visit mounts once across sidebar and workspace changes, disabling releases it",()=>{
  const selectedNav=signal("rossi:discover"), skwirEnabled=signal(true), isRossiWorkspace=signal(true);
  const slot=skwir.createSkwirMount({selectedNav,skwirEnabled,isRossiWorkspace});
  expect(slot.mounted()).toBe(false);
  selectedNav.set("wulfperl");
  expect(slot.mounted()).toBe(true);
  for (const page of ["rossi:discover","rossi:search","rossi:bookshelf","settings","downloads"]) {
    selectedNav.set(page);
    expect(slot.active()).toBe(false);
    expect(slot.mounted()).toBe(true);
    selectedNav.set("wulfperl");
    expect(slot.active()).toBe(true);
    expect(slot.mounted()).toBe(true);
  }
  isRossiWorkspace.set(false);
  expect(slot.active()).toBe(false);
  expect(slot.mounted()).toBe(true);
  skwirEnabled.set(false);
  expect(slot.mounted()).toBe(false);
  skwirEnabled.set(true);
  expect(slot.mounted()).toBe(false);
});

test("a fallback directory completing in the background uses the existing query on return",async()=>{
  platform.name="gpui";
  const active=signal(true);
  const browser=find(render(active),WulfperlSkwirBrowserPane);
  await Bun.sleep(0);
  const pane=WulfperlSkwirBrowserPane(browser);
  const input=find(pane,"Input");
  input.onChange({value:"forest"});
  active.set(false);
  input.onChange({value:""});
  expect(find(pane,"SiteScroll").onScroll()).toBe(false);
  const entries=["forest.jpg","lake.jpg"].map(name=>({name,path:"/Pictures/"+name,tags:[],isImage:true}));
  directory({path:"/Pictures",entries});
  await Bun.sleep(0);
  active.set(true);
  expect(browser.items().map((entry:any)=>entry.name)).toEqual(["forest.jpg"]);
  input.onChange({value:""});
  expect(browser.items()).toEqual(entries);
  expect([roots,scans]).toEqual([1,1]);
});

test("the shell routes repeated sidebar switches to the original loaded browser",async()=>{
  platform.name="gpui";
  const selectedNav=signal("rossi:discover");
  const shell=()=>AppWorkspacePages({
    compact:false,selectedNav,skwirEnabled:()=>true,isRossiWorkspace:()=>true,
    isDark:()=>false,sharedStore:{resolvedLocale:()=>"zh",resolveThemeSeedConfig:()=>({})},
  } as any);
  const cold=shell();
  expect(find(cold,skwir.WulfperlSkwirTabView)).toBeUndefined();
  expect(find(cold,"Rossi")).toBeDefined();
  selectedNav.set("wulfperl");
  const workspace=shell();
  expect(find(workspace,"Rossi")).toBeUndefined();
  const props=find(workspace,skwir.WulfperlSkwirTabView);
  const browser=find(skwir.WulfperlSkwirTabView(props),WulfperlSkwirBrowserPane);
  await Bun.sleep(0);
  directory({path:"/Pictures",entries:["rose","blue"].map(name=>({name,tags:[]}))});
  await Bun.sleep(0);
  const input=find(WulfperlSkwirBrowserPane(browser),"Input");
  input.onChange({value:"rose"});
  for (let i=0;i<100;i++){
    selectedNav.set(i%2?"rossi:discover":"rossi:search");
    expect(browser.active()).toBe(false);
    selectedNav.set("wulfperl");
    expect(browser.active()).toBe(true);
    expect(browser.items().map((row:any)=>row.name)).toEqual(["rose"]);
  }
  expect([roots,scans]).toEqual([1,1]);
});

test("the hidden native pane is suspended, inaccessible and ignores delayed close events",()=>{
  const active=signal(false);
  const parked=render(active) as any;
  expect(parked.props.accessibilityElementsHidden).toBe(true);
  expect(parked.props.style.display).toBe("none");
  const native=find(parked,"dev.venire/skwir");
  expect(native.suspended).toBe(true);
  expect(native.style.pointerEvents).toBe("none");
  native.onEvent({type:"close"});
  active.set(true);
  native.onEvent({type:"scroll",offsetY:100});
  expect(scrolls).toBe(1);
});
