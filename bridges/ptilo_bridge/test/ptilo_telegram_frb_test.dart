import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

final class _Recorder implements PtiloCoreTransport {
  final calls = <String>[];
  @override
  String get transportName => 'recorder';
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
    calls.add(method);
    return PtiloBridgeResponse(
      id: 'failure',
      ok: false,
      error: PtiloBridgeError(
        code: 'SEND_RESULT_UNKNOWN',
        message: 'unconfirmed',
      ),
    );
  }
}

void main() {
  test('Telegram media download routes exclusively to Rust', () async {
    final rust = _Recorder();
    final kotlin = _Recorder();
    const config = PtiloBackendRoutingConfig.singleRustFirst;
    expect(config.isRustOnly('telegram.messages.download'), isTrue);
    final client = PtiloCoreClient(
      transport: PtiloBackendRouter(
        kotlinTransport: kotlin,
        rustTransport: rust,
        config: PtiloBackendRoutingConfig(
          rustOnlyCapabilityPrefixes: config.rustOnlyCapabilityPrefixes,
          rustCapabilityPrefixes: config.rustCapabilityPrefixes,
          fallbackToKotlinOnRustError: true,
        ),
      ),
    );
    await expectLater(
      client.telegramDownloadMedia(-100123456, 42, title: 'clip'),
      throwsA(isA<PtiloBridgeError>()),
    );
    expect(rust.calls, ['telegram.messages.download']);
    expect(kotlin.calls, isEmpty);
  });

  test('Telegram discussion replies route exclusively to Rust', () async {
    final rust = _Recorder();
    final kotlin = _Recorder();
    final client = PtiloCoreClient(
      transport: PtiloBackendRouter(
        kotlinTransport: kotlin,
        rustTransport: rust,
        config: PtiloBackendRoutingConfig.singleRustFirst,
      ),
    );
    await expectLater(
      client.telegramDiscussionReplies(
        -100123456,
        42,
        beforeMessageId: 40,
        limit: 25,
      ),
      throwsA(isA<PtiloBridgeError>()),
    );
    expect(rust.calls, ['telegram.messages.discussion']);
    expect(kotlin.calls, isEmpty);
  });

  test(
    'a failed Telegram send is never replayed, even if fallback is enabled',
    () async {
      final rust = _Recorder();
      final kotlin = _Recorder();
      const config = PtiloBackendRoutingConfig.singleRustFirst;
      expect(config.isRustOnly('telegram.messages.send'), isTrue);
      final client = PtiloCoreClient(
        transport: PtiloBackendRouter(
          kotlinTransport: kotlin,
          rustTransport: rust,
          config: PtiloBackendRoutingConfig(
            rustOnlyCapabilityPrefixes: config.rustOnlyCapabilityPrefixes,
            rustCapabilityPrefixes: config.rustCapabilityPrefixes,
            fallbackToKotlinOnRustError: true,
          ),
        ),
      );
      await expectLater(
        client.telegramSendText(-17, 'synthetic'),
        throwsA(
          isA<PtiloBridgeError>().having(
            (e) => e.code,
            'code',
            'SEND_RESULT_UNKNOWN',
          ),
        ),
      );
      expect(rust.calls, ['telegram.messages.send']);
      expect(kotlin.calls, isEmpty);
    },
  );

  test(
    'private photo payload decodes to binary and preserves server errors',
    () async {
      expect(
        await decodeTelegramImageResponse(
          '{"ok":true,"data":{"bytes":"AP8B"}}',
        ),
        {
          'ok': true,
          'data': {
            'bytes': [0, 255, 1],
          },
        },
      );
      expect(
        await decodeTelegramImageResponse(
          '{"ok":false,"error":{"code":"RATE_LIMITED"}}',
        ),
        {
          'ok': false,
          'error': {'code': 'RATE_LIMITED'},
        },
      );
    },
  );

  final library = Platform.environment['PTILO_RUST_LIB'];
  test('generated async FRB forwards all Telegram methods to isolated Rust storage', () async {
    final temp = await Directory.systemTemp.createTemp('telegram-frb-');
    addTearDown(() => temp.delete(recursive: true));
    final kotlin = _Recorder();
    final client = PtiloCoreClient(
      transport: PtiloBackendRouter(
        kotlinTransport: kotlin,
        rustTransport: PtiloRustFrbTransport(
          libraryPath: library,
          prepareHost: () async =>
              (cacheDir: temp.path, storageSpec: '${temp.path}/private.db'),
        ),
        config: PtiloBackendRoutingConfig.singleRustFirst,
      ),
    );
    addTearDown(client.disconnect);
    expect((await client.telegramStatus())['authenticated'], false);
    expect(File('${temp.path}/private.db').existsSync(), true);
    Matcher fails(String code) =>
        throwsA(isA<PtiloBridgeError>().having((e) => e.code, 'code', code));
    await expectLater(
      client.telegramRequestCode('invalid'),
      fails('INVALID_ARGUMENT'),
    );
    await expectLater(
      client.telegramSubmitCode('fixture'),
      fails('LOGIN_CHALLENGE_REQUIRED'),
    );
    await expectLater(
      client.telegramSubmitPassword('fixture'),
      fails('LOGIN_CHALLENGE_REQUIRED'),
    );
    for (final call in [
      () => client.telegramChats(),
      () => client.telegramSearchChats('fixture'),
      () => client.telegramChatPhoto(-17),
      () => client.telegramSearchMessages('fixture', chatId: -17),
      () => client.telegramHistory(-17, beforeMessageId: 10),
      () => client.telegramDiscussionReplies(-17, 10),
      () => client.telegramMessageImage(-1000000000007, 9, full: false),
      () => client.telegramMessageImage(-17, 1, full: true),
      () => client.telegramOpenVideo(-17, 1),
      () => client.telegramDownloadMedia(-17, 1, title: 'clip'),
      () => client.telegramSendText(-17, 'offline fixture'),
    ]) {
      await expectLater(call(), fails('AUTHENTICATION_REQUIRED'));
    }
    await client.telegramCloseVideo('stale');
    await expectLater(
      client.telegramOpenVideo(-17, 0),
      fails('INVALID_ARGUMENT'),
    );
    expect((await client.telegramLogout())['loggedOut'], true);
    expect(Directory('${temp.path}/telegram').existsSync(), false);
    expect(kotlin.calls, isEmpty);
  }, skip: library == null ? 'Set PTILO_RUST_LIB to a rebuilt library' : false);
}
