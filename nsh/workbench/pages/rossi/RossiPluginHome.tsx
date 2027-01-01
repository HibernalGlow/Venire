import { cleanup, Image, List, signal, Text, View } from "nsh";
import { SEARCH, TUNE } from "nsh-m3/icons/rounded";
import { PageAction } from "./RossiPageRail";
import { Button, ButtonGroup, ButtonGroupItem, Card, Icon } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { SiteScroll, SiteTitle, SiteTitleWorkspaceAnchor } from "../../src/MobileSiteChrome";
import { fetchBreezeHomeTabs, type BreezeHomeTab, type BreezePluginInfoRecord, type BreezeShortcut } from "../../src/rossiBackend";

// Only sources with no local shortcuts need a bundle to discover their links.
// Browse remains actionable while metadata loads, including on offline failures.
function BundleLinks(props:{plugin:BreezePluginInfoRecord; pages:import("./rossiPages").RossiPages}) {
  const {pages,plugin} = props;
  const local = signal<readonly BreezeHomeTab[]>([]);
  let live = true;
  cleanup(()=>{live=false;});
  if (!plugin.shortcuts?.length && !pages.loadedTabs(plugin.uuid).length) {
    void fetchBreezeHomeTabs(plugin.uuid).then(res=>{
      if (live && res.ok) local.set(res.tabs);
    }).catch(()=>{ /* The direct browse page provides the error and retry UI. */ });
  }
  const entries = () => local().length ? local() : pages.loadedTabs(plugin.uuid);
  return <>
    {entries().map(tab => (
      <Button variant="tonal" size={44} label={tab.title} testID={"rossi-home-bundle-" + plugin.uuid + "-" + tab.id}
        onPress={()=>pages.openTab(plugin.uuid,tab)} />
    ))}
  </>;
}

export function RossiPluginHome(props: {
  pages?: import("./rossiPages").RossiPages;
  plugins: readonly BreezePluginInfoRecord[];
  compact: boolean;
  onOpenPlugins: () => void;
  belowHeader?: () => import("nsh").JSX.Element;
  bubbleSlot?: () => import("nsh").JSX.Element;
  onCustomize?: () => void;
  onSearch: (id?: string) => void;
  onBrowse: (plugin: BreezePluginInfoRecord) => void;
  onShortcut: (plugin: BreezePluginInfoRecord, item: BreezeShortcut) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const scroll = props.pages?.homeScroll?.().bind();
  return <View class="flex-1 flex-col" testID="rossi-plugin-home">
    <SiteTitle>
      <View class="flex-row items-center justify-between px-[16px] py-[8px]">
        <SiteTitleWorkspaceAnchor class="flex-row items-center">
          <Text style={{fontSize: props.compact ? 20 : 17, fontWeight:"700", color:theme().colors.onSurface}}>
            {tr("rossi.home")}
          </Text>
        </SiteTitleWorkspaceAnchor>
        <View class="flex-row items-center gap-2">
          {props.bubbleSlot?.()}
          <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel={tr("rossi.home")}>
            {props.pages ? (
              <ButtonGroupItem
                testID="rossi-home-search"
                label=""
                accessibilityLabel={tr("rossi.aggregate_search")}
                leadingIcon={<Icon source={SEARCH} size={16} color="onSurface" />}
                onPress={() => props.onSearch()}
              />
            ) : null}
            <ButtonGroupItem
              testID="rossi-home-manage"
              label={tr("rossi.manage")}
              onPress={props.onOpenPlugins}
            />
            {props.onCustomize ? (
              <ButtonGroupItem
                testID="rossi-home-customize"
                label=""
                accessibilityLabel={tr("rossi.customize_bar")}
                leadingIcon={<Icon source={TUNE} size={16} color="onSurface" />}
                onPress={props.onCustomize}
              />
            ) : null}
          </ButtonGroup>
        </View>
      </View>
    </SiteTitle>
    {props.belowHeader?.()}
    <SiteScroll style={{flex:1}} contentStyle={{alignItems:"center", padding:16}}
      contentOffset={scroll?.contentOffset} scrollRef={scroll?.scrollRef}
      onScroll={scroll?.onScroll} onLayout={scroll?.onLayout} onWheel={scroll?.onWheel}
      onScrollDragStart={scroll?.onScrollDragStart} onScrollEnd={scroll?.onScrollEnd} onMomentumEnd={scroll?.onMomentumEnd}>
      <List viewport="parent" onLayout={scroll?.onContentLayout} style={{width:"100%",maxWidth:800}} contentStyle={{gap:8}}
        each={props.plugins} keyExtractor={plugin => plugin.uuid} estimatedItemSize={132}>
        {plugin => (
          <Card variant="filled" shape="large" containerColor="surfaceContainerLow">
            <View class="flex-col p-[16px]" style={{gap:8}}>
              <View class="flex-row items-center" style={{gap:8}}>
                {plugin().iconUrl ? <Image src={plugin().iconUrl} style={{width:32,height:32,borderRadius:8}} /> : null}
                <Text class="flex-1 line-clamp-1" style={{fontSize:16,fontWeight:"700",color:theme().colors.onSurface}}>
                  {plugin().name}
                </Text>
                <Button testID={"rossi-home-search-" + plugin().uuid} label={tr("rossi.search_source")} variant="text"
                  onPress={() => props.onSearch(plugin().uuid)} />
                {props.pages ? <Button testID={"rossi-home-settings-" + plugin().uuid} label={tr("rossi.settings")} variant="text"
                  onPress={() => props.pages!.open(plugin().uuid,tr("rossi.settings"),{kind:"settings"})} /> : null}
              </View>
              <View class="flex-row flex-wrap" style={{gap:8}}>
                {plugin().shortcuts?.map((entry, index) => (
                  <Button variant="tonal" size={44} label={entry.title}
                    testID={"rossi-home-link-" + plugin().uuid + "-" + (entry.id || index)}
                    onPress={() => props.onShortcut(plugin(), entry)} />
                ))}
                {props.pages && (plugin().haveHome || !plugin().shortcuts?.length)
                  ? <BundleLinks plugin={plugin()} pages={props.pages} /> : null}
                {plugin().haveHome || !plugin().shortcuts?.length ?
                  <Button variant="outlined" label={tr("rossi.browse")} size={44}
                    testID={"rossi-home-browse-" + plugin().uuid} onPress={() => props.onBrowse(plugin())}/> : null}
              </View>
            </View>
          </Card>
        )}
      </List>
    </SiteScroll>
  </View>;
}
