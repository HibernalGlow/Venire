import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'generated FRB filters the local preset before taking pages',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      const preset = 'test-ranking-pages';
      final initial = await transport.invoke('local_ranking.list', {
        'presetId': preset,
      });
      expect(initial.backend, 'rust-frb-2.12.0');
      expect(initial.ok, isTrue);
      final seed = await Process.run('sqlite3', [
        database!,
        '''WITH RECURSIVE ids(i) AS (
          SELECT 1 UNION ALL SELECT i+1 FROM ids WHERE i < 2000
        )
        INSERT INTO ptilo_preset_collected_works(presetId, workId, bookmarks, tagsJson)
        SELECT '$preset', i, 2001-i, CASE WHEN i > 1800 THEN '["tail"]' ELSE '[]' END
        FROM ids;''',
      ]);
      expect(seed.exitCode, 0, reason: seed.stderr.toString());
      final ids = <int>[];
      for (final offset in [0, 80, 160]) {
        final page = await client.listLocalRankingWorksRust(
          presetId: preset,
          offset: offset,
          limit: 80,
          collectionFilter: const {'tag': 'tail'},
        );
        expect(page['collectedCount'], 2000);
        expect(page['totalCount'], 200);
        for (final row in (page['items'] as List).cast<Map>()) {
          ids.add(row['id'] as int);
        }
      }
      expect(ids, List.generate(200, (i) => 1801 + i));
    },
    skip: library == null || database == null || File(database).existsSync()
        ? 'Requires PTILO_RUST_LIB and a new isolated PTILO_RUST_DB_PATH'
        : false,
  );
}
