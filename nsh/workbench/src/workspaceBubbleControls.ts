// Select the current site's Crux projection for the one shared bubble shell.
// No mirror of the Rossi page list or window state is maintained here.
import { computed, untracked } from "nsh";
import { BubblesFacade } from "venire-bubbles-nshm";
import { StateFacade } from "venire-state-nshm";
import type { WorkspaceBubbleItem } from "../../packages/venire-ui/src/components/bubbles/types";
import type { RossiPages } from "../pages/rossi/rossiPages";
import type { AppBubblesController } from "./appBubblesController";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { parseMobileBubblePlacement } from "../../packages/site-shell/src/shell/ptilo_top_bar_config";
import { ROSSI_DEFAULT_TAB } from "./rossiContract";

export interface RossiBubbleSource {
  pages: RossiPages;
  active: () => boolean;
  selectedNav: () => string;
}

export type BubbleControls = Pick<AppBubblesController,
  "items"|"activeItem"|"activeBubbleId"|"barState"|"windowMode"|"island"|"classify"|
  "select"|"dismiss"|"cycle"|"toggleBarExpanded"|"toggleFloating"|"toggleOverflow"|
  "setBarState"|"setWindowMode"|"navigateBackInWorkspace"|"resolvePlacement">;

const PTILO_INLINE_BUBBLE_NAVS = new Set([
  "recommend",
  "discover",
  "following",
  "library",
  "me",
  "search",
]);

export function workspaceBubbleControls(app:AppBubblesController, source:RossiBubbleSource, store:FreyaSharedStore) {
  const {pages,active:rossi}=source;
  const strip=()=>pages.ready()?pages.view():undefined;
  const inline=()=>{
    const nav=source.selectedNav();
    return rossi() ? nav===ROSSI_DEFAULT_TAB : PTILO_INLINE_BUBBLE_NAVS.has(nav);
  };
  const placement=computed(()=>{
    const value=parseMobileBubblePlacement(store.bubblePlacement(rossi() ? "inTopBar" : "floatingAboveDock"));
    const pageKey=rossi() ? ROSSI_DEFAULT_TAB : source.selectedNav();
    const config=store.resolveTopBarConfigForPage(pageKey);
    return value==="inTopBar" && inline() && config?.topBarActions.some(r=>r.id==="bubble" && r.placement==="hidden")
      ? "inBottomDock" : value;
  });
  const items = computed<readonly WorkspaceBubbleItem[]>(() => {
    if (!rossi()) return app.items();
    const plugins = pages.plugins();
    return (strip()?.bubbles ?? []).map(p => {
      const plugin = plugins.get(p.pluginId);
      return {workspaceId:p.id,kind:"custom" as const,rossiBadge:p.badge,avatarUrl:p.cover || plugin?.iconUrl,
        displayTitle:[plugin?.name,p.title].filter(Boolean).join(" · ")};
    });
  });
  const activeBubbleId=computed(()=>rossi() ? strip()?.floating ?? null : app.activeBubbleId());
  const activeItem=()=>rossi() ? items().find(w=>w.workspaceId===activeBubbleId()) : app.activeItem();
  const barState=computed(()=>rossi()?strip()?.barState ?? "collapsed":app.barState());
  const send=(event:object)=>untracked(()=>{
    const before=strip();
    pages.send({op:"bubble",event});
    return before!==strip();
  });
  const controls:BubbleControls={
    activeBubbleId,activeItem,items,barState,
    windowMode:computed(() => {
      if (!rossi()) return app.windowMode();
      if (!activeBubbleId()) return "collapsed";
      return strip()?.fullscreen ? "fullscreen" : "floating";
    }),
    classify:app.classify,
    select:workspaceId => {
      if (!rossi()) return app.select(workspaceId);
      return send({op:"selectWorkspace",workspaceId}) ? activeItem() ?? null : null;
    },
    dismiss:workspaceId=>rossi()?send({op:"dismissWorkspace",workspaceId}):app.dismiss(workspaceId),
    cycle:step=>rossi()?send({op:"swipeCycleWorkspace",step}):app.cycle(step),
    toggleFloating:()=>rossi()?send({op:"toggleFloatingMode"}):app.toggleFloating(),
    toggleBarExpanded:()=>rossi() ? items().length>0 && send({op:"toggleBarExpanded"}) : app.toggleBarExpanded(),
    toggleOverflow:()=>rossi()?send({op:"toggleOverflow"}):app.toggleOverflow(),
    setBarState:state=>rossi()?send({op:"setBarState",state}):app.setBarState(state),
    setWindowMode:mode=>rossi()?send({op:"setWindowMode",mode}):app.setWindowMode(mode),
    navigateBackInWorkspace:()=>rossi()?send({op:"navigateBackInWorkspace"}):app.navigateBackInWorkspace(),
    resolvePlacement:(topBarCollapsed=false)=>rossi()?JSON.parse(BubblesFacade.resolvePlacement(JSON.stringify({
      isPhone:true,hasWorkspaces:items().length>0,placement:placement(),barState:barState(),topBarCollapsed,
      workspaceBubblesInBottomDock:false,isWorkspaceFocused:!!activeBubbleId(),
    }))):app.resolvePlacement(topBarCollapsed, placement()),
    island:(owner,sample)=>{
      if(!rossi())return app.island(owner,sample);
      if (!sample) pages.flushScroll(owner);
      const feedback=JSON.parse(StateFacade.rossiPages(JSON.stringify({op:"island",owner,sample})));
      if(feedback.changed)pages.send({op:"view"});
      if(feedback.error){pages.error.set(feedback.error);return {claimed:false,progress:0};}
      return feedback;
    },
  };
  return {...controls,rossi,inline,placement,
    overflowOpen:()=>rossi()?!!strip()?.overflowOpen:app.view().overflowOpen,
    hasMounted:()=>rossi()?!!strip()?.bubbles.length:app.view().mountedIds.length>0,
    configureRossi:(singleBubbleWindowMode:string)=>send({op:"configure",restoreOnStartup:false,singleBubbleWindowMode}),
  };
}
