import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];

  test(
    'settings.set routes the next external-site request through its direct profile',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      final client = PtiloCoreClient(transport: transport);
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      final received = Completer<String>();
      server.listen((request) async {
        if (!received.isCompleted) received.complete(request.uri.toString());
        request.response
          ..statusCode = HttpStatus.ok
          ..write('[]');
        await request.response.close();
      });

      addTearDown(() async {
        await server.close(force: true);
        await transport.disconnect();
      });

      try {
        await client.setSetting(
          'network.sitePolicies',
          jsonEncode({
            'danbooru': {
              'sourceId': 'danbooru',
              'mode': 'rust_rhttp_direct',
              'enableDoh': false,
              'enableEch': false,
              'enableSniBypass': false,
              'dohEndpoint': 'https://cloudflare-dns.com/dns-query',
              'proxyUrl': null,
              'hostOverrides': <String, Object>{},
              'connectTimeoutMs': 10000,
              'readTimeoutMs': 20000,
            },
          }),
        );
        final result = await client.searchExternalSiteRust(
          engine: 'danbooru',
          sourceId: 'danbooru',
          baseUrl: 'http://127.0.0.1:${server.port}',
          proxyUrl: 'http://127.0.0.1:1',
        );

        expect(result['items'], isEmpty);
        expect(await received.future, startsWith('/posts.json?'));
        expect(await client.getSetting('network.sitePolicies'), contains('danbooru'));
      } finally {
        await client.setSetting('network.sitePolicies', '{}');
      }
    },
    skip: library == null || database == null || File(database).existsSync()
        ? 'Set PTILO_RUST_LIB and a fresh disposable PTILO_RUST_DB_PATH'
        : false,
  );
}
