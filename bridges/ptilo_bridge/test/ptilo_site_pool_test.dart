import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

final class _Transport implements PtiloCoreTransport {
  final calls = <(String, Map<String, Object?>)>[];

  @override
  String get transportName => 'rust-frb-fixture';
  @override
  bool get isConnected => true;
  @override
  Future<void> connect() async {}
  @override
  Future<void> disconnect() async {}
  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    calls.add((method, params));
    return PtiloBridgeResponse(
      id: method,
      ok: true,
      result: {
        'ok': true,
        'data': <String, Object?>{
          if (method == 'booru_download.enqueue')
            'task': {'destFilePath': 'fixture.jpg'},
          if (method == 'pool.collect')
            'collectedCount': (params['items'] as List?)?.length ?? 0,
        },
      },
    );
  }
}

void main() {
  late _Transport transport;
  late PtiloCoreClient client;
  setUp(() {
    transport = _Transport();
    client = PtiloCoreClient(transport: transport);
  });

  test('pool.collect distinguishes supplied posts, empty and remote', () async {
    const items = [
      {
        'nativeId': '42',
        'tagGroups': {
          'artist': ['artist_a'],
        },
        'primaryFileType': 'video',
      },
    ];
    final result = await client.collectLocalPool(
      poolId: 'pool',
      engine: 'gelbooru',
      sourceId: 'booru.gelbooru',
      items: items,
    );
    expect(result['collectedCount'], 1);
    expect(transport.calls.single.$1, 'pool.collect');
    expect(transport.calls.single.$2['sourceId'], 'booru.gelbooru');
    expect(transport.calls.single.$2['items'], items);
    await client.collectLocalPool(
      poolId: 'pool',
      engine: 'gelbooru',
      items: const [],
    );
    expect(transport.calls.last.$2['items'], isEmpty);
    await client.collectLocalPool(
      poolId: 'pool',
      engine: 'gelbooru',
      baseUrl: 'https://example.org',
      tags: ['sky'],
    );
    expect(transport.calls.last.$2.containsKey('items'), isFalse);
    expect(transport.calls.last.$2['tags'], ['sky']);
  });

  Future<Map<String, Object?>> download(Map<String, String> mediaHeaders) =>
      client.enqueueAndExecuteExternalDownload(
        sourceId: 'gelbooru',
        nativeId: '42',
        title: 'art',
        mediaUrl: 'https://example.org/art.jpg',
        mediaHeaders: mediaHeaders,
      );

  test('public referer only goes to execute', () async {
    await download({'Referer': 'https://gelbooru.com/'});
    expect(transport.calls.first.$2.containsKey('referer'), isFalse);
    expect(transport.calls.last.$1, 'booru_download.execute_one');
    expect(transport.calls.last.$2['referer'], 'https://gelbooru.com/');
  });

  test('sensitive media headers fail before enqueue', () async {
    for (final headers in [
      {'Cookie': 'fixture'},
      {'Authorization': 'fixture'},
      {'Referer': 'https://user@example.org/'},
      {'Referer': 'https://example.org/?key=fixture'},
      {'Referer': 'https://example.org/#fixture'},
      {'Referer': 'https://example.org/\r\nX-Test: fixture'},
    ]) {
      await expectLater(download(headers), throwsA(isA<PtiloBridgeError>()));
    }
    expect(transport.calls, isEmpty);
  });
}
