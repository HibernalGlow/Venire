import type { ReaderLaunch } from "../../src/ptilo/readerLaunch";
import { batch, cleanup, computed, signal, untracked } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { fetchBreezeChapterPages, fetchBreezeComicDetail, queryBookshelf, readBreezeRecord, type BreezeComicSummary, type BreezeHomeTab, type BreezePluginInfoRecord, type BreezeShortcut } from "../../src/rossiBackend";
import { breezeComicReaderLaunch } from "../../src/ptilo/readerLaunch";
import { createFeedScroll, type FeedPosition, type FeedScroll } from "./feedScroll";
import { createDiscoverViewport } from "./discoverViewport";

type ComicTransfer = {
  art:import("../../src/ptiloBackend").LivePtiloArtwork;
  data:import("../../../packages/venire-ui/src/components/detail/detail_tokens").PtiloArtworkDetailData;
  page:number;
};
interface ComicViewport {
  inspector: ReturnType<typeof import("../../src/ptilo/imageDetail").createImageDetail>;
  failure: () => string;
  load: () => Promise<void>;
  dispose: () => void;
}

export type Destination =
  | {kind:"settings"} | {kind:"manage"}
  | {kind:"comic"; comicId:string; externArgs?:unknown; cover?:unknown}
  | {kind:"web"; url:string}
  | {kind:"bundle"; tabId?:string}
  | {kind:"shortcut"; action:BreezeShortcut["action"]}
  | {kind:"search"; keyword:string; externArgs?:Record<string,unknown>};

export interface RossiPage {
  readonly id:string;
  readonly pluginId:string;
  readonly title:string;
  readonly badge:import("../../../packages/venire-ui/src/components/bubbles/RossiPageAvatar").RossiPageBadge;
  readonly cover:string | null;
  readonly detached:boolean;
  readonly position?:FeedPosition;
}
interface Strip {
  readerActive:boolean;
  readerTitle:string | null;
  readerTicket:number;
  readerPage:number | null;
  homePosition?: FeedPosition;
  tabs: readonly RossiPage[];
  bubbles: readonly RossiPage[];
  active: string | null;
  floating: string | null;
  fullscreen: boolean;
  barState:import("../../../packages/venire-ui/src/components/bubbles/types").BubbleBarVisualState;
  overflowOpen:boolean;
  mounted: readonly string[];
}
interface Snapshot {revision:number; data:Strip}
type Event =
  | {op:"bubble";event:object}
  | {op:"cycleTabs";step:number}
  | {op:"suspendReader";page?:number}
  | {op:"startReader"; ticket:number; title:string}
  | {op:"beginReading" | "resumeReader" | "view" | "back" | "home" | "collapse" | "toggleSize"}
  | {op:"reconcile"; enabled:string[]}
  | {op:"open"; pluginId:string; title:string; route:Destination}
  | {op:"select" | "close" | "closeOthers" | "detach" | "dock"; id:string}
  | {op:"cover"; id:string; url:string}
  | {op:"rename"; id:string; title:string}
  | {op:"move"; id:string; target:string; after:boolean};

function read<T>(request: Event | {op:"checkpoint";id:string;position:FeedPosition} | {op:"route"; id:string}): T {
  const reply = JSON.parse(StateFacade.rossiPages(JSON.stringify(request)));
  if (reply.error) throw Error(reply.error);
  return reply;
}

// Owned by the app shell across compact/desktop swaps. Rust determines which
// IDs stay warm. This map only retains the associated scroll and feed viewports.
export function createRossiPages(onShowTab?:()=>void,
  layouts?: import("../../../packages/venire-ui/src/components/detail/rossi_detail_layout").RossiDetailLayouts,
) {
  const snapshot = signal<Snapshot | undefined>(undefined);
  const error = signal("");
  const sources = signal<readonly BreezePluginInfoRecord[]>([]);
  const plugins = computed(()=>new Map(sources().map(p=>[p.uuid,p])));
  // A temporary rail toggle follows the workspace across relayouts and
  // never writes to the user's preferred initial appearance.
  const expanded = signal<boolean | undefined>(undefined);
  const width = signal<number | undefined>(undefined);
  const view = () => snapshot()!.data;
  // Reuse the clicked card (and its in-flight metadata request) while the page is warm.
  const transfers = new Map<string,ComicTransfer>();
  const books = new Map<string,ComicViewport>();
  const bookViewport = (id:string, create:()=>ComicViewport) => {
    const existing = books.get(id);
    if (existing) return existing;
    const viewport = untracked(create);
    books.set(id,viewport);
    transfers.delete(id);
    return viewport;
  };
  const comics = new Map<string, BreezeComicSummary>();
  const routeKinds = new Map<string, Destination["kind"]>();
  // Only pin a bundle until its new viewport consumes it. The home list owns
  // the visible cards and drops their data when the list recycles them.
  const pendingTabs = new Map<string, BreezeHomeTab>();
  const scrolls = new Map<string,FeedScroll>();
  const cache = new Map<string, ReturnType<typeof createDiscoverViewport>>();
  cleanup(() => {
    for (const scroll of scrolls.values()) { scroll.flush(); scroll.dispose(); }
    scrolls.clear();
    for (const viewport of books.values()) viewport.dispose();
    for (const viewport of cache.values()) viewport.dispose();
    books.clear();
    cache.clear();
    routeKinds.clear();
  });
  const send = (event: Event, card?: BreezeComicSummary, initialTab?: BreezeHomeTab) => untracked(() => {
    try {
      const current = snapshot()?.data;
      const owner = current?.floating ?? current?.active ?? "home";
      if (event.op !== "cover" && event.op !== "rename" && event.op !== "move") {
        scrolls.get(owner)?.flush();
      }
      const next = read<Snapshot>(event);
      error.set("");
      if (snapshot()?.revision === next.revision) return;
      for (const id of pendingTabs.keys()) if (!next.data.mounted.includes(id)) pendingTabs.delete(id);
      for (const id of transfers.keys()) if (!next.data.mounted.includes(id)) transfers.delete(id);
      for (const id of comics.keys()) if (!next.data.mounted.includes(id)) comics.delete(id);
      for (const id of routeKinds.keys()) if (!next.data.mounted.includes(id)) routeKinds.delete(id);
      for (const [id, scroll] of scrolls) {
        if (id === "home" || next.data.mounted.includes(id)) continue;
        scroll.dispose();
        scrolls.delete(id);
      }
      for (const [id, viewport] of books) {
        if (next.data.mounted.includes(id)) continue;
        viewport.dispose();
        books.delete(id);
      }
      for (const [id, viewport] of cache) {
        if (next.data.mounted.includes(id)) continue;
        viewport.dispose();
        cache.delete(id);
      }
      if (initialTab && next.data.active) pendingTabs.set(next.data.active,initialTab);
      if (card && next.data.active) comics.set(next.data.active,card);
      snapshot.set(next);
      if (event.op === "open" || event.op === "dock") onShowTab?.();
    } catch (e) { error.set(String(e)); }
  });
  const page = (id: string) => view().tabs.find(p => p.id === id) ?? view().bubbles.find(p => p.id === id);
  const routeKind = (id: string) => {
    const cached = routeKinds.get(id);
    if (cached) return cached;
    try {
      const route = read<Destination>({op:"route",id});
      routeKinds.set(id, route.kind);
      return route.kind;
    } catch { return undefined; }
  };
  const chromeRoute = computed(() => {
    const data = snapshot()?.data;
    return data?.readerActive ? "reader" : data?.floating ? "bubble/" + data.floating : data?.active ?? "home";
  });
  const isDetailActive = computed(() => {
    const data = snapshot()?.data;
    if (!data) return false;
    if (data.readerActive) return true;
    return !!data.active && routeKind(data.active) === "comic";
  });
  // The bubble's fullscreen bit describes its own window, never an attached tab.
  const fullscreenDetail = computed(() => {
    const data = snapshot()?.data;
    if (!data?.active || data.readerActive || !isDetailActive()) return false;
    const source = page(data.active)?.pluginId;
    return !!source && !!layouts?.read(source).fullscreen;
  });
  function scrollFor(id: string) {
    let scroll = scrolls.get(id);
    if (!scroll) {
      scroll = createFeedScroll(id === "home" ? snapshot()?.data.homePosition : page(id)?.position, () => {
        const strip = snapshot()?.data;
        return !strip?.readerActive && (strip?.floating ?? strip?.active ?? "home") === id;
      }, position => {
        try {
          read({op:"checkpoint",id,position});
          return true;
        } catch (e) { error.set(String(e)); return false; }
      });
      scrolls.set(id,scroll);
    }
    return scroll;
  }
  function mount(id:string, pluginId:string) {
    const route = read<Destination>({op:"route",id});
    routeKinds.set(id, route.kind);
    if (route.kind === "manage") return {manage:true};
    if (route.kind === "web") return {url:route.url};
    if (route.kind === "settings") return {settings:true};
    if (route.kind === "comic") return {comic:route};
    const scroll = scrollFor(id);
    if (route.kind === "search") return {scroll, search: {pluginId:pluginId || undefined,keyword:route.keyword,extern:route.externArgs ?? undefined}};
    let viewport = cache.get(id);
    if (!viewport) {
      viewport = createDiscoverViewport(false, scroll);
      cache.set(id, viewport);
      if (route.kind === "shortcut") {
        viewport.openShortcut(pluginId, {id, title:page(id)!.title, action:route.action});
      } else {
        const current = viewport;
        const initial = pendingTabs.get(id);
        pendingTabs.delete(id);
        void current.loadPluginHome(pluginId, route.tabId, initial ? [initial] : undefined).then(() => {
          if (cache.get(id) !== current) return;
          const tab = current.tabs()[current.activeTabIdx()];
          if (tab) send({op:"rename",id,title:tab.title});
        });
      }
    }
    return {viewport};
  }
  function open(pluginId:string, title:string, route:Destination) {
    send({op:"open",pluginId,title,route});
  }
  function openComic(comic:BreezeComicSummary) {
    const {pluginId, comicId, raw} = comic;
    send({op:"open",pluginId,title:comic.title || comicId,
      route:{kind:"comic",comicId, externArgs:raw.extern, cover:raw.cover ?? raw.thumb ?? raw.coverUrl}},comic);
  }
  const quickReadInFlight = new Set<string>();
  function openComicReader(comic:BreezeComicSummary): Promise<void> {
    const pluginId = comic.pluginId.trim();
    const comicId = comic.comicId.trim();
    const flightKey = `${pluginId}|${comicId}`;
    if (!pluginId || !comicId || quickReadInFlight.has(flightKey)) {
      return Promise.resolve();
    }
    const ticket = reader.begin();
    if (ticket === undefined) return Promise.resolve();
    quickReadInFlight.add(flightKey);
    return (async () => {
      try {
        // Branch 2 (mirrors Flutter startComicQuickRead): zero-network offline download record first.
        const offline = queryBookshelf("downloads.chapters", {source: pluginId, comicId}) as Record<string, unknown>[];
        if (offline.length > 0) {
          const history = readBreezeRecord("histories.get", `${pluginId}:${comicId}`);
          const lastChapterId = history ? String(history.chapterId ?? "") : "";
          const target = (lastChapterId
            ? offline.find(item => String(item.chapterId ?? "") === lastChapterId)
            : undefined) ?? offline[0];
          const targetId = String(target?.chapterId ?? "");
          const files = Array.isArray(target?.files) ? target.files.map(String).filter(Boolean) : [];
          if (targetId && files.length > 0) {
            const startPage = lastChapterId && lastChapterId === targetId
              ? Math.max(0, Number(history?.pageIndex ?? 0))
              : 0;
            const localNext = breezeComicReaderLaunch({
              title: comic.title || comicId,
              artist: comic.author || "",
              tags: comic.tags,
              pluginId,
              comicId,
              chapters: offline.map(item => {
                const chId = String(item.chapterId ?? "");
                return {
                  chapterId: chId,
                  title: String(item.chapterTitle ?? chId),
                  order: Number(item.order ?? 0) || 0,
                  storageChapterId: String(item.storageChapterId ?? chId),
                };
              }).filter(ch => ch.chapterId),
              chapterId: targetId,
              chapterTitle: String(target.chapterTitle ?? targetId),
              chapterOrder: Number(target.order ?? 0) || 0,
              pages: files,
              requested: startPage,
            });
            if (localNext && reader.current(ticket)) {
              reader.start(ticket, localNext);
              return;
            }
          }
        }
        // Branch 3: remote comic — fetch detail & chapter pages, resuming last read position.
        const {comic: loaded, detail} = await fetchBreezeComicDetail(comic);
        if (!reader.current(ticket)) return;
        const chapters = detail.chapters ?? [];
        const target = (detail.lastReadChapterId
          ? chapters.find(ch => ch.chapterId === detail.lastReadChapterId)
          : undefined) ?? chapters[0];
        if (!target || !detail.breezePluginId || !detail.comicId) {
          openComic(loaded);
          return;
        }
        const result = await fetchBreezeChapterPages({
          pluginId: detail.breezePluginId,
          comicId: detail.comicId,
          chapterId: target.chapterId,
          requestId: target.requestId,
          storageChapterId: target.storageChapterId,
          extern: target.extern,
        }).catch(() => null);
        if (!reader.current(ticket)) return;
        const startPage = detail.lastReadChapterId === target.chapterId
          ? Math.max(0, detail.lastReadPageIndex ?? 0)
          : 0;
        const next = result?.ok && breezeComicReaderLaunch({
          title: detail.title || loaded.title || detail.comicId,
          artist: detail.artistName || loaded.author || "",
          tags: (detail.tags ?? []).map(t => t.label),
          pluginId: detail.breezePluginId,
          comicId: detail.comicId,
          chapters: chapters.map(ch => ({
            chapterId: ch.chapterId,
            title: ch.title,
            order: ch.order,
            requestId: ch.requestId,
            storageChapterId: ch.storageChapterId,
            extern: ch.extern,
          })),
          chapterId: target.chapterId,
          chapterTitle: target.title,
          chapterOrder: target.order ?? 0,
          pages: result.pages,
          mediaHints: result.mediaHints,
          requested: startPage,
        });
        if (next) reader.start(ticket, next);
        else openComic(loaded);
      } catch {
        if (reader.current(ticket)) openComic(comic);
      } finally {
        quickReadInFlight.delete(flightKey);
      }
    })();
  }
  function popComic(transfer:ComicTransfer) {
    const {data,art}=transfer;
    const {breezePluginId,comicId}=data;
    if (!breezePluginId || !comicId) return false;
    return batch(()=>{
      open(breezePluginId,data.title || comicId,{kind:"comic",comicId});
      const id=snapshot()?.data.active;
      if (!id || error()) return false;
      transfers.set(id,transfer);
      if (typeof art.cover==="string" && art.cover) send({op:"cover",id,url:art.cover});
      send({op:"detach",id});
      return view().floating===id;
    });
  }
  // Only retain the launch payload. Crux owns focus,
  // reading progress, request ordering and the return destination.
  const launch = signal<ReaderLaunch | null>(null);
  const generation=signal(0);
  const reader = {
    launch,generation,
    active: computed(() => !!snapshot()?.data.readerActive),
    begin: () => {
      send({op:"beginReading"});
      return snapshot()?.data.readerTicket;
    },
    current: (ticket:number) => snapshot()?.data.readerTicket === ticket,
    start: (ticket:number, next:ReaderLaunch) => batch(() => {
      if (snapshot()?.data.readerTicket !== ticket) return;
      send({op:"startReader",ticket,title:next.title});
      if (error()) return;
      generation.set(ticket);
      launch.set(next);
    }),
    resume: () => batch(()=>{
      const current = launch();
      const page = snapshot()?.data.readerPage;
      if (current && page != null) launch.set({...current,requested:page,preview:undefined});
      send({op:"resumeReader"});
    }),
    close: (page?:number) => {
      if (snapshot()?.data.readerActive) send({op:"suspendReader",page});
    },
  };
  function back() {
    if (!reader.active() && !snapshot()?.data.active && !snapshot()?.data.floating) return false;
    send({op:"back"});
    return !error();
  }
  const openTab = (pluginId:string, tab:BreezeHomeTab) =>
    send({op:"open",pluginId,title:tab.title,route:{kind:"bundle",tabId:tab.id}},undefined,tab);
  const loadedTabs = (pluginId:string) => {
    // A legacy source may advertise both manifest functions and a separate
    // multi-page bundle. Reuse an already opened bundle on return to home.
    const ids = snapshot()?.data.mounted ?? [];
    for (const id of ids) {
      const current = cache.get(id);
      if (current?.selectedPluginId() === pluginId && current.tabs().length > 1) return current.tabs();
    }
    return [];
  };
  return {homeScroll:()=>scrollFor("home"), flushScroll:(id:string)=>scrolls.get(id)?.flush(),
    sources,plugins,reader,popComic,view,page,mount,send,open,openTab,loadedTabs,openComic,openComicReader,back,expanded,width,error,
    transfer:(id:string)=>transfers.get(id),
    bookViewport,
    comic: (id:string) => comics.get(id),
    isDetailActive, chromeRoute, fullscreenDetail, layouts,
    ready: () => !!snapshot(), home: () => send({op:"home"}),
    owner: () => snapshot()?.data.floating ?? snapshot()?.data.active};
}
export type RossiPages = ReturnType<typeof createRossiPages>;
