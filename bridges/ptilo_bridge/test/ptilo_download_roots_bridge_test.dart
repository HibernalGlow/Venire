import 'package:ptilo_bridge/src/ptilo_backend_router.dart';
import 'package:ptilo_bridge/src/ptilo_bridge_models.dart';
import 'package:ptilo_bridge/src/ptilo_core_client.dart';
import 'package:ptilo_bridge/src/ptilo_core_client_download_roots_ext.dart';
import 'package:ptilo_bridge/src/ptilo_core_transport.dart';
import 'package:test/test.dart';

final class _RecordingTransport implements PtiloCoreTransport {
  final List<(String, Map<String, Object?>)> calls = [];
  PtiloBridgeResponse Function(String method, Map<String, Object?> params)?
  handler;

  @override
  String get transportName => 'recording';

  @override
  bool get isConnected => true;

  @override
  Future<void> connect() async {}

  @override
  Future<void> disconnect() async {}

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    calls.add((method, params));
    return handler?.call(method, params) ??
        const PtiloBridgeResponse(
          id: '1',
          ok: true,
          result: {'ok': true, 'data': {}},
        );
  }
}

void main() {
  test('routing config keeps download.roots/migration/nomedia rust-only', () {
    const cfg = PtiloBackendRoutingConfig.singleRustFirst;
    expect(cfg.isRustOnly('download.roots.get'), isTrue);
    expect(cfg.isRustOnly('download.roots.register'), isTrue);
    expect(cfg.isRustOnly('download.migration.plan'), isTrue);
    expect(cfg.isRustOnly('download.migration.execute'), isTrue);
    expect(cfg.isRustOnly('download.nomedia.list'), isTrue);
    expect(cfg.isRustOnly('download.nomedia.set'), isTrue);
  });

  test('client roundtrips roots, migration plan/execute, and nomedia RPCs', () async {
    final transport = _RecordingTransport();
    final client = PtiloCoreClient(transport: transport);

    transport.handler = (method, params) {
      return switch (method) {
        'download.roots.get' ||
        'download.roots.register' ||
        'download.roots.set_active' ||
        'download.roots.set_delivery_mode' ||
        'download.roots.set_android_unified' ||
        'download.roots.update_health' => const PtiloBridgeResponse(
          id: '1',
          ok: true,
          result: {
            'ok': true,
            'data': {
              'registry': {
                'version': 1,
                'deliveryMode': 'direct_visible',
                'androidUnifiedDownloads': true,
                'roots': [
                  {
                    'rootId': 'visible_main',
                    'label': 'Downloads/Freya',
                    'kind': 'fs_path',
                    'location': '/Users/tester/Downloads/Freya',
                    'isActive': true,
                    'fileCount': 12,
                    'permissionOk': true,
                    'lastSeenAtMs': 1700000000000,
                  },
                ],
              },
              'defaultVisibleRoot': '/Users/tester/Downloads/Freya',
              'legacyDownloadsDir': '/Users/tester/.freya/shared/downloads',
              'androidMediaStoreTargets': {
                'image': 'Download/Freya/ptilo',
                'video': 'Download/Freya/ptilo',
                'document': 'Download/Freya/ptilo',
              },
            },
          },
        ),
        'download.migration.plan' => const PtiloBridgeResponse(
          id: '1',
          ok: true,
          result: {
            'ok': true,
            'data': {
              'plan': {
                'sourceDir': '/Users/tester/.freya/shared/downloads',
                'targetRootId': 'visible_main',
                'targetDir': '/Users/tester/Downloads/Freya',
                'fileCount': 2,
                'totalBytes': 4096,
                'skippedMissingCount': 0,
                'conflictCount': 0,
                'items': [],
              },
            },
          },
        ),
        'download.migration.execute' => const PtiloBridgeResponse(
          id: '1',
          ok: true,
          result: {
            'ok': true,
            'data': {
              'report': {
                'planFileCount': 2,
                'migratedCount': 2,
                'resumedSkippedCount': 0,
                'deletedSourceCount': 2,
                'failedCount': 0,
                'bytesCopied': 4096,
                'failedItems': {},
                'completed': true,
              },
            },
          },
        ),
        'download.nomedia.list' => const PtiloBridgeResponse(
          id: '1',
          ok: true,
          result: {
            'ok': true,
            'data': {
              'entries': [
                {
                  'path': '/Users/tester/.freya',
                  'role': 'app_data',
                  'locked': true,
                  'hasNomedia': true,
                  'desiredHidden': true,
                },
                {
                  'path': '/Users/tester/Downloads/Freya',
                  'role': 'downloads',
                  'locked': false,
                  'hasNomedia': false,
                  'desiredHidden': false,
                },
              ],
            },
          },
        ),
        'download.nomedia.set' => const PtiloBridgeResponse(
          id: '1',
          ok: true,
          result: {
            'ok': true,
            'data': {
              'result': {
                'path': '/Users/tester/Downloads/Freya',
                'role': 'downloads',
                'hidden': true,
                'changed': true,
                'needsMediaRescan': true,
              },
            },
          },
        ),
        _ => const PtiloBridgeResponse(
          id: '1',
          ok: false,
          error: PtiloBridgeError(code: 'UNEXPECTED', message: 'unexpected'),
        ),
      };
    };

    final snap = await client.registerDownloadRoot(
      rootId: 'visible_main',
      location: '/Users/tester/Downloads/Freya',
      label: 'Downloads/Freya',
    );
    expect(snap.activeRoot?.rootId, 'visible_main');
    expect(snap.androidUnifiedDownloads, isTrue);
    expect(snap.androidMediaStoreTargets['image'], 'Download/Freya/ptilo');

    final plan = await client.planDownloadMigration(
      targetRootId: 'visible_main',
      deleteSourceAfterVerify: true,
    );
    expect(plan.fileCount, 2);
    expect(plan.totalBytes, 4096);

    final report = await client.executeDownloadMigration(
      targetRootId: 'visible_main',
      deleteSourceAfterVerify: true,
    );
    expect(report.completed, isTrue);
    expect(report.migratedCount, 2);
    expect(report.deletedSourceCount, 2);

    final entries = await client.listNomediaEntries();
    expect(entries.length, 2);
    expect(entries.first.locked, isTrue);

    final toggle = await client.setDirectoryNomedia(
      path: '/Users/tester/Downloads/Freya',
      hidden: true,
    );
    expect(toggle.needsMediaRescan, isTrue);
    expect(toggle.hidden, isTrue);
  });
}
