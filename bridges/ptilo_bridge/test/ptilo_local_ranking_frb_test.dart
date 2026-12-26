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
      expect(initial.backend, 'rust-frb-2.13.0');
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
  test(
    'multi-site presets persist and page by site without losing equal IDs',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      const id = 'test-mixed';
      await client.saveSearchPresetRust({
        'id': id,
        'name': 'Night sky',
        'query': 'night sky',
        'providerId': 'pixiv',
        'providerIds': ['pixiv', 'danbooru', 'gelbooru'],
      });
      final seed = await Process.run('sqlite3', [
        database!,
        """INSERT INTO ptilo_preset_collected_works(presetId,workId,bookmarks) VALUES
        ('$id',1,4),('$id',2,8),('$id',3,1);
      INSERT INTO ptilo_preset_site_works(presetId,sourceId,nativeId,summary,observedAt) VALUES
        ('$id','danbooru','1','{"nativeId":"1","sourceId":"danbooru","totalBookmarks":80}',1),
        ('$id','gelbooru','1','{"nativeId":"1","sourceId":"gelbooru","totalBookmarks":30}',1);""",
      ]);
      expect(seed.exitCode, 0, reason: seed.stderr.toString());
      final listed = await client.listSearchPresetsRust();
      final preset = (listed['items'] as List).cast<Map>().singleWhere(
        (p) => p['id'] == id,
      );
      expect(preset['query'], 'night sky');
      expect(preset['providerIds'], ['pixiv', 'danbooru', 'gelbooru']);
      expect(preset['collectedCount'], 5);
      final items = <String>[];
      for (final offset in [0, 2, 4]) {
        final page = await client.listLocalRankingWorksRust(
          presetId: id,
          sourceId: 'all_prisma',
          limit: 2,
          offset: offset,
        );
        for (final item in (page['items'] as List).cast<Map>()) {
          items.add(
            '${item["sourceId"] ?? "pixiv"}-${item["nativeId"] ?? item["id"]}',
          );
        }
      }
      expect(items, [
        'pixiv-2',
        'danbooru-1',
        'gelbooru-1',
        'pixiv-1',
        'pixiv-3',
      ]);
      final single = await client.listLocalRankingWorksRust(presetId: id);
      expect(single['totalCount'], 3);
      final filtered = await client.listLocalRankingWorksRust(
        presetId: id,
        sourceId: 'all_prisma',
        minBookmarks: 5,
      );
      expect(filtered['totalCount'], 3);
      final cleared = await client.clearLocalRankingPresetRust(
        id,
        sourceId: 'gelbooru',
      );
      expect(cleared['presetTotal'], 4);
      expect(
        (await client.listLocalRankingWorksRust(
          presetId: id,
          sourceId: 'danbooru',
        ))['totalCount'],
        1,
      );
    },
    skip: library == null || database == null || File(database).existsSync()
        ? 'Requires PTILO_RUST_LIB and a new isolated PTILO_RUST_DB_PATH'
        : false,
  );
}
