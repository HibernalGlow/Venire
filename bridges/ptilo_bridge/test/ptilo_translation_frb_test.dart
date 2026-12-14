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
    'Rust FRB splits, distributes and falls back only for a failed segment',
    skip: library == null ? 'Set PTILO_RUST_LIB to a rebuilt library' : false,
    () async {
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      final calls = <(String, String)>[];
      server.listen((request) async {
        final body = jsonDecode(await utf8.decoder.bind(request).join()) as Map;
        final model = body['model'] as String;
        final text = (body['messages'] as List).last['content'] as String;
        calls.add((model, text));
        request.response.headers.contentType = ContentType.json;
        if (text == 'second' && model == 'peer') {
          request.response.statusCode = 503;
        } else {
          request.response.write(
            jsonEncode({
              'choices': [
                {
                  'message': {'content': text.toUpperCase()},
                },
              ],
            }),
          );
        }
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
      final payload = <String, Object?>{
        'target': 'ja',
        'texts': ['first\n\nsecond', 'third'],
        'concurrency': 2,
        'segmentChars': 160,
        'parallelProviders': [0, 1],
        'providers': [
          for (final model in ['primary', 'peer'])
            {
              'provider': 'local_model',
              'baseUrl': 'http://127.0.0.1:${server.port}/v1',
              'model': model,
            },
        ],
      };
      final plan = await client.translateTextPlan(payload);
      expect(plan.texts, ['FIRST\n\nSECOND', 'THIRD']);
      expect(plan.providers, [0, 0]);
      expect(
        calls,
        unorderedEquals([
          ('primary', 'first'),
          ('peer', 'second'),
          ('primary', 'second'),
          ('primary', 'third'),
        ]),
      );
      expect(
        calls.indexOf(('peer', 'second')),
        lessThan(calls.indexOf(('primary', 'second'))),
      );
      final invalid = await transport.invoke('translation.translate', {
        ...payload,
        'concurrency': 9,
      });
      expect(invalid.backend, 'rust-frb-2.12.0');
      expect(invalid.error?.code, 'INVALID_ARGUMENT');
      expect(kotlin.invocations, 0);
    },
  );

  test(
    'detail policy round-trips through Rust settings export and import',
    skip: library == null || Platform.environment['PTILO_RUST_DB_PATH'] == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
    () async {
      final kotlin = _NoKotlin();
      final transport = PtiloBackendRouter(
        rustTransport: PtiloRustFrbTransport(libraryPath: library),
        kotlinTransport: kotlin,
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      const key = 'ptiloExtensions.detailTranslation';
      final policy = {
        'automatic': true,
        'engine': 'index_translate',
        'model': 'Index-Translate-9B',
        'fallbacks': ['google', 'local_model'],
        'parallel': ['local_model'],
        'concurrency': 4,
        'segmentChars': 320,
      };
      await client.setSetting(key, jsonEncode(policy));
      expect(jsonDecode((await client.getSetting(key))!), policy);
      final exported = await client.exportSettingsJson();
      expect(
        (jsonDecode(exported) as Map)['ptiloExtensions']['detailTranslation'],
        policy,
      );
      await client.setSetting(key, '{}');
      await client.importSettingsJson(exported);
      expect(jsonDecode((await client.getSetting(key))!), policy);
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
