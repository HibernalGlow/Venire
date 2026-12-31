import type { ReaderLaunch } from "../../src/ptilo/readerLaunch";
import { batch, cleanup, computed, signal, untracked } from "nsh";
import { StateFacade } from "venire-state-nshm";
import type { BreezeComicSummary, BreezeHomeTab, BreezePluginInfoRecord, BreezeShortcut } from "../../src/rossiBackend";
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
}
interface Strip {
  readerActive:boolean;
  readerTitle:string | null;
  readerTicket:number;
  readerPage:number | null;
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
  | {op:"suspendReader";page?:number}
  | {op:"startReader"; ticket:number; title:string}
  | {op:"beginReading" | "resumeReader" | "view" | "back" | "home" | "collapse" | "toggleSize"}
  | {op:"reconcile"; enabled:string[]}
  | {op:"open"; pluginId:string; title:string; route:Destination}
  | {op:"select" | "close" | "detach" | "dock"; id:string}
  | {op:"cover"; id:string; url:string}
  | {op:"rename"; id:string; title:string}
  | {op:"move"; id:string; target:string; after:boolean};

function read<T>(request: Event | {op:"route"; id:string}): T {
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
  const cache = new Map<string, ReturnType<typeof createDiscoverViewport>>();
  cleanup(() => {
    for (const viewport of books.values()) viewport.dispose();
    for (const viewport of cache.values()) viewport.dispose();
    books.clear();
    cache.clear();
    routeKinds.clear();
  });
  const send = (event: Event, card?: BreezeComicSummary, initialTab?: BreezeHomeTab) => untracked(() => {
    try {
      const next = read<Snapshot>(event);
      error.set("");
      if (snapshot()?.revision === next.revision) return;
      for (const id of pendingTabs.keys()) if (!next.data.mounted.includes(id)) pendingTabs.delete(id);
      for (const id of transfers.keys()) if (!next.data.mounted.includes(id)) transfers.delete(id);
      for (const id of comics.keys()) if (!next.data.mounted.includes(id)) comics.delete(id);
      for (const id of routeKinds.keys()) if (!next.data.mounted.includes(id)) routeKinds.delete(id);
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
  function mount(id:string, pluginId:string) {
    const route = read<Destination>({op:"route",id});
    routeKinds.set(id, route.kind);
    if (route.kind === "manage") return {manage:true};
    if (route.kind === "web") return {url:route.url};
    if (route.kind === "settings") return {settings:true};
    if (route.kind === "comic") return {comic:route};
    if (route.kind === "search") return {search: {pluginId:pluginId || undefined,keyword:route.keyword,extern:route.externArgs ?? undefined}};
    let viewport = cache.get(id);
    if (!viewport) {
      viewport = createDiscoverViewport();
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
  return {sources,plugins,reader,popComic,view,page,mount,send,open,openTab,loadedTabs,openComic,back,expanded,width,error,
    transfer:(id:string)=>transfers.get(id),
    bookViewport,
    comic: (id:string) => comics.get(id),
    isDetailActive, chromeRoute, fullscreenDetail, layouts,
    ready: () => !!snapshot(), home: () => send({op:"home"}),
    owner: () => snapshot()?.data.floating ?? snapshot()?.data.active};
}
export type RossiPages = ReturnType<typeof createRossiPages>;
