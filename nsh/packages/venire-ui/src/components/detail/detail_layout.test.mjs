// Node only. Exercise TSX callbacks and persistence adapters without loading NSH.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "../../../../../migration/ptilo_ast/audit/node_modules/typescript/lib/typescript.js";

const jsx = (type, props, ...children) => ({type, ...props, children});
const signal = value => Object.assign(() => value, {set: v => { value = v; },update: fn => {value=fn(value);}});
const symbols = new Proxy({}, {get: (_, key) => key});
const bridge = {};
const modules = {
  nsh: { ...Object.fromEntries(["View","Text","Scroll","Canvas"].map(k => [k,k])),
    signal, computed: read => read, batch: run => run() },
  "venire-state-nshm": {StateFacade: bridge},
  "./freyaSharedStoreHelpers": {readNested:(obj,k)=>obj[k],writeNested:(obj,k,v)=>({...obj,[k]:v})},
  "../../i18n/nsh_i18n": {tr: key => key},
  "../expressive/expressive_theme": {useVenireExpressiveTheme: () => () => ({colors: symbols})},
  "./detail_tokens": {detailHexAlpha: c => c},
};
function load(file) {
  const {outputText} = ts.transpileModule(readFileSync(new URL(file,import.meta.url), "utf8"), {
    fileName:file, compilerOptions: {target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,
      jsx:ts.JsxEmit.React, jsxFactory:"jsx", jsxFragmentFactory:"Fragment"},
  });
  const exports = {};
  const resolve = name => modules[name] ?? modules["./" + name.split("/").pop()] ?? symbols;
  new Function("exports","require","jsx","Fragment",outputText)(exports,resolve,jsx,"Fragment");
  modules[file.replace(/\.tsx?$/,"")] = exports;
  return exports;
}
function* nodes(node) {
  if (Array.isArray(node)) {
    for (const child of node) yield* nodes(child);
  } else if (node && typeof node === "object") {
    yield node;
    yield* nodes(node.children);
  }
}
const find = (tree,id) => [...nodes(tree)].find(n=>n.testID===id);
const placement = load("./detail_zone.ts");
const contract = load("./detail_customizer_contract.ts");
const {DetailPositionMenu} = load("./DetailPositionMenu.tsx");
const tabs = load("./PtiloDetailSidebarTabsAndOrder.tsx");
const {PtiloDetailInspectorPanel} = load("./PtiloDetailInspectorPanel.tsx");
const {createDetailPresentation} = load("../../../../../workbench/src/detailPanel.ts");
const decode = contract.decodePtiloDetailCustomizerConfig;
const encode = contract.encodePtiloDetailCustomizerConfig;

test("Flutter defaults, saved scenes, hidden tool placement and malformed input", () => {
  const defaults = decode(null);
  assert.deepEqual(defaults.contextOverrides,{});
  assert.equal(defaults.globalZone.tabsStyle,"standard");
  assert.equal(defaults.globalZone.sidebarWidth,420);
  assert.equal(defaults.imageInteraction.wheelHorizontalScroll,true);
  for (const wide of [true,false]) {
    const flow = contract.resolvePtiloDetailToolbarOverflow(defaults.globalZone.toolbarActions,wide ? 1200 : 330,wide);
    assert.deepEqual(flow.primary.map(t=>t.id),["pin","bubble","layout"]);
    assert.deepEqual(flow.overflow.map(t=>t.id),["danmaku","close","customize"]);
  }
  const cfg = decode(JSON.stringify({default:{sidebarWidth:417},contexts:{
    artist:{tabsMode:"module",moduleOrder:["tags","tabs","identity"],sidebarWidth:399,
      narrowWidthFallbackStyle:"dome_expand",hiddenModules:["stats","stats"],
      toolbarActions:[{id:"close",placement:"hidden",overflowOnly:true,shaped:true}]},
    search:{tabsStyle:"selectedOnly",tabsMode:"belowImage",tabsMaxWidth:299},
  }}));
  const saved = encode(cfg);
  assert.equal(saved.version,1);
  assert.deepEqual(decode(saved),cfg);
  assert.equal(saved.contexts.artist.narrowWidthFallbackStyle,"domeSheet");
  assert.equal(saved.contexts.artist.toolbarActions[0].placement,"hidden");
  assert.equal(saved.contexts.search.tabsMaxWidth,280);
  assert.equal(contract.resolvePtiloDetailZone(cfg,"other").sidebarWidth,417);
  assert.equal(decode({globalZone:{toolbarActions:[null],moduleOrder:42,hiddenModules:42}}).globalZone.toolbarActions.length,6);
});

test("seven direct position buttons and stored projection survive reload", () => {
  const modes = {
    dockedLeft:{sidebarSide:"left"},dockedRight:{sidebarSide:"right"},
    floatingLeft:{sidebarSide:"left",sidebarPinned:false},floatingRight:{sidebarPinned:false},
    floatingCenter:{presentationStyle:"floating_center"},domeSheet:{presentationStyle:"dome_expand"},
    fullFloating:{freeFloating:true,sidebarPinned:false},
  };
  for (const [id,raw] of Object.entries(modes)) {
    const zone = decode(encode(decode({default:raw}))).globalZone;
    assert.equal(zone.position,id);
    const names = [];
    const tree = DetailPositionMenu({position:()=>id,select:name=>names.push(name)});
    const buttons = [...nodes(tree)].filter(n=>n.type==="Button");
    assert.equal(buttons.length,7);
    assert.equal(buttons.filter(n=>n.accessibilityState.selected).length,1);
    find(tree,"detail-position-"+id).onPress();
    assert.deepEqual(names,[id]);
    if (id==="domeSheet") assert.equal(placement.flutterDetailPreferences(zone)["cards.detailPresentationStyle"],"dome_expand");
  }
});

test("inspector routes scoped drags, reset, tab width, pin and overflow to Crux", () => {
  const edits=[];
  const cfg=decode({default:{},contexts:{artist:{sidebarWidth:399,tabsMode:"module"}}});
  const tree=PtiloDetailInspectorPanel({activeContextId:"artist",config:()=>cfg,scheme:()=>symbols,
    drawerWidth:()=>340,wideLayout:true,editZone:(...args)=>edits.push(args)});
  const source=find(tree,"detail-module-row-tabs");
  const dest=find(tree,"detail-module-row-tags");
  assert.equal(dest.canDrop(source.dragValue),true);
  assert.equal(dest.canDrop("detail:search:module:tabs"),false);
  assert.equal(dest.canDrop("detail:artist:tool:pin"),false);
  dest.onDrop({value:source.dragValue});
  find(tree,"detail-tool-more-pin").onPress();
  find(tree,"detail-zone-pin").onChange({checked:false});
  find(tree,"detail-tabs-mode-hover").onPress();
  find(tree,"detail-tabs-style-compact").onPress();
  find(tree,"detail-tabs-max-width").onChange({value:220});
  find(tree,"detail-footer-reset").onPress();
  assert.deepEqual(edits.map(([scope])=>scope),Array(7).fill("artist"));
  assert.deepEqual(edits.map(([,change])=>change),[
    {kind:"reorder",tool:false,id:"tabs",target:"tags"},
    {kind:"place",id:"pin",placement:"overflow"},{kind:"pin"},
    {kind:"patch",fields:{tabsMode:"hover"}},{kind:"patch",fields:{tabsStyle:"compact"}},
    {kind:"patch",fields:{tabsMaxWidth:220}},{kind:"reset"},
  ]);
  assert.equal([...nodes(tree)].find(n=>n.type==="PtiloDetailLivePreviewStage").zone().sidebarWidth,399);
});

test("tab caps apply to every mode and module reset emits only once",()=>{
  for (const style of contract.PTILO_DETAIL_TABS_STYLES) {
    assert.ok(tabs.resolveDetailTabWidth(style,280)<=280);
    assert.ok(tabs.resolveDetailTabWidth(style,120)<=120);
  }
  assert.equal(tabs.resolveDetailTabWidth("standard"),176);
  assert.equal(tabs.resolveDetailTabWidth("standard",999),280);
  assert.equal(tabs.resolveDetailTabWidth("standard",0),120);
  const calls=[];
  const tree=tabs.PtiloDetailModuleOrderCustomizer({modules:tabs.DEFAULT_DETAIL_SIDEBAR_MODULES.slice(1).reverse(),
    onChange:list=>calls.push(list),onReset:()=>calls.push([])});
  find(tree,"detail-module-order-reset").onPress();
  assert.deepEqual(calls,[tabs.DEFAULT_DETAIL_SIDEBAR_MODULES.slice(1)]);
});

test("a burst of optimistic edits keeps one pending snapshot and does not publish scoped legacy keys",async()=>{
  const saved = new Map();
  const writes = [];
  const key = "detail.toolbarCustomization";
  const store={
    snapshot:signal({}),kvCache:signal({}),
    stringValue:(k,v)=>saved.get(k) ?? v, boolValue:(_,v)=>v, numberValue:(_,v)=>v,
    hasKey:()=>false,detailModuleOrderJson:()=>undefined,
    detailCustomizerConfig:()=>decode(saved.get(key)),
    setSettingValue:(k,v)=>{saved.set(k,JSON.stringify(v));writes.push(k);return Promise.resolve();},
  };
  // The Rust integration suite exercises the reducer. Only stub wire responses here.
  bridge.detailPanel = raw => {
    const {op,config,scope,change}=JSON.parse(raw);
    if(op==="context") return JSON.stringify({output:{context:"artist"}});
    if(change.kind==="hydrate") return JSON.stringify({output:{config:decode(config)}});
    const next={...(config.contextOverrides[scope] ?? config.globalZone),...change.fields};
    return JSON.stringify({output:{config:{...config,contextOverrides:{...config.contextOverrides,[scope]:next}}}});
  };
  const errors=[];
  const view=createDetailPresentation(store,()=>"artist",e=>errors.push(e));
  for(let i=0;i<100;i++) view.resize(350+i);
  assert.equal(view.width(),449);
  view.edit("search",{kind:"patch",fields:{sidebarWidth:380}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(errors,[]);
  assert.deepEqual(writes,[key,key]);
  assert.equal(decode(saved.get(key)).contextOverrides.artist.sidebarWidth,449);
  assert.equal(decode(saved.get(key)).contextOverrides.search.sidebarWidth,380);
});

test("failed canonical save restores both mirrors and skips the global legacy writes", async()=>{
  const key="detail.toolbarCustomization";
  const initial=JSON.stringify({default:{sidebarWidth:417},contexts:{}});
  const snapshot=signal({[key]:initial});
  const kvCache=signal({[key]:initial});
  const writes=[];
  const store={
    snapshot,kvCache,stringValue:(k,v)=>kvCache()[k] ?? v,
    detailCustomizerConfig:()=>decode(kvCache()[key]),
    async setSettingValue(k,v){
      writes.push(k);
      snapshot.update(prev=>({...prev,[k]:v}));
      kvCache.update(prev=>({...prev,[k]:JSON.stringify(v)}));
      throw Error("storage unavailable");
    },
  };
  bridge.detailPanel = raw => {
    const {op,config,change}=JSON.parse(raw);
    if(op==="context") return JSON.stringify({output:{context:"artist"}});
    const result=change.kind==="hydrate" ? decode(config)
      : {...config,globalZone:{...config.globalZone,...change.fields}};
    return JSON.stringify({output:{config:result}});
  };
  const errors=[];
  const view=createDetailPresentation(store,()=>"artist",e=>errors.push(e));
  view.edit("global",{kind:"patch",fields:{sidebarWidth:517}});
  assert.equal(view.width(),517);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(writes,[key]);
  assert.equal(errors.length,1);
  assert.equal(view.width(),417);
  assert.equal(snapshot()[key],initial);
  assert.equal(kvCache()[key],initial);
});

test("both pinned and unpinned sidebars yield below 420 + 560, free windows stay free", () => {
  const {resolveSidebarModePolicy} = load("./detail_sidebar_modes_contract.ts");
  for (const mode of ["dockedLeft","dockedRight","fullFloating"]) {
    const input = {mode, expanded:true, sidebarWidth:420, availableWidth:979, sideFloating:mode==="fullFloating"};
    const result = resolveSidebarModePolicy(input);
    assert.equal(result.effectiveMode,"floatingCenter");
    assert.equal(result.requestedMode,mode);
    assert.equal(result.isFallbackActive,true);
    assert.equal(resolveSidebarModePolicy({...input,availableWidth:980}).effectiveMode,mode);
    assert.equal(resolveSidebarModePolicy({...input,autoAdaptForNarrowWidth:false}).effectiveMode,mode);
  }
  assert.equal(resolveSidebarModePolicy({mode:"fullFloating",expanded:true,availableWidth:600}).effectiveMode,"fullFloating");
});

test("selected-only tabs pass the scene width to the shared rail",()=>{
  const tree = tabs.PtiloDetailSidebarTabStrip({tabs:[{id:"one",title:"A"},{id:"two",title:"B"}],
    activeTabId:"one",tabStyle:"selectedOnly",maxTabWidth:230,bare:true});
  const rail = [...nodes(tree)].find(n=>n.railTestID==="detail-sidebar-tab-rail");
  assert.equal(rail.mode,"selectedOnly");
  assert.equal(rail.itemWidth,230);
});

test("dictionary lists virtualize all rows and delete only the confirmed service entry",async()=>{
  const source=readFileSync(new URL("./DetailDictionaryManager.tsx",import.meta.url),"utf8")
    .replace("return <Overlay", "return () => <Overlay");
  const {outputText}=ts.transpileModule(source,{fileName:"DetailDictionaryManager.tsx",compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,jsxFactory:"jsx",
  }});
  const exports={};
  const host={...modules.nsh,cleanup:()=>{},List:"List",Overlay:"Overlay",windowSize:()=>({width:800,height:640})};
  new Function("exports","require","jsx",outputText)(exports,key=>key==="nsh"?host:modules[key]??symbols,jsx);
  const entries=Array.from({length:10000},(_,i)=>({rawTag:String(i),displayName:"tag"+i,
    siteNamespace:"pawchive",subScope:i===9999?"fanbox":"other"}));
  const edits=[];
  const render=exports.DetailDictionaryManager({close:()=>{},dispatch:async input=>{
    if(input.kind==="status")return {sites:[]};
    if(input.kind==="presets")return {items:[]};
    if(input.kind==="overrides")return {items:entries};
    if(input.kind==="lookup")return {items:[entries[0]]};
    edits.push(input);
  }});
  const drain=async()=>{for(let i=0;i<10;i++)await Promise.resolve();};
  await drain();
  const field=key=>[...nodes(render())].find(n=>n.label==="detail.translation."+key);
  field("dictSite").onChange({value:""});
  assert.equal(find(render(),"dictionary-dictOverrides").disabled,true);
  field("dictSite").onChange({value:"pawchive"});
  find(render(),"dictionary-dictOverrides").onPress();
  await drain();
  const list=find(render(),"detail-dictionary-entries");
  assert.equal(list.each.length,10000);
  assert.ok([...nodes(render())].length<100);
  const row=list.children[0](()=>list.each[9999]);
  find(row,"dictionary-remove").onPress();
  assert.deepEqual(edits,[]);
  find(render(),"dictionary-save").onPress();
  await drain();
  assert.deepEqual(edits,[{kind:"removeOverride",tag:"9999",site:"pawchive",service:"fanbox"}]);
  field("dictTag").onChange({value:"x"});
  find(render(),"dictionary-dictLookup").onPress();
  await drain();
  const result=find(render(),"detail-dictionary-entries");
  assert.equal(find(result.children[0](()=>result.each[0]),"dictionary-remove"),undefined);
});

test("module frames use the current scope, one commit per drag and a continuous preview",()=>{
  const {DetailModuleFrameEditor}=load("./DetailModuleFrameEditor.tsx");
  const scope=signal("following");
  const edits=[];
  const tree=DetailModuleFrameEditor({scope,scheme:()=>symbols,value:()=>40,save:n=>edits.push([scope(),n])});
  const slider=find(tree,"detail-module-frame");
  assert.equal(slider.step,0);
  const previews=[...nodes(tree)].filter(n=>n.type==="VenireDetailBentoSurface");
  assert.deepEqual(previews.map(n=>n.variant),["tags","comments"]);
  for(const value of [4,15.1,37.125]){
    slider.onChange({value});
    assert.deepEqual(previews.map(n=>n.moduleFrame()),[value,value]);
  }
  assert.deepEqual(edits,[]);
  slider.onChangeEnd({value:37.125});
  slider.onChange({value:55});
  scope.set("artist");
  slider.onChange({value:65});
  assert.equal(previews[0].moduleFrame(),40);
  slider.onChangeEnd({value:55});
  find(tree,"detail-frame-off").onPress();
  find(tree,"detail-frame-on").onPress();
  assert.deepEqual(edits,[["following",37.125],["artist",0],["artist",100]]);
  const cfg=decode(encode(decode({default:{moduleFrame:100},contexts:{following:{moduleFrame:37.125}}})));
  assert.equal(decode(null).globalZone.moduleFrame,0);
  assert.equal(contract.resolvePtiloDetailZone(cfg,"following").moduleFrame,37.125);
  assert.equal(contract.resolvePtiloDetailZone(cfg,"artist").moduleFrame,100);
});

test("a frameless update resets all card decoration and keeps the controls opaque",()=>{
  const {detailFrameStyle}=load("./VenireDetailBentoSurface.tsx");
  const style={bg:"rgba(10, 20, 30, 0.6)",borderColor:"rgba(40, 50, 60, 0.8)",
    radii:{borderTopLeftRadius:20,borderTopRightRadius:10,borderBottomRightRadius:4,borderBottomLeftRadius:16}};
  const full=detailFrameStyle(style,14,100);
  const half=detailFrameStyle(style,14,50);
  const off={...full,...detailFrameStyle(style,14,0)};
  assert.equal(full.backgroundColor,style.bg);
  assert.equal(half.backgroundColor,"rgba(10, 20, 30, 0.3000)");
  assert.equal(half.borderColor,"rgba(40, 50, 60, 0.4000)");
  assert.equal(half.padding,7);
  assert.equal(half.borderTopRightRadius,5);
  assert.equal(half.opacity,undefined);
  assert.equal(off.backgroundColor,"transparent");
  assert.equal(off.borderWidth+off.padding+off.borderTopRightRadius,0);
});

test("the strip hides a singleton and only exposes operations owned by the current stack",()=>{
  const {detailTabStrip}=load("../../../../../workbench/src/detailTabStrip.tsx");
  const zone=signal({...decode(null).globalZone,tabsShowCloseButton:true});
  const rows=signal([{id:"a",title:"A"}]);
  const calls=[];
  const bubble={tabs:rows,activeTabId:()=>"a",handleSelectTab:id=>calls.push(id),handleCloseAll:()=>calls.push("all")};
  const strip=detailTabStrip(bubble,()=>397,zone);
  assert.equal(strip.tabsSlot(),null);
  rows.set([...rows(),{id:"b",title:"B"}]);
  const rail=strip.tabsSlot();
  assert.equal(rail.containerWidth,397);
  assert.equal(rail.showCloseButton,false);
  assert.equal(rail.onMoveTab,undefined);
  rail.onSelectTab("b");
  rail.onCloseAllTabs();
  assert.deepEqual(calls,["b","all"]);
  const main=detailTabStrip({...bubble,handleCloseTab:id=>calls.push("close "+id)},()=>300,zone);
  assert.equal(main.tabsSlot().showCloseButton,true);
  zone.set({...zone(),tabsMode:"module",hiddenModules:["tabs"]});
  assert.equal(main.tabsCount(),0);
  assert.equal(main.tabsSlot(),null);
  zone.set({...zone(),tabsMode:"belowImage"});
  assert.equal(main.tabsCount(),2);
});

test("adaptive inspector uses the Flutter window breakpoint and a single M3 scroll owner", () => {
  const {PtiloDetailInspectorSheet} = load("./PtiloDetailInspectorSheet.tsx");
  const calls = [];
  const props = {open:false, title:"settings", width:380, onDismiss:()=>calls.push("dismiss"),
    renderContent:wide=>{calls.push(wide); return jsx("Editor",{});}};
  for (const width of [390, 639, 640, 1280]) {
    modules.nsh.windowSize=()=>({width,height:800});
    calls.length=0;
    const render=()=>PtiloDetailInspectorSheet(props);
    assert.equal([...nodes(render())].some(n=>n.type==="Editor"), false);
    assert.deepEqual(calls,[]);
    props.open=true;
    const tree=render();
    const wide=width>=640;
    const sheet=find(tree,wide?"detail-desktop-inspector-drawer":"detail-mobile-inspector-sheet");
    assert.equal(sheet.type,wide?"SideSheet":"BottomSheet");
    assert.ok(sheet.modal && sheet.open);
    assert.equal(sheet.accessibilityLabel,props.title);
    assert.equal([...nodes(tree)].filter(n=>n.type==="Scroll").length,0);
    assert.deepEqual(calls,[wide]);
    if (wide) {
      assert.equal(sheet.width,380);
      assert.equal(sheet.title,props.title);
    } else {
      assert.deepEqual(sheet.detents,[{fraction:0.68},{fraction:0.94}]);
      assert.ok(sheet.showHandle);
      assert.equal(sheet.initialDetent,0);
      find(tree,"detail-customizer-close-btn").onPress();
      assert.equal(calls.pop(),"dismiss");
    }
    sheet.onDismiss();
    assert.deepEqual(calls,[wide,"dismiss"]);
    props.open=false;
  }
});

test("a narrow desktop detail opens settings outside the stage and dismisses before closing the work", () => {
  // Replay the page projection with its original signals. The mock JSX factory
  // does not schedule reactive updates or invoke child components automatically.
  const saved={...modules};
  const hooks=[];
  let cursor=0, closed=0, width=1280;
  const edits=[];
  try {
    modules.nsh={...modules.nsh,cleanup:()=>{},windowSize:()=>({width,height:800}),
      signal:initial=>hooks[cursor++] ??= signal(initial)};
    modules["../chrome/system_material"]={SystemMaterial:()=>({detail:c=>c})};
    modules["./detail_tokens"]={...modules["./detail_tokens"],detailSchemeFromExpressiveColors:()=>symbols};
    modules["./detail_gestures"]={createDetailGestures:()=>({bindings:()=>({})}),restingAxes:{x:0,y:0,flip:0}};
    modules["./VenireHoverChrome"]={createVenireHoverRevealState:()=>({})};
    const {PtiloDetailInspectorSheet}=load("./PtiloDetailInspectorSheet.tsx");
    const {PtiloDetailInspectorContent}=load("./PtiloImageDetailPageParts.tsx");
    const {PtiloImageDetailPage}=load("./PtiloImageDetailPage.tsx");
    const shell=PtiloImageDetailPage({wideLayout:false,viewportWidth:420,useQuickStripToolbar:true,
      artwork:{pageCount:1,tags:[],comments:[]},isDark:()=>false,activePage:()=>0,
      onClose:()=>closed++,contextId:"following",editZone:(...args)=>edits.push(args)});
    const project=()=>{
      cursor=0;
      const page=shell.type(shell);
      const root=find(page,"detail-page-root");
      const stage=[...nodes(root)].find(n=>n.type==="PtiloDetailSpatialLayout");
      assert.equal([...nodes(stage.header())].filter(n=>n.type!=="Fragment").length,0);
      assert.equal([...nodes(root)].some(n=>n.type===PtiloDetailInspectorSheet),false);
      const sheet=[...nodes(page)].find(n=>n.type===PtiloDetailInspectorSheet);
      const modal=PtiloDetailInspectorSheet(sheet);
      const editor=[...nodes(modal)].find(n=>n.type===PtiloDetailInspectorContent);
      return {root,toolbar:stage.toolbar,sheet,modal,editor};
    };
    const initial=project();
    assert.equal(initial.editor,undefined);
    initial.toolbar.onOpenInspector("customize");
    const desktop=project();
    assert.ok(desktop.toolbar.customizeActive);
    assert.ok(find(desktop.modal,"detail-desktop-inspector-drawer").open);
    assert.equal(desktop.editor.content.type,PtiloDetailInspectorPanel);
    assert.equal(desktop.editor.content.wideLayout,true);
    assert.equal(desktop.editor.content.activeContextId,"following");
    const panel=PtiloDetailInspectorPanel(desktop.editor.content);
    find(panel,"detail-zone-pin").onChange({checked:false});
    assert.deepEqual(edits,[["following",{kind:"pin"}]]);
    find(panel,"detail-scope-pill-search").onPress();
    desktop.editor.onSelectPanel("comments");
    const comments=project();
    assert.ok(comments.toolbar.commentsActive);
    assert.equal(comments.editor.content.type,"PtiloDetailCommentsList");
    comments.editor.onSelectPanel("customize");
    width=390;
    const phone=project();
    assert.equal(phone.editor.content.wideLayout,false);
    assert.equal(phone.editor.showTabs,false);
    assert.equal(phone.editor.content.editorScope(),"search");
    find(phone.modal,"detail-customizer-close-btn").onPress();
    assert.equal(project().toolbar.customizeActive,false);
    project().toolbar.onOpenInspector("customize");
    assert.equal(project().editor.content.editorScope(),"following");
    project().sheet.onDismiss();
    assert.equal(project().editor,undefined);
    project().toolbar.onOpenInspector("customize");
    project().root.onKeyDown({key:"Escape",modifiers:{}});
    assert.equal(project().editor,undefined);
    assert.equal(closed,0);
    project().root.onKeyDown({key:"Escape",modifiers:{}});
    assert.equal(closed,1);
  } finally {
    Object.assign(modules,saved);
  }
});
