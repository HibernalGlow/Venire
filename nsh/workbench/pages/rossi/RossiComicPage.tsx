import { signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { BubblesFacade } from "venire-bubbles-nshm";
import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloDetailViewHost, type PtiloDetailViewHostProps } from "../../src/DesktopDetailSidebarHost";
import { SiteChrome } from "../../src/MobileSiteChrome";
import { createImageDetail } from "../../src/ptilo/imageDetail";
import { asArtwork } from "../../src/rossiArtwork";
import { fetchBreezeComicDetail, normalizeComicSummary } from "../../src/rossiBackend";
import { rossiTagSearch } from "../../src/rossiDetail";
import type { Destination, RossiPages } from "./rossiPages";

export type RossiDetailHost = Omit<PtiloDetailViewHostProps, "wideLayout">;

export function RossiComicPage(props:{
  pages:RossiPages; id:string; route:Extract<Destination,{kind:"comic"}>;
  host?:RossiDetailHost; compact:boolean;
}) {
  const {pages,id,route,host} = props;
  const chrome = SiteChrome();
  const scroll: RossiDetailHost["onDetailScroll"] = (previous,offset,extent,expansion) => {
    const view = pages.view();
    if (view.active === id && !view.floating && !view.readerActive && !pages.fullscreenDetail())
      chrome?.onDetailScroll(previous,offset,extent,expansion);
  };
  const theme = useVenireExpressiveTheme();
  if (!host) return <View class="flex-1 items-center justify-center gap-2" testID="rossi-comic-unavailable">
    <Text role="alert" style={{color:theme().colors.error}}>{tr("rossi.detail_unavailable")}</Text>
    <Button label={tr("rossi.close")} onPress={()=>pages.send({op:"close",id})} />
  </View>;
  // The shell can stay wide while the rail or the bubble narrows the inspector.
  const wide = signal(!props.compact);
  const {inspector,failure,load} = pages.bookViewport(id,()=>createComicViewport(pages,id,route));
  const back = () => <Button variant="text" label={tr("common.back")} onPress={() => pages.send({op:"close",id})} />;
  return <View class="flex-1 flex-col overflow-hidden" testID={"rossi-comic-" + id}
    style={{minHeight:0,minWidth:0}} onLayout={({bounds})=>{
      if (bounds.size.width>0 && bounds.size.height>0) wide.set(bounds.size.width>=640);
    }}>
    <If when={!failure() && !!inspector.art() && !!inspector.data()} else={
      failure() ? <View class="flex-1 items-center justify-center gap-2" testID="rossi-comic-error">
        <Text role="alert" style={{color:theme().colors.error}}>{failure()}</Text>
        <Button label={tr("rossi.retry")} onPress={() => void load()} />
        {pages.fullscreenDetail() ? back() : null}
      </View> : <View testID="rossi-comic-loading" class="flex-row items-center">
        {pages.fullscreenDetail() ? back() : null}
        <Text class="p-[16px]" style={{color:theme().colors.onSurface}}>{tr("rossi.loading_detail")}</Text>
      </View>
    }>
      {() => <PtiloDetailViewHost {...host} inspector={inspector} artwork={inspector.art} detailData={inspector.data}
        rossiLayouts={pages.layouts ?? host.rossiLayouts} detached={pages.page(id)?.detached}
        onDetailScroll={chrome ? scroll : undefined}
        onPopDetail={pages.page(id)?.detached ? undefined : ()=>pages.send({op:"detach",id})}
        activePage={inspector.page} selectedTags={inspector.tags} onSelectPage={inspector.select}
        wideLayout={wide} onStepArtwork={undefined} artworkIndex={undefined} artworkCount={undefined}
        onClose={() => pages.send({op:"close",id})}
        onToggleTag={tag => {
          const request = rossiTagSearch(inspector.data(),tag);
          if (request?.pluginId && request.keyword) pages.open(request.pluginId,request.keyword,
            {kind:"search",keyword:request.keyword,externArgs:request.extern});
        }} />}
    </If>
  </View>;
}

// The Rust page's warm lifetime owns this inspector. Moving to the shared
// bubble stage or resizing never reopens the preview stream or its cursor.
function createComicViewport(pages:RossiPages,id:string,route:Extract<Destination,{kind:"comic"}>) {
  const failure = signal("");
  // Navigation, preview requests and tags must stay local even if two pages show the same comic.
  const handle = BubblesFacade.engineCreate("{}");
  let releaseRequests:()=>void;
  const inspector = createImageDetail(undefined, raw => BubblesFacade.imageDetail(handle,raw),
    release => {releaseRequests=release;});
  let live = true;
  const dispose = () => {
    live = false;
    releaseRequests();
    BubblesFacade.engineDispose(handle);
  };
  const load = async () => {
    failure.set("");
    try {
      const page = pages.page(id);
      if (!page) return;
      const card = pages.comic(id) ?? normalizeComicSummary(page.pluginId,{
        comicId:route.comicId, title:page.title, extern:route.externArgs, cover:route.cover,
      });
      const {comic,detail} = await fetchBreezeComicDetail(card);
      if (!live || !pages.page(id)) return;
      inspector.open({...asArtwork(comic,comic.coverUrl),id:detail.id,
        sourceLabel:detail.sourceLabel, pageCount:detail.pageCount},false,detail);
      if (comic.coverUrl) pages.send({op:"cover",id,url:comic.coverUrl});
      if (comic.title && comic.title !== route.comicId) pages.send({op:"rename",id,title:comic.title});
    } catch (e) {
      if (live) failure.set(String(e));
    }
  };
  const transfer=pages.transfer(id);
  if (transfer) {
    try { inspector.open(transfer.art,false,transfer.data,transfer.page); }
    catch (error) { failure.set(String(error)); }
  } else void load();
  return {inspector,failure,load,dispose};
}
