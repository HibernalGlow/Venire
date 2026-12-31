// Pure component callbacks. No window, network or NSH host.
import {expect, mock, test} from "bun:test";

const jsx = (type:unknown,props:any)=>({type,props});
for (const name of ["react/jsx-dev-runtime","nsh/jsx-dev-runtime","nsh/jsx-runtime"])
  mock.module(name,()=>({jsxDEV:jsx,jsx,jsxs:jsx,Fragment:"Fragment"}));
function signal<T>(value:T) {return Object.assign(()=>value,{set(next:T){value=next;}});}
mock.module("nsh",()=>({signal,View:"View",List:"List",Text:"Text",Image:"Image"}));
mock.module("nsh-m3",()=>({Button:"Button"}));
const ui="../../nsh/packages/venire-ui/src/components/";
const app="../../nsh/workbench/";
for(const path of ["cards/PtiloArtworkScrim","cards/PtiloArtworkBadgeRow","cards/PtiloBookmarkHeartButton",
  "widget_board","search_workspace/PtiloSearchSmartRouter","search_workspace/SearchGroupingAdapters",
  "../i18n/nsh_i18n"])mock.module(ui+path,()=>({}));
for(const path of ["src/FreyaWidgetBoard","src/ptiloBackend","search/searchBackendHelpers",
  "search/searchBackend","search/SearchIcons"])mock.module(app+path,()=>({}));
mock.module(ui+"expressive/expressive_theme",()=>({useVenireExpressiveTheme:()=>()=>({
  colors:new Proxy({},{get:()=>"#111111"}),
})}));
mock.module(ui+"expressive/expressive_motion",()=>({useVenireMotion:()=>()=>({})}));
mock.module(ui+"cards/PtiloCardMotion",()=>({
  PTILO_CARD_NSH_SPRINGS:{},resolvePtiloCardMotionSpec:()=>({}),resolvePtiloCardProgress:()=>0,
  resolvePtiloCardTransform:()=>({}),resolvePtiloCardEnterStyle:()=>({}),
}));
mock.module(ui+"carousel/VenireExpressiveCarousel",()=>({VenireExpressiveCarousel:"Carousel"}));
mock.module(ui+"local_ranking",()=>({createLoadMoreThrottleGuard:()=>({}),resolvePaginationFooterMode:()=>"none"}));
const {PtiloOverlayArtworkCard}=await import("../../nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard");
mock.module(ui+"cards",()=>({PtiloOverlayArtworkCard}));
const {SearchResultsPane}=await import("../../nsh/workbench/search/SearchResultsPane");
const {SearchBoardPreviewPane}=await import("../../nsh/workbench/src/PtiloSearchBoardSections");
const {PtiloArtworkCarousel}=await import("../../nsh/packages/venire-ui/src/components/carousel/PtiloMediaCarousel");
function find(tree:any,key:any):any {
  if(!tree || typeof tree!=="object")return;
  if(tree.type===key)return tree;
  for(const child of Array.isArray(tree)?tree:[tree.props?.children]){
    const result=find(child,key);
    if(result)return result;
  }
}
const art={id:"pixiv:12",title:"Title",artistName:"Name",bookmarkCount:0,cover:"a",pagePreviewUrls:["a","b","c"]};
function carousel(card:any){
  const row=PtiloOverlayArtworkCard(card.props);
  return (PtiloArtworkCarousel(find(row,PtiloArtworkCarousel).props) as any).props;
}
for(const compact of [true,false])test("search carousel keeps selected page in "+(compact?"compact":"desktop")+" mode",()=>{
  const opened:any[]=[];
  const preview:any[]=[];
  const common={isDark:()=>false,bookmarkedIds:()=>[],onOpenDetail:(...args:any[])=>opened.push(args),
    onPreview:(...args:any[])=>preview.push(args)};
  const results=SearchResultsPane({...common,compact,workResults:[art],colors:{},
    mobileCardWidth:()=>200,mobileCardHeight:()=>260} as never);
  const items=carousel(find(results,"List").props.children(()=>art));
  items.onItemPress(2);
  expect(items.active()).toBe(2);
  items.onItemPress(2);
  if(compact){
    expect(opened).toEqual([[art.id,2]]);
    return;
  }
  expect(opened).toEqual([]);
  expect(preview).toEqual([[art.id,2]]);
  const pane=()=>SearchBoardPreviewPane({...common,artwork:art,activePage:preview.at(-1)[1]} as never);
  const side=carousel(find(pane(),PtiloOverlayArtworkCard));
  expect(side.active()).toBe(2);
  side.onItemPress(2);
  side.onItemPress(1);
  expect(preview.at(-1)).toEqual([art.id,1]);
  find(pane(),"Button").props.onPress();
  expect(opened).toEqual([[art.id,2],[art.id,1]]);
});
