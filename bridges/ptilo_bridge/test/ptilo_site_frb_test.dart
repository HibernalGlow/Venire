import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'site snapshot and per-task media origins survive FRB reconnect',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      final client = PtiloCoreClient(transport: transport);
      final root = await Directory.systemTemp.createTemp('ptilo-site-frb-');
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() async {
        await server.close(force: true);
        await transport.disconnect();
        await root.delete(recursive: true);
      });
      final received = <String, String?>{};
      server.listen((request) async {
        final path = request.uri.path;
        received[path] = request.headers.value(HttpHeaders.refererHeader);
        request.response
          ..contentLength = 4
          ..add([1, 2, 3, 4]);
        await request.response.close();
      });
      final base = 'http://127.0.0.1:${server.port}';
      final saved = await client.collectLocalPool(
        poolId: '',
        engine: 'gelbooru',
        sourceId: 'gelbooru',
        snapshot: const {
          'query': 'sky',
          'name': 'sky',
          'scope': {'sort': 'score_desc'},
        },
        items: [
          for (final id in ['41', '12', '41'])
            {
              'nativeId': id,
              'tagGroups': {
                'artist': ['painter'],
              },
            },
        ],
      );
      expect(saved['collectedCount'], 2);
      expect(saved['artworkCount'], 2);
      final queried = await transport.invoke('pool.query', {
        'poolId': saved['poolId'],
      });
      expect(queried.backend, 'rust-frb-2.13.0');
      expect((queried.result as Map)['nativeIds'], ['41', '12']);
      const gel = 'https://gelbooru.com/';
      const dan = 'https://danbooru.donmai.us/';
      final single = await client.enqueueAndExecuteExternalDownload(
        sourceId: 'gelbooru',
        nativeId: '41',
        title: 'test',
        mediaUrl: '$base/41.jpg',
        rootDir: root.path,
        mediaHeaders: const {'Referer': gel},
      );
      expect(await File(single['destFilePath'] as String).readAsBytes(), [
        1,
        2,
        3,
        4,
      ]);
      final cacheRoot = Directory(
        '${Directory.systemTemp.path}${Platform.pathSeparator}ptilo-image-cache',
      );
      await cacheRoot.create(recursive: true);
      final cachedImage = File(
        '${cacheRoot.path}${Platform.pathSeparator}frb-cache-${DateTime.now().microsecondsSinceEpoch}.png',
      );
      await cachedImage.writeAsBytes([9, 8, 7, 6]);
      final reused = await client.enqueueAndExecuteExternalDownload(
        sourceId: 'gelbooru',
        nativeId: 'cached-42',
        title: 'cached test',
        mediaUrl: '$base/cache.jpg',
        rootDir: root.path,
        mediaHeaders: const {'Referer': gel},
        existingCachePath: cachedImage.path,
      );
      expect(reused['cacheReused'], true);
      expect(await File(reused['destFilePath'] as String).readAsBytes(), [
        9,
        8,
        7,
        6,
      ]);
      final cacheMiss = await client.enqueueAndExecuteExternalDownload(
        sourceId: 'gelbooru',
        nativeId: 'cache-miss-43',
        title: 'cache miss test',
        mediaUrl: '$base/cache-miss.jpg',
        rootDir: root.path,
        mediaHeaders: const {'Referer': gel},
        existingCachePath: '${cachedImage.path}.missing',
      );
      expect(cacheMiss['cacheReused'], false);
      expect(await File(cacheMiss['destFilePath'] as String).readAsBytes(), [
        1,
        2,
        3,
        4,
      ]);
      final batch = await client.executeBulkDownloadBatchRust(
        rootDir: root.path,
        maxTasks: 1,
        items: [
          for (final (source, id, origin) in [
            ('gelbooru', '12', gel),
            ('danbooru', '11', dan),
          ])
            {
              'sourceId': source,
              'nativeId': id,
              'mediaUrl': '$base/$id.jpg',
              'mediaHeaders': {'Referer': origin},
            },
        ],
      );
      expect(batch['completed'], 1);
      await transport.disconnect();
      final resumed = await client.executeBulkDownloadBatchRust(maxTasks: 1);
      expect(resumed['completed'], 1);
      expect(received, {
        '/41.jpg': gel,
        '/12.jpg': gel,
        '/11.jpg': dan,
        '/cache-miss.jpg': gel,
      });
      await cachedImage.delete();
    },
    skip: library == null || database == null || File(database).existsSync()
        ? 'Set PTILO_RUST_LIB and a fresh disposable PTILO_RUST_DB_PATH'
        : false,
  );
}
