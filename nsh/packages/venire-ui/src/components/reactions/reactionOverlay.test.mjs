// Host-free TSX contract checks. No windows, accounts, database, or network.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "../../../../../migration/ptilo_ast/audit/node_modules/typescript/lib/typescript.js";

const jsx = (type, props, ...children) => ({type, ...props, children:children.flat().filter(Boolean)});
function setup(rating=null) {
  const effects = [];
  const signal = value => Object.assign(()=>value,{set:v=>{value=v;},update:f=>{value=f(value);}});
  const feedback=[];
  const modules = {
    "nsh/mobile":{Haptics:{selection:()=>feedback.push("selection"),impact:k=>feedback.push(k)}},
    "nsh-m3/icons/rounded":{CLOSE:"close",ADD:"add"},
    nsh:{signal,Canvas:"Canvas",createMotion:()=>({style:{}}),computed:f=>f, effect:f=>effects.push(f),Overlay:"Overlay",View:"View",Text:"Text",Image:"Image",
      windowSize:()=>({width:1520,height:900})},
    "nsh-m3":{Button:"Button",Card:"Card",Shape:"Shape",Icon:"Icon",IconButton:"IconButton"},
    "../../i18n/nsh_i18n":{tr:k=>k},
    "../detail/detail_tokens":{detailHexAlpha:()=>""},
    "../expressive/expressive_motion":{useVenireMotionRole:()=>()=>({isInstant:true})},
    "../expressive/expressive_theme":{useVenireExpressiveTheme:()=>()=>({colors:{}})},
    "./VenireReactionWheel":{VenireReactionWheel:"Wheel"},
    "./VenireReactionPickerAndEditor":{VenireReactionPickerDialog:"Picker"},
    "./ReactionScoreColumn":{ReactionScoreColumn:"Column"},
  };
  const loadComponent = file => {
    const source = readFileSync(new URL(file,import.meta.url),"utf8")
      .replace(/\n  return <View class="items-center justify-center"/, '\n  return () => <View class="items-center justify-center"');
    const out={};
    const code=ts.transpileModule(source,
      {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:"jsx",target:ts.ScriptTarget.ES2022}}).outputText;
    Function("require","exports","jsx",code)(key=>modules[key] ?? {},out,jsx);
    return out;
  };
  const column=loadComponent("./ReactionScoreColumn.tsx");
  modules["./ReactionScoreColumn"].ratingLabel=column.ratingLabel;
  // NSH keeps a single mounted owner. Reevaluate the JSX only, so touch
  // handlers and overlay bindings share the same drag session.
  const source = readFileSync(new URL("./VenireReactionInlineRow.tsx",import.meta.url),"utf8")
    .replace(/\n  return \(\s*<View/, "\n  return () => (<View");
  const code = ts.transpileModule(source,
    {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:"jsx",target:ts.ScriptTarget.ES2022}}).outputText;
  const out = {};
  Function("require","exports","jsx",code)(key=>modules[key] ?? {},out,jsx);
  const controller = {subjectState:()=>({emojiIds:[],rating}),view:()=>({catalog:[],wheelConfig:{longPressDelayMs:480}})};
  const render = out.VenireReactionInlineRow({controller,subjectKey:"pixiv:42",isDark:()=>false});
  const tree = render();
  effects.forEach(fn=>fn());
  return {tree,render,column,feedback,loadComponent};
}
const find = (tree,id) => tree.testID === id ? tree :
  tree.children?.map(child=>find(child,id)).find(Boolean);
const press = {clickCount:1,position:{x:9,y:12},pagePosition:{x:829,y:312}};

test("tap opens a fixed root overlay at the measured trigger, adding no row below it",()=>{
  const {tree,render}=setup();
  const trigger=find(tree,"detail-action-add-review-btn");
  trigger.onLayout({bounds:{size:{width:100,height:26}}});
  trigger.onPress(press);
  const opened = render();
  const layer = find(opened,"reaction-anchor-layer");
  assert.equal(layer.type,"Overlay");
  assert.deepEqual(layer.style,{left:0,top:0,right:0,bottom:0});
  assert.equal(opened.children.filter(child=>child.type!=="Overlay").length,tree.children.length);
  const wheel = layer.children[0];
  assert.equal(wheel.type,"Wheel");
  assert.deepEqual(wheel.anchor,{x:870,y:313});
  assert.equal(wheel.stageWidth,1520);
  wheel.onOpenMore();
  assert.equal(render().children.at(-1).children[0].type,"Picker");
});

test("hold uses pointer location, an empty release stays sticky, a committed release closes",()=>{
  for(const hit of [false,true]){
    const {tree,render}=setup();
    const trigger=find(tree,"detail-action-add-review-btn");
    assert.equal(trigger.delayLongPress,480);
    trigger.onLongPress(press);
    const wheel=find(render(),"reaction-anchor-layer").children[0];
    assert.deepEqual(wheel.anchor,press.pagePosition);
    const events=[];
    wheel.bindPointer((p,end)=>{events.push([p,end]);return hit;});
    trigger.onTouchMove({pageX:832,pageY:333});
    trigger.onTouchEnd({pageX:840,pageY:400});
    assert.deepEqual(events,[[{x:832,y:333},false],[{x:840,y:400},true]]);
    assert.equal(!!find(render(),"reaction-anchor-layer"),!hit);
  }
});

test("star is an independent vertical score overlay",()=>{
  const {tree,render}=setup();
  const star=find(tree,"detail-action-star-btn");
  star.onLayout({bounds:{size:{width:60}}});
  star.onPress(press);
  const overlay = render().children.at(-1);
  assert.equal(overlay.type,"Overlay");
  assert.equal(overlay.style.width,72);
  assert.equal(overlay.children[0].type,"Column");
  assert.deepEqual(overlay.anchor,{x:850,y:316});
});

test("32dp cookie shows only the star or a single score, with Flutter's full-mark formatting",()=>{
  for (const [score,label] of [[null,"☆"],[0,"0.0"],[7.5,"7.5"],[10,"10"]]) {
    const star=find(setup(score).tree,"detail-action-star-btn");
    const badge=star.children[0];
    assert.equal(badge.shape,"cookie12Sided");
    assert.equal(badge.size,32);
    assert.equal(badge.children.length,1);
    assert.deepEqual(badge.children[0].children,[label]);
    assert.equal(!!find(star,"detail-action-rating-value"),score!==null);
  }
});

test("column drag commits once, respects haptics, supports half steps and drag-to-clear",()=>{
  for (const hapticsEnabled of [false,true]) {
    const {column,feedback}=setup();
    const scores=[];
    const controller={view:()=>({wheelConfig:{hapticsEnabled}}),
      hitTest:({y},layout,canClear)=>canClear && y>=layout.ratingClearRect.top
        ? {kind:"rating_clear"} : {kind:"rating_bar",rating:Math.round((1-y/162)*100)/10}};
    const mount=rating=>column.ReactionScoreColumn({controller,rating:()=>rating,
      commit:s=>scores.push(s),clear:()=>scores.push(null)});
    assert.equal(find(mount(null),"rating-clear-btn"),undefined);
    const root=mount(8);
    assert.ok(find(root,"rating-clear-btn"));
    const bar=find(root,"reaction-rating-column");
    const point={locationX:25,locationY:81};
    bar.onTouchStart(point);
    bar.onTouchMove(point);
    bar.onTouchEnd(point);
    bar.onPress({position:{x:25,y:81}});
    bar.onAccessibilityAction({actionName:"increment"});
    bar.onAccessibilityAction({actionName:"decrement"});
    bar.onTouchStart(point);
    bar.onTouchMove({...point,locationY:190});
    bar.onTouchEnd({...point,locationY:190});
    assert.deepEqual(scores,[5,8.5,7.5,null]);
    assert.deepEqual(feedback,hapticsEnabled ? ["selection","light","light","light","selection","medium","medium"] : []);
  }
});

test("Twemoji respects opt-out, tries local before remote, and recovers to the system glyph",()=>{
  const {loadComponent}=setup();
  const {ReactionGlyph}=loadComponent("./ReactionGlyph.tsx");
  const controller={view:()=>({wheelConfig:{useTwitterEmojiFont:true}}),glyphSources:()=>["local","remote"]};
  const props={controller,item:{glyph:"⭐"},size:20};
  const mount=ReactionGlyph(props);
  assert.equal(mount().children[1].src,"local");
  mount().children[1].onError();
  assert.equal(mount().children[1].src,"remote");
  mount().children[1].onLoad();
  assert.equal(mount().children.length,1);
  mount().children[0].onError();
  assert.equal(mount().children[0].type,"Text");
  assert.equal(ReactionGlyph({...props,twemoji:false})().children.length,1);
  assert.equal(ReactionGlyph({...props,twemoji:false,item:{imageRef:"custom"}})().children[1].src,"custom");
});

test("the real wheel forwards the unshifted hold origin, draws a bounded surface and shares the rating column",()=>{
  const {loadComponent,feedback}=setup();
  const {VenireReactionWheel}=loadComponent("./VenireReactionWheel.tsx");
  const anchor={x:5,y:9};
  const rect={left:270,top:20,width:40,height:176};
  const layout={origin:{x:121,y:120},hubRadius:26,outerSlots:[],shortcutSlots:[],
    innerSlots:[{center:{x:121,y:50},endRadius:100}],ratingBarRect:rect,ratingClearRect:{width:40}};
  const config={innerSlotIds:["heart"],hapticsEnabled:true};
  const calls=[],selected=[];
  let drag;
  const stage=VenireReactionWheel({anchor,stageWidth:5120,stageHeight:2880,
    activeEmojiIds:()=>[],currentRating:()=>null,onSelectEmoji:id=>selected.push(id),
    controller:{view:()=>({wheelConfig:config,catalog:[{emojiId:"heart",label:"Love",glyph:"❤"}]}),
      computeLayout:()=>layout,hitTest:(...args)=>{
        calls.push(args);
        return args[0].y===50 ? {kind:"slot",ring:0,index:0} : {kind:"none"};
      }},
    bindPointer:fn=>{drag=fn;}});
  assert.equal(stage.children.find(c=>c.type==="Column").dock,rect);
  const box=stage.children.find(c=>c.type==="Canvas").style;
  assert.equal(box.width,228);
  assert.equal(box.height,228);
  assert.equal(drag(anchor,true),false);
  assert.equal(calls[0][4],anchor);
  assert.equal(drag(layout.innerSlots[0].center,false),false);
  assert.equal(drag(layout.innerSlots[0].center,true),true);
  assert.deepEqual(selected,["heart"]);
  assert.deepEqual(feedback,["selection","light"]);
  stage.children.find(c=>c.onMouseMove).onPress({position:anchor});
  assert.equal(calls.at(-1)[4],undefined);
});
