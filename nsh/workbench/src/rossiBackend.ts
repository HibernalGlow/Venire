/**
 * Typed adapter over `venire-breeze-nshm` (`BreezeFacade`).
 * Maps Breeze plugin records, home bundles, comic details, bookshelf tables,
 * concurrent aggregate search, and WebDAV/S3 cloud sync into clean TypeScript contracts.
 */

import type { PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import type { ComicChapterItem } from "../../packages/venire-ui/src/components/detail/PtiloComicChaptersModule";
import type { BreezeSyncConfigPayload } from "../../packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection";
import {
  BreezePictureRef,
  VenireBreezePictureUrl,
} from "./flutter_parity/venire_source_contracts/breeze_plugin_bridge";

export interface BreezePluginInfoRecord {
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
  aggregateSearch(requestJson: string): Promise<string>;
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
    if (rawCover.startsWith("http://") || rawCover.startsWith("https://") || rawCover.startsWith("/")) {
      return rawCover;
    }
    if (rawCover.startsWith("venire-breeze://")) return rawCover;
  }
  if (rawCover && typeof rawCover === "object" && !Array.isArray(rawCover)) {
    const obj = rawCover as Record<string, unknown>;
    const url = String(obj.url ?? "");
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
    description: String(info.description ?? ""),
    iconUrl: String(info.icon ?? info.iconUrl ?? ""),
  };
}

export function listInstalledBreezePlugins(): readonly BreezePluginInfoRecord[] {
  const facade = getFacade();
  if (!facade) return [];
  ensureRossiStorageInitialized();
  const res = unwrap<{ items?: Record<string, unknown>[] }>(facade.listPlugins());
  if (!res.ok || !Array.isArray(res.data?.items)) return [];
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
  const comicId = String(raw.id ?? raw.comicId ?? raw._id ?? "");
  const title = String(raw.title ?? raw.name ?? comicId);
  const authorRaw = raw.author ?? raw.creator;
  const author =
    typeof authorRaw === "string"
      ? authorRaw
      : Array.isArray(authorRaw)
        ? authorRaw.map(String).join(", ")
        : authorRaw && typeof authorRaw === "object"
          ? String((authorRaw as Record<string, unknown>).name ?? "")
          : "";
  const tagsRaw = raw.tags ?? raw.categories;
  const tags = Array.isArray(tagsRaw) ? tagsRaw.map(String).filter(Boolean) : [];
  return {
    pluginId,
    comicId,
    title,
    author,
    description: String(raw.description ?? ""),
    coverUrl: encodeBreezeCoverUrl(pluginId, raw.cover ?? raw.thumb ?? raw.coverUrl, comicId),
    tags,
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : undefined,
    raw,
  };
}

export async function fetchBreezeHomeTabs(
  pluginId: string,
): Promise<{ ok: true; tabs: readonly BreezeHomeTab[] } | { ok: false; error: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  ensureRossiStorageInitialized();
  const res = unwrap<Record<string, unknown>>(
    await facade.callPlugin(
      pluginId,
      "getPluginHomePagesBundle",
      JSON.stringify({ extern: {} }),
      `home:${pluginId}`,
    ),
  );
  if (!res.ok) return res;
  const data = (res.data?.data ?? {}) as Record<string, unknown>;
  const rawTabs = Array.isArray(data.pages)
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
      const rawActions = Array.isArray(header.actions) ? header.actions : [];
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

export function mutateBookshelf(op: string, payload: Record<string, unknown>): boolean {
  const facade = getFacade();
  if (!facade) return false;
  ensureRossiStorageInitialized();
  return unwrap(facade.bookshelfMutate(op, JSON.stringify(payload))).ok;
}

export async function testRossiCloudSync(
  cfg: BreezeSyncConfigPayload,
): Promise<{ ok: boolean; error?: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  return unwrap(await facade.testCloudSync(JSON.stringify(cfg)));
}

export async function runRossiCloudSync(
  mode: "auto" | "upload" | "download",
  cfg: BreezeSyncConfigPayload,
): Promise<{ ok: boolean; message?: string; error?: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  ensureRossiStorageInitialized();
  const res = unwrap<Record<string, unknown>>(
    await facade.runCloudSync(mode, JSON.stringify(cfg)),
  );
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
  const author = comic.author || comic.pluginId;
  return {
    id: `breeze:${comic.pluginId}:${comic.comicId}`,
    title: comic.title,
    artistName: author,
    artistInitial: author.slice(0, 1).toUpperCase() || "R",
    description: comic.description,
    sourceLabel: `Rossi · ${comic.pluginId}`,
    pageCount: Math.max(1, chapters.length),
    bookmarks: 0,
    views: 0,
    resolution: "",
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
export async function fetchBreezeChapterPages(params: {
  pluginId: string;
  comicId: string;
  chapterId: string;
  storageChapterId?: string;
}): Promise<{ ok: true; pages: readonly string[] } | { ok: false; error: string }> {
  const facade = getFacade();
  if (!facade) return { ok: false, error: "Breeze 原生模块未加载" };
  ensureRossiStorageInitialized();
  const res = unwrap<Record<string, unknown>>(
    await facade.callPlugin(
      params.pluginId,
      "getChapter",
      JSON.stringify({
        comicId: params.comicId,
        cartoonId: params.comicId,
        chapterId: params.chapterId,
        extern: {},
      }),
      `chapter:${params.pluginId}:${params.comicId}:${params.chapterId}`,
    ),
  );
  if (!res.ok) return res;
  const data = (res.data?.data ?? res.data ?? {}) as Record<string, unknown>;
  const rawList = Array.isArray(data.docs)
    ? data.docs
    : Array.isArray(data.images)
      ? data.images
      : Array.isArray(data.pages)
        ? data.pages
        : [];
  const pages: string[] = [];
  for (const item of rawList) {
    if (typeof item === "string" && item.trim()) {
      pages.push(item.trim());
    } else if (item && typeof item === "object" && !Array.isArray(item)) {
      const obj = item as Record<string, unknown>;
      const url = String(obj.url ?? "");
      const path = String(obj.path ?? "");
      if (!url && !path) continue;
      pages.push(
        VenireBreezePictureUrl.encode(
          new BreezePictureRef({
            pluginId: params.pluginId,
            url,
            path,
            cartoonId: params.comicId,
            chapterId: params.chapterId,
            storageChapterId: params.storageChapterId ?? params.chapterId,
            pictureType: "comic",
            extern:
              obj.extern && typeof obj.extern === "object"
                ? (obj.extern as Record<string, unknown>)
                : undefined,
          }),
        ),
      );
    }
  }
  return { ok: true, pages };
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
  const nowIso = new Date().toISOString();
  const historyOk = mutateBookshelf("histories.put", {
    uniqueKey: `${params.pluginId}:${params.comicId}`,
    source: params.pluginId,
    comicId: params.comicId,
    title: params.title,
    chapterId: params.chapterId,
    epTitle: params.chapterTitle,
    epId: params.chapterOrder,
    epPage: params.pageIndex,
    history: nowIso,
    updatedAt: nowIso,
  });
  const chapterOk = mutateBookshelf("reader.chapter_put", {
    uniqueKey: `${params.pluginId}:${params.comicId}:${params.chapterId}`,
    source: params.pluginId,
    comicId: params.comicId,
    chapterId: params.chapterId,
    chapterTitle: params.chapterTitle,
    lastPageIndex: params.pageIndex,
    pageCount: params.pageCount ?? 0,
    updatedAt: nowIso,
  });
  return historyOk || chapterOk;
}
