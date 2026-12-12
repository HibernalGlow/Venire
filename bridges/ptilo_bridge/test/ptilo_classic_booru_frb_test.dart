import 'dart:convert';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

Map<String, Object?> _post(int id, String rating, {String ext = 'jpg'}) => {
  'id': '$id',
  'rating': rating,
  'width': '1200',
  'height': '800',
  'tags': 'sky blue',
  'preview_url': '/preview/$id.jpg',
  'file_url': '/media/$id.$ext',
};

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'generated FRB routes classic Booru search, discovery and detail',
    () async {
      final requests = <({Uri uri, String? authorization, String? cookie})>[];
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      server.listen((request) async {
        final uri = request.uri;
        requests.add((
          uri: uri,
          authorization: request.headers.value(HttpHeaders.authorizationHeader),
          cookie: request.headers.value(HttpHeaders.cookieHeader),
        ));
        if (uri.path == '/public-only/index.php') {
          if (uri.queryParameters['page'] == 'dapi') {
            request.response.statusCode = HttpStatus.unauthorized;
          } else {
            request.response.headers.contentType = ContentType.html;
            final html = switch ((
              uri.queryParameters['s'],
              uri.queryParameters['pid'],
            )) {
              ('list', '0') => '<a href="?page=post&amp;s=view&amp;id=8"><img src="/thumbnails/8.jpg" title="sky rating:questionable"></a><a href="?page=post&amp;s=list&amp;pid=1">Next</a>',
              ('list', '1') => '<a href="?page=post&amp;s=view&amp;id=9"><img src="/thumbnails/9.jpg" title="blue_sky rating:general"></a>',
              _ => '<meta property="og:image" content="/images/9.png"><li>Rating: General</li>',
            };
            request.response.write(html);
          }
          await request.response.close();
          return;
        }
        request.response.headers.contentType = ContentType.json;
        final body = switch (uri.path) {
          '/index.php' when uri.queryParameters['id'] == '3' => {
            'post': _post(3, 'general', ext: 'webm'),
          },
          '/index.php' when uri.queryParameters['pid'] == '1' => {
            '@attributes': {'count': '3'},
            'post': [_post(3, 'general', ext: 'webm')],
          },
          '/index.php' => {
            '@attributes': {'count': '3'},
            'post': [_post(1, 'explicit'), _post(2, 'questionable')],
          },
          '/posts.json' => [_post(4, 's'), _post(5, 'g')],
          '/explore/posts/popular.json' => [_post(6, 's'), _post(7, 'g')],
          _ => <Object?>[],
        };
        request.response.write(jsonEncode(body));
        await request.response.close();
      });
      final root = 'http://${server.address.address}:${server.port}';
      final frb = PtiloRustFrbTransport(libraryPath: library);
      final router = PtiloBackendRouter(
        kotlinTransport: LoopbackPtiloTransport(),
        rustTransport: frb,
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
      addTearDown(router.disconnect);
      final client = PtiloCoreClient(transport: router);
      final page = await router.invoke('booru.search', {
        'engine': 'gelbooru',
        'sourceId': 'gelbooru',
        'baseUrl': root,
        'limit': 2,
        'ratings': ['safe'],
        'apiKey': 'fixture+&key',
        'userId': 'fake id',
        'cookie': 'session=fixture',
      });
      expect(page.backend, 'rust-frb-2.12.0');
      expect(page.ok, isTrue, reason: page.error?.message);
      final pageData = (page.result as Map)['data'] as Map;
      expect(pageData['items'], isEmpty);
      expect(pageData['hasNextPage'], isTrue);
      expect(pageData['nextCursor'], '2');
      expect(requests.last.uri.queryParameters, containsPair('pid', '0'));
      expect(
        requests.last.uri.queryParameters,
        containsPair('api_key', 'fixture+&key'),
      );
      expect(
        requests.last.uri.queryParameters,
        containsPair('user_id', 'fake id'),
      );
      expect(requests.last.cookie, 'session=fixture');
      expect(jsonEncode(pageData['plan']), isNot(contains('fixture')));

      final second = await client.searchExternalSiteRust(
        engine: 'gelbooru',
        baseUrl: root,
        query: 'sky',
        sort: 'popular_desc',
        ratings: ['safe'],
        page: 2,
        limit: 2,
      );
      expect(requests.last.uri.queryParameters, containsPair('pid', '1'));
      expect(
        requests.last.uri.queryParameters['tags'],
        'sky sort:score:desc rating:general',
      );
      expect(second['hasNextPage'], isFalse);
      final item = (second['items'] as List).single as Map;
      expect(item['nativeId'], '3');
      expect(item['primaryFileType'], 'video');
      expect(item['originalUrl'], '$root/media/3.webm');

      final detail = await client.fetchExternalPostDetailRust(
        engine: 'gelbooru',
        baseUrl: root,
        postId: '3',
        apiKey: 'fixture+&key',
        userId: 'fake id',
      );
      expect(requests.last.uri.queryParameters, containsPair('id', '3'));
      expect(
        requests.last.uri.queryParameters,
        containsPair('api_key', 'fixture+&key'),
      );
      expect(detail['sourceUrl'], '$root/index.php?page=post&s=view&id=3');
      expect(detail['previewUrl'], '$root/preview/3.jpg');

      final latest = await client.searchExternalSiteRust(
        engine: 'danbooru',
        baseUrl: root,
        login: 'test',
        apiKey: 'test-key',
        ratings: ['safe'],
      );
      expect(requests.last.uri.path, '/posts.json');
      expect(requests.last.uri.queryParameters['page'], '1');
      expect(
        requests.last.authorization,
        'Basic ${base64Encode(utf8.encode('test:test-key'))}',
      );
      expect(((latest['items'] as List).single as Map)['nativeId'], '5');

      final popular = await client.fetchExternalPopularPostsRust(
        engine: 'danbooru',
        baseUrl: root,
        range: 'week',
        ratings: ['safe'],
        limit: 2,
      );
      expect(requests.last.uri.path, '/explore/posts/popular.json');
      expect(requests.last.uri.queryParameters['scale'], 'week');
      expect(((popular['items'] as List).single as Map)['nativeId'], '7');
      expect(popular['hasNextPage'], isTrue);

      final fanout = await client.fanoutSearchExternalSitesRust(
        sources: [
          {'engine': 'gelbooru', 'sourceId': 'gelbooru', 'baseUrl': root},
        ],
        limitPerSource: 2,
        ratings: ['safe'],
      );
      expect(fanout['items'], isEmpty);
      expect(fanout['hasNextPage'], isTrue);

      final firstPublic = await client.searchExternalSiteRust(
        engine: 'gelbooru',
        baseUrl: '$root/public-only',
        ratings: ['safe'],
        limit: 1,
      );
      expect(firstPublic['items'], isEmpty);
      expect(firstPublic['hasNextPage'], isTrue);
      expect(requests.last.uri.queryParameters, containsPair('pid', '0'));
      final secondPublic = await client.searchExternalSiteRust(
        engine: 'gelbooru',
        baseUrl: '$root/public-only',
        page: 2,
        ratings: ['safe'],
        limit: 1,
      );
      expect(secondPublic['hasNextPage'], isFalse);
      expect(requests.last.uri.queryParameters, containsPair('pid', '1'));
      final publicCard = (secondPublic['items'] as List).single as Map;
      expect(publicCard['nativeId'], '9');
      expect(publicCard['previewUrl'], '$root/thumbnails/9.jpg');
      expect(publicCard['originalUrl'], isEmpty);
      final publicDetail = await client.fetchExternalPostDetailRust(
        engine: 'gelbooru',
        baseUrl: '$root/public-only',
        postId: '9',
      );
      expect(publicDetail['originalUrl'], '$root/images/9.png');

      // The app's stored Desktop HTTP proxy applies to Booru RPCs when no
      // per-request proxy is supplied. The origin here is unreachable directly.
      await client.setSetting('network.desktopProxyType', 'HTTP');
      await client.setSetting(
        'network.desktopProxyHost',
        server.address.address,
      );
      await client.setSetting(
        'network.desktopProxyPort',
        server.port.toString(),
      );
      final proxied = await client.searchExternalSiteRust(
        engine: 'danbooru',
        baseUrl: 'http://booru-proxy-test.invalid',
        ratings: ['safe'],
      );
      expect(requests.last.uri.host, 'booru-proxy-test.invalid');
      expect((proxied['items'] as List).length, 1);
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
  );
}
