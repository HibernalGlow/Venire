import { artworkRequest, downloadRequest } from "../downloadClient";
import { PtiloArtworkFacade } from "venire-ptilo-native";
import { detailActions } from "./detailActions";
import { batch, cleanup, signal, type ImageAsset } from "nsh";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail";
import {
  buildBaseDetailData, downloadArtwork, fetchArtworkShelf, fetchArtworkComments, mapArtworkDetail, decodeReply, type ArtworkDetailReply, resolveOriginalMedia, resolveCachedImageUrl,
  type LivePtiloArtwork,
} from "../ptiloBackend";

import { detailPageLimit } from "../../../packages/venire-ui/src/components/detail/detail_tokens";
import { fetchBreezeComments, fetchBreezePreview, resolveBreezeCover as resolveBreezePicture } from "../rossiBackend";
import { ReaderPreview } from "venire-reader";
import type { DetailPreviewSelection } from "./readerLaunch";
import { StateFacade } from "venire-state-nshm";
import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";

type Navigation = {
  page: number; count: number; tags: readonly string[]; preload: readonly number[];
  preview?: {request: number | null; added: readonly number[]; pending_slot?: number};
};
type Event = {op: "open"; id: string; count: number} | {op: "resize"; count: number}
  | {op: "preview_start"; limit: number; initial_page?: number}
  | {op: "preview_batch"; request: number; page: number; pages: number; ended: boolean; keys: string[]}
  | {op: "select"; index: number} | {op: "toggle_tag"; tag: string} | {op: "close"};

function dispatchNavigation(event: Event, send: (raw: string) => string): Navigation {
  const view = JSON.parse(send(JSON.stringify(event)));
  if (!Number.isInteger(view.page) || !Array.isArray(view.tags) || !Array.isArray(view.preload)) {
    throw new Error(view.error ?? "Invalid image_detail projection");
  }
  return view;
}

const native = {
  // Keep the server's two optional relationship fields alongside the existing
  // slot mapping. Never issue a second illustration.detail for action state.
  detail: async (art: LivePtiloArtwork) => {
    const raw = await PtiloArtworkFacade.illustrationDetail(art.illustId);
    const reply = decodeReply<ArtworkDetailReply>("illustration.detail", raw);
    return {...mapArtworkDetail(art, reply), summary: reply.summary};
  },
  comments: fetchArtworkComments,
  image: resolveCachedImageUrl,
  shelf: fetchArtworkShelf,
  download: downloadArtwork,
};

type Load = "idle" | "pending" | "ready" | "failed";
type Page = { url?: string | ImageAsset; state: Load };

// Mirrors _PtiloIllustInspectorPaneState + VenireDetailMediaView. A session belongs
// to one open, even when the same id is closed and reopened before Rust answers.
type Shelf = "artistWorks" | "relatedWorks";
type Client = Pick<typeof native, "image" | "comments"> & Partial<Pick<typeof native, "shelf" | "download">> & {
  detail: (art: LivePtiloArtwork) => Promise<ReturnType<typeof mapArtworkDetail> & {summary?: ArtworkDetailReply["summary"]}>;
};

export function createImageDetail(
  client: Client = native,
  send: (raw: string) => string = raw => StateFacade.imageDetail(raw),
  // A retained tab can outlive the view displaying it during a host change.
  onDispose: (release: () => void) => void = cleanup,
) {
  const dispatch = (event: Event) => dispatchNavigation(event, send);
  const art = signal<LivePtiloArtwork | null>(null);
  const data = signal<PtiloArtworkDetailData | null>(null);
  const navigation = signal<Navigation>({page: 0, count: 0, preload: [], tags: []});
  const page = () => navigation().page;
  const tags = () => navigation().tags;
  const reader = signal(false);
  const detail = signal<Load>("idle");
  const comments = signal<Load>("idle");
  const isSendingComment = signal(false);
  let commentRead = 0;
  async function postComment(text:string) {
    const work = art(), session = generation;
    if (!work || !connected || work.sourceLabel !== "Pixiv" || isSendingComment()) return false;
    const posted = await detailActions.postComment(work,text);
    return posted && session === generation;
  }
  const pages = signal<readonly Page[]>([]);
  const actionError = signal("");
  const download = signal<Load>("idle");
  const shelves = {artistWorks: signal<Load>("idle"), relatedWorks: signal<Load>("idle")};
  const linked = new Map<string, LivePtiloArtwork>();
  let generation = 0;
  let revision = 0;
  let slots: readonly string[] = [];
  let connected = false;
  let previewTotal = 0;
  let previewExtern: Readonly<Record<string, unknown>> | undefined;
  let queue: number[] = [];
  let running = 0;
  let stopActions: (() => void) | undefined;
  onDispose(() => { generation++; queue = []; releaseComments(); stopActions?.(); });

  function update(i: number, value: Page) {
    const next = pages().slice();
    next[i] = value;
    pages.set(next);
  }

  // Keep originals lazy. A failed fetch never removes or renumbers a page.
  function pump() {
    while (running < 3 && queue.length) {
      const i = queue.shift()!;
      const url = slots[i];
      if (!url || data()?.mediaItems?.[i]?.needsProbe || pages()[i]?.state !== "idle") continue;
      const session = generation;
      const version = revision;
      const live = () => session === generation && version === revision;
      running++;
      update(i, {...pages()[i], state: "pending"});
      const image = previewExtern ? resolveBreezePicture(url) : client.image(url, art()?.sourceLabel);
      void image.then((uri) => {
        if (live()) update(i, uri ? {url: uri, state: "ready"} : {...pages()[i], state: "failed"});
      }, () => {
        if (live()) update(i, {...pages()[i], state: "failed"});
      }).finally(() => {
        running--;
        pump();
      });
    }
  }

  function probeCurrent() {
    const index = page();
    const item = data()?.mediaItems?.[index];
    if (!item?.needsProbe) return;
    const session = generation;
    const live = () => session === generation && data()?.mediaItems?.[index] === item;
    update(index, {...pages()[index], state:"pending"});
    void resolveOriginalMedia(item).then(resolved => {
      if (!live()) return;
      const current = data()!;
      const mediaItems = current.mediaItems!.slice();
      mediaItems[index] = resolved;
      const next = slots.slice();
      next[index] = resolved.kind === "image" ? resolved.src : resolved.posterUrl ?? "";
      slots = next;
      batch(() => {
        data.set({...current,mediaItems});
        update(index,{...pages()[index], state:next[index] && connected ? "idle" : "ready"});
      });
      if (index === page()) { queue = [index, ...queue]; pump(); }
    }, () => {
      if (live()) update(index, {...pages()[index], state:"failed"});
    });
  }

  function readerPreviewFeed(artworkId: string) {
    const current = data();
    if (!previewExtern || !current || art()?.id !== artworkId) return;
    return {
      chapters: current.chapters?.length ?? 0, covers: current.pageImages?.length ?? 0,
      slots: slots.length, declared: previewTotal,
    };
  }

  function readerPreviewSelection(artworkId: string, slot: number): DetailPreviewSelection | undefined {
    const feed = readerPreviewFeed(artworkId);
    return feed && {...feed, slot};
  }

  // A synchronous view of the same slots used by the inspector. Reader launch
  // copies just the selected URI into each page descriptor, never the pixels.
  function readerThumbnails(artworkId: string, chapter?: {pluginId: string; comicId: string; chapterId: string; count: number}) {
    const current = data();
    if (!current || art()?.id !== artworkId) return;
    let start = 0;
    if (chapter) {
      const feed = readerPreviewFeed(artworkId);
      if (!feed || current.breezePluginId !== chapter.pluginId || current.comicId !== chapter.comicId ||
          current.chapters?.[0]?.chapterId !== chapter.chapterId) return;
      start = ReaderPreview.detailStart(feed.chapters, chapter.count, feed.covers, feed.slots, feed.declared);
      if (start < 0) return;
    } else if (current.breezePluginId) return;
    const images = pages();
    const refs = slots;
    return (index: number) => {
      const slot = start + index;
      const cached = images[slot]?.url;
      if (typeof cached === "string" && images[slot].state === "ready" && cached) return cached;
      return chapter ? refs[slot] : undefined;
    };
  }

  function preloadThumbnails(indices: readonly number[]) {
    if (!previewExtern) return;
    // Scrolling replaces queued offscreen thumbnails. The current page and
    // its neighbours always have priority over the rest of the visible strip.
    const visible = new Set([...navigation().preload, ...indices]);
    queue = [...visible].filter(index => pages()[index]?.state === "idle");
    pump();
  }

  function requestWindow() {
    probeCurrent();
    queue = navigation().preload
      .filter((index) => pages()[index]?.state === "idle");
    pump();
  }

  function install(next: PtiloArtworkDetailData, urls: readonly string[]) {
    revision++;
    slots = urls.map((url,i) => {
      const item = next.mediaItems?.[i];
      return !item || (item.kind === "image" && !item.needsProbe) ? url :
        item.posterUrl && item.posterUrl !== item.src ? item.posterUrl : "";
    });
    const count = Math.max(0, next.pageCount);
    data.set(next);
    navigation.set(dispatch({op: "resize", count}));
    pages.set(Array.from({ length: count }, (_, i): Page => {
      const url = next.pageImages?.[i];
      const item = next.mediaItems?.[i];
      const load = connected && slots[i]?.trim();
      if (item && item.kind !== "image" && !load) return {url, state:"ready"};
      return {url, state: load ? "idle" : url ? "ready" : "failed"};
    }));
    requestWindow();
  }

  // Crux requests the first batch on entry and subsequent ones at the end of
  // the strip. Keep plugin URLs in the local slot cache, never in a snapshot.
  function loadPreviews() {
    const opened = data();
    const request = navigation().preview?.request;
    if (!opened?.breezePluginId || !opened.comicId || !previewExtern || !request || detail() === "pending") return;
    const session = generation;
    detail.set("pending");
    void fetchBreezePreview(opened.breezePluginId, opened.comicId, request, previewExtern).then(feed => {
      if (session !== generation) return;
      const next = dispatch({
        op: "preview_batch", request, page: feed.page, pages: feed.pages,
        ended: feed.ended, keys: feed.items.map(item => item.key),
      });
      if (!next.preview) throw Error("Missing preview projection");
      const added = next.preview.added.map(i => feed.items[i].url);
      previewExtern = feed.extern;
      if (feed.total) previewTotal = feed.total;
      batch(() => {
        navigation.set(next);
        if (added.length) {
          slots = [...slots, ...added];
          pages.set([...pages(), ...added.map((): Page => ({state: "idle"}))]);
          data.set({...data()!, pageCount: next.count});
          requestWindow();
        }
        detail.set("ready");
      });
      if (next.preview?.request) loadPreviews();
    }).catch(() => {
      if (session === generation) detail.set("failed");
    });
  }

  function loadDetail() {
    if (previewExtern) return loadPreviews();
    const work = art();
    if (!work || work.illustId <= 0 || detail() === "pending" || !connected || work.sourceLabel !== "Pixiv") return;
    const session = generation;
    detail.set("pending");
    const scope = detailActions.currentScope();
    void client.detail(work).then(({data: next, slots: urls, summary}) => {
      if (session !== generation) return;
      batch(() => {
        if (summary && scope === detailActions.currentScope()) {
          const authorId = Number(summary.authorId) || work.authorId;
          const refreshed = {...work, authorId, artistName: next.artistName, title: next.title};
          art.set(refreshed);
          detailActions.hints([{...refreshed, isBookmarked: summary.isBookmarked,
            authorFollowed: summary.authorFollowed ?? undefined}]);
        }
        const old = data();
        install({...next, comments: old?.comments, commentPreviewOrder:old?.commentPreviewOrder, artistWorks: old?.artistWorks, relatedWorks: old?.relatedWorks}, urls);
        detail.set("ready");
      });
    }).catch(() => {
      if (session !== generation) return;
      detail.set("failed");
      const current = data();
      if (!slots.length && current) {
        // A compact feed cannot identify which middle slot was missing.
        install(current, work.pageUrls.length === current.pageCount ? work.pageUrls : []);
      }
    });
  }

  const moreComments = signal(false);
  let commentPage = 0;
  type CommentPage = {cursor:number|null; offset:number; added:number[]; insertAt:number; text:number[]; stamps:number[]};
  let cursor:number|null=null, offset=0, retryMore=false;
  function releaseComments() {
    if (cursor !== null) StateFacade.detailPanel(JSON.stringify({op:"release_comments",cursor}));
    cursor=null;
    offset=0;
    retryMore=false;
  }
  function loadMoreComments() {
    if (moreComments()) loadComments(true);
  }
  function loadComments(append=false) {
    const opened = data();
    if (opened?.breezePluginId) {
      if (!opened.comicId || !opened.breezeComments || comments() === "pending" || (commentPage && !moreComments())) return;
      const session = generation;
      const page = commentPage + 1;
      comments.set("pending");
      void fetchBreezeComments(opened.breezePluginId, opened.comicId, page).then(feed => {
        if (generation !== session) return;
        const current = data()!;
        const rows = new Map((current.comments ?? []).map(row => [row.id, row]));
        const before = rows.size;
        for (const row of feed.comments) rows.set(row.id, row);
        commentPage = page;
        batch(() => {
          moreComments.set(feed.more && rows.size > before);
          data.set({...current, comments: Array.from(rows.values())});
          comments.set("ready");
        });
      }).catch(() => { if (generation === session) comments.set("failed"); });
      return;
    }
    const work = art();
    if (!work || work.illustId <= 0 || comments() === "pending" || !connected || work.sourceLabel !== "Pixiv") return;
    const session = generation, read = ++commentRead;
    comments.set("pending");
    const start = append ? offset : 0;
    retryMore=append;
    void client.comments(work,start).then((rows) => {
      if (session !== generation || read !== commentRead) return;
      const {output:plan} = JSON.parse(StateFacade.detailPanel(JSON.stringify({
        op:"comment_page",work:work.illustId,cursor:append?cursor:null,offset:start,
        rows:rows.map(row=>({id:row.id,text:!!row.text?.trim()})),
      }))) as {output:CommentPage|null};
      if (!plan) { retryMore=false; throw Error("expired_comment_cursor"); }
      const current=data()!;
      const order=append ? current.commentPreviewOrder ?? [] : [];
      const added=plan.added.map(index=>rows[index]);
      if (!append) releaseComments();
      cursor=plan.cursor;
      offset=plan.offset;
      retryMore=false;
      batch(()=>{
        moreComments.set(cursor!==null);
        data.set({...current, comments:append ? [...(current.comments??[]),...added] : added,
          commentPreviewOrder:[...order.slice(0,plan.insertAt),...plan.text,...order.slice(plan.insertAt),...plan.stamps]});
        comments.set("ready");
      });
    }).catch(() => {
      if (session === generation && read === commentRead) comments.set("failed");
    });
  }

  async function loadShelf(kind: Shelf) {
    const work = art();
    if (!work || !client.shelf || !connected || work.sourceLabel !== "Pixiv" ||
        (kind === "artistWorks" && work.authorId <= 0) || shelves[kind]() === "pending") return;
    const session = generation;
    shelves[kind].set("pending");
    try {
      const rows = await client.shelf(work, kind);
      if (session !== generation) return;
      const items = [];
      // Resolve thumbnail URIs in small batches so the current image keeps priority.
      for (let start = 0; start < rows.length; start += 3) {
        const batch = rows.slice(start, start + 3);
        const covers = await Promise.all(batch.map(row => client.image(row.previewUrl, row.sourceLabel)));
        if (session !== generation) return;
        for (const [index, row] of batch.entries()) {
          const coverUrl = covers[index] ?? (row.previewUrl ? undefined : row.cover || undefined);
          linked.set(row.id, {...row, cover: coverUrl ?? row.cover});
          items.push({id: row.id, title: row.title, artistName: row.artistName, pageCount: row.pageCount, coverUrl});
        }
      }
      data.set({...data()!, [kind]: items});
      shelves[kind].set("ready");
    } catch {
      if (session === generation) shelves[kind].set("failed");
    }
  }

  async function downloadOriginal(retryId?:string) {
    const work = art();
    if (!work || !client.download || !connected || !artworkRequest(work)) return;
    await detailActions.run("download", work, false, retryId && client === native
      ? async () => { await downloadRequest({op:"retry",id:retryId}); } : client.download);
  }

  function close() {
    stopActions?.();
    stopActions = undefined;
    generation++;
    queue = [];
    slots = [];
    previewExtern = undefined;
    previewTotal = 0;
    connected = false;
    batch(() => {
      linked.clear();
      download.set("idle");
      shelves.artistWorks.set("idle");
      shelves.relatedWorks.set("idle");
      art.set(null);
      data.set(null);
      navigation.set(dispatch({op: "close"}));
      reader.set(false);
      pages.set([]);
      detail.set("idle");
      releaseComments();
      commentPage = 0;
      isSendingComment.set(false);
      moreComments.set(false);
      comments.set("idle");
      actionError.set("");
    });
  }

  function open(work: LivePtiloArtwork, online: boolean, provided?: PtiloArtworkDetailData, initialPage = 0) {
    batch(() => {
      close();
      art.set(work);
      const base = provided ?? buildBaseDetailData(work);
      navigation.set(dispatch({op: "open", id: work.id, count: base.pageCount}));
      const validPage = Number.isInteger(initialPage) && initialPage > 0 && initialPage < base.pageCount;
      if (validPage && !provided?.breezePreviewExtern) {
        navigation.set(dispatch({op: "select", index: initialPage}));
      }
      connected = online;
      if (provided) {
        previewExtern = provided.breezePreviewExtern;
        if (previewExtern) {
          // External details bypass the Pixiv client. A missing cover must
          // leave slot zero available for the first actual preview.
          const count = provided.pageImages?.length ?? 0;
          install({...provided, pageCount: count}, Array(count).fill(""));
          navigation.set(dispatch({op: "preview_start", limit: detailPageLimit,
            initial_page: validPage ? initialPage : undefined}));
          loadPreviews();
        } else {
          install(provided, []);
        }
        if (provided.breezeComments) loadComments();
        return;
      }
      if (online) {
        stopActions = detailActions.observe({
          work,
          start(action) {
            actionError.set("");
            if (action === "download") download.set("pending");
            if (action === "comment") isSendingComment.set(true);
          },
          end(action, ok) {
            if (action === "download") download.set(ok ? "ready" : "failed");
            if (action === "comment") {
              isSendingComment.set(false);
              if (ok) {
                // Supersede a read started before the server accepted the post.
                comments.set("idle");
                loadComments();
              }
            }
            if (!ok) actionError.set(tr(action === "download" ? "downloads.submitError" : "detail.action_failed"));
          },
          reset: close,
        });
      }
      // Don't use compact feed URLs while the authoritative slot map is pending.
      const pixiv = online && work.sourceLabel === "Pixiv" && work.illustId > 0;
      install(pixiv ? {...base, comments: undefined} : base, pixiv ? [] : work.pageUrls);
      if (pixiv) {
        loadDetail();
        loadComments();
        void loadShelf("artistWorks");
        void loadShelf("relatedWorks");
      }
    });
  }

  function select(index: number) {
    if (!data() || !Number.isInteger(index)) return;
    if ((index === page() && navigation().preview?.pending_slot == null) || !Number.isSafeInteger(index)) return;
    navigation.set(dispatch({op: "select", index}));
    requestWindow();
    if (navigation().preview?.request && detail() === "ready") loadPreviews();
  }

  function retryImage(index: number) {
    if (!Number.isInteger(index) || index < 0 || !pages()[index]) return;
    if (pages()[index].state === "pending" || (!connected && !previewExtern)) return;
    if (index === page() && data()?.mediaItems?.[index]?.needsProbe) return probeCurrent();
    if (!slots[index]) return loadDetail();
    update(index, {state: "idle"});
    queue = [index, ...queue.filter((item) => item !== index)];
    pump();
  }

  function retrySession() {
    actionError.set("");
    if (detail() === "failed" || detail() === "idle") loadDetail();
    if (comments() === "failed") loadComments(retryMore);
  }

  function retryComments() {
    actionError.set("");
    loadComments(retryMore);
  }

  return {
    art, data, page, tags, reader, detail, comments, actionError,
    download, downloadOriginal, loadShelf, linkedArtwork: (id: string) => linked.get(id),
    canDownload: () => !!client.download && connected && !!art() && !!artworkRequest(art()!),
    shelfError: (kind: Shelf) => shelves[kind]() === "failed" ? tr("detail.fetch_failed") : null,
    open, close, select, loadDetail, loadComments, retryImage, retrySession, retryComments, preloadThumbnails,
    toggleTag: (tag: string) => navigation.set(dispatch({op: "toggle_tag", tag})),
    readerThumbnails,
    readerPreviewSelection,
    image: (index: number) => pages()[index]?.url,
    failed: (index: number) => detail() !== "pending" && pages()[index]?.state === "failed",
    sessionError: () => actionError() || (detail() === "failed" ? tr("detail.fetch_failed") : null),
    moreComments, loadMoreComments, isSendingComment, postComment,
    isCommentsLoading: () => comments() === "pending",
    commentsError: () => (comments() === "failed" ? tr("detail.fetch_comments_failed") : null),
    coverLoadError: () => detail() !== "pending" && pages()[page()]?.state === "failed",
  };
}
