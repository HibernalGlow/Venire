import 'dart:io';

import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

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

/// 小说阅读器委派（ADR-0004）：
/// 经 `OpenNovelRequest` 移交 Fushi 小说阅读器，正文字段由纯血 Kotlin `novel.read` 提供。
Future<CapabilityResult?> handoffNovelToFushi({
  required BuildContext context,
  required CapabilityDispatcher dispatcher,
  required String novelId,
  required String title,
  required String contentText,
  String? authorName,
  String? seriesId,
  String? seriesTitle,
  int initialPage = 0,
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
    seriesId: seriesId,
    seriesTitle: seriesTitle,
    initialPage: initialPage,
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
            appBar: AppBar(),
            body: VenireNovelReaderHost(request: request),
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
