import 'dart:async';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library =
      Platform.environment['PTILO_RUST_LIB'] ??
      PtiloDaemonLocator.locateRustLibrary();
  group(
    'Ptilo generated FRB runtime',
    skip: library == null ? 'Build the Ptilo Rust library first' : false,
    () {
      late PtiloRustFrbTransport transport;

      setUp(() {
        transport = PtiloRustFrbTransport(libraryPath: library);
      });
      tearDown(() => transport.disconnect());

      test(
        'the default factory hits FRB rather than the Kotlin fallback',
        () async {
          final fallback = _UnexpectedFallback();
          final selected = PtiloDaemonLocator.createSingleRustTransport(
            legacyKotlinFallback: fallback,
          );
          addTearDown(selected.disconnect);
          await selected.connect();
          expect(fallback.isConnected, isFalse);
          final response = await selected.invoke('search.parse_smart_route', {
            'input': 'https://www.pixiv.net/artworks/42',
          });
          expect(response.ok, isTrue, reason: response.error?.message);
          expect(response.backend, 'rust-frb-2.13.0');
          expect(fallback.invocations, 0);
        },
      );

      test(
        'Quick Review load hits generated FRB with no Kotlin call',
        () async {
          final fallback = _UnexpectedFallback();
          final selected = PtiloBackendRouter(
            kotlinTransport: fallback,
            rustTransport: transport,
            config: PtiloBackendRoutingConfig.singleRustFirst,
          );
          final response = await selected.invoke('quick_review.load', {
            'accountId': 900719925474,
          });
          expect(response.backend, 'rust-frb-2.13.0');
          expect(response.ok, isTrue, reason: response.error?.message);
          final loaded = (response.result as Map)['data'] as Map;
          expect(loaded['accountId'], 900719925474);
          expect(loaded, contains('state'));
          expect(fallback.invocations, 0);
        },
      );

      test(
        'Quick Review opens two batches beyond 500 read entries with real FRB',
        () async {
          // Run against an explicitly isolated database; never seed user history.
          final fallback = _UnexpectedFallback();
          final selected = PtiloBackendRouter(
            kotlinTransport: fallback,
            rustTransport: transport,
            config: PtiloBackendRoutingConfig.singleRustFirst,
          );
          final client = PtiloCoreClient(transport: selected);
          const oldest = 900000001;
          const batchItems = 12;
          const alreadyRead = 520;
          for (var i = 0; i < batchItems + alreadyRead; i++) {
            final id = oldest + i;
            final history = await selected.invoke('history.add', {
              'workId': id,
              'title': 'Quick Review fixture $id',
            });
            expect(history.ok, isTrue, reason: history.error?.message);
            expect(history.backend, 'rust-frb-2.13.0');
          }
          await client.saveQuickReviewStateRust(
            accountId: 0,
            state: {
              'statuses': {
                for (var i = batchItems; i < batchItems + alreadyRead; i++)
                  '${oldest + i}': 'read',
              },
            },
          );
          const key = 'ptiloExtensions.completeBatchAdvances';
          await client.setSetting(key, 'true');
          await client.quickReviewSavePreferencesRust(
            preferences: {
              'batchSize': 6,
              'source': 'history',
              'filterRead': true,
            },
          );
          final first = await client.quickReviewStartRust(refresh: true);
          expect(first['error'], isNull);
          final firstIds = (first['currentBatch'] as Map)['workIds'] as List;
          expect(firstIds, hasLength(6));
          expect(first['works'], hasLength(6));

          await selected.disconnect();
          await selected.connect();
          expect(await client.getSetting(key), 'true');
          expect(
            await client.exportSettingsJson(),
            contains('"completeBatchAdvances": true'),
          );
          final loaded = await client.loadQuickReviewStateRust();
          expect(
            (loaded['state'] as Map)['preferences'],
            containsPair('batchSize', 6),
          );
          await client.quickReviewMarkBatchReadRust();
          final next = await client.quickReviewAdvanceRust();
          expect(next['error'], isNull);
          final nextIds = (next['currentBatch'] as Map)['workIds'] as List;
          expect(nextIds, hasLength(6));
          expect(next['works'], hasLength(6));
          expect(nextIds.toSet().intersection(firstIds.toSet()), isEmpty);
          expect(
            [...firstIds, ...nextIds],
            unorderedEquals([
              for (var i = 0; i < batchItems; i++) '${oldest + i}',
            ]),
          );
          final advanced = await client.loadQuickReviewStateRust();
          expect(
            (advanced['state'] as Map)['statuses'],
            containsPair(firstIds.first, 'read'),
          );
          await selected.disconnect();
          await selected.connect();
          final undo = await client.quickReviewUndoRust();
          expect(undo['undone'], isTrue);
          expect(undo['currentBatch'], first['currentBatch']);
          expect(undo['canGoNextSavedBatch'], isTrue);
          final restored = await client.loadQuickReviewStateRust();
          expect(undo['state'], restored['state']);
          final statuses = (restored['state'] as Map)['statuses'] as Map;
          for (final id in firstIds) {
            expect(statuses[id], 'unread');
          }
          expect(statuses['${oldest + batchItems}'], 'read');
          expect(
            (await client.quickReviewAdvanceRust())['currentBatch'],
            next['currentBatch'],
          );
          expect((await client.quickReviewUndoRust())['undone'], isFalse);
          expect(fallback.invocations, 0);
        },
        skip: (Platform.environment['PTILO_RUST_DB_PATH'] ?? '').isEmpty
            ? 'Set PTILO_RUST_DB_PATH to a disposable test database'
            : false,
      );

      test(
        'recommendation history is handled by real FRB and never falls back',
        () async {
          const account = 900719925475;
          final fallback = _UnexpectedFallback();
          final selected = PtiloBackendRouter(
            kotlinTransport: fallback,
            rustTransport: transport,
            config: PtiloBackendRoutingConfig.singleRustFirst,
          );
          final client = PtiloCoreClient(transport: selected);
          final saved = await selected.invoke('auth.save_session', {
            'userId': account,
            'userName': 'Recommendation test',
            'accessToken': 'fixture',
            'refreshToken': 'fixture',
          });
          expect(saved.ok, isTrue, reason: saved.error?.message);
          addTearDown(
            () => selected.invoke('auth.remove', {'userId': account}),
          );
          final batch = await client.recommendationHistory(
            account,
            'save_page',
            {
              'recommendationType': 'novel',
              'items': [
                {'id': 12, 'title': 'Saved novel', 'textLength': 400},
              ],
            },
          );
          const cloudBatch = 'cloud-novel-references';
          final createdAt = (batch['createdAt'] as int) + 1;
          await client.recommendationHistory(account, 'merge_archive', {
            'archive': {
              'batches': [
                {
                  'id': cloudBatch,
                  'type': 'novel',
                  'createdAt': createdAt,
                  'updatedAt': createdAt,
                  'works': [42],
                },
              ],
            },
          });
          final listed = await client.listRecommendationHistory(
            account,
            types: [PtiloRecommendationType.novel],
          );
          expect(listed.entries.map((entry) => entry.batch.id), [
            cloudBatch,
            batch['id'],
          ]);
          final restored = await client.loadRecommendationFeed(
            accountId: account,
            type: PtiloRecommendationType.novel,
          );
          expect(restored.batchId, batch['id']);
          expect(restored.items.single['title'], 'Saved novel');
          expect(restored.nextOffset, isNull);
          final blocked = await selected.invoke(
            'recommendation_history.detail',
            {'accountId': account + 1, 'batchId': batch['id']},
          );
          expect(blocked.ok, isFalse);
          expect(blocked.backend, 'rust-frb-2.13.0');
          expect(fallback.invocations, 0);
        },
      );

      test(
        'preserves response IDs, success and error shape across reconnect',
        () async {
          await transport.connect();
          expect(transport.isConnected, isTrue);
          final responses = await Future.wait([
            transport.invoke('system.ping'),
            transport.invoke('media.fetch_image'), // Missing required URL.
            transport.invoke('system.capabilities'),
          ]);
          expect(responses.map((r) => r.id), ['frb_1', 'frb_2', 'frb_3']);
          expect(responses.map((r) => r.ok), [true, false, true]);
          expect(responses.map((r) => r.backend).toSet(), {'rust-frb-2.13.0'});
          expect(responses[1].error?.code, 'VENDOR_PIXIV_ERROR');

          await transport.disconnect();
          expect(transport.isConnected, isFalse);
          final afterReconnect = await transport.invoke('system.ping');
          expect(afterReconnect.id, 'frb_4');
          expect(afterReconnect.result, responses.first.result);
          expect(transport.isConnected, isTrue);
        },
      );

      test(
        'slow native image fetch leaves caller and foreground RPC responsive',
        () async {
          final cache = await Directory.systemTemp.createTemp(
            'ptilo-worker-test-',
          );
          final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
          final requestStarted = Completer<void>();
          final allowResponse = Completer<void>();
          server.listen((request) async {
            requestStarted.complete();
            // Leave the native call blocked until the caller tests responsiveness.
            await allowResponse.future.timeout(
              const Duration(seconds: 4),
              onTimeout: () {},
            );
            try {
              request.response.add([1, 2, 3, 4]);
              await request.response.close();
            } on SocketException {
              // The server may be closed by the test's failure cleanup.
            }
          });
          final pending = transport.invoke('media.fetch_image', {
            'url': 'http://127.0.0.1:${server.port}/test.jpg',
            'cacheDir': cache.path,
          });
          try {
            await requestStarted.future.timeout(const Duration(seconds: 3));
            // This request completes while Rust is still waiting on the image.
            final ping = await transport
                .invoke('system.ping')
                .timeout(const Duration(seconds: 2));
            expect(ping.ok, isTrue, reason: ping.error?.message);
            expect(allowResponse.isCompleted, isFalse);

            // Disconnect does not close the shared FRB engine mid-request.
            final disconnected = transport.disconnect();
            expect(transport.isConnected, isFalse);
            allowResponse.complete();
            final image = await pending.timeout(const Duration(seconds: 3));
            expect(image.ok, isTrue, reason: image.error?.message);
            final payload = image.result as Map<String, Object?>;
            expect(await File(payload['path'] as String).readAsBytes(), [
              1,
              2,
              3,
              4,
            ]);
            await disconnected;
          } finally {
            if (!allowResponse.isCompleted) allowResponse.complete();
            await server.close(force: true);
            await transport.disconnect();
            await cache.delete(recursive: true);
          }
        },
      );
    },
  );
}

final class _UnexpectedFallback implements PtiloCoreTransport {
  int invocations = 0;
  @override
  bool isConnected = false;
  @override
  String get transportName => 'unexpected-kotlin-fallback';
  @override
  Future<void> connect() async => isConnected = true;
  @override
  Future<void> disconnect() async => isConnected = false;
  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    invocations++;
    throw StateError('Unexpected fallback for $method');
  }
}
