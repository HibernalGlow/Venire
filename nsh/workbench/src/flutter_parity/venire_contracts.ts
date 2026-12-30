/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_contracts/lib/src/`:
 * - `app_module.dart`
 * - `capability_request.dart`
 * - `native_source_contract.dart`
 *
 * Pure TypeScript with zero Flutter/DOM/NSH runtime dependencies.
 * Matches all exported enum, class, interface, and typedef names verbatim.
 */

// ---------------------------------------------------------------------------
// app_module.dart
// ---------------------------------------------------------------------------

/** 模块对外声明的能力标签，用于跨模块能力路由而不产生直接源码依赖。 */
export enum ModuleCapability {
  mangaReader = 'mangaReader',
  illustDiscovery = 'illustDiscovery',
  novelReader = 'novelReader',
  audioMedia = 'audioMedia',
  videoMedia = 'videoMedia',
  ocrTranslate = 'ocrTranslate',
  localTagPool = 'localTagPool',
  p2pSync = 'p2pSync',
}

/** 模块生命周期状态，用于懒加载与故障隔离展示。 */
export enum ModuleStatus {
  dormant = 'dormant',
  initializing = 'initializing',
  ready = 'ready',
  failed = 'failed',
}

/** 静态元数据，外壳在未初始化模块引擎前即可渲染导航轨、气泡入口与入口选择器。 */
export class ModuleDescriptor {
  readonly id: string;
  readonly displayName: string;
  readonly summary: string;
  readonly capabilities: ReadonlySet<ModuleCapability>;
  readonly supportsSwimlane: boolean;
  readonly supportsBubble: boolean;

  constructor(params: {
    id: string;
    displayName: string;
    summary: string;
    capabilities: Iterable<ModuleCapability>;
    supportsSwimlane?: boolean;
    supportsBubble?: boolean;
  }) {
    this.id = params.id;
    this.displayName = params.displayName;
    this.summary = params.summary;
    this.capabilities = new Set(params.capabilities);
    this.supportsSwimlane = params.supportsSwimlane ?? true;
    this.supportsBubble = params.supportsBubble ?? true;
  }
}

/** 跨模块能力调度器接口，注入给每个模块，彻底禁止 modules/* 之间互相 import。 */
export interface CapabilityDispatcher {
  dispatch(request: CapabilityRequest): Promise<CapabilityResult>;
}

/** 所有接入 Venire 的子项目（Rossi / Ptilo / Fushi / 未来项目）统一实现的隔离模块契约。 */
export interface VenireModule {
  readonly descriptor: ModuleDescriptor;

  /** 仅当用户真正切入该模块或被跨模块能力命中时才触发，保持未用引擎零内存驻留。 */
  initialize(dispatcher: CapabilityDispatcher): Promise<void>;

  /** 模块被关闭或独立卸载时释放自身数据库、Rust 线程池或本地 Daemon。 */
  dispose(): Promise<void>;

  /** 处理来自其他模块的能力请求（如 Ptilo 把漫画移交 Rossi 阅读器打开）。 */
  handleCapability(request: CapabilityRequest): Promise<CapabilityResult>;
}

// ---------------------------------------------------------------------------
// capability_request.dart
// ---------------------------------------------------------------------------

/** 跨模块协作意图，所有模块间跳转与能力调用都必须通过此协议流转。 */
export abstract class CapabilityRequest {
  abstract get requiredCapability(): ModuleCapability;
}

/** 解析外部媒体图片 URL 为本地缓存文件路径的异步回调。 */
export type ExternalImageFileResolver = (url: string) => Promise<string | null>;

/**
 * Resolves request headers for one media URL inside its active reader session.
 *
 * Implementations may return `Cookie` only when it was read for this exact
 * media URL's matching domain. The callback and returned values are transient
 * and may only be consumed by live media requests, including explicit saves
 * within this session. Never store them in queues, history or favorites.
 */
export type ExternalMediaHeadersResolver = (
  mediaUrl: string,
) => Record<string, string> | null | Promise<Record<string, string> | null>;

/**
 * Reader 可复用的视频显示面。实现位于共享播放器包，契约层只暴露
 * 稳定媒体身份与可用状态，避免内容模块依赖具体播放器类型。
 */
export interface ReaderPlaybackSurface {
  readonly mediaIdentity: string;
  readonly isAvailable: boolean;
  readonly isReaderOwned: boolean;
  claimForReader(): boolean;
  releaseFromReader(): Promise<void>;
}

/** 单次消费的 Reader 播放会话交接信封。载荷由共享播放器解释，契约层不依赖播放器实现。 */
export class ReaderPlaybackHandoff {
  readonly mediaIdentity: string;
  private _payload: unknown | null;
  private readonly _onRelease: (payload: unknown) => void | Promise<void>;

  constructor(params: {
    mediaIdentity: string;
    payload: unknown;
    onRelease: (payload: unknown) => void | Promise<void>;
  }) {
    this.mediaIdentity = params.mediaIdentity;
    this._payload = params.payload;
    this._onRelease = params.onRelease;
  }

  get isAvailable(): boolean {
    return this._payload !== null;
  }

  claim(identity: string): unknown | null {
    if (identity !== this.mediaIdentity) return null;
    const payload = this._payload;
    this._payload = null;
    return payload;
  }

  async release(): Promise<void> {
    const payload = this._payload;
    this._payload = null;
    if (payload !== null) {
      await this._onRelease(payload);
    }
  }
}

/**
 * 书签 / 标注的同步通道。记录统一为 JSON 形状的 Record，字段与阅读器引擎的
 * Bookmark / Highlight `toJson()` 一致，契约层不依赖具体阅读器包。
 */
export class ReaderMarksSync {
  readonly loadBookmarks: () => Promise<Array<Record<string, unknown>>>;
  readonly loadHighlights: () => Promise<Array<Record<string, unknown>>>;
  readonly saveBookmark: (bookmark: Record<string, unknown>) => Promise<void>;
  readonly removeBookmark: (bookmarkId: number) => Promise<void>;
  readonly saveHighlight: (highlight: Record<string, unknown>) => Promise<void>;
  readonly removeHighlight: (highlightId: number) => Promise<void>;

  constructor(params: {
    loadBookmarks: () => Promise<Array<Record<string, unknown>>>;
    loadHighlights: () => Promise<Array<Record<string, unknown>>>;
    saveBookmark: (bookmark: Record<string, unknown>) => Promise<void>;
    removeBookmark: (bookmarkId: number) => Promise<void>;
    saveHighlight: (highlight: Record<string, unknown>) => Promise<void>;
    removeHighlight: (highlightId: number) => Promise<void>;
  }) {
    this.loadBookmarks = params.loadBookmarks;
    this.loadHighlights = params.loadHighlights;
    this.saveBookmark = params.saveBookmark;
    this.removeBookmark = params.removeBookmark;
    this.saveHighlight = params.saveHighlight;
    this.removeHighlight = params.removeHighlight;
  }
}

/**
 * 由内容源（如 Ptilo）注入给阅读器组件（Rossi / Fushi）的会话委托（ADR-0015）。
 */
export class ReaderSessionDelegate {
  /** 是否允许宿主阅读器将本次阅读写入自身本地历史表（外部来源默认 false，防止跨库污染）。 */
  readonly persistInHostHistory: boolean;
  readonly initialBookmarked: boolean;
  readonly initialKept: boolean;
  readonly initialWatchLater: boolean;
  /** 页码变化或退出阅读器时回调内容源（0-based pageIndex 与总页数 totalPages）。 */
  readonly onProgressChanged?: (pageIndex: number, totalPages: number) => void;
  /** Reader 会话关闭或被替换时通知内容源释放会话级临时资源。 */
  readonly onReaderClosed?: () => void | Promise<void>;
  /** 切换源侧收藏状态，返回切换后的最新收藏态。 */
  readonly onToggleBookmark?: () => Promise<boolean>;
  /** 切换源侧独立留存（Keep）状态，返回切换后的最新 Keep 态。 */
  readonly onToggleKeep?: () => Promise<boolean>;
  /** 切换源侧「稍后再看」状态，返回切换后的最新稍后再看态。 */
  readonly onToggleWatchLater?: () => Promise<boolean>;
  /** 触发源侧原图下载入队，返回是否成功入队。 */
  readonly onDownload?: () => Promise<boolean>;
  /** 打开源侧创作者/画师主页或气泡。 */
  readonly onOpenAuthor?: () => void;
  /** 在阅读器中点击作品标签时，交回内容源执行标签搜索。 */
  readonly onOpenTag?: (tag: string) => void;
  /** 把当前作品转为内容源的悬浮气泡；为空则阅读器不显示该项。 */
  readonly onOpenInBubble?: () => void;
  /** 阅读器书签 / 标注与内容源后端的同步。为空则只存在于本次阅读会话。 */
  readonly marksSync?: ReaderMarksSync;

  constructor(params: {
    persistInHostHistory?: boolean;
    initialBookmarked?: boolean;
    initialKept?: boolean;
    initialWatchLater?: boolean;
    onProgressChanged?: (pageIndex: number, totalPages: number) => void;
    onReaderClosed?: () => void | Promise<void>;
    onToggleBookmark?: () => Promise<boolean>;
    onToggleKeep?: () => Promise<boolean>;
    onToggleWatchLater?: () => Promise<boolean>;
    onDownload?: () => Promise<boolean>;
    onOpenAuthor?: () => void;
    onOpenTag?: (tag: string) => void;
    onOpenInBubble?: () => void;
    marksSync?: ReaderMarksSync;
  } = {}) {
    this.persistInHostHistory = params.persistInHostHistory ?? false;
    this.initialBookmarked = params.initialBookmarked ?? false;
    this.initialKept = params.initialKept ?? false;
    this.initialWatchLater = params.initialWatchLater ?? false;
    this.onProgressChanged = params.onProgressChanged;
    this.onReaderClosed = params.onReaderClosed;
    this.onToggleBookmark = params.onToggleBookmark;
    this.onToggleKeep = params.onToggleKeep;
    this.onToggleWatchLater = params.onToggleWatchLater;
    this.onDownload = params.onDownload;
    this.onOpenAuthor = params.onOpenAuthor;
    this.onOpenTag = params.onOpenTag;
    this.onOpenInBubble = params.onOpenInBubble;
    this.marksSync = params.marksSync;
  }
}

/** One work in the directory. Resolve its image pages only when selected. */
export class MediaReaderChapter {
  readonly key: string;
  readonly title: string;
  readonly resolve: () => Promise<OpenMediaRequest>;

  constructor(params: {
    key: string;
    title: string;
    resolve: () => Promise<OpenMediaRequest>;
  }) {
    this.key = params.key;
    this.title = params.title;
    this.resolve = params.resolve;
  }
}

export type MediaReaderChapterBatch = {
  readonly chapters: readonly MediaReaderChapter[];
  readonly hasMore: boolean;
};

/**
 * An ordered group of chapters, not a flattened list of image pages.
 * The initial request is for the first chapter.
 */
export class MediaReaderCollection {
  readonly title: string;
  readonly chapters: readonly MediaReaderChapter[];
  readonly loadMore?: () => Promise<MediaReaderChapterBatch>;
  readonly loadFailedLabel: string;

  constructor(params: {
    title: string;
    chapters: readonly MediaReaderChapter[];
    loadFailedLabel: string;
    loadMore?: () => Promise<MediaReaderChapterBatch>;
  }) {
    this.title = params.title;
    this.chapters = [...params.chapters];
    this.loadFailedLabel = params.loadFailedLabel;
    this.loadMore = params.loadMore;
  }
}

/**
 * Lifetime shared by a browser selection's detail, Reader and direct saves.
 * The object is an identity token. It carries no URLs or credentials.
 */
export class WebMediaSession {
  private readonly _listeners = new Set<() => void>();
  private _closed = false;

  get closed(): boolean {
    return this._closed;
  }

  onClose(listener: () => void): void {
    if (this._closed) {
      listener();
    } else {
      this._listeners.add(listener);
    }
  }

  close(): void {
    if (this._closed) return;
    this._closed = true;
    const snapshot = [...this._listeners];
    this._listeners.clear();
    for (const listener of snapshot) {
      listener();
    }
  }
}

/** 请求具备阅读能力的模块打开本地压缩包、图片列表或漫画章节。 */
export class OpenMediaRequest extends CapabilityRequest {
  readonly sourceId: string;
  readonly uri: string;
  readonly title?: string;
  readonly initialPage: number;
  readonly pageUrls: readonly string[];
  /**
   * Pre-resolved local disk paths for page previews/thumbnails (0-based page
   * index -> local file path) so the reader can paint them on frame 1 before
   * the full-resolution image finishes downloading.
   */
  readonly pageThumbnailPaths: Readonly<Record<number, string>>;
  /** Explicit video pages when a URL has no recognizable video extension. */
  readonly videoUrls: ReadonlySet<string>;
  readonly headers: Readonly<Record<string, string>>;
  readonly imageFileResolver?: ExternalImageFileResolver;
  /** Cache-only thumbnail resolver (must not trigger network downloads or RPC). */
  readonly thumbnailFileResolver?: ExternalImageFileResolver;
  readonly mediaHeadersResolver?: ExternalMediaHeadersResolver;
  readonly webMediaSession?: WebMediaSession;
  readonly artistName?: string;
  readonly coverUrl?: string;
  readonly tags: readonly string[];
  readonly sessionDelegate?: ReaderSessionDelegate;
  readonly collection?: MediaReaderCollection;
  readonly playbackHandoff?: ReaderPlaybackHandoff;
  readonly playbackSurface?: ReaderPlaybackSurface;

  constructor(params: {
    sourceId: string;
    uri: string;
    title?: string;
    initialPage?: number;
    pageUrls?: readonly string[];
    pageThumbnailPaths?: Readonly<Record<number, string>>;
    videoUrls?: Iterable<string>;
    headers?: Readonly<Record<string, string>>;
    imageFileResolver?: ExternalImageFileResolver;
    thumbnailFileResolver?: ExternalImageFileResolver;
    mediaHeadersResolver?: ExternalMediaHeadersResolver;
    webMediaSession?: WebMediaSession;
    artistName?: string;
    coverUrl?: string;
    tags?: readonly string[];
    sessionDelegate?: ReaderSessionDelegate;
    collection?: MediaReaderCollection;
    playbackHandoff?: ReaderPlaybackHandoff;
    playbackSurface?: ReaderPlaybackSurface;
  }) {
    super();
    this.sourceId = params.sourceId;
    this.uri = params.uri;
    this.title = params.title;
    this.initialPage = params.initialPage ?? 0;
    this.pageUrls = params.pageUrls ? [...params.pageUrls] : [];
    this.pageThumbnailPaths = params.pageThumbnailPaths
      ? { ...params.pageThumbnailPaths }
      : {};
    this.videoUrls = params.videoUrls ? new Set(params.videoUrls) : new Set();
    this.headers = params.headers ? { ...params.headers } : {};
    this.imageFileResolver = params.imageFileResolver;
    this.thumbnailFileResolver = params.thumbnailFileResolver;
    this.mediaHeadersResolver = params.mediaHeadersResolver;
    this.webMediaSession = params.webMediaSession;
    this.artistName = params.artistName;
    this.coverUrl = params.coverUrl;
    this.tags = params.tags ? [...params.tags] : [];
    this.sessionDelegate = params.sessionDelegate;
    this.collection = params.collection;
    this.playbackHandoff = params.playbackHandoff;
    this.playbackSurface = params.playbackSurface;
  }

  get requiredCapability(): ModuleCapability {
    return ModuleCapability.mangaReader;
  }
}

/**
 * Download a structured work without opening the reader or switching modules.
 * Browser selections use an in-session transfer outside the durable queue.
 */
export class DownloadMediaRequest extends CapabilityRequest {
  readonly media: OpenMediaRequest;

  constructor(media: OpenMediaRequest) {
    super();
    this.media = media;
  }

  get requiredCapability(): ModuleCapability {
    return ModuleCapability.mangaReader;
  }
}

/** 请求具备小说阅读能力的模块（Fushi）打开单篇小说或系列章节。 */
export class OpenNovelRequest extends CapabilityRequest {
  readonly sourceId: string;
  readonly uri: string;
  readonly title: string;
  readonly contentText: string;
  readonly authorName?: string;
  readonly coverUrl?: string;
  readonly description?: string;
  readonly seriesId?: string;
  readonly seriesTitle?: string;
  readonly initialPage: number;
  readonly tags: readonly string[];
  readonly headers: Readonly<Record<string, string>>;
  readonly embeddedImageUrls: Readonly<Record<string, string>>;
  readonly imageFileResolver?: ExternalImageFileResolver;
  readonly prevChapterTitle?: string;
  readonly nextChapterTitle?: string;
  readonly onOpenPrevChapter?: () => void;
  readonly onOpenNextChapter?: () => void;
  readonly onOpenSeriesToc?: () => void;
  readonly onExportTxt?: () => Promise<void>;
  readonly onOpenMergeStudio?: () => void;
  /** 当小说阅读器嵌入气泡工作区且右上角存在悬浮窗控制岛时，预留顶部右侧安全间距避免按钮重叠。 */
  readonly reserveTopTrailingSpace: boolean;
  /** True only when this reader owns the window, including fullscreen bubbles. */
  readonly immersiveSystemBars?: boolean;
  readonly sessionDelegate?: ReaderSessionDelegate;

  constructor(params: {
    sourceId: string;
    uri: string;
    title: string;
    contentText: string;
    authorName?: string;
    coverUrl?: string;
    description?: string;
    seriesId?: string;
    seriesTitle?: string;
    initialPage?: number;
    tags?: readonly string[];
    headers?: Readonly<Record<string, string>>;
    embeddedImageUrls?: Readonly<Record<string, string>>;
    imageFileResolver?: ExternalImageFileResolver;
    prevChapterTitle?: string;
    nextChapterTitle?: string;
    onOpenPrevChapter?: () => void;
    onOpenNextChapter?: () => void;
    onOpenSeriesToc?: () => void;
    onExportTxt?: () => Promise<void>;
    onOpenMergeStudio?: () => void;
    reserveTopTrailingSpace?: boolean;
    immersiveSystemBars?: boolean;
    sessionDelegate?: ReaderSessionDelegate;
  }) {
    super();
    this.sourceId = params.sourceId;
    this.uri = params.uri;
    this.title = params.title;
    this.contentText = params.contentText;
    this.authorName = params.authorName;
    this.coverUrl = params.coverUrl;
    this.description = params.description;
    this.seriesId = params.seriesId;
    this.seriesTitle = params.seriesTitle;
    this.initialPage = params.initialPage ?? 0;
    this.tags = params.tags ? [...params.tags] : [];
    this.headers = params.headers ? { ...params.headers } : {};
    this.embeddedImageUrls = params.embeddedImageUrls
      ? { ...params.embeddedImageUrls }
      : {};
    this.imageFileResolver = params.imageFileResolver;
    this.prevChapterTitle = params.prevChapterTitle;
    this.nextChapterTitle = params.nextChapterTitle;
    this.onOpenPrevChapter = params.onOpenPrevChapter;
    this.onOpenNextChapter = params.onOpenNextChapter;
    this.onOpenSeriesToc = params.onOpenSeriesToc;
    this.onExportTxt = params.onExportTxt;
    this.onOpenMergeStudio = params.onOpenMergeStudio;
    this.reserveTopTrailingSpace = params.reserveTopTrailingSpace ?? false;
    this.immersiveSystemBars = params.immersiveSystemBars;
    this.sessionDelegate = params.sessionDelegate;
  }

  get requiredCapability(): ModuleCapability {
    return ModuleCapability.novelReader;
  }
}

/** 请求具备搜索能力的模块执行聚合搜索。 */
export class SearchQueryRequest extends CapabilityRequest {
  readonly query: string;
  readonly preferredModuleId?: string;

  constructor(params: { query: string; preferredModuleId?: string }) {
    super();
    this.query = params.query;
    this.preferredModuleId = params.preferredModuleId;
  }

  get requiredCapability(): ModuleCapability {
    return ModuleCapability.illustDiscovery;
  }
}

/** 能力执行结果（含降级与错误信息，确保单模块故障不拖垮外壳）。 */
export class CapabilityResult {
  readonly success: boolean;
  readonly handledByModuleId: string | null;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly errorMessage: string | null;

  private constructor(params: {
    success: boolean;
    handledByModuleId: string | null;
    payload?: Readonly<Record<string, unknown>>;
    errorMessage: string | null;
  }) {
    this.success = params.success;
    this.handledByModuleId = params.handledByModuleId;
    this.payload = params.payload ? { ...params.payload } : {};
    this.errorMessage = params.errorMessage;
  }

  static ok(params: {
    handledByModuleId: string;
    payload?: Record<string, unknown>;
  }): CapabilityResult {
    return new CapabilityResult({
      success: true,
      handledByModuleId: params.handledByModuleId,
      payload: params.payload,
      errorMessage: null,
    });
  }

  static unhandled(reason: string): CapabilityResult {
    return new CapabilityResult({
      success: false,
      handledByModuleId: null,
      errorMessage: reason,
    });
  }

  static failed(params: {
    handledByModuleId: string | null;
    error: string;
  }): CapabilityResult {
    return new CapabilityResult({
      success: false,
      handledByModuleId: params.handledByModuleId,
      errorMessage: params.error,
    });
  }
}

// ---------------------------------------------------------------------------
// native_source_contract.dart
// ---------------------------------------------------------------------------

/**
 * Thin contract descriptors mirroring `core/venire_source_core` (ADR-0020).
 * All download orchestration, path hashing, virtual-book materialization,
 * and zero-copy export logic live in Rust (`venire_source_core`).
 */
export enum VenireVirtualBookKind {
  artwork = 'artwork',
  series = 'series',
  artistPortfolio = 'artistPortfolio',
  searchSession = 'searchSession',
  tagPoolSession = 'tagPoolSession',
  quickReviewSession = 'quickReviewSession',
}

export class VenireNativeSourceDescriptor {
  readonly sourceId: string;
  readonly displayName: string;
  readonly description: string;
  readonly bypassesQuickJs: boolean;
  readonly supportsDirectDownload: boolean;

  constructor(params: {
    sourceId: string;
    displayName: string;
    description: string;
    bypassesQuickJs?: boolean;
    supportsDirectDownload?: boolean;
  }) {
    this.sourceId = params.sourceId;
    this.displayName = params.displayName;
    this.description = params.description;
    this.bypassesQuickJs = params.bypassesQuickJs ?? true;
    this.supportsDirectDownload = params.supportsDirectDownload ?? true;
  }
}

export class VenireVirtualBookRef {
  readonly sourceId: string;
  readonly comicId: string;
  readonly kind: VenireVirtualBookKind;
  readonly title: string;
  readonly ephemeral: boolean;
  readonly persistInHostHistory: boolean;

  constructor(params: {
    sourceId: string;
    comicId: string;
    kind: VenireVirtualBookKind;
    title: string;
    ephemeral?: boolean;
    persistInHostHistory?: boolean;
  }) {
    this.sourceId = params.sourceId;
    this.comicId = params.comicId;
    this.kind = params.kind;
    this.title = params.title;
    this.ephemeral = params.ephemeral ?? true;
    this.persistInHostHistory = params.persistInHostHistory ?? false;
  }
}
