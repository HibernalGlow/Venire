// Host-free TSX contract checks. No windows, accounts, database, or network.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "../../../../../migration/ptilo_ast/audit/node_modules/typescript/lib/typescript.js";

const jsx = (type, props, ...children) => ({type, ...props, children:children.flat().filter(Boolean)});
function setup() {
  const effects = [];
  const signal = value => Object.assign(()=>value,{set:v=>{value=v;}});
  const modules = {
    nsh:{signal,computed:f=>f, effect:f=>effects.push(f),Overlay:"Overlay",View:"View",Text:"Text",
      windowSize:()=>({width:1520,height:900})},
    "nsh-m3":{Button:"Button",Card:"Card"},
    "../../i18n/nsh_i18n":{tr:k=>k},
    "../detail/detail_tokens":{detailHexAlpha:()=>""},
    "../expressive/expressive_theme":{useVenireExpressiveTheme:()=>()=>({colors:{}})},
    "./VenireReactionWheel":{VenireReactionWheel:"Wheel"},
    "./VenireReactionPickerAndEditor":{VenireReactionPickerDialog:"Picker"},
    "./ReactionScoreColumn":{ReactionScoreColumn:"Column"},
  };
  // NSH keeps a single mounted owner. Reevaluate the JSX only, so touch
  // handlers and overlay bindings share the same drag session.
  const source = readFileSync(new URL("./VenireReactionInlineRow.tsx",import.meta.url),"utf8")
    .replace(/\n  return \(\s*<View/, "\n  return () => (<View");
  const code = ts.transpileModule(source,
    {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:"jsx",target:ts.ScriptTarget.ES2022}}).outputText;
  const out = {};
  Function("require","exports","jsx",code)(key=>modules[key] ?? {},out,jsx);
  const controller = {subjectState:()=>({emojiIds:[],rating:null}),view:()=>({catalog:[],wheelConfig:{longPressDelayMs:480}})};
  const render = out.VenireReactionInlineRow({controller,subjectKey:"pixiv:42",isDark:()=>false});
  const tree = render();
  effects.forEach(fn=>fn());
  return {tree,render};
}
const find = (tree,id) => tree.testID === id ? tree :
  tree.children?.map(child=>find(child,id)).find(Boolean);
const press = {clickCount:1,position:{x:9,y:12},pagePosition:{x:829,y:312}};

test("tap opens a fixed root overlay at the measured trigger, adding no row below it",()=>{
  const {tree,render}=setup();
  const trigger=find(tree,"detail-action-add-review-btn");
  trigger.onLayout({bounds:{size:{width:100}}});
  trigger.onPress(press);
  const opened = render();
  const layer = find(opened,"reaction-anchor-layer");
  assert.equal(layer.type,"Overlay");
  assert.deepEqual(layer.style,{left:0,top:0,right:0,bottom:0});
  assert.equal(opened.children.filter(child=>child.type!=="Overlay").length,tree.children.length);
  const wheel = layer.children[0];
  assert.equal(wheel.type,"Wheel");
  assert.deepEqual(wheel.anchor,{x:870,y:317});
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
