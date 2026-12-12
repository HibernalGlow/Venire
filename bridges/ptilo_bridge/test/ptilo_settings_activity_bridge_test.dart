import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

final class _RecordingTransport implements PtiloCoreTransport {
  final List<(String method, Map<String, Object?> params)> calls = [];
  PtiloBridgeResponse Function(String method, Map<String, Object?> params)?
      handler;

  @override
  String get transportName => 'recording-test';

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
    calls.add((method, Map<String, Object?>.of(params)));
    if (handler != null) return handler!(method, params);
    return PtiloBridgeResponse(
      id: 'req',
      ok: true,
      result: const <String, Object?>{
        'ok': true,
        'data': <String, Object?>{'recorded': 1},
      },
    );
  }
}

void main() {
  group('PtiloCoreClient settings.activity 桥接契约测试 (ADR-0029)', () {
    test('recordSettingActivity 发送 settings.activity.record 与键名', () async {
      final transport = _RecordingTransport();
      final client = PtiloCoreClient(transport: transport);

      final recorded = await client.recordSettingActivity(
        key: 'cards.cardShowTitle',
      );

      expect(recorded, 1);
      expect(transport.calls, hasLength(1));
      expect(transport.calls.single.$1, 'settings.activity.record');
      expect(transport.calls.single.$2, {'key': 'cards.cardShowTitle'});
    });

    test('fetchTopSettingsActivity 透传条目映射并解码最近/最常排序结果', () async {
      final transport = _RecordingTransport()
        ..handler = (method, params) {
          expect(method, 'settings.activity.top');
          expect(params['mode'], 'frequent');
          expect(params['limit'], 4);
          expect(params['entries'], [
            {
              'id': 'cards.title',
              'keys': ['cards.cardShowTitle', 'cards.cardShowBookmarks'],
            },
            {
              'id': 'network.direct_connect',
              'keys': ['network.directConnect'],
            },
          ]);
          return PtiloBridgeResponse(
            id: 'req_1',
            ok: true,
            result: {
              'ok': true,
              'data': {
                'mode': 'frequent',
                'items': [
                  {
                    'id': 'cards.title',
                    'editCount': 7,
                    'lastEditedAt': 1764700000000,
                    'score': 6.5,
                  },
                  {
                    'id': 'network.direct_connect',
                    'editCount': 2,
                    'lastEditedAt': 1764600000000,
                    'score': 1.8,
                  },
                ],
              },
            },
          );
        };
      final client = PtiloCoreClient(transport: transport);

      final items = await client.fetchTopSettingsActivity(
        mode: 'frequent',
        limit: 4,
        entries: const [
          (
            id: 'cards.title',
            keys: ['cards.cardShowTitle', 'cards.cardShowBookmarks'],
          ),
          (
            id: 'network.direct_connect',
            keys: ['network.directConnect'],
          ),
        ],
      );

      expect(items, hasLength(2));
      expect(items[0].id, 'cards.title');
      expect(items[0].editCount, 7);
      expect(items[0].lastEditedAt, 1764700000000);
      expect(items[0].score, closeTo(6.5, 1e-6));
      expect(items[1].id, 'network.direct_connect');
      expect(items[1].editCount, 2);
    });
  });
}
