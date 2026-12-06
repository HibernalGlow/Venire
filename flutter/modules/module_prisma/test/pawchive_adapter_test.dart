import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/module_prisma.dart';
import 'package:module_prisma/src/pawchive_seed_fixtures.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

typedef _FakeHandler =
    Future<PrismaHttpResponse> Function(
      Uri uri,
      Map<String, String> headers,
    );

final class _FakeHttpTransport implements PrismaHttpTransport {
  _FakeHttpTransport(this.handler);

  final _FakeHandler handler;
  final List<(Uri, Map<String, String>)> requests = [];

  @override
  Future<PrismaHttpResponse> get(
    Uri uri, {
    Map<String, String> headers = const {},
    Duration timeout = const Duration(seconds: 20),
  }) {
    requests.add((uri, Map<String, String>.from(headers)));
    return handler(uri, headers);
  }
}

void main() {
  group('PawchiveEndpoints & PawchiveMediaClassifier', () {
    test('核对 pawchive.pw / img.pawchive.pw / file.pawchive.pw 域名与路径规则', () {
      expect(PawchiveEndpoints.defaultBaseUrl, 'https://pawchive.pw');
      expect(PawchiveEndpoints.thumbnailHost, 'https://img.pawchive.pw');
      expect(PawchiveEndpoints.fileHost, 'https://file.pawchive.pw');

      expect(
        PawchiveEndpoints.thumbnailUrl(
          '/ab/cd/c3060ab6fa.png?ignored=1#frag',
        ),
        'https://img.pawchive.pw/thumbnail/data/c3/06/c3060ab6fa.png',
      );
      expect(
        PawchiveEndpoints.thumbnailUrl('a.p'),
        'https://img.pawchive.pw/thumbnail/data/a.p',
      );

      expect(
        PawchiveEndpoints.fileDownloadUrl('/c3/06/c3060ab6fa.png', 'cover 1.png'),
        'https://file.pawchive.pw/data/c3/06/c3060ab6fa.png?f=cover%201.png',
      );
      expect(
        PawchiveEndpoints.fileDownloadUrl(
          'c3/06/c3060ab6fa.png',
          '',
          'https://cdn2.pawchive.pw/',
        ),
        'https://cdn2.pawchive.pw/data/c3/06/c3060ab6fa.png',
      );
      expect(
        PawchiveEndpoints.creatorAvatarUrl('fanbox', '12345'),
        'https://pawchive.pw/icons/fanbox/12345',
      );
      expect(
        PawchiveEndpoints.creatorBannerUrl('fanbox', '12345'),
        'https://pawchive.pw/banners/fanbox/12345',
      );
    });

    test('准确识别 photo / gif / video / audio / archive / swf 并优先 fileName 扩展名', () {
      expect(
        PawchiveMediaClassifier.classifyFileTypeFor('/xx/yy/hash', 'art.png'),
        'photo',
      );
      expect(
        PawchiveMediaClassifier.classifyFileTypeFor('/xx/yy/hash.gif', ''),
        'gif',
      );
      expect(
        PawchiveMediaClassifier.classifyFileTypeFor(
          '/b4/65/b465cb.mp4',
          'nsfw 2 - audio spicy.mp4',
        ),
        'video',
      );
      expect(
        PawchiveMediaClassifier.classifyFileTypeFor(
          '/ae/13/ae13ad.mp3',
          'audio spicy only 4.MP3',
        ),
        'audio',
      );
      expect(
        PawchiveMediaClassifier.classifyFileTypeFor('/aa/bb/pack.zip', ''),
        'archive',
      );
      expect(
        PawchiveMediaClassifier.classifyFileTypeFor('/aa/bb/game.swf', ''),
        'swf',
      );
    });
  });

  group('PawchiveSourceAdapter 真实协议与传输测试', () {
    test('0-based 分页、空查询不传 q、请求头携带默认 User-Agent 与 Referer', () async {
      final transport = _FakeHttpTransport((uri, headers) async {
        final o = uri.queryParameters['o'];
        final body = o == '0'
            ? [
                {
                  'id': '101',
                  'user': '30500811',
                  'username': 'BOKABA',
                  'service': 'patreon',
                  'title': 'Page 0 Post A',
                  'published': '2026-11-18T12:00:00Z',
                  'file': {
                    'name': 'p1.png',
                    'path': '/c3/06/c3060ab6fa.png',
                  },
                },
                {
                  'id': '102',
                  'user': '30500811',
                  'username': 'BOKABA',
                  'service': 'fanbox',
                  'title': 'Page 0 Post B',
                  'published': '2026-11-17T12:00:00Z',
                  'file': {
                    'name': 'p2.jpg',
                    'path': '/d4/17/d4171bc7eb.jpg',
                  },
                },
              ]
            : [
                {
                  'id': '103',
                  'user': '30500811',
                  'username': 'BOKABA',
                  'service': 'patreon',
                  'title': 'Page 1 Post C',
                  'published': '2026-11-16T12:00:00Z',
                  'file': {
                    'name': 'p3.webp',
                    'path': '/e5/28/e5282cd8fc.webp',
                  },
                },
              ];
        return PrismaHttpResponse(statusCode: 200, body: jsonEncode(body));
      });

      final adapter = PawchiveSourceAdapter(transport: transport);

      final page0 = await adapter.search(
        const SourceSearchQuery(
          sourceId: 'pawchive',
          page: 0,
          limit: 2,
        ),
      );
      expect(page0.hasNextPage, isTrue);
      expect(page0.works.length, 2);
      expect(
        transport.requests.first.$1.toString(),
        'https://pawchive.pw/api/v1/posts?o=0',
      );
      expect(
        transport.requests.first.$2['User-Agent'],
        PrismaHttpHeaders.defaultUserAgent,
      );
      expect(
        transport.requests.first.$2['Referer'],
        'https://pawchive.pw/',
      );

      final page1 = await adapter.search(
        const SourceSearchQuery(
          sourceId: 'pawchive',
          query: 'bokaba',
          page: 1,
          limit: 2,
        ),
      );
      expect(page1.hasNextPage, isFalse);
      expect(page1.works.length, 1);
      expect(page1.works.first.id, 'patreon:30500811:103');
      expect(
        transport.requests[1].$1.toString(),
        'https://pawchive.pw/api/v1/posts?q=bokaba&o=2',
      );
    });

    test('service 筛选仅保留目标平台，且支持多附件去重、缩略图边界与媒体头', () async {
      final transport = _FakeHttpTransport((uri, headers) async {
        return PrismaHttpResponse(
          statusCode: 200,
          body: jsonEncode([
            {
              'id': '999',
              'user': '123',
              'username': 'Test Artist',
              'service': 'patreon',
              'title': 'Multi Attachment Post',
              'content':
                  '<p>Check <a href="https://mega.nz/file/abc#key">MEGA Pack</a> pass: secret99</p>',
              'published': '2026-11-18T12:00:00Z',
              'file': {
                'name': 'image1.jpg',
                'path': '/ab/cd/ab12image1.jpg',
                'server': 'https://file.pawchive.pw',
              },
              'attachments': [
                {
                  'name': 'image1_dup.jpg',
                  'path': '/ab/cd/ab12image1.jpg',
                },
                {
                  'name': 'image2.png',
                  'path': '/ef/34/ef34image2.png',
                },
                {
                  'name': 'audio_track.mp3',
                  'path': '/11/22/1122track.mp3',
                  'size': 5242880,
                },
              ],
            },
            {
              'id': '1000',
              'user': '456',
              'username': 'Audio Only Artist',
              'service': 'fanbox',
              'title': 'Audio Only Post',
              'published': '2026-11-19T12:00:00Z',
              'file': {
                'name': 'voice.mp3',
                'path': '/aa/bb/aabbvoice.mp3',
              },
            },
          ]),
        );
      });

      final adapter = PawchiveSourceAdapter(transport: transport);

      final patreonOnly = await adapter.search(
        const SourceSearchQuery(
          sourceId: 'pawchive',
          page: 0,
          creatorService: CreatorArchiveService.patreon,
        ),
      );
      expect(patreonOnly.works.length, 1);
      final work = patreonOnly.works.first;
      expect(work.kind, MediaWorkKind.imageGallery);
      expect(
        work.previewUrl,
        'https://img.pawchive.pw/thumbnail/data/ab/12/ab12image1.jpg',
      );
      expect(work.pageUrls, [
        'https://file.pawchive.pw/data/ab/cd/ab12image1.jpg?f=image1.jpg',
        'https://file.pawchive.pw/data/ef/34/ef34image2.png?f=image2.png',
      ]);
      // 2 files (1 dup removed) + 1 mp3 + 1 MEGA link = 4 attachments
      expect(work.attachments.length, 4);
      expect(work.attachments[2].kind, 'audio');
      // 音频附件复用帖子封面图作为 previewUrl
      expect(work.attachments[2].previewUrl, work.previewUrl);
      expect(work.attachments[3].kind, 'link');
      expect(work.attachments[3].url, 'https://mega.nz/file/abc#key');
      expect(work.description, contains('MEGA Pack'));

      final mediaHeaders = adapter.mediaHeadersForWork(work);
      expect(mediaHeaders['Referer'], 'https://pawchive.pw/');
      expect(mediaHeaders['User-Agent'], PrismaHttpHeaders.defaultUserAgent);

      // 无封面图的纯音频帖不可拼接 img.pawchive.pw/thumbnail URL（会 404）
      final fanboxOnly = await adapter.search(
        const SourceSearchQuery(
          sourceId: 'pawchive',
          page: 0,
          creatorService: CreatorArchiveService.fanbox,
        ),
      );
      expect(fanboxOnly.works.length, 1);
      final audioWork = fanboxOnly.works.first;
      expect(audioWork.kind, MediaWorkKind.audioVideo);
      expect(audioWork.primaryFileType, 'audio');
      expect(audioWork.previewUrl, isEmpty);
      expect(
        audioWork.originalUrl,
        'https://file.pawchive.pw/data/aa/bb/aabbvoice.mp3?f=voice.mp3',
      );
    });

    test('作品详情、回退拉取、详情缓存命中与评论拉取（含 404 容错）', () async {
      final transport = _FakeHttpTransport((uri, headers) async {
        if (uri.path == '/api/v1/patreon/user/123/post/999') {
          return PrismaHttpResponse(
            statusCode: 200,
            body: jsonEncode({
              'id': '999',
              'user': '123',
              'username': 'Detail Artist',
              'service': 'patreon',
              'title': 'Cached Detail Post',
              'content': '<p>High-res PSD inside</p>',
              'published': '2026-11-20T09:00:00Z',
              'file': {
                'name': 'preview.png',
                'path': '/cc/dd/ccddpreview.png',
                'preview_only': true,
              },
            }),
          );
        }
        if (uri.path == '/api/v1/patreon/user/123/post/999/comments') {
          return PrismaHttpResponse(
            statusCode: 200,
            body: jsonEncode([
              {
                'id': 'cm_1',
                'commenter': 'Alice',
                'content': 'Love the colors!',
                'published': '2026-11-20T10:00:00Z',
              },
            ]),
          );
        }
        if (uri.path == '/api/v1/fanbox/user/777/post/555') {
          throw PrismaHttpException(
            uri: uri,
            statusCode: 500,
            message: 'Simulated post endpoint error',
          );
        }
        if (uri.path == '/api/v1/fanbox/user/777/posts') {
          return PrismaHttpResponse(
            statusCode: 200,
            body: jsonEncode([
              {
                'id': '555',
                'user': '777',
                'service': 'fanbox',
                'title': 'Fallback Found Post',
                'file': {
                  'name': 'clip.mp4',
                  'path': '/84/b1/84b1clip.mp4',
                },
              },
            ]),
          );
        }
        if (uri.path == '/api/v1/fanbox/user/777/post/555/comments') {
          throw PrismaHttpException(
            uri: uri,
            statusCode: 404,
            message: 'No comments',
          );
        }
        throw PrismaHttpException(uri: uri, statusCode: 404, message: '404');
      });

      final adapter = PawchiveSourceAdapter(transport: transport);

      expect(await adapter.fetchWorkDetail('invalid'), isNull);
      expect(transport.requests, isEmpty);

      final first = await adapter.fetchWorkDetail('patreon:123:999');
      expect(first, isNotNull);
      expect(first!.title, 'Cached Detail Post');
      expect(first.description, 'High-res PSD inside');
      // preview_only=true 对 photo 使用缩略图 URL
      expect(
        first.originalUrl,
        'https://img.pawchive.pw/thumbnail/data/cc/dd/ccddpreview.png',
      );
      expect(first.comments.length, 1);
      expect(first.comments.first.authorName, 'Alice');
      expect(transport.requests.length, 2);

      // 第二次读取同作品或子页后缀应命中内存缓存，不再发起网络请求
      final second = await adapter.fetchWorkDetail('patreon:123:999:0');
      expect(second, isNotNull);
      expect(second!.id, first.id);
      expect(transport.requests.length, 2);

      // 单帖接口失败时自动回退至 /posts?o=0，且评论 404 返回空列表
      final fallback = await adapter.fetchWorkDetail('fanbox:777:555');
      expect(fallback, isNotNull);
      expect(fallback!.title, 'Fallback Found Post');
      expect(fallback.primaryFileType, 'video');
      expect(fallback.comments, isEmpty);
    });

    test('创作者信息、标签、外链、公告与 30 分钟列表缓存', () async {
      final transport = _FakeHttpTransport((uri, headers) async {
        if (uri.path == '/api/v1/creators') {
          return PrismaHttpResponse(
            statusCode: 200,
            body: jsonEncode([
              {
                'id': 'a1',
                'name': 'Alpha',
                'service': 'patreon',
                'favorited': 100,
                'updated': '2026-01-01T12:00:00Z',
              },
              {
                'id': 'a2',
                'name': 'Beta',
                'service': 'fanbox',
                'favorited': 300,
                'updated': '2026-11-01T12:00:00Z',
              },
              {
                'id': 'a3',
                'name': 'IgnoredService',
                'service': 'discord',
                'favorited': 999,
              },
            ]),
          );
        }
        if (uri.path == '/api/v1/fanbox/user/a2/posts') {
          return PrismaHttpResponse(
            statusCode: 200,
            body: jsonEncode([
              {
                'id': 'p1',
                'user': 'a2',
                'service': 'fanbox',
                'title': 'Creator Tagged Work',
                'published': '2026-11-10T10:00:00Z',
                'file': {
                  'name': 'art.png',
                  'path': '/ab/cd/abcdart.png',
                },
              },
            ]),
          );
        }
        if (uri.path == '/api/v1/fanbox/user/a2/tags') {
          return PrismaHttpResponse(
            statusCode: 200,
            body: jsonEncode([
              {'tag': 'genshin_impact', 'post_count': 42},
            ]),
          );
        }
        if (uri.path == '/api/v1/fanbox/user/a2/links') {
          return PrismaHttpResponse(
            statusCode: 200,
            body: jsonEncode([
              {
                'id': '999',
                'service': 'patreon',
                'name': 'BetaPatreon',
                'public_id': 'beta_pat',
              },
            ]),
          );
        }
        if (uri.path == '/api/v1/fanbox/user/a2/announcements') {
          return PrismaHttpResponse(
            statusCode: 200,
            body: jsonEncode([
              {
                'service': 'fanbox',
                'user_id': 'a2',
                'content': 'New pack next week!',
                'added': '2026-11-02T00:00:00Z',
                'hash': 'h1',
              },
            ]),
          );
        }
        throw PrismaHttpException(uri: uri, statusCode: 404, message: '404');
      });

      final adapter = PawchiveSourceAdapter(transport: transport);
      final creators = await adapter.listCreators();
      expect(creators.map((c) => c.id).toList(), ['a2', 'a1']);
      expect(creators.first.avatarUrl, 'https://pawchive.pw/icons/fanbox/a2');
      expect(creators.first.bannerUrl, 'https://pawchive.pw/banners/fanbox/a2');

      // 命中 30 分钟内存缓存
      final profile = await adapter.getCreatorProfile('fanbox', 'a2');
      expect(profile?.displayName, 'Beta');
      expect(
        transport.requests.where((r) => r.$1.path == '/api/v1/creators').length,
        1,
      );

      final posts = await adapter.fetchCreatorPosts(
        const SourceCreatorPostsQuery(
          service: 'fanbox',
          artistId: 'a2',
          artistName: 'Beta',
          tagFilter: 'genshin_impact',
        ),
      );
      expect(posts.length, 1);
      expect(posts.first.artistName, 'Beta');
      expect(
        transport.requests.last.$1.queryParameters['tag'],
        'genshin_impact',
      );

      final tags = await adapter.fetchCreatorTags('fanbox', 'a2');
      expect(tags.single.tag, 'genshin_impact');
      expect(tags.single.postCount, 42);

      final links = await adapter.fetchCreatorLinks('fanbox', 'a2');
      expect(links.single.name, 'BetaPatreon');

      final announcements = await adapter.fetchCreatorAnnouncements(
        'fanbox',
        'a2',
      );
      expect(announcements.single.content, 'New pack next week!');
    });

    test('网络失败时直接向上抛出异常，绝不用 venire:// 夹具冒充真实搜索结果', () async {
      final failingTransport = _FakeHttpTransport((uri, headers) async {
        throw PrismaHttpException(
          uri: uri,
          statusCode: 503,
          message: 'Service Unavailable',
        );
      });

      final adapter = PawchiveSourceAdapter(transport: failingTransport);
      await expectLater(
        () => adapter.search(
          const SourceSearchQuery(sourceId: 'pawchive', page: 0),
        ),
        throwsA(isA<PrismaHttpException>()),
      );

      // 离线夹具仅保存在测试/离线专用文件，仍可显式注入离线测试使用
      expect(pawchiveOfflineSeedWorks, isNotEmpty);
      expect(
        pawchiveOfflineSeedWorks.first.attachments.first.url,
        startsWith('venire://pawchive/'),
      );
    });
  });
}
