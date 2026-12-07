import 'dart:io';

import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_artist_and_tag_badges.dart';
import 'ptilo_async_image.dart';
import 'ptilo_workspace_controller.dart';

/// Virtual URL prefix passed to RossiReader for Pixiv ugoira works so the
/// reader resolves the Rust-encoded animated GIF on demand.
const String kPtiloUgoiraSchemePrefix = 'ptilo-ugoira://';

/// Builds a canonical virtual ugoira page URL for RossiReader handoff.
String ptiloUgoiraPageUrl(int illustId) => '$kPtiloUgoiraSchemePrefix$illustId';

/// Coordinates in-flight deduplication and disk cache lookup for Pixiv ugoira GIFs.
final class PtiloUgoiraGifCoordinator {
  PtiloUgoiraGifCoordinator._();

  static final PtiloUgoiraGifCoordinator instance =
      PtiloUgoiraGifCoordinator._();

  final Map<int, String> _gifPathByIllustId = {};
  final Map<int, Future<String?>> _inFlight = {};

  String? peekCachedGifPath(int illustId) {
    final path = _gifPathByIllustId[illustId];
    if (path != null && File(path).existsSync()) return path;
    if (path != null) _gifPathByIllustId.remove(illustId);
    return null;
  }

  Future<String?> resolveToLocalGifPath(PtiloCoreClient client, int illustId) {
    if (illustId <= 0) return Future.value(null);
    final existing = peekCachedGifPath(illustId);
    if (existing != null) return Future.value(existing);
    final active = _inFlight[illustId];
    if (active != null) return active;

    late final Future<String?> future;
    future = () async {
      try {
        final data = await client.resolveUgoiraGif(illustId);
        final gifPath = (data['gifPath'] as String?)?.trim() ?? '';
        if (gifPath.isNotEmpty && File(gifPath).existsSync()) {
          _gifPathByIllustId[illustId] = gifPath;
          return gifPath;
        }
        return null;
      } catch (_) {
        return null;
      } finally {
        if (identical(_inFlight[illustId], future)) {
          _inFlight.remove(illustId);
        }
      }
    }();
    _inFlight[illustId] = future;
    return future;
  }

  @visibleForTesting
  void resetForTest() {
    _gifPathByIllustId.clear();
    _inFlight.clear();
  }
}

/// 构造 Ptilo → Rossi 阅读器会话委托（ADR-0015）：
/// 默认不写入 Rossi 本地漫画历史，将收藏 / Keep / 稍后再看 / 下载原图 / 打开画师 / 标签搜图回传 Ptilo 纯血 Kotlin Core。
ReaderSessionDelegate buildPtiloReaderSessionDelegate(
  PtiloWorkspaceController controller,
  PtiloArtworkItem art, {
  ValueChanged<String>? onOpenTag,
}) {
  return ReaderSessionDelegate(
    persistInHostHistory: false,
    initialBookmarked: controller.bookmarkedIds.contains(art.id),
    initialKept: controller.keptIds.contains(art.numericId),
    initialWatchLater: controller.watchLaterItems.any(
      (e) => e.workId == art.numericId,
    ),
    onToggleBookmark: () async {
      await controller.toggleBookmark(art);
      return controller.bookmarkedIds.contains(art.id);
    },
    onToggleKeep: () async {
      await controller.toggleKeep(art);
      return controller.keptIds.contains(art.numericId);
    },
    onToggleWatchLater: () async {
      await controller.toggleWatchLater(art);
      return controller.watchLaterItems.any((e) => e.workId == art.numericId);
    },
    onDownload: () async {
      await controller.enqueueDownload(art);
      return true;
    },
    onOpenAuthor: () =>
        controller.openArtistBubble(art.artistId, art.artistName),
    onOpenTag: onOpenTag,
  );
}

/// 按宿主模式打开 Rossi 图片/漫画阅读器（ADR-0015）。
/// [inSwimlane] 为 true 时始终经能力分发移交中央泳道；独立模式优先在当前路由栈复用
/// [VenireImageReaderHost]，未装配组件时才回退到能力分发。
Future<CapabilityResult?> handoffIllustToRossi({
  required BuildContext context,
  required CapabilityDispatcher dispatcher,
  required PtiloArtworkItem art,
  bool inSwimlane = false,
  PtiloIllustDetail? detail,
  PtiloCoreClient? client,
  int page = 0,
  ReaderSessionDelegate? sessionDelegate,
}) async {
  final isUgoira =
      art.mediaType == PtiloMediaLens.ugoira ||
      (detail?.summary.isUgoira ?? false);
  final rawPageUrls = (detail != null && detail.pageUrls.isNotEmpty)
      ? detail.pageUrls
      : art.resolvedMediaUrls;
  final fallbackCoverUrl = rawPageUrls.isNotEmpty
      ? rawPageUrls.first
      : art.previewUrl;
  final canResolveUgoiraViaRust =
      isUgoira &&
      art.numericId > 0 &&
      client != null &&
      client.isLiveKotlinDaemon;
  final pageUrls = canResolveUgoiraViaRust
      ? <String>[ptiloUgoiraPageUrl(art.numericId)]
      : rawPageUrls;

  if (pageUrls.isEmpty) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            t
                .ptilo
                .this_artwork_has_no_original_image_url_yet_the_reader_cannot_be_opened,
          ),
        ),
      );
    }
    return null;
  }

  final customHeaders = art.mediaHeaders.isEmpty ? null : art.mediaHeaders;
  final headerProbeUrl = fallbackCoverUrl.isNotEmpty
      ? fallbackCoverUrl
      : pageUrls.first;
  final effectiveHeaders = PtiloAsyncImage.effectiveNetworkHeadersFor(
    headerProbeUrl,
    headers: customHeaders,
  );
  final request = OpenMediaRequest(
    sourceId: art.sourceId,
    uri: 'ptilo://illust/${art.id}',
    title: art.title,
    initialPage: page,
    pageUrls: pageUrls,
    headers: effectiveHeaders,
    imageFileResolver: client == null || !client.isLiveKotlinDaemon
        ? null
        : (url) async {
            if (url.startsWith(kPtiloUgoiraSchemePrefix)) {
              final id = int.tryParse(
                url.substring(kPtiloUgoiraSchemePrefix.length),
              );
              if (id != null && id > 0) {
                final gifPath = await PtiloUgoiraGifCoordinator.instance
                    .resolveToLocalGifPath(client, id);
                if (gifPath != null) return gifPath;
              }
              if (fallbackCoverUrl.isNotEmpty &&
                  PtiloAsyncImage.shouldUseKotlinImageCache(
                    fallbackCoverUrl,
                    headers: customHeaders,
                  )) {
                return PtiloImageCacheCoordinator.instance.resolveToLocalPath(
                  client,
                  fallbackCoverUrl,
                );
              }
              return null;
            }
            if (!PtiloAsyncImage.shouldUseKotlinImageCache(
              url,
              headers: customHeaders,
            )) {
              return null;
            }
            return PtiloImageCacheCoordinator.instance.resolveToLocalPath(
              client,
              url,
            );
          },
    artistName: art.artistName,
    coverUrl: art.cardThumbnailUrl,
    tags: art.tags,
    sessionDelegate: sessionDelegate ?? const ReaderSessionDelegate(),
  );

  // 双模式呈现（ADR-0015）：
  // 1. 泳道模式（Ptilo 嵌在 Rossi 泳道面板内）：经 dispatcher 触发 Rossi 的
  //    openReaderInLane，直接在旁边的中央阅读器泳道打开，不遮挡 Ptilo 面板；
  // 2. 独立全屏/手机模式：在 Ptilo 当前路由栈内原地直接渲染 VenireImageReaderHost
  //    （即 Rossi ComicReadPage 组件，携带完整操作绑定与阅读设置），不离开 Ptilo。
  final shell = inSwimlane ? null : VenireShellScope.maybeOf(context);
  final hasEmbeddedImageReader =
      shell != null &&
      shell.registeredModules.any(
        (m) => m is VenireEmbeddedImageReaderProvider,
      );

  if (hasEmbeddedImageReader && context.mounted) {
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (routeContext) {
          final host = VenireImageReaderHost(request: request);
          return VenireShellScope.maybeOf(routeContext) != null
              ? host
              : VenireShellScope(controller: shell, child: host);
        },
      ),
    );
    return const CapabilityResult.ok(handledByModuleId: 'rossi');
  }

  final res = await dispatcher.dispatch(request);
  if (context.mounted && (!inSwimlane || !res.success)) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          res.success
              ? t.ptilo
                    .handed_off_to_res_handledbymoduleid_reader_opened_art_title_page_page_1_losslessly(
                      ph1: res.handledByModuleId ?? '',
                      ph2: art.title,
                      ph3: page + 1,
                    )
              : t.ptilo.reader_module_not_loaded_res_errormessage(
                  ph1: res.errorMessage ?? '',
                ),
        ),
      ),
    );
  }
  return res;
}

/// 构造 Ptilo → Fushi 小说阅读器会话委托（ADR-0015）：
/// 收藏 / Keep / 稍后再看 / 作者主页 / 标签搜索 / 阅读进度自动持久化到 Rust `reader_progress.save`。
ReaderSessionDelegate buildPtiloNovelSessionDelegate(
  PtiloWorkspaceController controller, {
  required String novelId,
  required String title,
  String authorId = '',
  String authorName = '',
  PtiloArtworkItem? artwork,
  bool initialBookmarked = false,
  ValueChanged<String>? onOpenTag,
}) {
  final numericId = int.tryParse(novelId) ?? 0;
  final effectiveArt =
      artwork ??
      PtiloArtworkItem(
        id: novelId,
        title: title,
        translatedTitle: title,
        artistId: authorId.isNotEmpty ? authorId : 'artist:0',
        artistName: authorName,
        translatedArtistName: authorName,
        artistStatus: const ArtistStatusSnapshot(
          state: ArtistRelationshipState.neutral,
        ),
        mediaType: PtiloMediaLens.novel,
        tags: const [],
        width: 600,
        height: 800,
        pageCount: 1,
        bookmarkCount: 0,
        topColor: const Color(0xFF3E4A61),
        bottomColor: const Color(0xFF1F2430),
      );
  return ReaderSessionDelegate(
    persistInHostHistory: false,
    initialBookmarked:
        initialBookmarked || controller.bookmarkedIds.contains(novelId),
    initialKept: numericId > 0 && controller.keptIds.contains(numericId),
    initialWatchLater:
        numericId > 0 &&
        controller.watchLaterItems.any((e) => e.workId == numericId),
    onProgressChanged: (pageIndex, totalPages) {
      if (!controller.isLiveBackend) return;
      final ratio = totalPages > 1
          ? (pageIndex / (totalPages - 1)).clamp(0.0, 1.0)
          : 1.0;
      controller.client
          .saveReaderProgress(
            accountId: controller.activeAccountId,
            workKey: 'novel:$novelId',
            workType: 'novel',
            position: pageIndex,
            total: totalPages,
            scrollRatio: ratio,
          )
          .catchError((_) {});
    },
    onToggleBookmark: () async {
      await controller.toggleBookmark(effectiveArt);
      return controller.bookmarkedIds.contains(novelId);
    },
    onToggleKeep: numericId > 0
        ? () async {
            await controller.toggleKeep(effectiveArt);
            return controller.keptIds.contains(numericId);
          }
        : null,
    onToggleWatchLater: numericId > 0
        ? () async {
            await controller.toggleWatchLater(effectiveArt);
            return controller.watchLaterItems.any(
              (e) => e.workId == numericId,
            );
          }
        : null,
    onOpenAuthor: authorId.isNotEmpty
        ? () => controller.openArtistBubble(authorId, authorName)
        : null,
    onOpenTag: onOpenTag,
  );
}

/// 构造 Fushi 小说内嵌插图的 Rust 缓存解析器（优先走 `media.fetch_image` 直连磁盘缓存）。
ExternalImageFileResolver? buildPtiloNovelImageResolver(
  PtiloCoreClient? client,
) {
  if (client == null || !client.isLiveKotlinDaemon) return null;
  return (url) {
    if (!PtiloAsyncImage.shouldUseKotlinImageCache(url)) {
      return Future.value(null);
    }
    return PtiloImageCacheCoordinator.instance.resolveToLocalPath(client, url);
  };
}

/// 小说阅读器委派（ADR-0004 / ADR-0015）：
/// 经 `OpenNovelRequest` 移交 Fushi 小说阅读器，正文字段由 Rust `novel.read` 提供，
/// 并自动传递 Rust 缓存图片解析器、Pixiv Referer、阅读进度回传与会话委托，消除双重 AppBar。
Future<CapabilityResult?> handoffNovelToFushi({
  required BuildContext context,
  required CapabilityDispatcher dispatcher,
  required String novelId,
  required String title,
  required String contentText,
  String? authorName,
  String? description,
  String? seriesId,
  String? seriesTitle,
  int initialPage = 0,
  List<String> tags = const [],
  Map<String, String> embeddedImageUrls = const {},
  PtiloCoreClient? client,
  ReaderSessionDelegate? sessionDelegate,
  String? prevChapterTitle,
  String? nextChapterTitle,
  VoidCallback? onOpenPrevChapter,
  VoidCallback? onOpenNextChapter,
  VoidCallback? onOpenSeriesToc,
  Future<void> Function()? onExportTxt,
  VoidCallback? onOpenMergeStudio,
}) async {
  final trimmed = contentText.trim();
  if (trimmed.isEmpty) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            t
                .ptilo
                .this_novel_has_not_loaded_its_body_text_the_novel_reader_cannot_be_handed_off_yet,
          ),
        ),
      );
    }
    return null;
  }

  final request = OpenNovelRequest(
    sourceId: 'pixiv',
    uri: 'ptilo://novel/$novelId',
    title: title,
    contentText: trimmed,
    authorName: authorName,
    description: description,
    seriesId: seriesId,
    seriesTitle: seriesTitle,
    initialPage: initialPage,
    tags: tags,
    headers: const {'Referer': 'https://www.pixiv.net/'},
    embeddedImageUrls: embeddedImageUrls,
    imageFileResolver: buildPtiloNovelImageResolver(client),
    prevChapterTitle: prevChapterTitle,
    nextChapterTitle: nextChapterTitle,
    onOpenPrevChapter: onOpenPrevChapter,
    onOpenNextChapter: onOpenNextChapter,
    onOpenSeriesToc: onOpenSeriesToc,
    onExportTxt: onExportTxt,
    onOpenMergeStudio: onOpenMergeStudio,
    sessionDelegate:
        sessionDelegate ??
        const ReaderSessionDelegate(persistInHostHistory: false),
  );

  final shell = VenireShellScope.maybeOf(context);
  final hasEmbeddedNovelReader =
      shell != null &&
      shell.registeredModules.any(
        (m) => m is VenireEmbeddedNovelReaderProvider,
      );
  if (hasEmbeddedNovelReader && context.mounted) {
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (routeContext) {
          final page = Scaffold(
            body: SafeArea(child: VenireNovelReaderHost(request: request)),
          );
          return VenireShellScope.maybeOf(routeContext) != null
              ? page
              : VenireShellScope(controller: shell, child: page);
        },
      ),
    );
    return const CapabilityResult.ok(handledByModuleId: 'fushi');
  }

  final res = await dispatcher.dispatch(request);
  if (context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          res.success
              ? t.ptilo
                    .handed_off_to_res_handledbymoduleid_novel_reader_opened_title(
                      ph1: res.handledByModuleId ?? '',
                      ph2: title,
                    )
              : t.ptilo.novel_reader_module_not_loaded_res_errormessage(
                  ph1: res.errorMessage ?? '',
                ),
        ),
      ),
    );
  }
  return res;
}
