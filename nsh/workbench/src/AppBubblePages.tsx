import { OpenNovelRequest } from "./flutter_parity/venire_contracts";
import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { cleanup, computed, effect, List, signal, Text, untracked, View } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloOverlayArtworkCard } from "../../packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { WorkspaceBubbleItem } from "../../packages/venire-ui/src/components/bubbles";
import { AppWorkspacePages, type AppWorkspacePagesProps } from "./AppWorkspacePages";
import { DownloadNovelExport, NovelDownloadButton } from "./DownloadNovelExport";
import { PtiloArtistBubbleHost } from "./PtiloArtistBubbleHost";
import type { AppBubblesController } from "./appBubblesController";
import { PtiloDetailViewHost, type PtiloDetailViewHostProps } from "./DesktopDetailSidebarHost";
import { detailTabStrip, detailTabZone } from "./detailTabStrip";
import { detailContext } from "./detailPanel";
import { createImageDetail } from "./ptilo/imageDetail";
import { resolveCachedImageUrl, type ArtworkDetailReply, type LivePtiloArtwork } from "./ptiloBackend";
import { mapIllustSummary, type RawIllustSummary } from "./ptiloBackendCodec";
import {
  NovelPageTurnSpeed,
  NovelPaperPreset,
  NovelReaderView,
  NovelReadingMode,
} from "./flutter_parity/venire_novel_reader/controller_and_view";

interface PageProps {
  bubbles: AppBubblesController;
  pages: Omit<AppWorkspacePagesProps, "compact">;
  detail: Omit<PtiloDetailViewHostProps, "wideLayout">;
  compact: () => boolean;
}
interface Publication {
  id: number;
  title: string;
  coverUrl?: string;
}

function Retry(props: { retry: () => void }) {
  const theme = useVenireExpressiveTheme();
  return <View class="flex-1 items-center justify-center gap-3">
    <Text style={{color: theme().colors.onSurface}}>{tr("bubble.failed")}</Text>
    <Button label={tr("bubble.retry")} onPress={props.retry} />
  </View>;
}

// This viewport is owned by one keyed workspace. Eviction drops its image rows
// and invalidates in-flight replies, while a hidden live workspace keeps its scroll.
type PageData =
  | { kind: "reader"; text: string; seriesId?: number; seriesTitle?: string }
  | { kind: "works"; items: RawIllustSummary[]; next?: number }
  | { kind: "artists" | "chapters"; items: Publication[]; next?: number };

function BubbleContent(props: PageProps & { item: WorkspaceBubbleItem; open: AppWorkspacePagesProps["onOpenDetail"] }) {
  const { item, bubbles: b, pages } = props;
  const id = item.workspaceId;
  if (item.customKind === "imageDetail") return null;
  if (item.kind === "artist") {
    return <PtiloArtistBubbleHost compact={props.compact} isArtistFollowed={props.detail.isArtistFollowed} item={item} bubbles={b} pages={pages} onOpenDetail={props.open} />;
  }
  if (item.route === "search" || item.route === "settings" || item.route === "quickReview") {
    return <AppWorkspacePages {...pages} selectedNav={() => item.route!} compact={props.compact()}
      initialSearchQuery={item.searchQuery ?? undefined} onOpenDetail={props.open} onBubbleBack={b.navigateBackInWorkspace} />;
  }
  const theme = useVenireExpressiveTheme();
  const current = () => b.items().find(w => w.workspaceId === id);
  const tab = computed(() => current()?.tab);
  const offset = computed(() => current()?.offset);
  const data = signal<PageData | null>(null);
  const failed = signal(false);
  const exporting = signal(false);
  const width = signal(360);
  const columns = () => Math.max(2, Math.floor(width() / 188));
  const cardWidth = () => Math.floor((width() - 24 - (columns() - 1) * 8) / columns());
  let generation = 0;
  cleanup(() => { generation++; });
  async function fetchPage() {
    const seq = ++generation;
    failed.set(false);
    data.set(null);
    try {
      const page = await b.content<PageData>(id);
      if (seq !== generation) return;
      data.set(page);
      if (page.kind === "works" && item.kind === "artist") b.reportUsage(id, page.items.length, false);
    } catch { if (seq === generation) failed.set(true); }
  }
  effect(() => {
    tab();
    if (offset() !== undefined) untracked(() => void fetchPage());
  });
  const renderCard = (raw: RawIllustSummary) => {
    const art = mapIllustSummary(raw, raw.previewUrl ?? "");
    return <PtiloOverlayArtworkCard artwork={art} isDark={pages.isDark}
      width={cardWidth()} height={Math.round(cardWidth() * 1.38)} resolvePreview={resolveCachedImageUrl}
      previewSource={art.sourceLabel} bookmarked={() => pages.bookmarkedIds().includes(art.id)}
      onToggleBookmark={() => pages.onToggleBookmark(art.id, art)}
      onOpenArtist={() => b.openArtist(art.authorId, art.artistName)}
      onOpenDetail={page => props.open(art.id, art, page)} />;
  };
  const renderPage = (page: PageData) => {
    if (page.kind === "reader") {
      const trailing = (item.contentId || page.seriesId) ? (
        <View class="flex-row items-center gap-[8px]">
          {page.seriesId ? (
            <Button size="small" label={page.seriesTitle ?? item.displayTitle} variant="tonal"
              onPress={() => b.openNovelSeries(String(page.seriesId), page.seriesTitle ?? item.displayTitle)} />
          ) : null}
          {item.contentId ? <NovelDownloadButton novelId={item.contentId} title={item.displayTitle} /> : null}
        </View>
      ) : undefined;
      return <View class="flex-1">
        <NovelReaderView
          request={new OpenNovelRequest({
            sourceId: "pixiv", uri: "https://www.pixiv.net/novel/show.php?id=" + item.contentId,
            seriesId: page.seriesId ? String(page.seriesId) : undefined,
            title: item.displayTitle,
            seriesTitle: page.seriesTitle,
            contentText: page.text,
            initialPage: 0,
            reserveTopTrailingSpace: false,
          })}
          preferences={{
            readingMode: NovelReadingMode.paged,
            themePreset: pages.isDark() ? NovelPaperPreset.dark : NovelPaperPreset.light,
            pageTurnSpeed: NovelPageTurnSpeed.normal,
            dimLevel: 0,
            ttsSpeed: 1.0,
            eyeCareMinutes: 0,
          }}
          hideBackButton={false}
          headerTrailing={trailing}
          onExit={() => b.navigateBackInWorkspace()}
        />
      </View>;
    }
    return <>
      {!page.items.length ? <Text class="p-[12px]" style={{color:theme().colors.onSurfaceVariant}}>{tr("bubble.empty")}</Text> :
        page.kind === "works" ?
          <List testID="bubble-works" class="flex-1" each={page.items} numColumns={columns()}
            contentClass="p-[12px] gap-[8px]" estimatedItemSize={Math.round(cardWidth() * 1.38)}
            keyExtractor={row => String(row.id)}>
            {row => <View>{renderCard(row())}</View>}
          </List> :
          <List testID="bubble-publications" class="flex-1" each={page.items} estimatedItemSize={48}
            contentClass="p-[12px] gap-[6px]" keyExtractor={row => String(row.id)}>
            {row => <Button variant="text" label={row().title ?? String(row().id)}
              onPress={() => page.kind === "artists" ? b.openArtist(row().id, row().title, row().coverUrl)
                : b.openNovel("novel:" + row().id, row().title, row().coverUrl)} />}
          </List>}
      {offset() || page.next ? <View class="flex-row items-center justify-center gap-[8px] p-[6px]">
        {offset() ? <Button variant="text" label={tr("bubble.previous")} onPress={() => b.page(id)} /> : null}
        {page.next ? <Button variant="tonal" label={tr("bubble.next")} onPress={() => b.page(id, page.next)} /> : null}
      </View> : null}
    </>;
  };
  return <View class="flex-1" onLayout={e => { if (e.bounds.size.width > 0) width.set(e.bounds.size.width); }}>
    {item.kind === "novelSeries" && item.contentId && !exporting() ?
      <Button testID="download-novel-series" variant="tonal" label={tr("downloads.series")} onPress={()=>exporting.set(true)}/> : null}
    {exporting() && item.contentId ?
      <DownloadNovelExport seriesId={item.contentId} title={item.displayTitle} close={()=>exporting.set(false)}/> :
      failed() ? <Retry retry={() => void fetchPage()} /> : data() ? renderPage(data()!) :
      <Text class="p-[12px]" style={{color:theme().colors.onSurfaceVariant}}>{tr("bubble.loading")}</Text>}
  </View>;
}

export function AppBubblePages(props: PageProps) {
  const material = SystemMaterial();
  const { bubbles: b, pages } = props;
  const theme = useVenireExpressiveTheme();
  const inspector = createImageDetail(undefined, b.inspector);
  const detailId = computed(() => b.view().detailId);
  const failed = signal(false);
  // Only keep the two latest local viewport payloads. Rust owns the actual back stack.
  const previews = new Map<string, { art: LivePtiloArtwork; page: number }>();
  const titles = new Map<string, {title:string; subtitle:string}>();
  const rememberTitle = (id:string, art:LivePtiloArtwork) => {
    titles.delete(id);
    titles.set(id, {title:art.title || id,subtitle:art.artistName});
    if (titles.size > 12) titles.delete(titles.keys().next().value!);
  };
  const open = (owner: string, id: string, art?: LivePtiloArtwork, page = 0) => {
    if (art) {
      rememberTitle(id, art);
      previews.delete(id);
      previews.set(id, { art, page });
      if (previews.size > 2) previews.delete(previews.keys().next().value!);
    }
    b.openLocalDetail(owner, id);
  };
  let generation = 0;
  cleanup(() => { generation++; });
  async function present(id: string | null) {
    const seq = ++generation;
    failed.set(false);
    inspector.close();
    if (!id) return;
    try {
      const root = b.activeItem()?.customKind === "imageDetail" && b.activeBubbleId() === "image:"+id.split(":").at(-1);
      const initialPage = root ? b.view().detailPage : 0;
      const image=root ? b.takeImage(id) : undefined;
      if (image) return inspector.open(image,pages.backendReady(),undefined,initialPage);
      const cached = root ? undefined : previews.get(id);
      if (cached) return inspector.open(cached.art, pages.backendReady(), undefined, cached.page);
      const full = await b.content<ArtworkDetailReply>(b.activeBubbleId()!, true);
      if (generation === seq) {
        const art = mapIllustSummary(full.summary, "");
        rememberTitle(id,art);
        inspector.open(art,pages.backendReady(),undefined,initialPage);
      }
    } catch { if (generation === seq) failed.set(true); }
  }
  effect(() => {
    const id = detailId();
    b.activeBubbleId();
    untracked(() => void present(id));
  });
  const contextId = () => {
    const owner = b.activeItem();
    return detailContext(owner?.kind === "artist" ? "artist" : owner?.route ?? owner?.customKind ?? "other");
  };
  const width = signal(420);
  const strip = detailTabStrip({
    tabs: computed(() => (b.view().detailTabIds ?? []).map(id => {
      const active = inspector.art();
      const art = active?.id === id ? active : previews.get(id)?.art;
      const label = titles.get(id);
      return {id, title:art?.title || label?.title || id, subtitle:art?.artistName ?? label?.subtitle, thumbnail:art?.cover};
    })),
    activeTabId: detailId,
    handleSelectTab: id => {
      const owner = b.activeBubbleId();
      if (owner && id !== detailId()) b.openLocalDetail(owner,id);
    },
    handleCloseAll: () => {
      const owner = b.activeBubbleId();
      if (owner) b.closeAllLocalDetails(owner);
    },
  }, width, detailTabZone({contextId,customizerConfig:props.detail.customizerConfig}));
  return <View class="flex-1 relative">
    <Each of={b.view().mountedIds}>{id => {
      const item = b.items().find(w => w.workspaceId === id())!;
      const visible = () => b.activeBubbleId() === id() && !detailId();
      return <View class="absolute inset-0" accessibilityElementsHidden={!visible()}
        style={{ flexDirection:"column", display: visible() ? undefined : "none", pointerEvents: visible() ? "auto" : "none" }}>
        <BubbleContent {...props} item={item} open={(key, art, page) => open(id(), key, art, page)} />
      </View>;
    }}</Each>
    {detailId() ? <View class="absolute inset-0" onLayout={e => width.set(e.bounds.size.width)} style={{backgroundColor: material.detail(theme().colors.surface)}}>
      {failed() ? <Retry retry={() => void present(detailId())} /> : inspector.art() ?
        <PtiloDetailViewHost {...props.detail} contextId={contextId}
          tabsCount={strip.tabsCount} tabsSlot={strip.tabsSlot} onPopDetail={undefined} inspector={inspector} artwork={inspector.art} detailData={inspector.data}
          activePage={inspector.page} selectedTags={inspector.tags} onSelectPage={inspector.select}
          onSearchTagFromMenu={tag => {
            if (props.detail.onSearchTagFromMenu) props.detail.onSearchTagFromMenu(tag);
            else b.openTag(tag);
          }}
          onBatchSearchTags={query => {
            if (props.detail.onBatchSearchTags) props.detail.onBatchSearchTags(query);
            else b.openTag(query);
          }}
          onToggleTag={inspector.toggleTag} onClose={b.navigateBackInWorkspace}
          onOpenLinkedArtwork={(id, art) => open(b.activeBubbleId()!, id, art)}
          onStepArtwork={undefined} artworkIndex={undefined} artworkCount={undefined}
          wideLayout={() => !props.compact()} /> :
        <Text style={{color:theme().colors.onSurface}}>{tr("bubble.loading")}</Text>}
    </View> : null}
  </View>;
}
