import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/module_prisma.dart';
import 'package:module_prisma/src/creator_ui/creator_work_detail_page.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_media_player/venire_media_player.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

final class _FakeDispatcher implements CapabilityDispatcher {
  final List<CapabilityRequest> requests = [];

  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async {
    requests.add(request);
    return const CapabilityResult.ok(handledByModuleId: 'rossi');
  }
}

final class _TestReaderVideoHost implements ReaderVideoHost {
  @override
  void onVideoListEnded() {}

  @override
  void onVideoProgress(VideoPlaybackProgress progress) {}
}

final class _TestPlaybackSurface implements ReaderPlaybackSurface {
  _TestPlaybackSurface(this.mediaIdentity);

  @override
  final String mediaIdentity;

  @override
  bool isAvailable = true;

  @override
  bool isReaderOwned = false;

  @override
  bool claimForReader() {
    isReaderOwned = true;
    return true;
  }

  @override
  Future<void> releaseFromReader() async {
    isReaderOwned = false;
    isAvailable = false;
  }
}

final class _FakeWorkspaceTransport implements PrismaHttpTransport {
  final List<Uri> requestedUris = [];

  @override
  Future<PrismaHttpResponse> get(
    Uri uri, {
    Map<String, String> headers = const {},
    Duration timeout = const Duration(seconds: 20),
  }) async {
    requestedUris.add(uri);
    if (uri.path == '/api/v1/posts') {
      return PrismaHttpResponse(
        statusCode: 200,
        body: jsonEncode([
          {
            'id': '8801',
            'user': 'creator_ptilopsis',
            'username': '白面鸮画师',
            'service': 'fanbox',
            'title': 'Fanbox 月度差分合集 · 白面鸮冬日礼服',
            'content': '<p>Winter dress variants + PSD archive.</p>',
            'published': '2026-11-18T12:00:00Z',
            'favorited': 980,
            'file': {
              'name': 'cover.png',
              'path': '/c3/06/c3060ab6fa.png',
              'server': 'https://file.pawchive.pw',
            },
            'attachments': [
              {
                'name': 'ptilopsis_winter_4k_pack.zip',
                'path': '/ab/cd/ptilopsis_winter_4k_pack.zip',
                'server': 'https://file.pawchive.pw',
                'size': 42800000,
              },
              {
                'name': 'winter-motion.mp4',
                'path': '/ab/cd/winter-motion.mp4',
                'server': 'https://file.pawchive.pw',
                'size': 12800000,
              },
            ],
          },
        ]),
      );
    }
    if (uri.path == '/api/v1/fanbox/user/creator_ptilopsis/post/8801') {
      return PrismaHttpResponse(
        statusCode: 200,
        body: jsonEncode({
          'id': '8801',
          'user': 'creator_ptilopsis',
          'username': '白面鸮画师',
          'service': 'fanbox',
          'title': 'Fanbox 月度差分合集 · 白面鸮冬日礼服',
          'content': '<p>Full detail commentary</p>',
          'published': '2026-11-18T12:00:00Z',
          'favorited': 980,
          'file': {
            'name': 'cover.png',
            'path': '/c3/06/c3060ab6fa.png',
            'server': 'https://file.pawchive.pw',
          },
          'attachments': [
            {
              'name': 'ptilopsis_winter_4k_pack.zip',
              'path': '/ab/cd/ptilopsis_winter_4k_pack.zip',
              'server': 'https://file.pawchive.pw',
              'size': 42800000,
            },
            {
              'name': 'winter-motion.mp4',
              'path': '/ab/cd/winter-motion.mp4',
              'server': 'https://file.pawchive.pw',
              'size': 12800000,
            },
          ],
        }),
      );
    }
    if (uri.path ==
        '/api/v1/fanbox/user/creator_ptilopsis/post/8801/comments') {
      return PrismaHttpResponse(
        statusCode: 200,
        body: jsonEncode([
          {
            'id': 'c1',
            'commenter': 'Doctor',
            'content': 'Amazing lighting!',
            'published': '2026-11-19T08:00:00Z',
          },
        ]),
      );
    }
    throw PrismaHttpException(
      uri: uri,
      statusCode: 404,
      message: 'Not found in fake transport',
    );
  }
}

void main() {
  test('creator detail Reader request keeps the active video surface in a mixed work', () async {
    const imageUrl = 'https://cdn.example.test/cover.jpg';
    const attachmentImage = 'https://cdn.example.test/page-2.webp';
    const videoUrl = 'https://cdn.example.test/clip?download=1';
    final work = MediaWork(
      id: 'work-42',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.audioVideo,
      title: 'Mixed work',
      artistId: 'creator-1',
      artistName: 'Creator',
      tags: const ['tag'],
      originalUrl: 'https://pawchive.example.test/posts/42',
      pageUrls: const [imageUrl],
      attachments: const [
        CreatorPostAttachment(
          name: 'page-2.webp',
          url: attachmentImage,
          kind: 'photo',
        ),
        CreatorPostAttachment(name: 'clip.bin', url: videoUrl, kind: 'video'),
      ],
    );
    final surface = _TestPlaybackSurface(videoUrl);

    final request = buildCreatorWorkReaderRequest(
      work,
      playbackSurface: surface,
    );

    expect(request.pageUrls, [imageUrl, attachmentImage, videoUrl]);
    expect(request.videoUrls, {videoUrl});
    expect(request.initialPage, 2);
    expect(request.playbackSurface, same(surface));
    expect(request.sessionDelegate?.onReaderClosed, isNotNull);
    await request.sessionDelegate!.onReaderClosed!.call();
    expect(surface.isReaderOwned, isFalse);
  });

  testWidgets('creator detail Reader action passes its mounted video surface', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues(<String, Object>{});
    const videoUrl = 'https://cdn.example.test/clip.mp4';
    final work = MediaWork(
      id: 'work-43',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.audioVideo,
      title: 'Video work',
      artistId: 'creator-1',
      artistName: 'Creator',
      tags: const [],
      pageUrls: const ['https://cdn.example.test/cover.jpg', videoUrl],
    );
    OpenMediaRequest? openedRequest;

    await tester.pumpWidget(
      MaterialApp(
        home: CreatorWorkDetailPage(
          work: work,
          onOpenInReaderWithSurface: (context, work, {playbackSurface}) {
            openedRequest = buildCreatorWorkReaderRequest(
              work,
              playbackSurface: playbackSurface,
            );
          },
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));

    expect(find.byType(VideoPageSurface), findsOneWidget);
    final originalState = tester.state(find.byType(VideoPageSurface));
    await tester.tap(find.byTooltip('在阅读器中打开'));
    await tester.pump();

    expect(openedRequest, isNotNull);
    expect(openedRequest!.pageUrls, [
      'https://cdn.example.test/cover.jpg',
      videoUrl,
    ]);
    expect(openedRequest!.videoUrls, {videoUrl});
    expect(openedRequest!.playbackSurface?.isAvailable, isTrue);
    expect(tester.state(find.byType(VideoPageSurface)), same(originalState));

    await tester.pumpWidget(const SizedBox.shrink());
  });

  group('module_prisma 全 13 站点适配与方言转译测试', () {
    test('PrismaSourceRegistrar 注册全部 13 个站点并覆盖三大分类，且生产默认 pawchive 走 PawchiveSourceAdapter', () {
      final registry = ContentSourceRegistry();
      final adapters = PrismaSourceRegistrar.registerAll(registry);

      expect(adapters.length, 13);
      expect(registry.byId('pawchive'), isA<PawchiveSourceAdapter>());
      expect(
        registry.byCategory(ContentSourceCategory.creatorArchive).length,
        3,
      );
      expect(registry.byCategory(ContentSourceCategory.booru).length, 7);
      expect(registry.byCategory(ContentSourceCategory.manga).length, 2);
      expect(registry.byCategory(ContentSourceCategory.lightNovel).length, 1);
    });

    test('跨站方言转译正确映射 Danbooru / Gelbooru / e621 / Pawchive / MangaDex', () {
      final registry = ContentSourceRegistry();
      PrismaSourceRegistrar.registerAll(registry);

      final dbQuery = registry
          .byId('danbooru')!
          .translateQuery(
            const SourceSearchQuery(
              sourceId: 'danbooru',
              query: 'ptilopsis',
              minScore: 100,
              hideAi: true,
            ),
          );
      expect(dbQuery.wireQuery, contains('rating:general'));
      expect(dbQuery.wireQuery, contains('score:>=100'));
      expect(dbQuery.wireQuery, contains('-ai-generated'));

      final e6Query = registry
          .byId('e621')!
          .translateQuery(
            const SourceSearchQuery(sourceId: 'e621', query: 'owl'),
          );
      expect(e6Query.wireQuery, contains('rating:s'));
      expect(e6Query.wireQuery, contains('order:favcount'));

      final pawchive = registry.byId('pawchive')!;
      expect(pawchive.descriptor.baseUrl, 'https://pawchive.pw');
      expect(pawchive.descriptor.zeroBasedPagination, isTrue);

      final pwQuery = pawchive.translateQuery(
        const SourceSearchQuery(
          sourceId: 'pawchive',
          query: 'ptilopsis',
          page: 0,
          limit: 50,
          creatorService: CreatorArchiveService.fanbox,
        ),
      );
      expect(
        pwQuery.requestPreview,
        'https://pawchive.pw/api/v1/posts?q=ptilopsis&o=0',
      );
      expect(pwQuery.wireQuery, 'service:fanbox ptilopsis');
    });

    test('Danbooru + Gelbooru 跨站聚合搜索自动按 MD5 去重', () async {
      final registry = ContentSourceRegistry();
      PrismaSourceRegistrar.registerAll(registry);

      final merged = await registry.searchAcrossSources(
        query: 'ptilopsis',
        sourceIds: const ['danbooru', 'gelbooru'],
        deduplicateByMd5: true,
      );
      expect(merged.length, 1);
      expect(merged.first.md5, 'shared_booru_md5_ptilopsis_01');
    });

    testWidgets('PrismaWorkspaceView 站点切换、真实 Pawchive 附件与评论详情及移交 Rossi', (
      tester,
    ) async {
      final registry = ContentSourceRegistry();
      final transport = _FakeWorkspaceTransport();
      PrismaSourceRegistrar.registerAll(registry, transport);
      final dispatcher = _FakeDispatcher();
      final activeVideo = ReaderVideoController(
        host: _TestReaderVideoHost(),
        progressKey: 'prisma-handoff-test',
      );
      ActiveVideoScope.instance.claim(
        activeVideo,
        mediaIdentity: 'https://file.pawchive.pw/data/ab/cd/winter-motion.mp4?f=winter-motion.mp4',
      );
      addTearDown(() {
        ActiveVideoScope.instance.release(activeVideo);
        activeVideo.dispose();
      });

      await tester.pumpWidget(
        MaterialApp(
          home: PrismaWorkspaceView(registry: registry, dispatcher: dispatcher),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.textContaining('13 站已继承给 Ptilo'), findsOneWidget);
      expect(find.textContaining('Fanbox 月度差分合集'), findsOneWidget);
      expect(
        transport.requestedUris.any(
          (u) => u.toString() == 'https://pawchive.pw/api/v1/posts?o=0',
        ),
        isTrue,
      );

      await tester.tap(find.text('详情').first);
      await tester.pumpAndSettle();
      expect(find.text('ptilopsis_winter_4k_pack.zip'), findsOneWidget);
      expect(find.text('Full detail commentary'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('Doctor'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('Doctor'), findsOneWidget);
      expect(find.text('Amazing lighting!'), findsOneWidget);

      final handoffButton = find.byKey(
        const ValueKey('prisma_handoff_rossi_btn'),
      );
      await tester.ensureVisible(handoffButton);
      await tester.pumpAndSettle();
      await tester.tap(handoffButton);
      await tester.pumpAndSettle();
      expect(dispatcher.requests.length, 1);
      final req = dispatcher.requests.first as OpenMediaRequest;
      expect(
        req.uri,
        'https://file.pawchive.pw/data/c3/06/c3060ab6fa.png?f=cover.png',
      );
      expect(
        req.pageUrls,
        contains(
          'https://file.pawchive.pw/data/ab/cd/winter-motion.mp4?f=winter-motion.mp4',
        ),
      );
      expect(req.initialPage, 1);
      expect(req.playbackHandoff, isNull);
      expect(req.headers['Referer'], contains('pawchive.pw'));
    });
  });
}
