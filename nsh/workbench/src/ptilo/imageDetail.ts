import { batch, cleanup, signal, type ImageAsset } from "nsh";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail";
import {
  buildBaseDetailData, fetchArtworkComments, fetchArtworkDetail, resolveCachedImageUrl,
  type LivePtiloArtwork,
} from "../ptiloBackend";

const native = {
  detail: fetchArtworkDetail,
  comments: fetchArtworkComments,
  image: resolveCachedImageUrl,
};

type Load = "idle" | "pending" | "ready" | "failed";
type Page = { url?: string | ImageAsset; state: Load };

// Mirrors _PtiloIllustInspectorPaneState + VenireDetailMediaView. A session belongs
// to one open, even when the same id is closed and reopened before Rust answers.
export function createImageDetail(client: typeof native = native) {
  const art = signal<LivePtiloArtwork | null>(null);
  const data = signal<PtiloArtworkDetailData | null>(null);
  const page = signal(0);
  const tags = signal<readonly string[]>([]);
  const reader = signal(false);
  const detail = signal<Load>("idle");
  const comments = signal<Load>("idle");
  const pages = signal<readonly Page[]>([]);
  const actionError = signal("");
  let generation = 0;
  let revision = 0;
  let slots: readonly string[] = [];
  let connected = false;
  let queue: number[] = [];
  let running = 0;
  cleanup(() => { generation++; queue = []; });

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
      if (!url || pages()[i]?.state !== "idle") continue;
      const session = generation;
      const version = revision;
      const live = () => session === generation && version === revision;
      running++;
      update(i, {...pages()[i], state: "pending"});
      void client.image(url, art()?.sourceLabel).then((uri) => {
        if (live()) update(i, uri ? {url: uri, state: "ready"} : {...pages()[i], state: "failed"});
      }, () => {
        if (live()) update(i, {...pages()[i], state: "failed"});
      }).finally(() => {
        running--;
        pump();
      });
    }
  }

  function requestWindow() {
    const i = page();
    queue = [i, i + 1, i - 1, i + 2, i - 2, i + 3, i - 3]
      .filter((index) => pages()[index]?.state === "idle");
    pump();
  }

  function install(next: PtiloArtworkDetailData, urls: readonly string[]) {
    revision++;
    slots = urls;
    const count = Math.max(0, next.pageCount);
    data.set(next);
    page.set(count === 0 ? 0 : Math.max(0, Math.min(page(), count - 1)));
    pages.set(Array.from({ length: count }, (_, i): Page => {
      const url = next.pageImages?.[i];
      const load = connected && urls[i]?.trim();
      return {url, state: load ? "idle" : url ? "ready" : "failed"};
    }));
    requestWindow();
  }

  function loadDetail() {
    const work = art();
    if (!work || detail() === "pending" || !connected || work.sourceLabel !== "Pixiv") return;
    const session = generation;
    detail.set("pending");
    void client.detail(work).then(({data: next, slots: urls}) => {
      if (session !== generation) return;
      batch(() => {
        install({...next, comments: data()?.comments}, urls);
        detail.set("ready");
      });
    }).catch(() => {
      if (session !== generation) return;
      detail.set("failed");
      const current = data();
      if (!slots.length && current) install(current, work.pageUrls);
    });
  }

  function loadComments() {
    const work = art();
    if (!work || comments() === "pending" || !connected || work.sourceLabel !== "Pixiv") return;
    const session = generation;
    comments.set("pending");
    void client.comments(work).then((rows) => {
      if (session !== generation) return;
      data.set({...data()!, comments: rows});
      comments.set("ready");
    }).catch(() => {
      if (session === generation) comments.set("failed");
    });
  }

  function close() {
    generation++;
    queue = [];
    slots = [];
    connected = false;
    batch(() => {
      art.set(null);
      data.set(null);
      page.set(0);
      tags.set([]);
      reader.set(false);
      pages.set([]);
      detail.set("idle");
      comments.set("idle");
      actionError.set("");
    });
  }

  function open(work: LivePtiloArtwork, online: boolean) {
    batch(() => {
      close();
      art.set(work);
      connected = online;
      // Don't use compact feed URLs while the authoritative slot map is pending.
      const pixiv = online && work.sourceLabel === "Pixiv" && work.illustId > 0;
      install(buildBaseDetailData(work), pixiv ? [] : work.pageUrls);
      if (pixiv) {
        loadDetail();
        loadComments();
      }
    });
  }

  function select(index: number) {
    if (!data() || !Number.isInteger(index)) return;
    const next = Math.max(0, Math.min(index, pages().length - 1));
    if (next === page()) return;
    page.set(next);
    requestWindow();
  }

  function retryImage(index: number) {
    if (!Number.isInteger(index) || index < 0 || !pages()[index]) return;
    if (!slots[index]) return loadDetail();
    update(index, {state: "idle"});
    queue = [index, ...queue.filter((item) => item !== index)];
    pump();
  }

  function retrySession() {
    actionError.set("");
    if (detail() === "failed" || detail() === "idle") loadDetail();
    if (comments() === "failed") loadComments();
  }

  function retryComments() {
    actionError.set("");
    loadComments();
  }

  return {
    art, data, page, tags, reader, detail, comments, actionError,
    open, close, select, loadDetail, loadComments, retryImage, retrySession, retryComments,
    image: (index: number) => pages()[index]?.url,
    failed: (index: number) => detail() !== "pending" && pages()[index]?.state === "failed",
    sessionError: () => actionError() || (detail() === "failed" ? "详情加载失败" : null),
    isCommentsLoading: () => comments() === "pending",
    commentsError: () => (comments() === "failed" ? "评论加载失败" : null),
    coverLoadError: () => detail() !== "pending" && pages()[page()]?.state === "failed",
  };
}
