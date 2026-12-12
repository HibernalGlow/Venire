import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/src/pawchive_artist_bridge.dart';
import 'package:module_prisma/src/pawchive_source_adapter.dart';
import 'package:module_prisma/src/prisma_http_transport.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

class _FakeTransport implements PrismaHttpTransport {
  final Map<String, String> responses = {};

  @override
  Future<PrismaHttpResponse> get(
    Uri uri, {
    Map<String, String> headers = const {},
    Duration? timeout,
  }) async {
    final key = uri.path;
    final body = responses[key] ?? '[]';
    return PrismaHttpResponse(
      statusCode: 200,
      body: body,
      headers: const {},
    );
  }
}

void main() {
  late _FakeTransport transport;
  late PawchiveArtistBridge bridge;

  setUp(() {
    transport = _FakeTransport();
    transport.responses['/api/v1/creators'] = jsonEncode([
      {
        'id': '101',
        'name': 'alpha',
        'service': 'fanbox',
        'indexed': 1700000000,
        'updated': 1700001000,
        'favorited': 42,
      },
      {
        'id': '202',
        'name': 'beta',
        'service': 'patreon',
        'indexed': 1700000000,
        'updated': 1700005000,
        'favorited': 10,
      },
    ]);
    transport.responses['/api/v1/fanbox/user/101/posts'] = jsonEncode([
      {
        'id': 'p1',
        'user': '101',
        'service': 'fanbox',
        'title': 'Illustration',
        'content': 'hello',
        'published': '2025-01-02T00:00:00',
        'file': {'name': 'a.png', 'path': '/101/a.png'},
        'attachments': [],
      },
      {
        'id': 'p2',
        'user': '101',
        'service': 'fanbox',
        'title': 'Video Clip',
        'content': 'watch',
        'published': '2025-01-03T00:00:00',
        'file': {'name': 'clip.mp4', 'path': '/101/clip.mp4'},
        'attachments': [
          {'name': 'bundle.zip', 'path': '/101/bundle.zip'},
        ],
      },
      {
        'id': 'p3',
        'user': '101',
        'service': 'fanbox',
        'title': 'Diary',
        'content': 'Only text post',
        'published': '2025-01-01T00:00:00',
        'attachments': [],
      },
    ]);
    transport.responses['/api/v1/posts'] = jsonEncode([
      {
        'id': 'p1',
        'user': '101',
        'service': 'fanbox',
        'title': 'Illustration',
        'content': 'hello',
        'published': '2025-01-02T00:00:00',
        'file': {'name': 'a.png', 'path': '/101/a.png'},
        'attachments': [],
      },
      {
        'id': 'p2',
        'user': '101',
        'service': 'fanbox',
        'title': 'Video Clip',
        'content': 'watch',
        'published': '2025-01-03T00:00:00',
        'file': {'name': 'clip.mp4', 'path': '/101/clip.mp4'},
        'attachments': [],
      },
    ]);
    transport.responses['/api/v1/fanbox/user/101/tags'] = jsonEncode([
      {'tag': 'original', 'post_count': 5},
    ]);
    transport.responses['/api/v1/fanbox/user/101/links'] = jsonEncode([
      {'id': '999', 'service': 'patreon', 'name': 'alpha_p'},
    ]);
    transport.responses['/api/v1/fanbox/user/101/announcements'] = jsonEncode([
      {'service': 'fanbox', 'user_id': '101', 'content': 'New schedule!'},
    ]);
    bridge = PawchiveArtistBridge(PawchiveSourceAdapter(transport: transport));
  });

  tearDown(() => bridge.dispose());

  test('listCreators supports service filter and sorting', () async {
    final page = await bridge.listCreators(
      query: const CreatorQuery(sort: CreatorCatalogSort.updatedDesc),
    );
    expect(page.items.map((e) => e.ref.creatorId).toList(), ['202', '101']);

    final fanboxOnly = await bridge.listCreators(
      query: const CreatorQuery(service: CreatorArchiveService.fanbox),
    );
    expect(fanboxOnly.items.length, 1);
    expect(fanboxOnly.items.first.ref.creatorId, '101');
  });

  test('fetchCreator aggregates profile, tags, links, announcements', () async {
    const ref = CreatorRef(
      providerId: PawchiveArtistBridge.providerId,
      service: 'fanbox',
      creatorId: '101',
    );
    final profile = await bridge.fetchCreator(ref);
    expect(profile.effectiveName, 'alpha');
    expect(profile.tags.single.tag, 'original');
    expect(profile.links.single.service, 'patreon');
    expect(profile.announcements.single.content, 'New schedule!');
  });

  test('fetchWorks filters by video, attachments, and text', () async {
    const ref = CreatorRef(
      providerId: PawchiveArtistBridge.providerId,
      service: 'fanbox',
      creatorId: '101',
    );
    final all = await bridge.fetchWorks(ref);
    expect(all.items.length, 3);

    final videos = await bridge.fetchWorks(ref, filter: CreatorWorkFilter.video);
    expect(videos.items.map((w) => w.id), ['fanbox:101:p2']);

    final attachments = await bridge.fetchWorks(
      ref,
      filter: CreatorWorkFilter.attachments,
    );
    expect(attachments.items.map((w) => w.id), ['fanbox:101:p2']);

    final texts = await bridge.fetchWorks(ref, filter: CreatorWorkFilter.text);
    expect(texts.items.map((w) => w.id), ['fanbox:101:p3']);
  });

  test('searchWorks queries posts so directory search covers works', () async {
    final page = await bridge.searchWorks(query: '  alpha  ', limit: 1);
    expect(page.items.map((w) => w.id), ['fanbox:101:p1', 'fanbox:101:p2']);
    expect(page.offset, 0);
    expect(page.hasMore, isTrue);

    final second = await bridge.searchWorks(query: 'alpha', page: 2, limit: 2);
    expect(second.offset, 2);

    final blank = await bridge.searchWorks(query: '   ');
    expect(blank.items, isEmpty);
    expect(blank.hasMore, isFalse);
  });

  test('watchFavorites and toggleFavorite emit updates', () async {
    const ref = CreatorRef(
      providerId: PawchiveArtistBridge.providerId,
      service: 'fanbox',
      creatorId: '101',
    );
    final emitted = <Set<CreatorRef>>[];
    final sub = bridge.watchFavorites().listen(emitted.add);
    await Future<void>.delayed(Duration.zero);

    await bridge.toggleFavorite(ref);
    await Future<void>.delayed(Duration.zero);
    expect(emitted.last, contains(ref));

    await bridge.toggleFavorite(ref);
    await Future<void>.delayed(Duration.zero);
    expect(emitted.last, isEmpty);
    await sub.cancel();
  });
}
