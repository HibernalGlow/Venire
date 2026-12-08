import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

class _RecordingTransport implements PtiloCoreTransport {
  final calls = <(String, Map<String, Object?>)>[];

  @override
  bool get isConnected => true;
  @override
  String get transportName => 'test';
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
    return const PtiloBridgeResponse(
      id: '1',
      ok: true,
      result: {
        'data': {'items': []},
      },
    );
  }
}

void main() {
  test(
    'artist pagination carries both the compatibility cursor and Rust offset',
    () async {
      final transport = _RecordingTransport();
      final client = PtiloCoreClient(transport: transport);
      const next = 'https://app-api.pixiv.net/v1/user/illusts?offset=30';
      await client.getUserIllustrations(12);
      await client.getUserIllustrations(12, cursor: next);
      await client.getUserManga(12, cursor: next);
      expect(transport.calls[0].$2, isNot(contains('offset')));
      for (final (method, params) in transport.calls.skip(1)) {
        expect(method, isIn(['user.illustrations', 'user.manga']));
        expect(params['cursor'], next);
        expect(params['offset'], 30);
      }
    },
  );
}
