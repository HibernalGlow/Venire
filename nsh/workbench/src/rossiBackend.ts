import type { ReaderPreferencePatch } from "../../packages/reader-kit/src/rossi/rossi_reader_preferences";
import { invalidatePersistentCache, removePersistentCacheKey, withPersistentCache } from "./rpcCache";
import type { RossiReaderPreferences } from "../../packages/reader-kit/src/rossi/rossi_native_session";
import { comicMetadata, commentFeed, previewExtern, previewFeed } from "./rossiDetail";
import { runRossiQuery } from "./rossiCruxBridge";
import type { DetailCommentItem } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import { coverSize } from "./rossiArtwork";
/**
 * Typed adapter over `venire-breeze-nshm` (`BreezeFacade`).
 * Maps Breeze plugin records, home bundles, comic details, bookshelf tables,
 * concurrent aggregate search, and WebDAV/S3 cloud sync into clean TypeScript contracts.
 */

import { detectMediaKindFromUrl } from "../../packages/venire-ui/src/components/detail/media_playback_session";
import type { PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import type { ComicChapterItem } from "../../packages/venire-ui/src/components/detail/PtiloComicChaptersModule";
import type { BreezeSyncConfigPayload } from "../../packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection";
import {
  BreezePictureRef,
  VenireBreezePictureUrl,
} from "./flutter_parity/venire_source_contracts/breeze_plugin_bridge";

export interface BreezeShortcut {
  readonly id: string;
  readonly title: string;
  readonly action: {readonly type: string; readonly payload?: Readonly<Record<string, unknown>>};
}

export interface BreezePluginInfoRecord {
  readonly shortcuts?: readonly BreezeShortcut[];
  readonly haveHome?: boolean;
  readonly id?: number;
  readonly uuid: string;
  readonly version: string;
  readonly isEnabled: boolean;
  readonly isDeleted?: boolean;
  readonly sortOrder?: number | null;
  readonly debug?: boolean;
  readonly debugUrl?: string | null;
  readonly lastLoadSuccess?: boolean;
  readonly lastLoadError?: string | null;
  readonly getInfoJson?: string;
  readonly name: string;
  readonly description: string;
  readonly iconUrl: string;
}

export interface BreezeHomeTab {
  readonly id: string;
  readonly title: string;
  readonly isScene: boolean;
  readonly scene?: Readonly<Record<string, unknown>>;
  readonly pageScheme: Readonly<Record<string, unknown>>;
  readonly pageData: Readonly<Record<string, unknown>>;
  readonly headerActions: readonly Record<string, unknown>[];
}

export interface BreezeComicSummary {
  readonly pluginId: string;
  readonly comicId: string;
  readonly title: string;
  readonly author: string;
  readonly description: string;
  readonly coverUrl: string;
  readonly tags: readonly string[];
  /** Categories are displayed as chips, but cannot replace missing tag metadata. */
  readonly hasTags?: boolean;
  readonly updatedAt?: string;
  readonly raw: Readonly<Record<string, unknown>>;
}

export interface AggregateSourceOutcome {
  readonly pluginId: string;
  readonly ok: boolean;
  readonly items: readonly BreezeComicSummary[];
  readonly filteredCount: number;
  readonly error: string | null;
}

interface NativeBreezeFacade {
  initStorage(configJson: string): string;
  configureNetwork(configJson: string): string;
  listPlugins(): string;
  installPlugin(payloadJson: string): Promise<string>;
  setPluginEnabled(uuid: string, enabled: boolean): string;
  reorderPlugins(uuidsJson: string): string;
  deletePlugin(uuid: string): Promise<string>;
  callPlugin(
    pluginId: string,
    fnPath: string,
    argsJson: string,
    taskGroupKey: string,
  ): Promise<string>;
  cancelTaskGroup(pluginId: string, taskGroupKey: string): Promise<string>;
  getPluginConfig(pluginId: string, key: string, fallbackJson: string): string;
  setPluginConfig(pluginId: string, key: string, valueJson: string): string;
  pluginCatalog?(uuid: string): Promise<string>;
  refreshUpdates?(): Promise<string>;
  aggregateSearch(requestJson: string): Promise<string>;
  cardHighlights?(paramsJson: string): Promise<string>;
  bookshelfQuery(op: string, paramsJson: string): string;
  bookshelfMutate(op: string, payloadJson: string): string;
  resolvePictureFile(breezeUrl: string): Promise<string>;
  validateCloudSync(settingJson: string): string;
  testCloudSync(settingJson: string): Promise<string>;
  runCloudSync(mode: string, settingJson: string): Promise<string>;
}

let facadeOverride: NativeBreezeFacade | null | undefined;
let storageInitialized = false;

function getFacade(): NativeBreezeFacade | null {
  if (facadeOverride !== undefined) return facadeOverride;
  try {
    // Dynamic lookup avoids hard crash in headless Node/Bun unit tests.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = (globalThis as Record<string, unknown>).__VENIRE_BREEZE_FACADE__ as
      | NativeBreezeFacade
      | undefined;
    if (mod) return mod;
  } catch {
    // Ignore
  }
  return null;
}

export function setBreezeFacadeForRuntime(facade: NativeBreezeFacade | null): void {
  if (facadeOverride !== facade) {
    storageInitialized = false;
    viewportRequests.clear();
    coverRequests = new WeakMap();
    invalidatePersistentCache("rossi.");
  }
  facadeOverride = facade;
}

function unwrap<T>(raw: string): { ok: true; data: T } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as { ok?: boolean; data?: T; error?: string };
    if (parsed?.ok) return { ok: true, data: parsed.data as T };
    return { ok: false, error: parsed?.error ?? "Breeze 内核返回错误" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function ensureRossiStorageInitialized(appVersion = "1.0.0"): boolean {
  if (storageInitialized) return true;
  const facade = getFacade();
  if (!facade) return false;
  const res = unwrap(facade.initStorage(JSON.stringify({ appVersion })));
  if (res.ok) storageInitialized = true;
  return res.ok;
}

export function syncRossiNetworkConfig(cfg: {
  httpProxy?: string;
  socks5Proxy?: string;
  dohEnabled?: boolean;
  dohProviders?: readonly string[];
  tlsVerify?: boolean;
  allowPrivateNetwork?: boolean;
  requestsBlocked?: boolean;
}): boolean {
  const facade = getFacade();
  if (!facade) return false;
  return unwrap(facade.configureNetwork(JSON.stringify(cfg))).ok;
}

export function encodeBreezeCoverUrl(
  pluginId: string,
  rawCover: unknown,
  comicId = "",
): string {
  if (typeof rawCover === "string") {
    if (
      rawCover.startsWith("http://") ||
      rawCover.startsWith("https://") ||
      rawCover.startsWith("/") ||
      rawCover.startsWith("file://")
    ) {
      return rawCover;
    }
    if (rawCover.startsWith("venire-breeze://")) return rawCover;
  }
  if (rawCover && typeof rawCover === "object" && !Array.isArray(rawCover)) {
    const obj = rawCover as Record<string, unknown>;
    const url = String(obj.url ?? obj.fileServer ?? "");
    const path = String(obj.path ?? "");
    if (!url && !path) return "";
    return VenireBreezePictureUrl.encode(
      new BreezePictureRef({
        pluginId,
        url,
        path,
        cartoonId: comicId,
        pictureType: "cover",
        extern: obj.extern && typeof obj.extern === "object"
          ? (obj.extern as Record<string, unknown>)
          : undefined,
      }),
    );
  }
  return "";
}

export function parsePluginRecord(raw: Record<string, unknown>): BreezePluginInfoRecord {
  let info: Record<string, unknown> = {};
  const rawInfo = raw.getInfoJson;
  if (typeof rawInfo === "string" && rawInfo.trim().startsWith("{")) {
    try {
      info = JSON.parse(rawInfo) as Record<string, unknown>;
    } catch {
      info = {};
    }
  }
  const uuid = String(raw.uuid ?? info.uuid ?? "");
  return {
    id: typeof raw.id === "number" ? raw.id : undefined,
    uuid,
    version: String(raw.version ?? info.version ?? ""),
    isEnabled: Boolean(raw.isEnabled ?? true),
    isDeleted: Boolean(raw.isDeleted ?? false),
    sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : null,
    debug: Boolean(raw.debug ?? false),
    debugUrl: typeof raw.debugUrl === "string" ? raw.debugUrl : null,
    lastLoadSuccess: Boolean(raw.lastLoadSuccess ?? false),
    lastLoadError: typeof raw.lastLoadError === "string" ? raw.lastLoadError : null,
    getInfoJson: typeof rawInfo === "string" ? rawInfo : undefined,
    name: String(info.name ?? info.title ?? uuid),
    description: String(info.description ?? info.describe ?? ""),
    iconUrl: String(info.icon ?? info.iconUrl ?? ""),
    haveHome: typeof info.haveHome === "boolean" ? info.haveHome : undefined,
    shortcuts: Array.isArray(raw.shortcuts) ? raw.shortcuts as BreezeShortcut[] : [],
  };
}

export function listInstalledBreezePlugins(onError?: (error: string) => void): readonly BreezePluginInfoRecord[] {
  const facade = getFacade();
  if (!facade?.listPlugins || !ensureRossiStorageInitialized()) {
    onError?.("Breeze 未能启动，请检查动态库和数据库路径");
    return [];
  }
  const res = unwrap<{ items?: Record<string, unknown>[] }>(facade.listPlugins());
  if (!res.ok || !Array.isArray(res.data?.items)) {
    onError?.(res.ok ? "插件列表无法解析" : res.error);
    return [];
  }
  return res.data.items
    .map(parsePluginRecord)
    .filter((p) => !p.isDeleted)
    .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999));
}

export async function installBreezePlugin(payload: {
  uuid: string;
  version: string;
  originScript: string;
  getInfoJson: string;
  debug?: boolean;
  debugUrl?: string;
}): Promise<{ ok: boolean; error?: string; loadError?: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  ensureRossiStorageInitialized();
  const res = unwrap<{ loaded?: boolean; loadError?: string }>(
    await facade.installPlugin(
      JSON.stringify({
        uuid: payload.uuid,
        version: payload.version,
        originScript: payload.originScript,
        getInfoJson: payload.getInfoJson,
        isEnabled: true,
        isDeleted: false,
        debug: Boolean(payload.debug),
        debugUrl: payload.debugUrl ?? null,
      }),
    ),
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, loadError: res.data.loadError };
}

export function setBreezePluginEnabled(uuid: string, enabled: boolean): boolean {
  const facade = getFacade();
  if (!facade) return false;
  return unwrap(facade.setPluginEnabled(uuid, enabled)).ok;
}

export function reorderBreezePlugins(uuids: readonly string[]): boolean {
  const facade = getFacade();
  if (!facade) return false;
  return unwrap(facade.reorderPlugins(JSON.stringify(uuids))).ok;
}

export async function deleteBreezePlugin(uuid: string): Promise<boolean> {
  const facade = getFacade();
  if (!facade) return false;
  return unwrap(await facade.deletePlugin(uuid)).ok;
}

export function normalizeComicSummary(
  pluginId: string,
  raw: Record<string, unknown>,
): BreezeComicSummary {
  const comicId = String(raw.comicId ?? raw.id ?? raw._id ?? "");
  const title = String(raw.title ?? raw.name ?? comicId);
  const metadata = comicMetadata({...raw, creator: decodeColumn(raw.creator)});
  const author = metadata.author;
  const tags = Array.from(metadata.tags.keys());
  return {
    pluginId,
    comicId,
    title,
    author,
    description: String(raw.description ?? ""),
    coverUrl: encodeBreezeCoverUrl(
      pluginId,
      (typeof raw.coverUrl === "string" && raw.coverUrl.startsWith("file://") ? raw.coverUrl : undefined) ??
        decodeColumn(raw.cover) ??
        raw.thumb ??
        raw.coverUrl,
      comicId,
    ),
    tags,
    hasTags: metadata.hasTags,
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : undefined,
    raw,
  };
}

export async function fetchBreezeHomeTabs(
  pluginId: string, cloud = false, forceRefresh = false,
): Promise<{ ok: true; tabs: readonly BreezeHomeTab[] } | { ok: false; error: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  ensureRossiStorageInitialized();
  const res = await withPersistentCache(
    {
      scope: "rossi.home",
      key: `${pluginId}:${cloud ? "cloud" : "home"}`,
      ttlMs: 15 * 60_000,
      staleTtlMs: 7 * 24 * 60 * 60_000,
      forceRefresh,
      shouldCache: (reply) => reply.ok,
    },
    async () =>
      unwrap<Record<string, unknown>>(
        await facade.callPlugin(
          pluginId,
          cloud ? "getPluginCloudFavoritePagesBundle" : "getPluginHomePagesBundle",
          JSON.stringify({ extern: {} }),
          `${cloud ? "cloud" : "home"}:${pluginId}`,
        ),
      ),
  );
  if (!res.ok) return res;
  const data = (res.data?.data ?? {}) as Record<string, unknown>;
  const rawTabs = Array.isArray(data.pages) && data.pages.length > 0
    ? data.pages
    : Array.isArray(data.tabs)
      ? data.tabs
      : [];
  const tabs: BreezeHomeTab[] = rawTabs
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
    .map((tab, idx) => {
      const scene = tab.scene && typeof tab.scene === "object"
        ? (tab.scene as Record<string, unknown>)
        : undefined;
      const page = (tab.page ?? {}) as Record<string, unknown>;
      const header = (tab.header ?? {}) as Record<string, unknown>;
      const rawActions = Array.isArray(header.actions) ? header.actions : Array.isArray(tab.actions) ? tab.actions : [];
      return {
        id: String(tab.id ?? tab.key ?? `tab_${idx}`),
        title: String(tab.title ?? `分页 ${idx + 1}`),
        isScene: Boolean(scene),
        scene,
        pageScheme: (page.scheme ?? {}) as Record<string, unknown>,
        pageData: (page.data ?? {}) as Record<string, unknown>,
        headerActions: rawActions as Record<string, unknown>[],
      };
    });
  return { ok: true, tabs };
}

export async function aggregateSearchBreeze(params: {
  keyword: string;
  extraArgs?: Row;
  pluginIds: readonly string[];
  page?: number;
  maskedKeywords?: readonly string[];
}): Promise<{ ok: true; outcomes: readonly AggregateSourceOutcome[] } | { ok: false; error: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  ensureRossiStorageInitialized();
  const res = unwrap<{
    outcomes?: {
      pluginId: string;
      ok: boolean;
      items?: Record<string, unknown>[];
      filteredCount?: number;
      error?: string | null;
    }[];
  }>(
    await facade.aggregateSearch(
      JSON.stringify({
        keyword: params.keyword,
        extraArgs: params.pluginIds.length === 1 ? params.extraArgs : undefined,
        pluginIds: params.pluginIds,
        page: params.page ?? 1,
        maskedKeywords: params.maskedKeywords ?? [],
      }),
    ),
  );
  if (!res.ok) return res;
  const outcomes: AggregateSourceOutcome[] = (res.data.outcomes ?? []).map((o) => ({
    pluginId: o.pluginId,
    ok: o.ok,
    items: (o.items ?? []).map((item) => normalizeComicSummary(o.pluginId, item)),
    filteredCount: o.filteredCount ?? 0,
    error: o.error ?? null,
  }));
  return { ok: true, outcomes };
}

export function queryBookshelf(op: string, params: Record<string, unknown> = {}): unknown[] {
  const facade = getFacade();
  if (!facade) return [];
  ensureRossiStorageInitialized();
  const res = unwrap<unknown>(facade.bookshelfQuery(op, JSON.stringify(params)));
  return res.ok && Array.isArray(res.data) ? res.data : [];
}

export async function checkBreezeUpdates() {
  const facade = getFacade();
  if (!facade?.refreshUpdates || !ensureRossiStorageInitialized()) throw Error("请重启更新后的 Breeze 宿主");
  const res = unwrap<{total:number; failed:number}>(await facade.refreshUpdates());
  if (!res.ok) throw Error(res.error);
  notifyShelfChanged();
  return res.data;
}

const shelfListeners = new Set<() => void>();
function notifyShelfChanged() {
  for (const refresh of shelfListeners) refresh();
}
export function subscribeBreezeShelf(refresh: () => void) {
  shelfListeners.add(refresh);
  return () => { shelfListeners.delete(refresh); };
}

export function mutateBookshelf(op: string, payload: Record<string, unknown>): boolean {
  const facade = getFacade();
  if (!facade) return false;
  ensureRossiStorageInitialized();
  const ok = unwrap(facade.bookshelfMutate(op, JSON.stringify(payload))).ok;
  if (ok) notifyShelfChanged();
  return ok;
}

export interface RossiPreferences extends RossiReaderPreferences {
  readonly homePageIndex?: number;
  readonly hideFavoriteFolders?: boolean;
  readonly tabSide?: "top" | "left" | "right";
  readonly tabRailWidth?: number;
  readonly tabIconEnabled?: boolean;
  readonly hideDownloadFolders?: boolean;
  readonly maskedKeywords?: readonly string[];
  readonly showPluginCloudFavorite?: boolean;
  readonly showSearchBookmark?: boolean;
  readonly showSearchSubscription?: boolean;
  readonly autoFollowOnCollect?: boolean;
}

export function loadRossiPreferences(key = ""): RossiPreferences {
  if (!ensureRossiStorageInitialized()) return {};
  return readBreezeRecord("rossi.preferences", key) ?? {};
}

// A reader setting must not trigger a shelf refresh or replace its active reader.
export function saveRossiReaderPreferences(uniqueKey: string, patch: ReaderPreferencePatch): boolean {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) return false;
  return unwrap(facade.bookshelfMutate("rossi.readerSettings", JSON.stringify({uniqueKey, patch}))).ok;
}

export function saveRossiThumbnailStrip(showThumbnailStrip: boolean): boolean {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) return false;
  return unwrap(facade.bookshelfMutate("rossi.thumbnailStrip", JSON.stringify({showThumbnailStrip}))).ok;
}

export function loadRossiShelf(tab: string, folder: string, query: string, limit: number) {
  const facade = getFacade();
  const empty = { rows: [] as Row[], count: 0, failed: true };
  if (!facade || !ensureRossiStorageInitialized()) return empty;
  const result = unwrap<{rows:Row[]; count:number}>(facade.bookshelfQuery(
    "rossi.shelf", JSON.stringify({tab, folder, query, limit}),
  ));
  return result.ok && Array.isArray(result.data?.rows) ? {...result.data, failed:false} : empty;
}

export function loadRossiCloudSettings(): BreezeSyncConfigPayload | undefined {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) return;
  const res = unwrap<BreezeSyncConfigPayload>(facade.bookshelfQuery("sync.get", "{}"));
  return res.ok && res.data?.syncSetting ? res.data : undefined;
}

export async function testRossiCloudSync(
  cfg: BreezeSyncConfigPayload,
): Promise<{ ok: boolean; error?: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  return unwrap(await facade.testCloudSync(JSON.stringify(cfg)));
}

export async function runRossiCloudSync(
  state: Pick<import("./venireStateClient").StateFacadePort, "runRossiCloudSync"> | null,
  mode: "auto" | "upload" | "download",
  cfg: BreezeSyncConfigPayload,
): Promise<{ ok: boolean; message?: string; error?: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  if (!ensureRossiStorageInitialized()) return { ok: false, error: "Breeze 存储未就绪" };
  // Select one executor before starting. A rejected new-host call must never retry via Breeze.
  const raw = state?.runRossiCloudSync
    ? await state.runRossiCloudSync(mode)
    : await facade.runCloudSync(mode, JSON.stringify(cfg));
  const res = unwrap<Record<string, unknown>>(raw);
  if (!res.ok) return { ok: false, error: res.error };
  const merged = Number(res.data.comicMergedRecords ?? 0);
  const uploaded = Boolean(res.data.comicUploaded);
  return {
    ok: true,
    message: `同步完成（合并 ${merged} 条${uploaded ? "，已上传最新数据" : ""}）`,
  };
}

/**
 * Maps a Breeze comic summary + chapter list into `PtiloArtworkDetailData`
 * so opening a comic reuses the exact same `DesktopDetailSidebarHost` & `PtiloImageDetailPage`.
 */
export function buildComicDetailData(
  comic: BreezeComicSummary,
  chapters: readonly ComicChapterItem[],
  opts?: {
    lastReadChapterId?: string;
    lastReadPageIndex?: number;
    readChapterIds?: readonly string[];
    downloadedChapterIds?: readonly string[];
    isFollowedComic?: boolean;
  },
): PtiloArtworkDetailData {
  const author = comic.author;
  const {width, height} = coverSize(comic);
  return {
    id: `breeze:${comic.pluginId}:${comic.comicId}`,
    title: comic.title,
    artistName: author,
    artistInitial: author.slice(0, 1).toUpperCase() || "R",
    description: comic.description,
    sourceLabel: "Rossi",
    pageCount: 1,
    bookmarks: 0,
    views: 0,
    resolution: "",
    coverAspectRatio: width / height,
    publishDate: comic.updatedAt ?? "",
    pageImages: comic.coverUrl ? [comic.coverUrl] : [],
    tags: comic.tags.map((label) => ({ label })),
    breezePluginId: comic.pluginId,
    comicId: comic.comicId,
    chapters,
    lastReadChapterId: opts?.lastReadChapterId,
    lastReadPageIndex: opts?.lastReadPageIndex,
    readChapterIds: opts?.readChapterIds,
    downloadedChapterIds: opts?.downloadedChapterIds,
    isFollowedComic: opts?.isFollowedComic,
  };
}

/**
 * Fetches chapter picture list from `BreezeFacade.callPlugin` and encodes every
 * page into a zero-copy `venire-breeze://pic?d=...` or direct URL string.
 */
interface ChapterMediaHint {
  originalName?: string;
  primaryFileType?: string;
  mimeType?: string;
  headers?: Readonly<Record<string,string>>;
}
export async function fetchBreezeChapterPages(params: {
  pluginId: string;
  comicId: string;
  chapterId: string;
  storageChapterId?: string;
  requestId?: string;
  extern?: Readonly<Record<string, unknown>>;
}): Promise<{ ok: true; pages: readonly string[]; mediaHints?: readonly ChapterMediaHint[] } | { ok: false; error: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  ensureRossiStorageInitialized();
  const local = offlineChapters(params.pluginId, params.comicId, params.chapterId).find(item => item.chapterId === params.chapterId);
  if (local && Array.isArray(local.files) && local.files.length) return {ok:true, pages:local.files.map(String)};
  const res = unwrap<Record<string, unknown>>(
    await facade.callPlugin(
      params.pluginId,
      "getChapter",
      JSON.stringify({
        comicId: params.comicId,
        cartoonId: params.comicId,
        chapterId: params.requestId || params.chapterId,
        extern: params.extern ?? {},
      }),
      `chapter:${params.pluginId}:${params.comicId}:${params.chapterId}`,
    ),
  );
  if (!res.ok) return res;
  const envelope = object(res.data?.data ?? res.data);
  const data = object(envelope.chapter ?? envelope);
  const rawList = Array.isArray(data.pages) && data.pages.length ? data.pages
    : Array.isArray(data.docs) ? data.docs : Array.isArray(data.images) ? data.images : [];
  const pages: string[] = [];
  const mediaHints: ChapterMediaHint[] = [];
  for (const raw of rawList) {
    // A plugin may emit a bare CDN URL or a Picture record for the same
    // chapter. Keep both on its fetchImageBytes and disk-cache contract.
    const value = typeof raw === "string" ? raw.trim() : "";
    if (value && /^(?:venire-breeze:\/\/|file:\/\/\/|\/)/i.test(value)) {
      pages.push(value);
      continue;
    }
    const item = value ? (/^https?:\/\//i.test(value) ? {url:value} : {path:value}) : raw;
    if (item && typeof item === "object" && !Array.isArray(item)) {
      const obj = item as Record<string, unknown>;
      const url = String(obj.url ?? obj.fileServer ?? "");
      const path = String(obj.path ?? "");
      if (!url && !path) return {ok:false,error:"章节缺少原文件"};
      const originalName = String(obj.originalName ?? obj.name ?? (path || url)).split(/[?#]/, 1)[0].split("/").pop();
      const hint = {
        originalName,
        primaryFileType: String(obj.type ?? obj.fileType ?? ""),
        mimeType: String(obj.mimeType ?? obj.contentType ?? ""),
        headers: Object.fromEntries(Object.entries(object(obj.headers)).filter((v):v is [string,string]=>typeof v[1]==="string")),
      };
      const src = /^https?:\/\//i.test(path) ? path : obj.fileServer && path ?
        url.replace(/\/$/,"")+"/"+path.replace(/^\//,"") : url || path;
      if (detectMediaKindFromUrl(src,hint)==="video" || detectMediaKindFromUrl(path,hint)==="video") {
        mediaHints[pages.length]={...hint,primaryFileType:"video"};
        pages.push(src);
        continue;
      }
      if (originalName) mediaHints[pages.length] = {originalName};
      pages.push(
        VenireBreezePictureUrl.encode(
          new BreezePictureRef({
            pluginId: params.pluginId,
            url,
            path,
            cartoonId: params.comicId,
            chapterId: params.requestId || params.chapterId,
            storageChapterId: params.storageChapterId ?? params.chapterId,
            pictureType: "comic",
            extern:
              obj.extern && typeof obj.extern === "object"
                ? (obj.extern as Record<string, unknown>)
                : undefined,
          }),
        ),
      );
    } else {
      return {ok:false,error:"章节缺少原文件"};
    }
  }
  return { ok: true, pages, ...(mediaHints.length ? {mediaHints} : {}) };
}

/**
 * Persists `UnifiedComicHistory` and `ComicReadChapter` back to Rust SQLite via
 * `BreezeFacade.bookshelfMutate` (zero parallel TS persistence state).
 */
export function recordBreezeReadingProgress(params: {
  pluginId: string;
  comicId: string;
  title: string;
  chapterId: string;
  chapterTitle: string;
  chapterOrder: number;
  pageIndex: number;
  pageCount?: number;
}): boolean {
  return mutateBookshelf("reader.progress", {
    ...params, source: params.pluginId,
  });
}

type Row = Record<string, unknown>;
function object(value: unknown): Row {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}

function decodeColumn(value: unknown): unknown {
  if (typeof value !== "string" || !value.trim().startsWith("{")) return value;
  try { return JSON.parse(value); } catch { return value; }
}

export function readBreezeRecord(op: string, uniqueKey: string): Row | null {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) return null;
  const result = unwrap<Row | null>(facade.bookshelfQuery(op, JSON.stringify({ uniqueKey })));
  return result.ok && result.data && !result.data.deleted ? result.data : null;
}

export function setBreezeFavorite(detail: PtiloArtworkDetailData, enabled: boolean): boolean {
  const source = detail.breezePluginId;
  const comicId = detail.comicId;
  if (!source || !comicId) return false;
  const uniqueKey = source + ":" + comicId;
  if (!enabled) return mutateBookshelf("favorites.delete_keys", { uniqueKeys: [uniqueKey] });
  return mutateBookshelf("favorites.save", {
    source, comicId, uniqueKey, title: detail.title, description: detail.description,
    chapterCount: detail.chapters?.length ?? 0, chapterTitle: detail.chapters?.at(-1)?.title ?? "",
    creator: {name: detail.artistName}, ...detail.breezeMetadata,
  });
}

export function resolveSchemeCover(pluginId: string, item: Row) {
  const payload = object(object(item.action).payload);
  return resolveBreezeCover(normalizeComicSummary(pluginId, {...item, ...payload}).coverUrl);
}

export async function resolveBreezeCover(url: string): Promise<string> {
  if (!url.startsWith("venire-breeze://")) return url;
  const facade = getFacade();
  if (!facade) return "";
  try {
    const res = unwrap<{path: string}>(await facade.resolvePictureFile(url));
    return res.ok && res.data.path ? "file://" + res.data.path : "";
  } catch { return ""; }
}

// The summary is stable across layout changes and replaced by a real refresh.
// In-flight work survives recycling a cell. A failed resolution remains retryable.
let coverRequests = new WeakMap<BreezeComicSummary, Promise<string>>();
export function resolveCardCover(book: BreezeComicSummary) {
  const cached = coverRequests.get(book);
  if (cached) return cached;
  const request = resolveBreezeCover(book.coverUrl);
  coverRequests.set(book, request);
  void request.then(src => {
    if (!src && coverRequests.get(book) === request) coverRequests.delete(book);
  });
  return request;
}

function offlineChapters(source: string, comicId: string, chapterId?: string) {
  return queryBookshelf("downloads.chapters", {source, comicId, chapterId}) as Row[];
}

// List items can survive for the whole scroll session. Bound the heavier chapter
// payloads separately, even when all the original summaries remain reachable.
const viewportRequests = new Map<BreezeComicSummary, Promise<Row>>();
const MAX_CARD_DETAILS = 48;
function requestComicInfo(summary: BreezeComicSummary): Promise<Row> {
  const existing = viewportRequests.get(summary);
  if (existing) {
    viewportRequests.delete(summary);
    viewportRequests.set(summary, existing);
    return existing;
  }
  const {pluginId, comicId} = summary;
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) return Promise.reject(Error("Breeze unavailable"));
  const request = withPersistentCache(
    {
      scope: "rossi.detail",
      key: `${pluginId}:${comicId}`,
      ttlMs: 30 * 60_000,
      staleTtlMs: 14 * 24 * 60 * 60_000,
    },
    async () => {
      const raw = await facade.callPlugin(
        pluginId,
        "getComicDetail",
        JSON.stringify({comicId, extern:object(summary.raw.extern)}),
        "detail:" + pluginId + ":" + comicId,
      );
      const response = unwrap<Row>(raw);
      if (!response.ok) throw Error(response.error);
      const data = object(response.data?.data ?? response.data);
      const normal = object(data.normal ?? data);
      if (!Object.keys(object(normal.comicInfo)).length && !Array.isArray(normal.eps)) {
        throw Error("插件没有返回漫画详情");
      }
      return normal;
    },
  );
  viewportRequests.set(summary, request);
  if (viewportRequests.size > MAX_CARD_DETAILS) {
    const evicted = viewportRequests.keys().next().value!;
    viewportRequests.delete(evicted); removePersistentCacheKey("rossi.detail", `${evicted.pluginId}:${evicted.comicId}`);
  }
  request.catch(() => { if (viewportRequests.get(summary) === request) viewportRequests.delete(summary); });
  return request;
}
export function releaseBreezeCard(summary: BreezeComicSummary) {
  viewportRequests.delete(summary); removePersistentCacheKey("rossi.detail", `${summary.pluginId}:${summary.comicId}`);
}
export async function breezeCardInfo(summary: BreezeComicSummary) {
  const normal = await requestComicInfo(summary);
  return normalizeComicSummary(summary.pluginId, {...summary.raw, ...object(normal.comicInfo), comicId:summary.comicId});
}

export async function fetchBreezeComicDetail(summary: BreezeComicSummary) {
  const { pluginId, comicId } = summary;
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) throw new Error("Breeze 未就绪");
  const offline = offlineChapters(pluginId, comicId);
  let normal: Row = {};
  if (!summary.raw.offline || !offline.length) {
    try {
      normal = await requestComicInfo(summary);
    } catch (error) {
      if (!offline.length) throw error;
    }
  }
  const useLocal = offline.length > 0 && (!Array.isArray(normal.eps) || !normal.eps.length);
  const info = useLocal ? summary.raw : object(normal.comicInfo);
  const eps = useLocal ? offline.map(item => ({
    id:item.chapterId, name:item.chapterTitle, order:item.order, storageChapterId:item.storageChapterId,
  })) : Array.isArray(normal.eps) ? normal.eps : [];
  const chapters: ComicChapterItem[] = eps.map((raw, index) => {
    const item = object(raw);
    const chapterId = String(item.id ?? item.chapterId ?? item.requestId ?? "");
    return {
      chapterId, requestId: String(item.requestId || chapterId),
      storageChapterId: String(item.storageChapterId || chapterId),
      extern: object(item.extern), volume: String(item.groupTitle ?? ""),
      order: Number(item.order) || 0, title: String(item.name || item.title || chapterId || index + 1),
    };
  }).filter(ch => ch.chapterId);
  if (chapters.every(ch => Number(ch.order) > 0)) chapters.sort((a,b) => a.order! - b.order!);
  if (!chapters.length && !Object.keys(info).length) throw new Error("插件没有返回漫画详情");
  const full = normalizeComicSummary(pluginId, {...summary.raw, ...info, comicId});
  const first = useLocal ? offlineChapters(pluginId, comicId, chapters[0]?.chapterId)[0]?.files : undefined;
  const comic = {...full, coverUrl: Array.isArray(first) && first.length
    ? "file://" + String(first[0])
    : full.coverUrl === summary.coverUrl ? await resolveCardCover(summary)
    : await resolveBreezeCover(full.coverUrl) || await resolveCardCover(summary)};
  const key = pluginId + ":" + comicId;
  const history = readBreezeRecord("histories.get", key);
  if (readBreezeRecord("follows.get", key)?.hasUpdate) mutateBookshelf("follows.read", {uniqueKey:key});
  const read = queryBookshelf("reader.read_chapters", {source: pluginId, comicId});
  const detail = buildComicDetailData(comic, chapters, {
    lastReadChapterId: history ? String(history.chapterId) : undefined,
    lastReadPageIndex: history ? Number(history.pageIndex ?? 0) : undefined,
    downloadedChapterIds: offline.map(item => String(item.chapterId)),
    readChapterIds: read.map(row => String(object(row).chapterId)),
  });
  const {cover, creator, titleMeta, metadata} = full.raw;
  const highlights = new Set((await rossiHighlights([comic], true))[0]?.tags ?? []);
  const {artists, circles} = comicMetadata(full.raw);
  const labels = new Set([...comic.tags, ...artists, ...circles]);
  const source = listInstalledBreezePlugins().find(p => p.uuid === pluginId)?.name;
  return { comic, detail: {...detail, sourceLabel: source ? "Rossi · " + source : "Rossi",
    tags: [...labels].map(label => ({label, tone:highlights.has(label) ? "favorite" as const : "normal" as const})),
    breezeComments: !useLocal && normal.allowComments === true,
    breezePreviewExtern: useLocal ? undefined : previewExtern(normal, summary.raw.extern),
    breezeMetadata: {cover, creator, titleMeta, metadata}} };
}

export async function fetchBreezePreview(pluginId: string, comicId: string, page: number, extern: Row) {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) throw Error("Breeze unavailable");
  const response = unwrap<Row>(await facade.callPlugin(pluginId, "getPreview",
    JSON.stringify({comicId, page, extern}), `preview:${pluginId}:${comicId}:${page}`));
  if (!response.ok) throw Error(response.error);
  return previewFeed(pluginId, comicId, response.data);
}

function applyRustCommentMask(
  comments: readonly DetailCommentItem[],
  maskedKeywords?: readonly string[],
): readonly DetailCommentItem[] {
  const kws = maskedKeywords ?? loadRossiPreferences().maskedKeywords ?? [];
  if (!comments.length || !kws.length) return comments;
  const filtered = runRossiQuery({
    op: "filter_comments",
    comments: comments.map(c => ({
      id: c.id,
      content: c.text,
      replies: (c.replies ?? []).map(r => ({id: r.id, content: r.text, replies: []})),
    })),
    masked_keywords: [...kws],
  });
  if (!Array.isArray(filtered)) return comments;
  const byId = new Map(comments.map(c => [c.id, c]));
  return filtered.map(node => {
    const orig = byId.get(node.id);
    if (!orig) return null;
    const replyIds = new Set(node.replies.map(r => r.id));
    return {
      ...orig,
      replies: (orig.replies ?? []).filter(r => replyIds.has(r.id)),
    };
  }).filter((item): item is DetailCommentItem => item !== null);
}

export async function fetchBreezeComments(
  pluginId: string,
  comicId: string,
  page: number,
  maskedKeywords?: readonly string[],
) {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) throw Error("Breeze unavailable");
  const response = unwrap<Row>(await facade.callPlugin(pluginId, "getCommentFeed",
    JSON.stringify({comicId, page, extern:{}}), `comments:${pluginId}:${comicId}:${page}`));
  if (!response.ok) throw Error(response.error);
  const feed = commentFeed(object(response.data.data ?? response.data));
  return {...feed, comments: applyRustCommentMask(feed.comments, maskedKeywords)};
}

export async function fetchBreezeCommentReplies(
  pluginId: string,
  comicId: string,
  commentId: string,
  page: number,
  extern: Row = {},
  maskedKeywords?: readonly string[],
) {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) throw Error("Breeze unavailable");
  const response = unwrap<Row>(await facade.callPlugin(pluginId, "loadCommentReplies",
    JSON.stringify({comicId, commentId, page, extern}), `replies:${pluginId}:${comicId}:${commentId}:${page}`));
  if (!response.ok) throw Error(response.error);
  const feed = commentFeed(object(response.data.data ?? response.data));
  return {...feed, comments: applyRustCommentMask(feed.comments, maskedKeywords)};
}

// The original Rossi discovery router has separate contracts for function
// pages and legacy cloud favourites. Neither is a paginated list request.
export async function fetchBreezeShortcut(pluginId: string, action: BreezeShortcut["action"], page: number) {
  const payload = action.payload ?? {};
  if (action.type === "openComicList") return fetchBreezeScene(pluginId, object(payload.scene ?? payload), page);
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) throw Error("Breeze unavailable");
  const invoke = async (method: string, args: Row = {}) => {
    const response = unwrap<Row>(await facade.callPlugin(pluginId, method,
      JSON.stringify({...args, extern:{}}), "discover:" + pluginId + ":" + method));
    if (!response.ok) throw Error(response.error);
    return response.data;
  };
  if (action.type === "openPluginFunction") {
    const envelope = await invoke("getFunctionPage", {id: payload.id});
    return {items: [], more:false, totalPages: undefined as number | undefined, isList:false, scheme:object(envelope.scheme), data:object(envelope.data)};
  }
  if (action.type === "openCloudFavorite") {
    const envelope = await invoke("getCloudFavoriteSceneBundle").catch(() => invoke("get_cloud_favorite_scene_bundle"));
    const data = object(envelope.data);
    return fetchBreezeScene(pluginId, object(data.scene ?? data), page);
  }
  throw Error("Unsupported Breeze action");
}

export async function fetchBreezeScene(pluginId: string, scene: Row, page: number, forceRefresh = false) {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) throw new Error("Breeze 未就绪");
  const body = object(scene.body ?? scene.list ?? scene);
  const req = object(body.request ?? body);
  const fn = String(req.fnPath ?? req.fn_path ?? req.fn ?? req.function ?? req.functionName ?? "");
  if (!fn) throw new Error("插件未提供列表请求");
  const args = { ...object(req.core ?? req.args), page, extern: object(req.extern) };
  const invoke = async () =>
    unwrap<Row>(await facade.callPlugin(pluginId, fn, JSON.stringify(args), "list:" + pluginId + ":" + fn));
  const response = page === 1
    ? await withPersistentCache(
        {
          scope: "rossi.scene",
          key: `${pluginId}:${fn}:${JSON.stringify(args)}`,
          ttlMs: 15 * 60_000,
          staleTtlMs: 7 * 24 * 60 * 60_000,
          forceRefresh,
          shouldCache: (reply) => reply.ok,
        },
        invoke,
      )
    : await invoke();
  if (!response.ok) throw new Error(response.error);
  const result = object(response.data.data ?? response.data);
  const paging = object(result.paging ?? result.pagination ?? result.page);
  const rows = result.items ?? result.comics ?? result.list;
  const items = Array.isArray(rows) ? rows.map(row => normalizeComicSummary(pluginId, object(row))).filter(c => c.comicId) : [];
  const total = Number(paging.totalPages ?? paging.pages ?? result.totalPages ?? result.pages);
  const totalPages = Number.isFinite(total) && total > 0 ? Math.floor(total) : undefined;
  const more = items.length > 0 && !(paging.hasReachedMax ?? result.hasReachedMax) && Boolean(paging.hasNext ?? paging.hasMore ?? result.hasMore ?? (totalPages ? page < totalPages : true));
  return { items, more, totalPages, scheme: object(response.data.scheme), data: result, isList: Array.isArray(rows) };
}

export async function pluginFormCall(pluginId: string, fn: string, values: Row = {}): Promise<Row> {
  const facade = getFacade();
  if (!facade || !ensureRossiStorageInitialized()) throw Error("Breeze 未就绪");
  const reply = unwrap<Row>(await facade.callPlugin(pluginId, fn,
    JSON.stringify({...values, extern:{}}), "form:" + pluginId));
  if (!reply.ok || reply.data?.ok === false || reply.data?.success === false) throw Error("插件未接受请求");
  return object(reply.data);
}

export async function savePluginField(pluginId: string, field: Row, value: unknown) {
  const key = String(field.key ?? "");
  if (!key) throw Error("缺少配置项标识");
  if (field.fnPath) await pluginFormCall(pluginId, String(field.fnPath), {key, value});
  if (field.persist !== false) {
    const raw = getFacade()?.setPluginConfig(pluginId, key, JSON.stringify(value));
    if (!raw || !unwrap(raw).ok) throw Error("无法保存插件配置");
  }
}

export async function pluginCatalog(uuid = "") {
  const facade = getFacade();
  if (!facade?.pluginCatalog || !ensureRossiStorageInitialized()) throw Error("请重启更新后的 Breeze 宿主");
  const reply = unwrap<{items?: {repo:string;manifest:Row}[]}>(await facade.pluginCatalog(uuid));
  if (!reply.ok) throw Error(reply.error);
  return (reply.data?.items ?? []).map(({repo,manifest}) => ({
    repo, name:String(manifest.name ?? repo), version:String(manifest.version ?? ""), uuid:String(manifest.uuid),
  }));
}

export interface RossiHighlight {
  readonly artist?: string | null;
  readonly tags?: readonly string[];
  readonly labels?: Readonly<Record<string, string>>;
}

export async function rossiHighlights(items: readonly BreezeComicSummary[], detail = false): Promise<readonly RossiHighlight[]> {
  const facade = getFacade();
  if (!items.length || !facade || !ensureRossiStorageInitialized()) return [];
  const params = {items: items.map(book => {
    const {artists, circles} = comicMetadata(book.raw);
    return {title:book.title, author:book.author, tags:book.tags, artists, circles, detail};
  })};
  try {
    const raw = JSON.stringify(params);
    const result = unwrap<RossiHighlight[]>(facade.cardHighlights
      ? await facade.cardHighlights(raw)
      : facade.bookshelfQuery("rossi.highlights", raw));
    return result.ok && Array.isArray(result.data) ? result.data : [];
  } catch { return []; } // A broken preference must never block opening the book.
}
