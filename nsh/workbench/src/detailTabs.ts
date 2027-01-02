import { batch, computed, effect, signal, untracked, type ImageAsset } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { resolveCachedImageUrl, type LivePtiloArtwork } from "./ptiloBackend";
import type { DesktopDetailSidebarHostProps } from "./DesktopDetailSidebarHost";
import type { PtiloDetailSidebarTab } from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import { sharedReactionsBridge } from "./reactionsCruxBridge";

type Tab = PtiloDetailSidebarTab & {artwork:LivePtiloArtwork};
type Projection = {ids:string[]; active:string|null; page:number};
type Cache = Map<string, Tab>;
// Survives remounting on the opposite side. The core owns membership, ordering,
// selection and pages. This cache holds only the data needed to paint or reopen.
const caches = new Map<string,Cache>();

// The tab id is a source-qualified cache key. Backend operations still use
// the original artwork id, including on route restoration and closing a tab.
function tabId(art: LivePtiloArtwork) {
  return JSON.stringify([art.sourceId || art.sourceLabel || "pixiv", art.id]);
}

function scopeKey(scope:string) {
  return JSON.stringify([sharedReactionsBridge.account(),scope]);
}

// Switch the navigation and selected work together. The sidebar must never
// observe a new scope paired with the outgoing work, even across a side change.
export function activateDetailRoute(
  scope:string, navigate:()=>void,
  host:{openDetail:(id:string,art:LivePtiloArtwork,page:number)=>void;closeDetail:()=>void},
) {
  const key = scopeKey(scope);
  const response = JSON.parse(StateFacade.detailPanel(JSON.stringify({op:"tabs",scope:key,change:{kind:"resume"}})));
  const stack = response.output as Projection | null;
  const active = stack?.active ? caches.get(key)?.get(stack.active) : undefined;
  batch(() => {
    navigate();
    if (active && stack) host.openDetail(active.artwork.id,active.artwork,stack.page);
    else host.closeDetail();
  });
}

function local(src?: string | ImageAsset | null) {
  if (typeof src === "string") return src.trim() && !src.includes("pximg.net") ? src : undefined;
  return src ?? undefined;
}

export type DetailNavigationProps = Pick<DesktopDetailSidebarHostProps,
  "tabScope" | "contextId" | "artwork" | "detailData" | "activePage" | "onSelectPage" |
  "onOpenLinkedArtwork" | "inspector" | "onClose" | "onSelectArtworkId">;

export function createDetailTabs(props: DetailNavigationProps) {
  const scope = computed(() => scopeKey(props.tabScope?.() ?? props.contextId?.() ?? "other"));
  const projection = signal<Projection>({ids:[],active:null,page:0});
  const paint = signal(0);
  const cache = computed(() => {
    const key = scope();
    const entries = caches.get(key) ?? new Map<string,Tab>();
    caches.delete(key);
    caches.set(key,entries);
    if (caches.size > 16) caches.delete(caches.keys().next().value!);
    return entries;
  });
  const send = (change: Record<string,unknown>) => {
    const response = JSON.parse(StateFacade.detailPanel(JSON.stringify({op:"tabs",scope:scope(),change})));
    if (response.error) throw new Error(response.error);
    const output = response.output as Projection | null;
    if (!output) return null;
    const items = cache();
    for (const key of items.keys()) if (!output.ids.includes(key)) items.delete(key);
    if (change.kind !== "page") projection.set(output);
    return output;
  };
  const tabs = computed(() => {
    paint();
    const items = cache();
    return projection().ids.flatMap(id => items.get(id) ?? []);
  });
  const activeTabId = () => projection().active;
  const current = computed(() => props.artwork());
  const detailCount = computed(() => {
    const data = props.detailData();
    return data && data.id === current()?.id ? data.pageCount : undefined;
  });
  effect(() => {
    const art = current();
    const items = cache();
    if (!art) {
      // Null also means a host is between workspaces or hidden. Membership
      // changes only on explicit close operations, never on a temporary unmount.
      projection.set({ids:[],active:null,page:0});
      return;
    }
    const id = tabId(art);
    const title = art.title || "#" + art.id;
    const total = detailCount() ?? art.pageCount ?? 1;
    const entry: Tab = {
      id, artwork: art, title, iconLabel: title.slice(0,1).toUpperCase(),
      subtitle: total > 1 ? total + "P" : art.artistName,
      thumbnail: local(art.cover) ?? local(art.previewUrl) ?? items.get(id)?.thumbnail,
    };
    items.set(id,entry);
    const page = untracked(props.activePage);
    const result = send({kind:"open",id,page});
    if (result && result.page !== page) props.onSelectPage(result.page);
    if (entry.thumbnail || !art.previewUrl) return;
    void resolveCachedImageUrl(art.previewUrl, art.sourceLabel).then(url => {
      if (!url || items.get(id) !== entry) return;
      items.set(id,{...entry,thumbnail:url});
      paint.update(n => n + 1);
    }).catch(() => { /* the tab retains its monogram */ });
  });
  effect(() => {
    const art = current();
    if (!art) return;
    const id = tabId(art);
    if (activeTabId() !== id) return;
    const page = props.activePage();
    send({kind:"page",id,page});
    const cover = local(props.inspector?.image(0));
    const entry = cache().get(id);
    if (entry && cover && entry.thumbnail !== cover) {
      cache().set(id,{...entry,thumbnail:cover});
      paint.update(n => n + 1);
    }
  });
  const apply = (kind:string, id?:string, target?:string, after?:boolean) => {
    const next = send({kind,id,target,after});
    if (!next) return;
    if (!next.active) props.onClose();
    else {
      const art = cache().get(next.active)?.artwork;
      const previous = current();
      if (art && (!previous || next.active !== tabId(previous))) {
        props.onSelectArtworkId?.(art.id,art,next.page);
      }
    }
  };
  return {
    tabs, activeTabId,
    handleOpenLinked: props.onOpenLinkedArtwork ? (id: string, art: LivePtiloArtwork) => {
      batch(() => {
        const next = send({kind:"linked",id:tabId(art),page:0});
        props.onOpenLinkedArtwork?.(id,art,next?.page ?? 0);
      });
    } : undefined,
    handleSelectTab:(id:string) => apply("select",id),
    handleCloseTab:(id:string) => apply("close",id),
    handleCloseOtherTabs:(id:string) => apply("others",id),
    handleCloseRight:(id:string) => apply("right",id),
    handleCloseAll:() => apply("clear"),
    handleCloseActive:() => activeTabId() ? apply("close",activeTabId()!) : props.onClose(),
    handleMoveTab:(id:string,target:string,after:boolean) => apply("move",id,target,after),
  };
}
