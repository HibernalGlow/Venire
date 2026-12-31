import { cleanup, computed, effect, Scroll, signal, Text, untracked, View } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloOverlayArtworkCard } from "../../packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { WorkspaceBubbleItem } from "../../packages/venire-ui/src/components/bubbles";
import { AppWorkspacePages, type AppWorkspacePagesProps } from "./AppWorkspacePages";
import type { AppBubblesController } from "./appBubblesController";
import { PtiloDetailViewHost, type PtiloDetailViewHostProps } from "./DesktopDetailSidebarHost";
import { createImageDetail } from "./ptilo/imageDetail";
import { dispatchRpc, resolveCachedImageUrl, type ArtworkDetailReply, type LivePtiloArtwork } from "./ptiloBackend";
import { mapIllustSummary, type RawIllustSummary } from "./ptiloBackendCodec";

interface PageProps {
  bubbles: AppBubblesController;
  pages: Omit<AppWorkspacePagesProps, "compact">;
  detail: Omit<PtiloDetailViewHostProps, "wideLayout">;
  compact: () => boolean;
}
interface Publication {
  id: number;
  title: string;
  seriesId?: number;
  seriesTitle?: string;
  text?: string;
  items?: readonly Publication[];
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
function BubbleContent(props: PageProps & { item: WorkspaceBubbleItem; open: AppWorkspacePagesProps["onOpenDetail"] }) {
  const { item, bubbles: b, pages } = props;
  if (item.route && item.route !== "ranking") {
    return <AppWorkspacePages {...pages} selectedNav={() => item.route!} compact={props.compact()}
      onOpenDetail={props.open} onBubbleBack={b.navigateBackInWorkspace} />;
  }
  const theme = useVenireExpressiveTheme();
  const works = signal<readonly LivePtiloArtwork[] | null>(null);
  const novel = signal<Publication | null>(null);
  const failed = signal(false);
  const width = signal(360);
  const columns = () => Math.max(2, Math.floor(width() / 188));
  const cardWidth = () => Math.floor((width() - 24 - (columns() - 1) * 8) / columns());
  let alive = true;
  cleanup(() => { alive = false; });
  async function fetchPage() {
    failed.set(false);
    try {
      if (item.kind === "novel" || item.kind === "novelSeries") {
        const result = item.kind === "novel"
          ? await dispatchRpc<Publication>("novel.read", { novelId: item.contentId })
          : await dispatchRpc<Publication>("novel.series", { seriesId: item.contentId });
        if (alive) novel.set(result);
        return;
      }
      const page = item.kind === "artist"
        ? await dispatchRpc<{ items: RawIllustSummary[] }>("user.illustrations", { userId: item.contentId })
        : item.kind === "manga"
          ? await dispatchRpc<{ items: RawIllustSummary[] }>("illust.series", { seriesId: item.contentId })
          : await dispatchRpc<{ items: RawIllustSummary[] }>("illustration.ranking", { mode: "day" });
      if (!alive) return;
      works.set(page.items.map(raw => mapIllustSummary(raw, "")));
      if (item.kind === "artist") b.reportUsage(item.workspaceId, page.items.length, false);
    } catch { if (alive) failed.set(true); }
  }
  void fetchPage();
  return <View class="flex-1" onLayout={e => { if (e.bounds.size.width > 0) width.set(e.bounds.size.width); }}>
    {failed() ? <Retry retry={() => void fetchPage()} /> :
      <Scroll class="flex-1">
        <View class="p-[12px] gap-[8px]">
          {!works() && !novel() ? <Text style={{color:theme().colors.onSurfaceVariant}}>{tr("bubble.loading")}</Text> : null}
          {works()?.length === 0 || novel()?.items?.length === 0 ?
            <Text style={{color:theme().colors.onSurfaceVariant}}>{tr("bubble.empty")}</Text> : null}
          {novel()?.seriesId && item.kind === "novel" ?
            <Button label={novel()!.seriesTitle ?? item.displayTitle} variant="tonal"
              onPress={() => b.openNovelSeries(String(novel()!.seriesId), novel()!.seriesTitle ?? item.displayTitle)} /> : null}
          {novel()?.text ? <Text class="text-[17px] leading-[30px]" style={{color: theme().colors.onSurface}}>{novel()!.text}</Text> : null}
          {(novel()?.items ?? []).map(chapter => <Button variant="text" label={chapter.title}
            onPress={() => b.openNovel("novel:" + chapter.id, chapter.title)} />)}
          <View class="flex-row flex-wrap gap-[8px]">
            {(works() ?? []).map(art => <PtiloOverlayArtworkCard artwork={art}
              width={cardWidth()} height={Math.round(cardWidth() * 1.38)} resolvePreview={resolveCachedImageUrl}
              previewSource={art.sourceLabel} bookmarked={() => pages.bookmarkedIds().includes(art.id)}
              onToggleBookmark={() => pages.onToggleBookmark(art.id, art)}
              onOpenArtist={() => pages.onBubbleArtist?.(art.authorId, art.artistName)}
              onOpenDetail={page => props.open(art.id, art, page)} />)}
          </View>
        </View>
      </Scroll>}
  </View>;
}

export function AppBubblePages(props: PageProps) {
  const { bubbles: b, pages } = props;
  const theme = useVenireExpressiveTheme();
  const inspector = createImageDetail(undefined, b.inspector);
  const detailId = computed(() => b.view().detailId);
  const failed = signal(false);
  // Only keep the two latest local viewport payloads. Rust owns the actual back stack.
  const previews = new Map<string, { art: LivePtiloArtwork; page: number }>();
  const open = (owner: string, id: string, art?: LivePtiloArtwork, page = 0) => {
    if (art) {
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
      const cached = previews.get(id);
      if (cached) return inspector.open(cached.art, pages.backendReady(), undefined, cached.page);
      const full = await dispatchRpc<ArtworkDetailReply>("illustration.detail", { illustId: Number(id.split(":").pop()) });
      if (generation === seq) inspector.open(mapIllustSummary(full.summary, ""), pages.backendReady());
    } catch { if (generation === seq) failed.set(true); }
  }
  effect(() => {
    const id = detailId();
    untracked(() => void present(id));
  });
  return <View class="flex-1 relative">
    <Each of={b.view().mountedIds}>{id => {
      const item = b.items().find(w => w.workspaceId === id())!;
      const visible = () => b.activeBubbleId() === id() && !detailId();
      return <View class="absolute inset-0" accessibilityElementsHidden={!visible()}
        style={{ opacity: visible() ? 1 : 0, pointerEvents: visible() ? "auto" : "none" }}>
        <BubbleContent {...props} item={item} open={(key, art, page) => open(id(), key, art, page)} />
      </View>;
    }}</Each>
    {detailId() ? <View class="absolute inset-0" style={{backgroundColor: theme().colors.surface}}>
      {failed() ? <Retry retry={() => void present(detailId())} /> : inspector.art() ?
        <PtiloDetailViewHost {...props.detail} inspector={inspector} artwork={inspector.art} detailData={inspector.data}
          activePage={inspector.page} selectedTags={inspector.tags} onSelectPage={inspector.select}
          onToggleTag={inspector.toggleTag} onClose={b.navigateBackInWorkspace}
          onOpenLinkedArtwork={(id, art) => open(b.activeBubbleId()!, id, art)}
          onStepArtwork={undefined} artworkIndex={undefined} artworkCount={undefined}
          wideLayout={() => !props.compact()} /> :
        <Text style={{color:theme().colors.onSurface}}>{tr("bubble.loading")}</Text>}
    </View> : null}
  </View>;
}
