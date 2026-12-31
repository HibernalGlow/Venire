// Run separately with Bun. Drive the actual editor and search slot without a window.
import {expect, mock, test} from "bun:test";
import {
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG, EMPTY_PTILO_TOP_BAR_CUSTOMIZATION, withTopBarPageOverride,
} from "../../nsh/packages/site-shell/src/shell/ptilo_top_bar_config";
import { dispatchResolvedAction } from "../../nsh/packages/reader-kit/src/rossi/rossi_operation_binding";

const jsx=(type:unknown,props:unknown)=>({type,props});
for(const lib of ["react/jsx-dev-runtime","nsh/jsx-dev-runtime","nsh/jsx-runtime"])
  mock.module(lib,()=>({jsx,jsxs:jsx,jsxDEV:jsx,Fragment:"Fragment"}));
mock.module("nsh",()=>({Text:"Text",View:"View",signal:<T>(value:T)=>
  Object.assign(()=>value,{set:(next:T)=>{value=next;}})}));
mock.module("nsh-m3",()=>({Card:"Card",Chip:"Chip",Icon:"Icon",Button:"Button",ButtonGroup:"Group",
  ButtonGroupItem:"Item",IconButton:"IconButton",Divider:"Divider",Badge:"Badge",Menu:"Menu",MenuItem:"MenuItem"}));
mock.module("nsh-m3/icons/rounded",()=>({TUNE:"tune",MORE_VERT:"more",SEARCH:"search",ARROW_UPWARD:"up",ARROW_DOWNWARD:"down"}));
mock.module("../../nsh/packages/venire-ui/src/components/chrome/PtiloTopBar",()=>({PtiloTopBar:"sample-bar"}));
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n",()=>({tr:(s:string)=>s}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_theme",()=>({
  useVenireExpressiveTheme:()=>()=>({colors:{onSurface:"#112233",primary:"#990000"}}),
}));
const {PtiloTopBarCustomizerPanel}=await import("../../nsh/packages/site-shell/src/shell/ptilo_top_bar_editor");
const {TopBarInlineSearchSlot}=await import("../../nsh/workbench/src/topBarZoneAdapter");
function find(node:any,id:string):any {
  if(!node || typeof node!=="object")return;
  if(node.props?.testID===id || node.type===id)return node;
  for(const child of Array.isArray(node)?node:[node.props?.children]){
    const found=find(child,id);
    if(found)return found;
  }
}
test("live editor drives the real search slot, rail and bubble placement without saving drafts",()=>{
  Object.assign(globalThis,{If:"If"});
  try{
    const pageId="rossi:discover";
    const saved=withTopBarPageOverride(EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,pageId,
      {...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,showSearchBox:true});
    let preview=saved,placement="",writes=0;
    const panel=PtiloTopBarCustomizerPanel({liveStage:true,pageId,customization:()=>saved,
      sampleTabs:[],isDark:()=>false,topBarActionMetas:[],bubblePlacement:()=>"inTopBar",
      onDraftChange:(custom,edge)=>{preview=custom;placement=edge;},
      onSave:(custom,edge)=>{expect(custom).toEqual(preview);expect(edge).toBe(placement);writes++;}});
    const search=()=>TopBarInlineSearchSlot({onOpenSearch(){},zoneConfig:()=>preview.pageOverrides[pageId]}) as any;
    expect(find(panel,"sample-bar")).toBeUndefined();
    expect(find(panel,"Text").props.style.color).toBe("#112233");
    expect(search().props.when).toBeTrue();
    find(panel,"topcustom-toggle-search").props.onPress();
    expect(search().props.when).toBeFalse();
    expect(find(panel,"topcustom-style-circle").props.selected).toBeTrue();
    find(panel,"topcustom-style-cover").props.onPress();
    expect(preview.pageOverrides[pageId].rossiPageStyle).toBe("cover");
    expect(saved.pageOverrides[pageId].rossiPageStyle).toBeUndefined();
    find(panel,"topcustom-edge-bottom").props.onPress();
    find(panel,"topcustom-bubble-inBottomDock").props.onPress();
    expect(preview.pageOverrides[pageId].rossiPageEdge).toBe("bottom");
    expect(placement).toBe("inBottomDock");
    expect(saved.pageOverrides[pageId].showSearchBox).toBeTrue();
    expect(writes).toBe(0);
    find(panel,"topcustom-save").props.onPress();
    expect(writes).toBe(1);
  } finally {Reflect.deleteProperty(globalThis,"If");}
});

test("right click dispatches the bound Reader action exactly once",()=>{
  const events:string[]=[];
  const handlers={onBack:()=>events.push("back"),onToggleRadialMenu:()=>events.push("wheel")};
  for(const action of ["reader.back","radial.open-default"])
    expect(dispatchResolvedAction({matched:true,action},handlers as never)).toBeTrue();
  expect(events).toEqual(["back","wheel"]);
});
