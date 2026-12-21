import 'dart:async';

import 'app_module.dart';

/// 跨模块协作意图，所有模块间跳转与能力调用都必须通过此协议流转。
sealed class CapabilityRequest {
  const CapabilityRequest();

  ModuleCapability get requiredCapability;
}

/// 解析外部媒体图片 URL 为本地缓存文件路径的异步回调。
typedef ExternalImageFileResolver = Future<String?> Function(String url);

/// Resolves request headers for one media URL inside its active reader session.
///
/// Implementations may return `Cookie` only when it was read for this exact
/// media URL's matching domain. The callback and returned values are transient
/// and may only be consumed by live media requests, including explicit saves
/// within this session. Never store them in queues, history or favorites.
typedef ExternalMediaHeadersResolver = FutureOr<Map<String, String>?> Function(
  String mediaUrl,
);

/// Reader 可复用的视频显示面。实现位于共享播放器包，契约层只暴露
/// 稳定媒体身份与可用状态，避免内容模块依赖具体播放器类型。
abstract interface class ReaderPlaybackSurface {
  String get mediaIdentity;

  bool get isAvailable;

  bool get isReaderOwned;

  bool claimForReader();

  Future<void> releaseFromReader();
}

/// 单次消费的 Reader 播放会话交接信封。载荷由共享播放器解释，契约层不依赖播放器实现。
final class ReaderPlaybackHandoff {
  ReaderPlaybackHandoff({
    required this.mediaIdentity,
    required Object payload,
    required FutureOr<void> Function(Object payload) onRelease,
  }) : _payload = payload,
       _onRelease = onRelease;

  final String mediaIdentity;
  Object? _payload;
  final FutureOr<void> Function(Object payload) _onRelease;

  bool get isAvailable => _payload != null;

  Object? claim(String identity) {
    if (identity != mediaIdentity) return null;
    final payload = _payload;
    _payload = null;
    return payload;
  }

  Future<void> release() async {
    final payload = _payload;
    _payload = null;
    if (payload != null) await _onRelease(payload);
  }
}

/// 由内容源（如 Ptilo）注入给阅读器组件（Rossi / Fushi）的会话委托（ADR-0015）。
///
/// 明确职责边界：
/// - 阅读设置与操作绑定由阅读器引擎自身负责；
/// - 浏览历史默认不污染宿主阅读器的本地漫画/书架历史库（[persistInHostHistory] = false），
///   而是经 [onProgressChanged] 回传给内容源写入自身历史库与断点；
/// - 收藏 / Keep / 稍后再看 / 下载原图 / 打开画师 / 标签检索等源专属动作经回调直接驱动内容源后端。
final class ReaderSessionDelegate {
  const ReaderSessionDelegate({
    this.persistInHostHistory = false,
    this.initialBookmarked = false,
    this.initialKept = false,
    this.initialWatchLater = false,
    this.onProgressChanged,
    this.onReaderClosed,
    this.onToggleBookmark,
    this.onToggleKeep,
    this.onToggleWatchLater,
    this.onDownload,
    this.onOpenAuthor,
    this.onOpenTag,
    this.onOpenInBubble,
    this.marksSync,
  });

  /// 是否允许宿主阅读器将本次阅读写入自身本地历史表（外部来源默认 false，防止跨库污染）。
  final bool persistInHostHistory;
  final bool initialBookmarked;
  final bool initialKept;
  final bool initialWatchLater;

  /// 页码变化或退出阅读器时回调内容源（0-based [pageIndex] 与总页数 [totalPages]）。
  final void Function(int pageIndex, int totalPages)? onProgressChanged;

  /// Reader 会话关闭或被替换时通知内容源释放会话级临时资源。
  final FutureOr<void> Function()? onReaderClosed;

  /// 切换源侧收藏状态，返回切换后的最新收藏态。
  final Future<bool> Function()? onToggleBookmark;

  /// 切换源侧独立留存（Keep）状态，返回切换后的最新 Keep 态。
  final Future<bool> Function()? onToggleKeep;

  /// 切换源侧「稍后再看」状态，返回切换后的最新稍后再看态。
  final Future<bool> Function()? onToggleWatchLater;

  /// 触发源侧原图下载入队（例如 Ptilo 的 Pixiv 原图下载队列），返回是否成功入队。
  final Future<bool> Function()? onDownload;

  /// 打开源侧创作者/画师主页或气泡。
  final void Function()? onOpenAuthor;

  /// 在阅读器中点击作品标签时，交回内容源执行标签搜索。
  final void Function(String tag)? onOpenTag;

  /// 把当前作品转为内容源的悬浮气泡（如 Ptilo 画师 / 小说气泡）；为空则阅读器不显示该项。
  final void Function()? onOpenInBubble;

  /// 阅读器书签 / 标注与内容源后端的同步（如 Ptilo `reader_bookmark.*` / `reader_highlight.*`）。
  /// 为空则书签与标注只存在于本次阅读会话。
  final ReaderMarksSync? marksSync;
}

/// 书签 / 标注的同步通道。记录统一为 JSON 形状的 Map，字段与阅读器引擎的
/// Bookmark / Highlight `toJson()` 一致，契约层不依赖具体阅读器包。
final class ReaderMarksSync {
  const ReaderMarksSync({
    required this.loadBookmarks,
    required this.loadHighlights,
    required this.saveBookmark,
    required this.removeBookmark,
    required this.saveHighlight,
    required this.removeHighlight,
  });

  final Future<List<Map<String, Object?>>> Function() loadBookmarks;
  final Future<List<Map<String, Object?>>> Function() loadHighlights;
  final Future<void> Function(Map<String, Object?> bookmark) saveBookmark;
  final Future<void> Function(int bookmarkId) removeBookmark;
  final Future<void> Function(Map<String, Object?> highlight) saveHighlight;
  final Future<void> Function(int highlightId) removeHighlight;
}

/// One work in the directory. Resolve its image pages only when selected.
final class MediaReaderChapter {
  const MediaReaderChapter({
    required this.key,
    required this.title,
    required this.resolve,
  });

  final String key;
  final String title;
  final Future<OpenMediaRequest> Function() resolve;
}

typedef MediaReaderChapterBatch = ({
  List<MediaReaderChapter> chapters,
  bool hasMore,
});

/// An ordered group of chapters, not a flattened list of image pages.
/// The initial request is for the first chapter.
final class MediaReaderCollection {
  const MediaReaderCollection({
    required this.title,
    required this.chapters,
    required this.loadFailedLabel,
    this.loadMore,
  });

  final String title;
  final List<MediaReaderChapter> chapters;
  final Future<MediaReaderChapterBatch> Function()? loadMore;
  final String loadFailedLabel;
}

/// Lifetime shared by a browser selection's detail, Reader and direct saves.
/// The object is an identity token. It carries no URLs or credentials.
final class WebMediaSession {
  final _listeners = <void Function()>{};
  bool _closed = false;

  bool get closed => _closed;

  void onClose(void Function() listener) {
    if (_closed) {
      listener();
    } else {
      _listeners.add(listener);
    }
  }

  void close() {
    if (_closed) return;
    _closed = true;
    for (final listener in _listeners) {
      listener();
    }
    _listeners.clear();
  }
}

/// 请求具备阅读能力的模块打开本地压缩包、图片列表或漫画章节。
final class OpenMediaRequest extends CapabilityRequest {
  const OpenMediaRequest({
    required this.sourceId,
    required this.uri,
    this.title,
    this.initialPage = 0,
    this.pageUrls = const [],
    this.pageThumbnailPaths = const {},
    this.videoUrls = const {},
    this.headers = const {},
    this.imageFileResolver,
    this.thumbnailFileResolver,
    this.mediaHeadersResolver,
    this.webMediaSession,
    this.artistName,
    this.coverUrl,
    this.tags = const [],
    this.sessionDelegate,
    this.collection,
    this.playbackHandoff,
    this.playbackSurface,
  });

  final String sourceId;
  final String uri;
  final String? title;
  final int initialPage;
  final List<String> pageUrls;

  /// Pre-resolved local disk paths for page previews/thumbnails (0-based page
  /// index -> local file path) so the reader can paint them on frame 1 before
  /// the full-resolution image finishes downloading.
  final Map<int, String> pageThumbnailPaths;

  /// Explicit video pages when a URL has no recognizable video extension.
  final Set<String> videoUrls;
  final Map<String, String> headers;
  final ExternalImageFileResolver? imageFileResolver;

  /// Cache-only thumbnail resolver (must not trigger network downloads or RPC).
  final ExternalImageFileResolver? thumbnailFileResolver;
  final ExternalMediaHeadersResolver? mediaHeadersResolver;
  final WebMediaSession? webMediaSession;
  final String? artistName;
  final String? coverUrl;
  final List<String> tags;
  final ReaderSessionDelegate? sessionDelegate;

  final MediaReaderCollection? collection;
  final ReaderPlaybackHandoff? playbackHandoff;
  final ReaderPlaybackSurface? playbackSurface;

  @override
  ModuleCapability get requiredCapability => ModuleCapability.mangaReader;
}

/// Download a structured work without opening the reader or switching modules.
/// Browser selections use an in-session transfer outside the durable queue.
final class DownloadMediaRequest extends CapabilityRequest {
  const DownloadMediaRequest(this.media);

  final OpenMediaRequest media;

  @override
  ModuleCapability get requiredCapability => ModuleCapability.mangaReader;
}

/// 请求具备小说阅读能力的模块（Fushi）打开单篇小说或系列章节。
final class OpenNovelRequest extends CapabilityRequest {
  const OpenNovelRequest({
    required this.sourceId,
    required this.uri,
    required this.title,
    required this.contentText,
    this.authorName,
    this.coverUrl,
    this.description,
    this.seriesId,
    this.seriesTitle,
    this.initialPage = 0,
    this.tags = const [],
    this.headers = const {},
    this.embeddedImageUrls = const {},
    this.imageFileResolver,
    this.prevChapterTitle,
    this.nextChapterTitle,
    this.onOpenPrevChapter,
    this.onOpenNextChapter,
    this.onOpenSeriesToc,
    this.onExportTxt,
    this.onOpenMergeStudio,
    this.reserveTopTrailingSpace = false,
    this.immersiveSystemBars,
    this.sessionDelegate,
  });

  final String sourceId;
  final String uri;
  final String title;
  final String contentText;
  final String? authorName;
  final String? coverUrl;
  final String? description;
  final String? seriesId;
  final String? seriesTitle;
  final int initialPage;
  final List<String> tags;
  final Map<String, String> headers;
  final Map<String, String> embeddedImageUrls;
  final ExternalImageFileResolver? imageFileResolver;
  final String? prevChapterTitle;
  final String? nextChapterTitle;
  final void Function()? onOpenPrevChapter;
  final void Function()? onOpenNextChapter;
  final void Function()? onOpenSeriesToc;
  final Future<void> Function()? onExportTxt;
  final void Function()? onOpenMergeStudio;

  /// 当小说阅读器嵌入气泡工作区且右上角存在悬浮窗控制岛时，预留顶部右侧安全间距避免按钮重叠。
  final bool reserveTopTrailingSpace;

  /// True only when this reader owns the window, including fullscreen bubbles.
  /// If unspecified, ordinary reader routes opt in and bubble chrome opts out.
  final bool? immersiveSystemBars;
  final ReaderSessionDelegate? sessionDelegate;

  @override
  ModuleCapability get requiredCapability => ModuleCapability.novelReader;
}

/// 请求具备搜索能力的模块执行聚合搜索。
final class SearchQueryRequest extends CapabilityRequest {
  const SearchQueryRequest({required this.query, this.preferredModuleId});

  final String query;
  final String? preferredModuleId;

  @override
  ModuleCapability get requiredCapability => ModuleCapability.illustDiscovery;
}

/// 能力执行结果（含降级与错误信息，确保单模块故障不拖垮外壳）。
final class CapabilityResult {
  const CapabilityResult.ok({
    required this.handledByModuleId,
    this.payload = const <String, Object?>{},
  }) : success = true,
       errorMessage = null;

  const CapabilityResult.unhandled(String reason)
    : success = false,
      handledByModuleId = null,
      payload = const <String, Object?>{},
      errorMessage = reason;

  const CapabilityResult.failed({
    required this.handledByModuleId,
    required String error,
  }) : success = false,
       payload = const <String, Object?>{},
       errorMessage = error;

  final bool success;
  final String? handledByModuleId;
  final Map<String, Object?> payload;
  final String? errorMessage;
}
