import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final db = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'FRB manages the external image directory independently',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      final dir = await Directory.systemTemp.createTemp('ptilo-cache-frb-');
      addTearDown(() => dir.delete(recursive: true));
      final path = dir.path;
      await File('$path/a.png').writeAsBytes(List.filled(1024, 1));
      await File('$path/b.png').writeAsBytes(List.filled(1024, 2));
      final stats = await client.getImageCacheStatsRust(cacheDir: path);
      expect(stats['fileCount'], 2);
      expect(stats['totalBytes'], 2048);
      final pruned = await client.pruneImageCacheRust(
        maxBytes: 1024,
        cacheDir: path,
      );
      expect(pruned['removedFiles'], 1);
      await client.clearImageCacheRust(cacheDir: path);
      expect(await dir.list().isEmpty, isTrue);
    },
    skip: library == null || db == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
  );
  final urls = (Platform.environment['PTILO_TEST_IMAGE_URLS'] ?? '')
      .split(',')
      .map((s) => s.trim())
      .where((s) => s.isNotEmpty)
      .toList();
  test(
    'direct concurrent images complete and then hit disk cache',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      final dir = await Directory.systemTemp.createTemp('ptilo-img-');
      addTearDown(() => dir.delete(recursive: true));
      await client.setSetting('network.directConnect', 'true');
      await client.setSetting('network.bypassSystemProxy', 'true');
      for (final cached in [false, true]) {
        final time = Stopwatch()..start();
        await Future.wait(
          urls.asMap().entries.map((entry) async {
            final result = await transport.invoke('media.fetch_image', {
              'url': entry.value,
              'cacheDir': dir.path,
            });
            expect(result.ok, isTrue, reason: result.error?.message);
            expect(result.backend, 'rust-frb-2.12.0:direct');
            final data = result.result as Map;
            expect(data['cached'], cached);
            final bytes = await File(data['path'] as String).length();
            expect(bytes, greaterThan(0));
            stdout.writeln(
              'Image ${entry.key + 1} ${time.elapsedMilliseconds}ms bytes=$bytes cached=$cached',
            );
          }),
        );
      }
    },
    timeout: const Timeout(Duration(minutes: 3)),
    skip: library == null || db == null || urls.isEmpty
        ? 'Set PTILO_TEST_IMAGE_URLS, PTILO_RUST_LIB and a disposable PTILO_RUST_DB_PATH'
        : false,
  );
}
