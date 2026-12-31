/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_shared_download/lib/src/`:
 * - `shared_download_models.dart`
 * - `shared_download_site_registry.dart`
 * - `shared_download_coordinator.dart`
 * - `freya_shared_download_store.dart`
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function joinPosixPath(...segments: ReadonlyArray<string>): string {
  const parts: string[] = [];
  for (const raw of segments) {
    if (!raw) continue;
    const normalized = raw.replace(/\\/g, '/');
    if (parts.length === 0) {
      parts.push(normalized.replace(/\/+$/, '') || (normalized.startsWith('/') ? '/' : ''));
    } else {
      const stripped = normalized.replace(/^\/+/, '').replace(/\/+$/, '');
      if (stripped) parts.push(stripped);
    }
  }
  return parts.join('/').replace(/\/+/g, '/') || '';
}

/** Media category for a shared Freya downloaded asset. */
export type SharedMediaKind = 'image' | 'animation' | 'video' | 'archive' | 'document' | 'audio';

export const SharedMediaKind = {
  image: 'image' as SharedMediaKind,
  animation: 'animation' as SharedMediaKind,
  video: 'video' as SharedMediaKind,
  archive: 'archive' as SharedMediaKind,
  document: 'document' as SharedMediaKind,
  audio: 'audio' as SharedMediaKind,
  values: ['image', 'animation', 'video', 'archive', 'document', 'audio'] as const,
  isVideo(kind: SharedMediaKind): boolean {
    return kind === 'video';
  },
  isAnimated(kind: SharedMediaKind): boolean {
    return kind === 'animation' || kind === 'video';
  },
  fromExtension(ext: string): SharedMediaKind {
    const normalized = ext.trim().replace(/^\.+/, '').toLowerCase();
    switch (normalized) {
      case 'gif':
      case 'apng':
        return 'animation';
      case 'mp4':
      case 'webm':
      case 'mov':
      case 'mkv':
      case 'm4v':
      case 'avi':
        return 'video';
      case 'zip':
      case 'cbz':
      case 'cbr':
      case '7z':
      case 'rar':
      case 'tar':
        return 'archive';
      case 'txt':
      case 'epub':
      case 'pdf':
      case 'md':
      case 'html':
        return 'document';
      case 'mp3':
      case 'wav':
      case 'flac':
      case 'ogg':
      case 'm4a':
      case 'aac':
        return 'audio';
      default:
        return 'image';
    }
  },
  parseLabel(raw?: string | null, fallbackExtension = ''): SharedMediaKind {
    switch (raw?.trim().toLowerCase()) {
      case 'image':
      case 'illust':
      case 'photo':
        return 'image';
      case 'animation':
      case 'ugoira':
      case 'gif':
      case 'animated':
        return 'animation';
      case 'video':
      case 'movie':
      case 'mp4':
      case 'webm':
        return 'video';
      case 'archive':
      case 'zip':
        return 'archive';
      case 'document':
      case 'novel':
      case 'text':
        return 'document';
      case 'audio':
        return 'audio';
      default:
        return SharedMediaKind.fromExtension(fallbackExtension);
    }
  },
} as const;

export interface SharedDownloadAssetJson {
  slot: string;
  variant: string;
  kind: SharedMediaKind;
  format: string;
  path: string;
  sizeBytes: number;
  updatedAtMs: number;
  sourceUrl?: string;
}

export interface SharedDownloadAssetInit {
  source: string;
  workId: string;
  slot: string;
  variant: string;
  kind: SharedMediaKind;
  format: string;
  path: string;
  sizeBytes: number;
  updatedAtMs?: number;
  sourceUrl?: string | null;
}

/** Canonical asset descriptor stored in `.freya/shared/metadata/downloads/<source>/<workId>.json`. */
export class SharedDownloadAsset {
  readonly source: string;
  readonly workId: string;
  readonly slot: string;
  readonly variant: string;
  readonly kind: SharedMediaKind;
  readonly format: string;
  readonly path: string;
  readonly sizeBytes: number;
  readonly updatedAtMs: number;
  readonly sourceUrl?: string | null;

  constructor(init: SharedDownloadAssetInit) {
    this.source = init.source;
    this.workId = init.workId;
    this.slot = init.slot;
    this.variant = init.variant;
    this.kind = init.kind;
    this.format = init.format;
    this.path = init.path;
    this.sizeBytes = init.sizeBytes;
    this.updatedAtMs = init.updatedAtMs ?? 0;
    this.sourceUrl = init.sourceUrl;
  }

  get isVideo(): boolean {
    return SharedMediaKind.isVideo(this.kind);
  }
  get isAnimated(): boolean {
    return SharedMediaKind.isAnimated(this.kind);
  }

  toJson(): SharedDownloadAssetJson {
    const out: SharedDownloadAssetJson = {
      slot: this.slot,
      variant: this.variant,
      kind: this.kind,
      format: this.format,
      path: this.path,
      sizeBytes: this.sizeBytes,
      updatedAtMs: this.updatedAtMs,
    };
    if (this.sourceUrl != null && this.sourceUrl.length > 0) out.sourceUrl = this.sourceUrl;
    return out;
  }

  static fromJson(
    json: Record<string, unknown>,
    meta: { source: string; workId: string },
  ): SharedDownloadAsset | null {
    const slot = typeof json.slot === 'string' ? json.slot.trim() : '';
    const path = typeof json.path === 'string' ? json.path.trim() : '';
    if (!slot || !path) return null;
    const format =
      typeof json.format === 'string' && json.format.trim().length > 0
        ? json.format.trim().toLowerCase()
        : 'bin';
    const rawVariant = typeof json.variant === 'string' ? json.variant.trim() : '';
    const sizeBytes =
      typeof json.sizeBytes === 'number' && Number.isFinite(json.sizeBytes)
        ? Math.trunc(json.sizeBytes)
        : 0;
    const updatedAtMs =
      typeof json.updatedAtMs === 'number' && Number.isFinite(json.updatedAtMs)
        ? Math.trunc(json.updatedAtMs)
        : 0;
    const sourceUrl = typeof json.sourceUrl === 'string' ? json.sourceUrl.trim() : undefined;
    return new SharedDownloadAsset({
      source: meta.source,
      workId: meta.workId,
      slot,
      variant: rawVariant.length > 0 ? rawVariant : format,
      kind: SharedMediaKind.parseLabel(typeof json.kind === 'string' ? json.kind : null, format),
      format,
      path,
      sizeBytes,
      updatedAtMs,
      sourceUrl,
    });
  }
}

export type SharedDownloadSiteStatus =
  | 'downloading'
  | 'queued'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | (string & {});

export interface SharedDownloadSiteTaskInit {
  siteId: string;
  siteDisplayName: string;
  taskId: string;
  nativeTaskKey: string;
  workId: string;
  title: string;
  status: SharedDownloadSiteStatus;
  nativeNumericId?: number | null;
  progress?: number;
  completedUnits?: number;
  totalUnits?: number;
  errorMessage?: string | null;
  outputPath?: string;
  coverUrl?: string;
  tags?: ReadonlyArray<string>;
  sourcePlugin?: string;
  updatedAtMs?: number;
}

/** Unified download task snapshot contributed by an external/special site. */
export class SharedDownloadSiteTask {
  readonly siteId: string;
  readonly siteDisplayName: string;
  readonly taskId: string;
  readonly nativeTaskKey: string;
  readonly nativeNumericId?: number | null;
  readonly workId: string;
  readonly title: string;
  readonly status: SharedDownloadSiteStatus;
  readonly progress: number;
  readonly completedUnits: number;
  readonly totalUnits: number;
  readonly errorMessage?: string | null;
  readonly outputPath: string;
  readonly coverUrl: string;
  readonly tags: ReadonlyArray<string>;
  readonly sourcePlugin: string;
  readonly updatedAtMs: number;

  constructor(init: SharedDownloadSiteTaskInit) {
    this.siteId = init.siteId;
    this.siteDisplayName = init.siteDisplayName;
    this.taskId = init.taskId;
    this.nativeTaskKey = init.nativeTaskKey;
    this.nativeNumericId = init.nativeNumericId ?? null;
    this.workId = init.workId;
    this.title = init.title;
    this.status = init.status;
    this.progress = init.progress ?? 0.0;
    this.completedUnits = init.completedUnits ?? 0;
    this.totalUnits = init.totalUnits ?? 0;
    this.errorMessage = init.errorMessage ?? null;
    this.outputPath = init.outputPath ?? '';
    this.coverUrl = init.coverUrl ?? '';
    this.tags = Object.freeze([...(init.tags ?? [])]);
    this.sourcePlugin = init.sourcePlugin ?? '';
    this.updatedAtMs = init.updatedAtMs ?? 0;
  }
}

/** Bridge contract implemented by any special site (e.g., Rossi). */
export interface SharedDownloadSiteProvider {
  readonly siteId: string;
  readonly displayName: string;
  readonly tasks: ReadonlyArray<SharedDownloadSiteTask>;
  pauseTask(task: SharedDownloadSiteTask): Promise<void>;
  resumeTask(task: SharedDownloadSiteTask): Promise<void>;
  retryTask(task: SharedDownloadSiteTask): Promise<void>;
  cancelTask(task: SharedDownloadSiteTask): Promise<void>;
}

/** Process-wide reactive registry aggregating special-site download providers. */
export class SharedDownloadSiteRegistry {
  static readonly instance = new SharedDownloadSiteRegistry();
  private readonly _providers = new Map<string, SharedDownloadSiteProvider>();
  private readonly _listeners = new Set<() => void>();

  private constructor() {}

  onChanged(listener: () => void): () => void {
    this.addListener(listener);
    return () => this.removeListener(listener);
  }
  addListener(listener: () => void): void {
    this._listeners.add(listener);
  }
  removeListener(listener: () => void): void {
    this._listeners.delete(listener);
  }
  private _notify(): void {
    for (const listener of [...this._listeners]) listener();
  }
  registerProvider(provider: SharedDownloadSiteProvider): void {
    this._providers.set(provider.siteId, provider);
    this._notify();
  }
  unregisterProvider(siteId: string): void {
    if (this._providers.delete(siteId)) this._notify();
  }
  notifySiteUpdated(siteId: string): void {
    if (this._providers.has(siteId)) this._notify();
  }
  notifyQueueUpdated(): void {
    this._notify();
  }
  get providers(): ReadonlyArray<SharedDownloadSiteProvider> {
    return Object.freeze([...this._providers.values()]);
  }
  hasSite(siteId: string): boolean {
    return this._providers.has(siteId);
  }
  tasksForSite(siteId: string): ReadonlyArray<SharedDownloadSiteTask> {
    const provider = this._providers.get(siteId);
    return provider ? Object.freeze([...provider.tasks]) : Object.freeze([]);
  }
  get allTasks(): ReadonlyArray<SharedDownloadSiteTask> {
    const out: SharedDownloadSiteTask[] = [];
    for (const provider of this._providers.values()) out.push(...provider.tasks);
    return Object.freeze(out);
  }
  findTask(taskId: string): SharedDownloadSiteTask | null {
    for (const provider of this._providers.values()) {
      for (const task of provider.tasks) {
        if (task.taskId === taskId) return task;
      }
    }
    return null;
  }
  handlesTaskId(taskId: string): boolean {
    return this.findTask(taskId) !== null;
  }
  async togglePauseTask(taskId: string): Promise<boolean> {
    for (const provider of this._providers.values()) {
      for (const task of provider.tasks) {
        if (task.taskId === taskId) {
          if (task.status === 'paused') await provider.resumeTask(task);
          else await provider.pauseTask(task);
          this._notify();
          return true;
        }
      }
    }
    return false;
  }
  async retryTask(taskId: string): Promise<boolean> {
    for (const provider of this._providers.values()) {
      for (const task of provider.tasks) {
        if (task.taskId === taskId) {
          await provider.retryTask(task);
          this._notify();
          return true;
        }
      }
    }
    return false;
  }
  async cancelTask(taskId: string): Promise<boolean> {
    for (const provider of this._providers.values()) {
      for (const task of provider.tasks) {
        if (task.taskId === taskId) {
          await provider.cancelTask(task);
          this._notify();
          return true;
        }
      }
    }
    return false;
  }
}

/** In-process singleflight transfer coordinator for shared download deduplication. */
export class SharedDownloadTransferCoordinator {
  private readonly _inFlight = new Map<string, Promise<string | null>>();

  isInFlight(key: string): boolean {
    return this._inFlight.has(key);
  }
  resolveOnce(key: string, loader: () => Promise<string | null>): Promise<string | null> {
    const active = this._inFlight.get(key);
    if (active) return active;
    let promise!: Promise<string | null>;
    promise = (async () => {
      try {
        return await loader();
      } finally {
        if (this._inFlight.get(key) === promise) this._inFlight.delete(key);
      }
    })();
    this._inFlight.set(key, promise);
    return promise;
  }
  clearForTest(): void {
    this._inFlight.clear();
  }
}

/** Host persistence/filesystem adapter injected into `FreyaSharedDownloadStore`. */
export interface SharedDownloadFsAdapter {
  exists(path: string): Promise<boolean>;
  fileSize(path: string): Promise<number>;
  readText(path: string): Promise<string | null>;
  writeBytes(path: string, bytes: Uint8Array): Promise<void>;
  copyFile(sourcePath: string, destPath: string): Promise<void>;
  rename(fromPath: string, toPath: string): Promise<void>;
  deleteFile(path: string): Promise<void>;
  ensureParentDir(path: string): Promise<void>;
  nowMs?(): number;
}

export function createInMemorySharedDownloadFsAdapter(): SharedDownloadFsAdapter {
  const files = new Map<string, Uint8Array>();
  return {
    exists: async (path) => files.has(path),
    fileSize: async (path) => files.get(path)?.byteLength ?? 0,
    readText: async (path) => {
      const data = files.get(path);
      return data ? textDecoder.decode(data) : null;
    },
    writeBytes: async (path, bytes) => {
      files.set(path, new Uint8Array(bytes));
    },
    copyFile: async (sourcePath, destPath) => {
      const data = files.get(sourcePath);
      if (!data) throw new Error(`Source file does not exist: ${sourcePath}`);
      files.set(destPath, new Uint8Array(data));
    },
    rename: async (fromPath, toPath) => {
      const data = files.get(fromPath);
      if (!data) throw new Error(`Staging file does not exist: ${fromPath}`);
      files.set(toPath, data);
      files.delete(fromPath);
    },
    deleteFile: async (path) => {
      files.delete(path);
    },
    ensureParentDir: async () => {},
    nowMs: () => Date.now(),
  };
}

export interface FreyaSharedDownloadStoreOptions {
  sharedMetadataDir: string;
  sharedDownloadsDir?: string | null;
  fs?: SharedDownloadFsAdapter;
}

/** Reads and updates `.freya/shared/metadata/downloads/<source>/<workId>.json` atomically. */
export class FreyaSharedDownloadStore {
  static readonly indexVersion = 1;
  private static _atomicSeq = 0;

  readonly sharedMetadataDir: string;
  readonly sharedDownloadsDir: string | null;
  readonly fs: SharedDownloadFsAdapter;

  constructor(options: FreyaSharedDownloadStoreOptions) {
    this.sharedMetadataDir = options.sharedMetadataDir;
    this.sharedDownloadsDir = options.sharedDownloadsDir ?? null;
    this.fs = options.fs ?? createInMemorySharedDownloadFsAdapter();
  }

  static fromFreyaRoot(freyaRoot: string, fs?: SharedDownloadFsAdapter): FreyaSharedDownloadStore {
    return new FreyaSharedDownloadStore({
      sharedMetadataDir: joinPosixPath(freyaRoot, 'shared', 'metadata'),
      sharedDownloadsDir: joinPosixPath(freyaRoot, 'shared', 'downloads'),
      fs,
    });
  }

  static sanitizeSegment(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) return 'unknown';
    const cleaned = trimmed.replace(/[^a-zA-Z0-9._-]/g, '_');
    if (!cleaned || cleaned === '.' || cleaned === '..' || cleaned.includes('..')) return 'invalid';
    return cleaned;
  }

  static normalizeFormat(raw: string): string {
    const cleaned = raw.trim().replace(/^\.+/, '').toLowerCase();
    return cleaned.length > 0 && cleaned.length <= 8 && /^[a-z0-9]+$/.test(cleaned) ? cleaned : 'bin';
  }

  static extractExtension(input: string): string {
    const cleaned = input.split(/[?#]/)[0].split('/').pop() ?? '';
    const dot = cleaned.lastIndexOf('.');
    if (dot <= 0 || dot === cleaned.length - 1) return 'bin';
    return FreyaSharedDownloadStore.normalizeFormat(cleaned.slice(dot + 1));
  }

  static assetMapKey(slot: string, variant: string): string {
    const s = slot.trim();
    const v = variant.trim();
    return !v || v.toLowerCase() === 'default' ? s : `${s}:${v}`;
  }

  indexFilePath(source: string, workId: string): string {
    return joinPosixPath(
      this.sharedMetadataDir,
      'downloads',
      FreyaSharedDownloadStore.sanitizeSegment(source.toLowerCase()),
      `${FreyaSharedDownloadStore.sanitizeSegment(workId)}.json`,
    );
  }

  legacyPixivIndexPath(workId: string): string {
    return joinPosixPath(
      this.sharedMetadataDir,
      'pixiv_downloads',
      `${FreyaSharedDownloadStore.sanitizeSegment(workId)}.json`,
    );
  }

  sharedFallbackAssetPath(params: { source: string; workId: string; slot: string; format: string }): string | null {
    const root = this.sharedDownloadsDir;
    if (!root || !root.trim()) return null;
    const ext = FreyaSharedDownloadStore.normalizeFormat(params.format);
    const dir = joinPosixPath(
      root,
      FreyaSharedDownloadStore.sanitizeSegment(params.source.toLowerCase()),
      FreyaSharedDownloadStore.sanitizeSegment(params.workId),
    );
    if (params.source.trim().toLowerCase() === 'pixiv') {
      const pageMatch = /^p([0-9]+)$/.exec(params.slot.trim());
      if (pageMatch) return joinPosixPath(dir, `${params.workId}_p${pageMatch[1]}.${ext}`);
      if (params.slot.trim().toLowerCase() === 'ugoira') return joinPosixPath(dir, `ugoira_${params.workId}.${ext}`);
    }
    const safeSlot = params.slot.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    return joinPosixPath(dir, `${params.workId}_${safeSlot || 'asset'}.${ext}`);
  }

  async isPublishedFile(path: string): Promise<boolean> {
    if (!path.trim()) return false;
    try {
      return (await this.fs.exists(path)) && (await this.fs.fileSize(path)) > 0;
    } catch {
      return false;
    }
  }

  async atomicWriteBytes(bytes: Uint8Array, options: { finalPath: string; preserveExisting?: boolean }): Promise<number> {
    if (bytes.byteLength === 0) throw new Error(`Cannot publish empty asset to ${options.finalPath}`);
    if (options.preserveExisting && (await this.isPublishedFile(options.finalPath))) return this.fs.fileSize(options.finalPath);
    await this.fs.ensureParentDir(options.finalPath);
    const stagePath = `${options.finalPath}.part.${++FreyaSharedDownloadStore._atomicSeq}`;
    try {
      await this.fs.writeBytes(stagePath, bytes);
      if (options.preserveExisting && (await this.isPublishedFile(options.finalPath))) return this.fs.fileSize(options.finalPath);
      try {
        await this.fs.rename(stagePath, options.finalPath);
      } catch (err) {
        if (options.preserveExisting && (await this.isPublishedFile(options.finalPath))) return this.fs.fileSize(options.finalPath);
        throw err;
      }
      return this.fs.fileSize(options.finalPath);
    } finally {
      try {
        if (await this.fs.exists(stagePath)) await this.fs.deleteFile(stagePath);
      } catch {}
    }
  }

  async atomicCopyFile(options: { sourcePath: string; finalPath: string; preserveExisting?: boolean }): Promise<number> {
    if (!(await this.isPublishedFile(options.sourcePath))) throw new Error(`Source file does not exist or is empty: ${options.sourcePath}`);
    if (options.sourcePath === options.finalPath) return this.fs.fileSize(options.finalPath);
    if (options.preserveExisting && (await this.isPublishedFile(options.finalPath))) return this.fs.fileSize(options.finalPath);
    await this.fs.ensureParentDir(options.finalPath);
    const stagePath = `${options.finalPath}.part.copy.${++FreyaSharedDownloadStore._atomicSeq}`;
    try {
      await this.fs.copyFile(options.sourcePath, stagePath);
      if (options.preserveExisting && (await this.isPublishedFile(options.finalPath))) return this.fs.fileSize(options.finalPath);
      try {
        await this.fs.rename(stagePath, options.finalPath);
      } catch (err) {
        if (options.preserveExisting && (await this.isPublishedFile(options.finalPath))) return this.fs.fileSize(options.finalPath);
        throw err;
      }
      return this.fs.fileSize(options.finalPath);
    } finally {
      try {
        if (await this.fs.exists(stagePath)) await this.fs.deleteFile(stagePath);
      } catch {}
    }
  }

  async registerAsset(params: {
    source: string;
    workId: string;
    slot: string;
    path: string;
    variant?: string | null;
    kind?: SharedMediaKind | null;
    format?: string | null;
    sourceUrl?: string | null;
  }): Promise<SharedDownloadAsset | null> {
    const sourceClean = params.source.trim().toLowerCase();
    const workClean = params.workId.trim();
    const slotClean = params.slot.trim();
    if (!sourceClean || !workClean || !slotClean || !(await this.isPublishedFile(params.path))) return null;
    const sizeBytes = await this.fs.fileSize(params.path);
    const resolvedFormat = FreyaSharedDownloadStore.normalizeFormat(params.format ?? FreyaSharedDownloadStore.extractExtension(params.path));
    const resolvedVariant = params.variant && params.variant.trim().length > 0 ? params.variant.trim() : resolvedFormat;
    const resolvedKind = params.kind ?? SharedMediaKind.fromExtension(resolvedFormat);
    const entry = new SharedDownloadAsset({
      source: sourceClean,
      workId: workClean,
      slot: slotClean,
      variant: resolvedVariant,
      kind: resolvedKind,
      format: resolvedFormat,
      path: params.path,
      sizeBytes,
      updatedAtMs: this.fs.nowMs ? this.fs.nowMs() : Date.now(),
      sourceUrl: params.sourceUrl?.trim(),
    });
    const indexPath = this.indexFilePath(sourceClean, workClean);
    const assets = await this._readRawAssetsMap(indexPath);
    assets[FreyaSharedDownloadStore.assetMapKey(slotClean, resolvedVariant)] = entry.toJson();
    const payload = textEncoder.encode(JSON.stringify({ version: FreyaSharedDownloadStore.indexVersion, source: sourceClean, workId: workClean, assets }));
    await this.atomicWriteBytes(payload, { finalPath: indexPath, preserveExisting: false });
    return entry;
  }

  async findAsset(params: { source: string; workId: string; slot: string; preferredFormats?: ReadonlyArray<string> }): Promise<SharedDownloadAsset | null> {
    const sourceClean = params.source.trim().toLowerCase();
    const workClean = params.workId.trim();
    const slotClean = params.slot.trim();
    if (!sourceClean || !workClean || !slotClean) return null;
    const wanted = (params.preferredFormats ?? []).map((f) => FreyaSharedDownloadStore.normalizeFormat(f)).filter((f) => f !== 'bin');
    const rawAssets = await this._readRawAssetsMap(this.indexFilePath(sourceClean, workClean));
    const matching: SharedDownloadAsset[] = [];
    for (const value of Object.values(rawAssets)) {
      if (!value || typeof value !== 'object') continue;
      const asset = SharedDownloadAsset.fromJson(value as Record<string, unknown>, { source: sourceClean, workId: workClean });
      if (asset && asset.slot === slotClean && (await this.isPublishedFile(asset.path))) matching.push(asset);
    }
    if (matching.length > 0) {
      if (wanted.length > 0) {
        for (const fmt of wanted) {
          for (const asset of matching) {
            if (asset.format.toLowerCase() === fmt || asset.variant.toLowerCase() === fmt) return asset;
          }
        }
      } else {
        matching.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        return matching[0];
      }
    }
    if (sourceClean === 'pixiv') {
      const pageMatch = /^p([0-9]+)$/.exec(slotClean);
      if (pageMatch) {
        const legacyHit = await this._findLegacyPixivPage(workClean, pageMatch[1], wanted);
        if (legacyHit) return legacyHit;
      }
    }
    const slotLower = slotClean.toLowerCase();
    const probeFormats: ReadonlyArray<string> =
      wanted.length > 0 ? wanted : slotLower === 'ugoira' ? ['gif', 'mp4', 'webp', 'zip'] : slotLower === 'video' ? ['mp4', 'webm', 'mov', 'mkv'] : ['jpg', 'png', 'webp', 'gif', 'mp4'];
    for (const fmt of probeFormats) {
      const candidate = this.sharedFallbackAssetPath({ source: sourceClean, workId: workClean, slot: slotClean, format: fmt });
      if (candidate && (await this.isPublishedFile(candidate))) {
        return new SharedDownloadAsset({
          source: sourceClean,
          workId: workClean,
          slot: slotClean,
          variant: fmt,
          kind: SharedMediaKind.fromExtension(fmt),
          format: fmt,
          path: candidate,
          sizeBytes: await this.fs.fileSize(candidate),
        });
      }
    }
    return null;
  }

  async listWorkAssets(params: { source: string; workId: string }): Promise<ReadonlyArray<SharedDownloadAsset>> {
    const sourceClean = params.source.trim().toLowerCase();
    const workClean = params.workId.trim();
    const rawAssets = await this._readRawAssetsMap(this.indexFilePath(sourceClean, workClean));
    const result: SharedDownloadAsset[] = [];
    for (const value of Object.values(rawAssets)) {
      if (!value || typeof value !== 'object') continue;
      const asset = SharedDownloadAsset.fromJson(value as Record<string, unknown>, { source: sourceClean, workId: workClean });
      if (asset && (await this.isPublishedFile(asset.path))) result.push(asset);
    }
    return result;
  }

  private async _readRawAssetsMap(path: string): Promise<Record<string, unknown>> {
    try {
      const text = await this.fs.readText(path);
      if (!text) return {};
      const decoded: unknown = JSON.parse(text);
      if (decoded && typeof decoded === 'object' && 'assets' in decoded && decoded.assets && typeof decoded.assets === 'object' && !Array.isArray(decoded.assets)) {
        return { ...(decoded.assets as Record<string, unknown>) };
      }
    } catch {}
    return {};
  }

  private async _findLegacyPixivPage(workId: string, pageIndex: string, wantedFormats: ReadonlyArray<string>): Promise<SharedDownloadAsset | null> {
    try {
      const text = await this.fs.readText(this.legacyPixivIndexPath(workId));
      if (!text) return null;
      const decoded: unknown = JSON.parse(text);
      if (!decoded || typeof decoded !== 'object' || !('pages' in decoded)) return null;
      const pages = decoded.pages;
      if (!pages || typeof pages !== 'object' || Array.isArray(pages)) return null;
      const rawPath = (pages as Record<string, unknown>)[pageIndex];
      if (typeof rawPath !== 'string' || !rawPath.trim()) return null;
      const trimmed = rawPath.trim();
      if (!(await this.isPublishedFile(trimmed))) return null;
      const ext = FreyaSharedDownloadStore.extractExtension(trimmed);
      if (wantedFormats.length > 0 && !wantedFormats.includes(ext)) return null;
      return new SharedDownloadAsset({
        source: 'pixiv',
        workId,
        slot: `p${pageIndex}`,
        variant: ext,
        kind: SharedMediaKind.fromExtension(ext),
        format: ext,
        path: trimmed,
        sizeBytes: await this.fs.fileSize(trimmed),
      });
    } catch {
      return null;
    }
  }
}
