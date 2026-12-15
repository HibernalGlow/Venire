import 'package:flutter_test/flutter_test.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';

void main() {
  tearDown(() {
    PtiloRustFrbTransport.onRpcTelemetry = null;
    PtiloRustFrbTransport.resetConnectStateForTest();
  });

  test('maps x write exceptions to X_RESULT_UNKNOWN and redacts secrets', () {
    const secret = 'auth_token=super-secret-cookie ct0=csrf-secret';
    for (final method in ['x.like', 'x.unlike', 'x.follow', 'x.unfollow']) {
      final mapped = mapPtiloRustFrbTransportException(
        method,
        StateError(secret),
      );
      expect(mapped.code, 'X_RESULT_UNKNOWN');
      expect(mapped.message, 'X transport failed');
      expect(mapped.message, isNot(contains('super-secret')));
      expect(mapped.message, isNot(contains('csrf-secret')));
    }

    for (final method in [
      'x.capabilities',
      'x.session.importBrowserJson',
      'x.session.sync',
      'x.searchPosts',
    ]) {
      final mapped = mapPtiloRustFrbTransportException(
        method,
        StateError(secret),
      );
      expect(mapped.code, 'X_UNAVAILABLE');
      expect(mapped.message, 'X transport failed');
      expect(mapped.message, isNot(contains('super-secret')));
    }
  });

  test('PtiloRustFrbTransport.invoke redacts x.* exceptions and telemetry', () async {
    const secret = 'auth_token=leaked-token-123';
    String? telemetryCode;
    String? telemetryMessage;
    PtiloRustFrbTransport.onRpcTelemetry = ({
      required String method,
      required int durationMs,
      required bool ok,
      String? errorCode,
      String? errorMessage,
    }) {
      telemetryCode = errorCode;
      telemetryMessage = errorMessage;
    };

    final transport = PtiloRustFrbTransport(
      prepareHost: () async => throw StateError(secret),
    );

    final writeResp = await transport.invoke('x.like', {'targetId': '42'});
    expect(writeResp.ok, isFalse);
    expect(writeResp.error?.code, 'X_RESULT_UNKNOWN');
    expect(writeResp.error?.retryable, isFalse);
    expect(writeResp.error?.message, 'X transport failed');
    expect(writeResp.error?.message, isNot(contains('leaked-token-123')));
    expect(telemetryCode, 'X_RESULT_UNKNOWN');
    expect(telemetryMessage, 'X transport failed');

    PtiloRustFrbTransport.resetConnectStateForTest();
    final importResp = await transport.invoke('x.session.importBrowserJson', {
      'browserJson': secret,
    });
    expect(importResp.ok, isFalse);
    expect(importResp.error?.code, 'X_UNAVAILABLE');
    expect(importResp.error?.retryable, isFalse);
    expect(importResp.error?.message, 'X transport failed');
    expect(telemetryCode, 'X_UNAVAILABLE');
    expect(telemetryMessage, 'X transport failed');
  });
}
