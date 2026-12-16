import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

final class _Transport implements PtiloCoreTransport {
  final calls = <(String, Map<String, Object?>)>[];
  @override
  String get transportName => 'pawchive-account-fixture';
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
      id: '1',
      ok: true,
      result: {
        'ok': true,
        'data': <String, Object?>{
          'ok': true,
          'username': 'River',
          'cookie': 'session-value',
          'favorites': [],
        },
      },
    );
  }
}

void main() {
  test(
    'Pawchive account client sends password and cookie validation through RPC',
    () async {
      final transport = _Transport();
      final client = PtiloCoreClient(transport: transport);
      final login = await client.loginPawchiveAccountRust(
        username: 'River',
        password: 'secret',
      );
      final cookie = await client.validatePawchiveAccountCookieRust(
        cookie: 'session-value',
      );
      expect(login['cookie'], 'session-value');
      expect(cookie['ok'], true);
      expect(transport.calls.map((call) => call.$1), [
        'pawchive.account_login',
        'pawchive.account_validate',
      ]);
      expect(transport.calls.first.$2, containsPair('password', 'secret'));
      expect(transport.calls.last.$2, containsPair('cookie', 'session-value'));
    },
  );
}
