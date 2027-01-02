import { SystemMaterial } from "../../../packages/venire-ui/src/components/chrome/system_material";
import { computed, effect, openUrl, signal, Text, untracked, View, WebView } from "nsh";
import { configureVenireLayoutSpring, useVenireMotion } from "../../../packages/venire-ui/src/components/expressive/expressive_motion";
import { VenireWindowChromeContext } from "../../../packages/venire-ui/src/components/chrome/venire_window_chrome_parity";
import { SiteChrome } from "../../src/MobileSiteChrome";
import { TopBarConfiguredActions } from "../../src/topBarZoneAdapter";
import { Button, Icon } from "nsh-m3";
import { ResizablePanel, ResizablePanelGroup } from "nsh/base";
import { TUNE, SETTINGS, DARK_MODE } from "nsh-m3/icons/rounded";
import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { listInstalledBreezePlugins, loadRossiPreferences, type BreezePluginInfoRecord } from "../../src/rossiBackend";
import { RossiDiscoverPage, type RossiDiscoverPageProps } from "./RossiDiscoverPage";
import { RossiComicPage, type RossiDetailHost } from "./RossiComicPage";
import { RossiPluginForm } from "./RossiPluginForm";
import { RossiPluginsPage } from "./RossiPluginsPage";
import { RossiSearchPage } from "./RossiSearchPage";
import { PageAction, RossiPageRail } from "./RossiPageRail";
import { createRossiPages, type RossiPages } from "./rossiPages";

interface Props extends Omit<RossiDiscoverPageProps,"onOpenPlugins"|"onOpenSearch"> {
  detailHost?: RossiDetailHost;
  detachedOnly?: boolean;
  onBubbleList?:()=>void;
  onToggleDarkMode?:()=>void;
  onOpenSettings?:()=>void;
  maskedKeywords?:readonly string[];
}

function PluginWebPage(props:{url:string}) {
  const theme = useVenireExpressiveTheme();
  const failed = signal(false);
  return failed() ? <View class="flex-1 items-center justify-center gap-2 p-[16px]">
    <Text style={{color:theme().colors.onSurface}}>{props.url}</Text>
    <Button label={tr("rossi.open_browser")} onPress={()=>void openUrl(props.url)} />
  </View> : <WebView class="flex-1" src={props.url} onError={()=>failed.set(true)} />;
}

function RetainedPage(props:Props & RossiDiscoverPageProps & {
  pages:RossiPages; id:string; source?:BreezePluginInfoRecord; reload:()=>void;
}) {
  const theme = useVenireExpressiveTheme();
  const {pages,id,source} = props;
  const material = SystemMaterial();
  const content = untracked(() => pages.mount(id,source?.uuid ?? ""));
  const current = () => pages.page(id);
  const floating = computed(() => pages.view().floating === id);
  const visible = computed(() => floating() || pages.view().active === id);
  const selfHeaded = Boolean(content.viewport || content.manage || content.search || content.comic);
  const showHeader = computed(() => !selfHeaded && !floating() && visible());
  const interactive = () => visible() && (!pages.view().floating || floating());
  const cover = (url:string) => {
    if (current() && current()?.cover !== url) pages.send({op:"cover",id,url});
  };
  // Header and content occupy independent full-width rectangles. A restored
  // panel's display mode and the title's intrinsic width cannot size the book.
  const chrome = SiteChrome();
  const windowChrome = VenireWindowChromeContext();
  const collapsed = () => !!chrome?.topHidden();
  const headerHeight = () => collapsed() ? 0 : 44;
  return <View testID={"rossi-panel-" + id} class="absolute overflow-hidden flex-col" role="tabpanel"
    accessibilityElementsHidden={!interactive()} accessibilityLabel={current()?.title}
    style={{flexDirection:"column",alignItems:"stretch",top:0,bottom:0,left:0,right:0,
      backgroundColor:floating() ? material.paint("overlay", theme().colors.surface) : material.content(theme().colors.surface),pointerEvents:interactive()?"auto":"none",display:visible()?undefined:"none"}}>
    {showHeader() ?
      <View testID="rossi-panel-header" class="flex-row items-center px-[12px]"
        desktop={windowChrome().contentUnderTitleBar ? { windowDrag: true } : undefined}
        accessibilityElementsHidden={collapsed()}
        style={{position:"absolute",top:0,left:0,right:0,height:headerHeight(),flexShrink:0,minWidth:0,
          overflow:"hidden",pointerEvents:collapsed()?"none":"auto"}}>
        <Text class="flex-1 truncate font-bold" style={{minWidth:0,color:theme().colors.onSurface}}>{current()?.title}</Text>
        {props.bubbleSlot?.()}
      </View> : null}
    <View testID="rossi-panel-body" class="absolute flex-col overflow-hidden"
      style={{top:showHeader()?headerHeight():0,left:0,right:0,bottom:0,flexDirection:"column",minWidth:0,minHeight:0}}>
      {showHeader() ? props.belowHeader?.() : null}
      {content.manage ? <RossiPluginsPage compact={props.compact} onPluginsChanged={props.reload} /> :
        content.url ? <PluginWebPage url={content.url} /> :
        content.settings && source ? <RossiPluginForm inline plugin={source} login={false}
          onClose={()=>pages.send({op:"close",id})} /> :
        content.comic ? <RossiComicPage pages={pages} id={id} route={content.comic}
          host={props.detailHost} compact={props.compact} /> :
        content.search ?
        <RossiSearchPage scroll={content.scroll} source={source} compact={props.compact} sharedStore={props.sharedStore} search={()=>content.search!} maskedKeywords={props.maskedKeywords}
          onCover={cover} onSearch={props.onOpenSearch} onOpenComic={props.onOpenComic} onOpenReader={pages.openComicReader}
          onQuery={title=>pages.send({op:"rename",id,title})} /> :
        source && content.viewport ? <RossiDiscoverPage {...props} viewport={content.viewport}
          sources={[source]} onCover={cover} /> : null}
    </View>
  </View>;
}

export function RossiDiscoverWorkspace(props: Props) {
  const material = SystemMaterial();
  const pages = props.pages ?? createRossiPages();
  const theme = useVenireExpressiveTheme();
  const {sources,plugins}=pages;
  const reload = () => {
    let error = "";
    const enabled = listInstalledBreezePlugins(msg=>{error=msg;}).filter(p=>p.isEnabled && !p.isDeleted);
    if (error) { pages.error.set(error); return; }
    sources.set(enabled);
    pages.send({op:"reconcile",enabled:enabled.map(p=>p.uuid)});
  };
  if (!props.detachedOnly || !untracked(sources).length) untracked(reload);
  if (!pages.ready()) return <Text class="p-[16px]" style={{color:theme().colors.error}}>{pages.error()}</Text>;
  const prefs = loadRossiPreferences();
  const portrait = signal(props.compact);
  // Constrain the expanded strip on short landscape windows. The shelf
  // is part of this viewport, so measuring it cannot feed back into itself.
  const shelfCover = signal(96);
  const config = () => props.sharedStore?.resolveTopBarConfigForPage("rossi:discover");
  const side = computed(()=>{
    const edge=config()?.rossiPageEdge;
    return edge && edge!=="auto" ? edge : portrait() ? "top" : prefs.tabSide ?? "left";
  });
  const horizontal = computed(()=>side()==="top" || side()==="bottom");
  const emptyReader = computed(()=>pages.reader.active() && !pages.reader.launch());
  const home = computed(()=>!pages.view().active && !emptyReader());
  const chrome = SiteChrome();
  const motion = useVenireMotion();
  const preferred = computed(() => config()?.rossiPageStyle === "cover");
  const preview = () => !!props.sharedStore?.topBarDraft?.();
  const expanded = computed(() => preview() ? preferred() : pages.expanded() ?? preferred());
  let previous = untracked(preferred);
  if (!props.detachedOnly) effect(() => {
    const next = preferred();
    if (next !== previous && !preview()) pages.expanded.set(undefined);
    if (!preview()) previous = next;
  });
  const toggle = () => {
    const {tier,systemReducedMotion} = motion();
    configureVenireLayoutSpring("navWorkspace",tier,systemReducedMotion);
    pages.expanded.set(!expanded());
  };
  const hidden = () => pages.fullscreenDetail() ||
    (side()==="top" ? !!chrome?.topHidden() : side()==="bottom" && !!chrome?.dockHidden());
  const showSelectedClose = computed(() => Boolean(config()?.rossiTabCloseButton));
  const width = () => expanded() ? Math.min(260,Math.max(144,pages.width() ?? prefs.tabRailWidth ?? 168)) : (showSelectedClose() ? 86 : 60);
  const rail = () => <RossiPageRail pages={pages} plugins={plugins()} horizontal={horizontal()} mode={config()?.tabDisplayMode}
    edge={side()} shelfCover={shelfCover()} expanded={expanded()} onToggle={toggle} hidden={hidden()} icons={prefs.tabIconEnabled!==false}
    width={width()} showSelectedClose={showSelectedClose()} />;
  const belowHeader = () => side()==="top" ? rail() : null;
  const bubbleSlot = () => <TopBarConfiguredActions zoneConfig={config} ruleSource="topBarActions"
    size={()=>props.compact?34:36} testID="rossi-top-tools"
    showCustomizeInOverflow={Boolean(props.onOpenTopBarCustomizer)}
    onOpenCustomize={props.onOpenTopBarCustomizer}
    actions={[
      ...(props.bubbleSlot ? [{id:"bubble",label:tr("bubble.list",{count:pages.view().bubbles.length}),
        renderIcon:()=>null,renderSlot:props.bubbleSlot, onPress:props.onBubbleList}] : []),
      {id:"uiMode",label:tr("rossi.toggle_theme"),defaultPlacement:"hidden",onPress:props.onToggleDarkMode,
        renderIcon:()=> <Icon source={DARK_MODE} size={18} color="onSurface" />},
      {id:"settings",label:tr("rossi.settings"),defaultPlacement:"hidden",onPress:props.onOpenSettings,
        renderIcon:()=> <Icon source={SETTINGS} size={18} color="onSurface" />},
    ]} />;
  const sidebar = () => <ResizablePanel fixed visible={!pages.fullscreenDetail()} size={width()}
    minSize={expanded()?144:(showSelectedClose()?86:60)}
    maxSize={expanded()?260:(showSelectedClose()?86:60)} onResize={e=>{if(expanded())pages.width.set(e.size);}}>
    {rail()}
  </ResizablePanel>;
  const openSearch:RossiDiscoverPageProps["onOpenSearch"] = (pluginId,keyword="",externArgs) => {
    pages.open(pluginId ?? "",keyword.trim() || tr(pluginId ? "rossi.search" : "rossi.aggregate_search"),
      {kind:"search",keyword,externArgs});
  };
  const openComic = props.detailHost ? pages.openComic : props.onOpenComic;
  const openPlugins = () => pages.open("",tr("rossi.manage"),{kind:"manage"});
  // Only one host owns a page at a time. The shared application shell
  // supplies all window controls, drag targets, island and expanded list.
  const mounted = computed(() => pages.view().mounted.filter(id => pages.page(id)?.detached === !!props.detachedOnly));
  const panels=()=> <Each of={mounted()} key={id=>id}>{id => {
      const source = untracked(()=>plugins().get(pages.page(id())!.pluginId));
      const foreground=()=>!props.detachedOnly && pages.view().active===id() && !emptyReader();
      return <RetainedPage {...props} belowHeader={()=>foreground()?belowHeader():null}
        bubbleSlot={()=>foreground()?bubbleSlot():null} id={id()} pages={pages} source={source} reload={reload}
        onOpenSearch={openSearch} onOpenComic={openComic} onOpenReader={pages.openComicReader} onOpenPlugins={openPlugins} />;
    }}</Each>;
  if (props.detachedOnly) return <View testID="rossi-bubble-pages" class="flex-1 relative overflow-hidden" style={{minHeight:0,minWidth:0}}>
    {panels()}
  </View>;
  const stage = () => <View class="flex-1 relative flex-col" style={{minWidth:0,minHeight:0}}>
    <View class="absolute inset-0 flex-col" accessibilityElementsHidden={!home() || !!pages.view().floating}
      style={{display:home()?undefined:"none",pointerEvents:home() && !pages.view().floating?"auto":"none"}}>
      <RossiDiscoverPage {...props} belowHeader={()=>home()?belowHeader():null}
        bubbleSlot={()=>home()?bubbleSlot():null} sources={sources()} pages={pages} onOpenSearch={openSearch}
        onOpenComic={openComic} onOpenReader={pages.openComicReader} onOpenPlugins={openPlugins} />
    </View>
    {panels()}
    {emptyReader() ? <View class="absolute inset-0 flex-col" style={{flexDirection:"column",alignItems:"stretch",zIndex:4,backgroundColor:theme().colors.surface}}>
      <View class="flex-row items-center px-[12px]" style={{height:52,flexShrink:0}}>
        <Text class="flex-1 font-bold" style={{color:theme().colors.onSurface}}>{tr("rossi.reader_tab")}</Text>
        {bubbleSlot()}
      </View>
      {belowHeader()}
      <View class="flex-1 items-center justify-center gap-2">
        <Text style={{color:theme().colors.onSurfaceVariant}}>{tr("rossi.reader_empty")}</Text>
        <Button label={tr("rossi.home")} onPress={pages.home}/>
      </View>
    </View> : null}
  </View>;
  return <View onLayout={({bounds})=>{
    const {height,width}=bounds.size;
    if (height>0 && width>0) {
      portrait.set(height>=width);
      shelfCover.set(Math.max(48,Math.min(96,Math.round(height * 0.4) - 120)));
    }
  }} testID="rossi-discover-workspace" class="flex-1 relative flex-col" style={{flexDirection:"column",backgroundColor:material.content(theme().colors.surface)}}>
    {pages.error() ? <Text role="alert" class="p-[8px]" style={{color:theme().colors.error}}>{pages.error()}</Text> : null}
    {horizontal() ? stage() : <ResizablePanelGroup class="flex-1" axis="horizontal" disabled={!expanded()}
      handleAccessibilityLabel={tr("rossi.resize_pages")} handleStyle={{backgroundColor:theme().colors.outlineVariant}}>
      {side()==="left" ? sidebar() : null}
      <ResizablePanel minSize={props.compact ? 160 : 280}>{stage()}</ResizablePanel>
      {side()==="right" ? sidebar() : null}
    </ResizablePanelGroup>}
    {side()==="bottom" ? rail() : null}
  </View>;
}
