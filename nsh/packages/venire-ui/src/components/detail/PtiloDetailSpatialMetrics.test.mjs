// Pure Node regression tests. No window, NSH process, network, or user settings.
// node --test PtiloDetailSpatialMetrics.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "../../../../../migration/ptilo_ast/audit/node_modules/typescript/lib/typescript.js";

// Inspect TSX projections with a non-rendering JSX factory. These tests cover
// input/output contracts and callbacks only, not NSH's native layout engine.
const jsx = (type, props, ...children) => ({type, ...props, children});
const signal = value => {
  const read = () => value;
  read.set = next => { value = next; };
  read.update = fn => read.set(fn(value));
  return read;
};
const symbols = new Proxy({}, {get: (_, key) => key});
const stage = {commentLimit:()=>200,compactComments:()=>false,side: () => false, expanded: () => true, artistOpen: () => false, mediaVisible: () => true};
const scheme = () => symbols;
const modules = {
  nsh: {...Object.fromEntries(["View","Text","Image","Scroll","List","Canvas"].map(k => [k,k])),
    signal, context: initial => () => initial, computed: read => read, linkedSignal: read => signal(read())},
  "../../i18n/nsh_i18n": {tr: key => key},
  "../sidebar/sidebar_theme": {rgbaColor: (color, alpha) => [color, alpha]},
  "../expressive/expressive_motion": {useVenireMotionRole: () => () => ({}), buildVenireTransitionStyle: () => ({})},
  "../expressive/expressive_theme": {useVenireExpressiveTheme: () => () => ({colors: symbols})},
  "./detail_tokens": {detailHexAlpha: color => color, detailAlphaBlend: color => color},
  "./PtiloDetailStageContext": {DetailStageContext: Object.assign(() => stage, {Provider:"Provider"})},
  "./PtiloDetailMedia": {PtiloDetailMedia: "Pager", detailPageLimit: 200},
};
function load(file) {
  const src = readFileSync(new URL(file, import.meta.url), "utf8");
  const {outputText} = ts.transpileModule(src, {fileName: file, compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.React, jsxFactory: "jsx", jsxFragmentFactory: "Fragment",
  }});
  const exports = {};
  new Function("exports", "require", "jsx", "Fragment", "Each", outputText)(
    exports, name => modules[name] ?? symbols, jsx, "Fragment", "Each",
  );
  modules[file.replace(/\.tsx?$/, "")] = exports;
  return exports;
}
function* nodes(node) {
  if (Array.isArray(node)) {
    for (const child of node) yield* nodes(child);
  } else if (node && typeof node === "object") {
    yield node;
    yield* nodes(node.trigger);
    yield* nodes(node.children);
  }
}
const find = (tree, id) => [...nodes(tree)].find(node => node.testID === id);
const {materialSurfaces} = load("../chrome/system_material.ts");
const metrics = load("./PtiloDetailSpatialMetrics.ts");
load("./bento_spatial_parity.ts");
const {inspectorGeometry, PtiloDetailSpatialLayout} = load("./PtiloDetailSpatialLayout.tsx");
const {PtiloDetailQuickStripToolbar} = load("./PtiloImageDetailPageParts.tsx");
const {PtiloDetailDanmaku} = load("./PtiloDetailDanmaku.tsx");
const {PtiloDetailMediaStage, PtiloDetailModuleCard} = load("./PtiloDetailMediaModules.tsx");
const progress = load("./PtiloDetailImageLoadProgressCard.tsx");
const {PtiloDetailLivePreviewStage} = load("./PtiloDetailLivePreviewStage.tsx");
const rest = {x:0, y:0, flip:0, cue:0, shift:0, dock_alpha:0, media_alpha:1, show_restore:false, fold_comments:false};

test("sidebar and window tints cannot clear opaque panel seams", () => {
  const zones = {sidebar:15};
  const surface = materialSurfaces(zone => zones[zone] ?? null, () => true);
  for (const opacity of [null, 100]) {
    Object.assign(zones, {content:opacity, canvas:opacity, inspector:opacity});
    assert.equal(surface.content("body"), "body");
    assert.equal(surface.detail("detail"), "detail");
    assert.equal(surface.divider("edge"), "edge");
    assert.equal(surface.splitHeader(), false);
  }
  Object.assign(zones, {window:20, canvas:30});
  assert.equal(surface.paint("content", "body"), "body");
  assert.equal(surface.paint("inspector", "info"), "info");
  assert.equal(surface.divider("edge"), "edge");
  Object.assign(zones, {content:40, inspector:60});
  assert.deepEqual(surface.divider("edge"), ["edge", 0.6]);
});

test("folded transparent media leaves a solid ground only for an opaque inspector", () => {
  const api = modules["../chrome/system_material"];
  const original = api.SystemMaterial;
  try {
    for (const opacity of [null, 100, 35]) {
      api.SystemMaterial = () => materialSurfaces(zone =>
        zone === "canvas" ? 20 : zone === "inspector" ? opacity : null);
      const tree = PtiloDetailSpatialLayout({
        scheme, count:1, resolution:"360×530", gestures:{bindings: () => ({})},
        compactSheet: () => false, immersive: () => false, swap: () => false,
        projection: () => ({axes:{...rest,y:1,media_alpha:0,dock_alpha:1},settle:true}),
        order: () => [], header: () => null, renderMedia: () => jsx("Pager"),
        collapsedDock: () => jsx("Cover"), restore: () => null,
      });
      assert.equal(find(tree, "detail-spatial-layout").style.backgroundColor,
        opacity === 35 ? undefined : "surface");
    }
  } finally {
    api.SystemMaterial = original;
  }
});

test("transparent canvas never leaves an empty image or thumb-strip slot", () => {
  for (const count of [1, 12]) {
    for (const pose of [{y: 1}, {flip: 1}, {y: 0.81}]) {
      const axes = {...rest, ...pose, media_alpha:0, dock_alpha:1, show_restore:true};
      const tree = PtiloDetailSpatialLayout({
        scheme, count, resolution:"360×530", gestures:{bindings: () => ({})},
        compactSheet: () => false, immersive: () => false, swap: () => false,
        projection: () => ({axes, settle:true}), order: () => [], header: () => null,
        renderMedia: () => jsx("Pager"), belowImageTabs: () => null,
        collapsedDock: () => jsx("Cover"), restore: () => null,
      });
      const media = find(tree, "detail-spatial-media");
      assert.equal(media.style.height, 0);
      assert.equal(media.style.maxHeight, 0);
      assert.equal(media.style.pointerEvents, "none");
      assert.equal([...nodes(tree)].filter(n => n.type === "Pager").length, 1);
      assert.equal([...nodes(tree)].filter(n => n.type === "Cover").length, count === 1 ? 1 : 0);
      assert.equal([...nodes(tree)].filter(n => n.testID === "detail-below-image-tabs").length, 1);
      assert.equal(!!find(tree, "detail-restore-image"), count > 1);
    }
  }
});

test("10,001 drag samples have a monotonic viewport and no negative heights", () => {
  let previous = 560;
  for (let index = 0; index <= 10000; index++) {
    const t = index / 10000;
    const h = metrics.foldedMediaHeight(560, t, Math.max(0, 1-(t-0.35)/0.45));
    assert.ok(h >= 0 && h <= previous);
    previous = h;
  }
  assert.equal(previous, 0);
});

test("layout topology responds to page count, aspect ratio and horizontal collapse", () => {
  const phone = inspectorGeometry(390, 800, "500×900", 1, rest);
  const wings = inspectorGeometry(1440, 900, "500x900", 1, rest);
  const dual = inspectorGeometry(1440, 900, "500x900", 5, rest);
  assert.equal(phone.isSideFirstLayout, false);
  assert.ok(wings.leftWingPanelRect.width >= 208);
  assert.equal(dual.leftWingPanelRect.width, 0);
  assert.ok(dual.sidePanelRect.width >= 460);
  assert.equal(inspectorGeometry(1440, 900, "500x900", 5, {...rest, x:1}).sidePanelRect.width, 0);
  const order = ["identity","artistMore","tags","comments","related"];
  assert.deepEqual(metrics.detailColumnModules(order,"first",true,false), ["identity","artistMore","tags"]);
  assert.deepEqual(metrics.detailColumnModules(order,"last",false,false), ["tags","comments","related"]);
  assert.deepEqual(metrics.detailColumnModules(order,"all",false,true), ["identity","comments","artistMore","tags","related"]);
  assert.deepEqual(metrics.detailColumnModules(["tags"],"all",false,true), ["tags"]);
});

test("strip obeys zone order and routes expansion, pin, positions, danmaku and menus independently", () => {
  const calls = [];
  const toolbarActions = ["pin","bubble","layout","danmaku","customize","close"].map((id,i) =>
    ({id, visible:id !== "close", overflowOnly:i >= 3}));
  const tree = PtiloDetailQuickStripToolbar({
    zone: () => ({toolbarActions, position:"dockedRight", compactButtons:true}),
    scheme, edit: change => calls.push(change), onPopDetail: () => calls.push("bubble"),
    onToggleExpand: () => calls.push("expand"), onOpenReader: () => calls.push("reader"),
    toggleDanmaku: () => calls.push("danmaku"), onOpenInspector: panel => calls.push(panel),
  });
  assert.deepEqual([...nodes(find(tree, "detail-quick-strip-window-group"))]
    .filter(n => n.onPress || n.type === "IconButton").map(n => n.testID),
    ["detail-quick-strip-pin-btn","detail-quick-strip-pop-bubble","detail-quick-strip-layout-btn"]);
  assert.equal(find(tree,"detail-quick-strip-more-toggle").accessibilityState.expanded, true);
  for (const id of ["more-toggle","handle","reader-btn","pin-btn","pop-bubble"]) find(tree,`detail-quick-strip-${id}`).onPress();
  assert.equal([...nodes(tree)].filter(n => n.role === "menuitemradio").length, 7);
  find(tree,"detail-position-domeSheet").onSelect();
  find(tree,"detail-more-danmaku-btn").onSelect();
  find(tree,"detail-more-customize-btn").onSelect();
  assert.equal(find(tree,"detail-more-close-btn"), undefined);
  assert.deepEqual(calls, ["expand","expand","reader",{kind:"pin"},"bubble",{kind:"position",mode:"domeSheet"},"danmaku","customize"]);
  assert.deepEqual(metrics.detailStripLayout(toolbarActions,"floatingCenter",{pin:true,bubble:false,danmaku:false})
    .inline.map(r=>r.id), ["layout"]);
});

test("artwork and Crux danmaku projections are bounded, pass through input, preserve video metadata", () => {
  const video = {kind:"video", url:"local.mp4"};
  const tags = Array.from({length:200}, (_,i)=>({label:`tag${i}`}));
  const base = {artwork:{pageCount:1, tags, mediaItems:[video]}, scheme,
    zoom: () => 1, safePageIndex: () => 0, commentsFloors: () => [{content:"hi"}]};
  const overlay = props => [...nodes(PtiloDetailMediaStage(props))].find(n => n.type === PtiloDetailDanmaku);
  assert.equal(overlay(base), undefined);
  assert.equal(overlay({...base, danmakuEnabled:true, danmakuItems:[]}), undefined);
  const projected = overlay({...base, danmakuEnabled:() => true});
  assert.equal(projected.items.length, 9);
  assert.deepEqual(projected.items[1], {source:"tags",text:"#tag0"});
  const tree = PtiloDetailDanmaku({...projected, items:Array.from({length:10000},()=>projected.items[1])});
  assert.equal(tree.style.pointerEvents, "none");
  assert.equal([...nodes(tree)].filter(n => n.type === "Text").length, 18);
  assert.equal([...nodes(PtiloDetailMediaStage(base))].find(n => n.type === "Pager").mediaAt(0), video);
});

test("all six load badges draw finite paths, grid breakpoints follow VenireImageLoadSettings", () => {
  assert.deepEqual([199,200,311,312,647,648].map(metrics.loadStyleColumns), [1,2,2,3,3,6]);
  assert.deepEqual([0,74,153,154,320,800].map(metrics.detailGridColumns), [1,1,1,2,4,10]);
  const context = new Proxy({}, {get: () => (...args) => args.forEach(n => assert.ok(Number.isFinite(n)))});
  for (const {id} of progress.PTILO_IMAGE_LOAD_STYLE_OPTIONS) {
    for (const value of [0,0.68,1,NaN]) {
      const tree = progress.PtiloImageLoadProgressBadge({scheme, indicatorStyle:id, progress:value});
      const canvases = [...nodes(tree)].filter(n => n.type === "Canvas");
      assert.equal(canvases.length, id === "percent" ? 0 : id === "wavy_ring" ? 2 : 1);
      for (const canvas of canvases) {
        assert.ok(canvas.style.width > 0 && canvas.style.height > 0);
        canvas.draw(context);
      }
    }
  }
});

test("hidden media releases playback, keeps photos mounted and omits danmaku", () => {
  const previous = stage.mediaVisible;
  stage.mediaVisible = () => false;
  try {
    for (const kind of ["video", "ugoira", "image"]) {
      const tree = PtiloDetailMediaStage({scheme, zoom: () => 1, safePageIndex: () => 0,
        artwork:{pageCount:1, mediaItems:[{kind}]}, danmakuEnabled:true});
      assert.equal([...nodes(tree)].some(n => n.type === "Pager"), kind === "image");
      assert.equal([...nodes(tree)].some(n => n.type === PtiloDetailDanmaku), false);
    }
  } finally {
    stage.mediaVisible = previous;
  }
});

test("load controls emit a single change, percent-only and disabled frames omit irrelevant settings", () => {
  const cfg = {indicatorStyle:"circular", enabled:true, style:"auto", showPercentage:true, showCenterIndicator:true};
  const changes = [];
  const render = config => progress.PtiloDetailImageLoadProgressCard({scheme, config: () => config, onChange:c => changes.push(c)});
  const tree = render(cfg);
  find(tree, "detail-load-frame-static").onPress();
  find(tree, "detail-load-center-switch").onChange({checked:false});
  find(tree, "detail-load-percent-switch").onChange({checked:false});
  assert.deepEqual(changes, [{...cfg,style:"static"}, {...cfg,showCenterIndicator:false}, {...cfg,showPercentage:false}]);
  const minimal = render({...cfg,indicatorStyle:"percent",enabled:false});
  assert.equal(find(minimal, "detail-load-percent-switch"), undefined);
  assert.equal(find(minimal, "detail-load-center-switch"), undefined);
  assert.ok(find(minimal,"detail-image-load-frame-switch"));
});

test("preview reuses the live zone, toolbar and danmaku and respects the center indicator switch", () => {
  const zone = () => ({position:"floatingCenter", toolbarActions:[]});
  const render = enabled => [...nodes(PtiloDetailLivePreviewStage({
    zone, scheme, imageLoadFrame: () => ({enabled,showCenterIndicator:false,indicatorStyle:"circular"}),
    danmakuEnabled: () => true, isGlobalScope: () => false, hasSceneOverride: () => false,
  }))];
  const tree = render(true);
  const toolbar = tree.find(n => n.type === PtiloDetailQuickStripToolbar);
  assert.equal(toolbar.zone, zone);
  assert.equal(toolbar.previewOnly, true);
  assert.equal(tree.find(n => n.type === PtiloDetailDanmaku).items.length, 2);
  assert.ok(tree.find(n => n.testID === "detail-customizer-reset-scope").disabled);
  assert.equal(tree.some(n => n.type === progress.PtiloImageLoadProgressBadge), false);
  assert.equal(render(false).find(n => n.type === progress.PtiloImageLoadProgressBadge).progress, 0.68);
});

test("short comment previews shrink to their rows with no reserved space before artist works",()=>{
  const calls=[];
  const render=n=>PtiloDetailModuleCard({moduleId:"comments",scheme,
    artwork:{comments:Array.from({length:n},(_,i)=>({author:"A",authorId:i+1,text:i?"":"🐸"}))},
    onOpenCommentUser:id=>calls.push(id),onOpenCommentsInspector:()=>calls.push("all")});
  for(const count of [1,2,3,6]){
    const tree=render(count);
    const preview=find(tree,"detail-comment-preview");
    assert.equal(preview.type,"Scroll");
    assert.equal(preview.style.height,undefined);
    assert.equal(preview.style.flexGrow,0);
    assert.equal(preview.style.maxHeight,200);
    assert.equal(preview.contentStyle.gap,6);
    assert.equal([...nodes(preview)].filter(n=>n.role==="button").length,count*2);
    assert.ok(![...nodes(tree)].some(n=>n.type==="List"));
  }
  const two=render(2);
  for(const node of nodes(find(two,"detail-comment-preview"))) if(node.onPress) node.onPress();
  const header=[...nodes(two)].find(n=>n.type==="VenireDetailBentoSectionHeader");
  find(header.trailing,"detail-comments-open-all").onPress();
  assert.deepEqual(calls,[1,"all",2,"all","all"]);
  assert.ok([...nodes(render(7))].some(n=>n.type==="List"));
});

test("comment rows defer rendering, reuse the current row and dispatch separate profile and thread actions", () => {
  const rows = Array.from({length:10000}, (_, i) => ({id:String(i),userId:i+1,userName:`User ${i}`,content:"Comment"}));
  const calls = [];
  const tree = PtiloDetailModuleCard({moduleId:"comments", artwork:{}, scheme, commentsFloors: () => rows,
    onOpenCommentUser: (id,name) => calls.push([id,name]), onOpenCommentsInspector: () => calls.push("comments")});
  const list = [...nodes(tree)].find(n => n.type === "List");
  assert.equal(list.each, rows);
  assert.equal(list.style.height, 200);
  assert.ok([...nodes(tree)].length < 20);
  let current = 2;
  const row = list.children[0](() => rows[current]);
  const actions = [...nodes(row)].filter(n => n.onPress);
  current = 997;
  for (const node of actions) node.onPress();
  assert.deepEqual(calls, [[998,"User 997"],"comments"]);
});

test("compact Flutter teaser keeps a 48dp lane and the next action uses actual author ids",()=>{
  stage.compactComments=()=>true;
  try{
    const calls=[];
    const tree=PtiloDetailModuleCard({moduleId:"comments",scheme,artwork:{comments:[
      {author:"A",authorId:43,text:"hello"},{author:"B",authorId:57,text:"second"}]},
      onOpenCommentUser:(id,name)=>calls.push([id,name]),onOpenCommentsInspector:()=>calls.push("all")});
    const teaser=find(tree,"ptilo_detail_comment_teaser");
    assert.equal(teaser.style.height,48);
    const pager=find(tree,"ptilo_detail_comment_pager");
    assert.ok(pager.horizontal && pager.pagingEnabled);
    let index=0;
    pager.ref({scrollToIndex:next=>{index=next.index;}});
    const cell=pager.children[0](()=>pager.each[index]);
    cell.children[0].onPress();
    find(tree,"ptilo-comment-next").onPress();
    cell.children[0].onPress();
    cell.children[1].onPress();
    pager.onViewableItemsChange({viewableItems:[{index:1}]});
    find(tree,"ptilo-comment-next").onPress();
    assert.equal(index,0);
    const empty=PtiloDetailModuleCard({moduleId:"comments",scheme,artwork:{comments:[]}});
    assert.ok(find(empty,"ptilo_open_full_comments"));
    assert.deepEqual(calls,[[43,"A"],[57,"B"],"all"]);
  }finally{stage.compactComments=()=>false;}
});

test("full comments recycle rows and a rejected post retains the draft for retry",async()=>{
  const {PtiloDetailCommentsPane}=load("./PtiloDetailCommentsAndSwipe.tsx");
  const rows=Array.from({length:10000},(_,id)=>({id:String(id),content:"test",userId:id+1,userName:"A"}));
  const calls=[];
  const tree=PtiloDetailCommentsPane({comments:rows,onSendComment:async text=>{calls.push(text);return calls.length>1;}});
  const list=find(tree,"ptilo-comments-floors");
  assert.equal(list.each,rows);
  assert.ok([...nodes(tree)].length<30);
  assert.equal(list.children[0](()=>rows[88],()=>88).comment.userId,89);
  const input=[...nodes(tree)].find(node=>node.type==="TextField");
  input.onChange({value:" posted "});
  const send=find(tree,"ptilo-comments-send-btn");
  await send.onPress();await send.onPress();await send.onPress();
  assert.deepEqual(calls,["posted","posted"]);
});

test("Flutter stacked layout avoids duplicate artist, related and statistics modules",()=>{
  const order=["identity","tags","related","artistMore","stats","comments"];
  assert.deepEqual(metrics.stackedDetailModules(order,0,false,false),order.filter(id=>id!=="artistMore"));
  assert.deepEqual(metrics.stackedDetailModules(order,0,true,false),order);
  assert.deepEqual(metrics.stackedDetailModules(order,0,false,true),order);
  assert.deepEqual(metrics.stackedDetailModules(order,0.25,true,true),["identity","tags","comments"]);
  const tabs=n=>PtiloDetailModuleCard({moduleId:"tabs",tabsCount:()=>n,tabsSlot:()=>jsx("Strip")});
  assert.equal(tabs(1),null);
  assert.ok(find(tabs(2),"detail-module-tabs"));
});

test("category separators use the Flutter dashed stroke in both directions",()=>{
  const {PtiloDashedDivider}=load("./ptilo_detail_tag_auto_pack.tsx");
  for(const axis of ["horizontal","vertical"]){
    const calls=[];
    const ctx={beginPath(){},stroke(){},setLineDash:dash=>calls.push(dash),
      moveTo:(...p)=>calls.push(p),lineTo:(...p)=>calls.push(p)};
    PtiloDashedDivider({axis}).draw(ctx,{width:24,height:36});
    assert.equal(ctx.lineCap,"round");
    assert.equal(ctx.lineWidth,1.4);
    assert.deepEqual(calls,[[4.5,3.5],...(axis==="horizontal"?[[0,18],[24,18]]:[[12,0],[12,36]])]);
  }
});

test("auto-pack measures the displayed text and reserves the origin and selection slots",()=>{
  const {PtiloDetailTagCategoryAutoPack}=load("./ptilo_detail_tag_auto_pack.tsx");
  const original = modules.nsh;
  const measured=[];
  const context={measureText(label){measured.push([this.font,label]);return {width:label.length*7}}};
  modules.nsh.fontScale=()=>1.25;
  modules.nsh.OffscreenCanvas=class {getContext(){return context}};
  modules.nsh.signal=()=>signal(330);
  try {
    const tree=PtiloDetailTagCategoryAutoPack({
      selectable:true,
      sections:[
        {token:"character",headerLabel:"角色",count:2,labels:["原作","译名"],origins:[false,true]},
        {token:"anime",headerLabel:"动画",count:1,labels:["隐藏"],collapsed:true},
        {token:"",headerLabel:"其他",count:1,labels:["C"]},
      ],
      plan:(width,selectable,items)=>{
        assert.equal(width,330);
        assert.equal(selectable,true);
        assert.deepEqual(items.map(i=>i.chips),[[70,88],[],[63]]);
        return [[{indices:[0,1],width:150},{indices:[2],width:163}]];
      },
      renderSection:i=>jsx("Section",{index:i}),
    });
    assert.ok(measured.some(([font,text])=>text==="译名" && font.includes("13.75px")));
    assert.ok(!measured.some(([,text])=>text==="隐藏"));
    assert.deepEqual([...nodes(tree)].filter(n=>n.type==="Section").map(n=>n.index),[0,1,2]);
    assert.deepEqual([...nodes(tree)].map(n=>n.axis).filter(Boolean),["horizontal","vertical"]);
  } finally {
    original.signal=signal;
    delete original.fontScale;
    delete original.OffscreenCanvas;
  }
});
