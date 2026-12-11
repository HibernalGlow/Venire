import 'dart:convert';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  test(
    'local model request runs through generated FRB without Kotlin fallback',
    skip: library == null ? 'Set PTILO_RUST_LIB to a rebuilt library' : false,
    () async {
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      final requests = <Map<String, dynamic>>[];
      server.listen((request) async {
        expect(request.method, 'POST');
        expect(request.uri.path, '/v1/chat/completions');
        final body = jsonDecode(
          await utf8.decoder.bind(request).join(),
        ) as Map<String, dynamic>;
        requests.add(body);
        final text = (body['messages'] as List).last['content'];
        request.response.headers.contentType = ContentType.json;
        request.response.write(
          jsonEncode({
            'choices': [
              {
                'message': {'content': 'translated $text'},
              },
            ],
          }),
        );
        await request.response.close();
      });
      final kotlin = _NoKotlin();
      final transport = PtiloBackendRouter(
        rustTransport: PtiloRustFrbTransport(libraryPath: library),
        kotlinTransport: kotlin,
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      final request = {
        'provider': 'local_model',
        'baseUrl': 'http://127.0.0.1:${server.port}/v1',
        'model': 'test-model',
        'texts': ['one', 'two'],
        'target': 'ja',
      };
      expect(await client.translateTexts(request), [
        'translated one',
        'translated two',
      ]);
      expect(requests.map((entry) => entry['model']), [
        'test-model',
        'test-model',
      ]);
      final denied = await transport.invoke('translation.translate', {
        ...request,
        'baseUrl': 'https://example.org/v1',
      });
      expect(denied.backend, 'rust-frb-2.12.0');
      expect(denied.error?.code, 'INVALID_ARGUMENT');
      expect(kotlin.invocations, 0);
    },
  );

  test(
    'cloud providers return typed Rust errors without Kotlin fallback',
    skip: library == null ? 'Set PTILO_RUST_LIB to a rebuilt library' : false,
    () async {
      final kotlin = _NoKotlin();
      final transport = PtiloBackendRouter(
        rustTransport: PtiloRustFrbTransport(libraryPath: library),
        kotlinTransport: kotlin,
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
      addTearDown(transport.disconnect);
      for (final (params, code) in [
        (
          {'provider': 'index_translate', 'target': 'xx'},
          'TRANSLATION_UNSUPPORTED_LANGUAGE',
        ),
        (
          {'provider': 'baidu', 'appId': '', 'secret': 'dummy'},
          'TRANSLATION_CREDENTIALS',
        ),
        ({'provider': 'microsoft', 'key': ''}, 'TRANSLATION_CREDENTIALS'),
      ]) {
        final result = await transport.invoke('translation.translate', {
          'target': 'en',
          'texts': ['test'],
          ...params,
        });
        expect(result.backend, 'rust-frb-2.12.0');
        expect(result.error?.code, code);
        expect(result.error?.retryable, false);
      }
      expect(kotlin.invocations, 0);
    },
  );

  test(
    'public Index Translate returns a real translation without credentials',
    skip:
        library == null || Platform.environment['PTILO_TEST_LIVE_INDEX'] != '1'
        ? 'Set PTILO_RUST_LIB and opt in with PTILO_TEST_LIVE_INDEX=1'
        : false,
    () async {
      final kotlin = _NoKotlin();
      final transport = PtiloBackendRouter(
        rustTransport: PtiloRustFrbTransport(libraryPath: library),
        kotlinTransport: kotlin,
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
      addTearDown(transport.disconnect);
      final result = await PtiloCoreClient(transport: transport)
          .translateTexts({
            'provider': 'index_translate',
            'target': 'zh-CN',
            'texts': ['Hello, world!'],
          });
      expect(result.single, contains('世界'));
      expect(kotlin.invocations, 0);
    },
    timeout: const Timeout(Duration(seconds: 130)),
  );
}

final class _NoKotlin implements PtiloCoreTransport {
  int invocations = 0;
  @override
  bool get isConnected => false;
  @override
  String get transportName => 'denied-kotlin';
  @override
  Future<void> connect() async => fail('must not connect to Kotlin');
  @override
  Future<void> disconnect() async {}
  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    invocations++;
    return const PtiloBridgeResponse(id: 'kotlin', ok: false);
  }
}
