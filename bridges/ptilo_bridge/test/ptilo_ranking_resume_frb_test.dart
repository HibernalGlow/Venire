import 'dart:convert';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'FRB collects from the saved provider and reads native media IDs back',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      final requests = <Uri>[];
      server.listen((request) async {
        requests.add(request.uri);
        request.response
          ..headers.contentType = ContentType.json
          ..write(
            jsonEncode([
              {
                'id': 42,
                'rating': 'g',
                'tag_string': 'example',
                'file_url': '/original.jpg',
              },
            ]),
          );
        await request.response.close();
      });
      const pid = 'site-ranking';
      await client.saveSearchPresetRust({
        'id': pid,
        'name': 'Example',
        'query': 'example',
        'providerId': 'danbooru',
      });
      final collected = await client.collectLocalRankingPresetRust(
        presetId: pid,
        sourceId: 'danbooru',
        credentials: {
          'customBaseUrl': 'http://127.0.0.1:${server.port}',
          'allowNsfw': true,
        },
      );
      expect(requests.single.path, '/posts.json');
      expect(requests.single.queryParameters['tags'], contains('example'));
      expect((collected['run'] as Map)['status'], 'COMPLETED');
      await transport.disconnect();
      final listed = await client.listLocalRankingWorksRust(presetId: pid);
      final item = (listed['items'] as List).single as Map;
      expect(item['sourceId'], 'danbooru');
      expect(item['nativeId'], '42');
      expect(item['originalUrl'], endsWith('/original.jpg'));
    },
    skip:
        library == null ||
            database == null ||
            !database.endsWith('/ranking-test.db')
        ? 'Requires PTILO_RUST_LIB and a disposable ranking-test.db'
        : false,
  );
  test(
    'FRB restores the old 1500-work boundary and rejects stale retries',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      const pid = 'test-ranking';
      Future<Map> rpc(String operation, Map<String, Object?> args) async {
        final result = await transport.invoke('local_ranking.run.$operation', {
          'presetId': pid,
          ...args,
        });
        expect(result.ok, isTrue, reason: result.error?.message);
        expect(result.backend, 'rust-frb-2.13.0');
        return (result.result as Map)['data'] as Map;
      }

      await client.saveSearchPresetRust({
        'id': pid,
        'name': 'test',
        'query': 'test',
      });
      final run = await rpc('begin', {
        'mode': 'BACKFILL',
        'unrestricted': true,
      });
      final id = run['id'] as String;
      final inserted = await Process.run('sqlite3', [
        database!,
        "INSERT INTO ptilo_preset_collected_works(presetId,workId,publishedAt,observedAt) "
            "VALUES ('$pid',1500,'2025-12-02',${run['startedAt']});",
      ]);
      expect(inserted.exitCode, 0, reason: inserted.stderr.toString());
      await rpc('checkpoint', {
        'runId': id,
        'newWorks': 1500,
        'checkpoint': {
          'anchorDay': '2026-12-13',
          'windows': [],
          'coverageIncomplete': true,
        },
      });
      await rpc('finish', {
        'runId': id,
        'status': 'PARTIAL',
        'reason': 'coverage_incomplete',
      });
      await transport.disconnect();
      final status = await client.localRankingRunStatusRust(pid);
      final pending = status['run'] as Map;
      expect(pending['autoResume'], true);
      expect(pending['checkpoint']['windows'][1]['to'], '2025-12-01');
      final resumed = await rpc('begin', {'autoResumeRunId': id});
      expect(resumed['checkpoint']['windows'][0]['from'], '2025-12-02');
      expect(resumed['id'], id);
      await rpc('pause_retry', {'runId': id, 'reason': 'network'});
      for (final action in ['pause', 'cancel']) {
        await client.controlLocalRankingRunRust(pid, action);
        final late = await client.collectLocalRankingPresetRust(
          presetId: pid,
          autoResumeRunId: id,
        );
        expect(late['skipped'], true);
        expect((late['run'] as Map)['retryAt'], isNull);
        expect(
          (late['run'] as Map)['status'],
          action == 'pause' ? 'PAUSED' : 'CANCELLED',
        );
      }
    },
    skip:
        library == null ||
            database == null ||
            !database.endsWith('/ranking-test.db')
        ? 'Requires PTILO_RUST_LIB and a disposable ranking-test.db'
        : false,
  );
}
