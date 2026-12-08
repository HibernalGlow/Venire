import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'original Ptilo downloads resolve through generated FRB in page order',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final root = Directory('${Directory.systemTemp.path}/ptilo_downloads');
      await root.create(recursive: true);
      final id = DateTime.now().microsecondsSinceEpoch;
      final original = File('${root.path}/${id}_p0.jpg');
      final partial = File('${root.path}/${id}_p1.png.part');
      addTearDown(() async {
        for (final file in [original, partial]) {
          if (await file.exists()) await file.delete();
        }
      });
      await original.writeAsBytes([1, 2, 3]);
      await partial.writeAsBytes([4, 5, 6]);
      const urls = [
        'https://example.test/original.jpg',
        'https://example.test/original.png',
      ];
      final response = await transport.invoke('download.local_pages', {
        'illustId': id,
        'pageUrls': urls,
      });
      expect(response.ok, isTrue, reason: response.error?.message);
      expect(response.backend, 'rust-frb-2.12.0');
      final client = PtiloCoreClient(transport: transport);
      expect(await client.findDownloadedIllustrationPages(id, urls), [
        original.path,
        null,
      ]);
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
  );
  final qaHome = Platform.environment['PTILO_FREYA_QA_HOME'];
  test(
    'generated FRB plans and reuses the same Freya pages as the Rossi queue',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      const id = 42;
      const urls = [
        'https://i.pximg.net/42_p0.jpg',
        'https://i.pximg.net/42_p1.png',
      ];
      final root = '$qaHome/.freya/shared/downloads/pixiv/42';
      final params = {'illustId': id, 'pageUrls': urls};
      final plan = await transport.invoke('download.shared_paths', params);
      expect(plan.ok, isTrue, reason: plan.error?.message);
      expect(plan.backend, 'rust-frb-2.12.0');
      final originals = [
        for (final name in ['42_p0.jpg', '42_p1.png']) '$root/$name',
      ];
      final envelope = plan.result! as Map;
      expect((envelope['data'] as Map)['pages'], originals);
      // Seed a page in the exact format published by Rossi, with the next page
      // still staging. The shared downloader must not fetch page zero again.
      await File(originals[0]).writeAsBytes([1, 2, 3]);
      await File('${originals[1]}.part').writeAsBytes([9]);
      final reuse = await transport.invoke('download.shared_page', {
        'illustId': id,
        'pageIndex': 0,
        'mediaUrl': urls[0],
      });
      expect(reuse.ok, isTrue, reason: reuse.error?.message);
      final result = (reuse.result! as Map)['data'] as Map;
      expect(result['path'], originals[0]);
      expect(result['downloadedBytes'], 3);
      expect(
        await PtiloCoreClient(transport: transport)
            .findDownloadedIllustrationPages(id, urls),
        [originals[0], null],
      );
    },
    skip: library == null || database == null || qaHome == null
        ? 'Set PTILO_RUST_LIB, PTILO_RUST_DB_PATH and PTILO_FREYA_QA_HOME with an isolated HOME'
        : false,
  );
}
