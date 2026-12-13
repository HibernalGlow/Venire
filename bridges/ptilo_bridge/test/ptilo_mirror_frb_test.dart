import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final path = Platform.environment['PTILO_RUST_DB_PATH'];
  final reopen = Platform.environment['PTILO_MIRROR_REOPEN'] == '1';
  test(
    'mirror uses FRB, separates shelves and persists the completed count',
    () async {
      expect(File(path!).existsSync(), reopen);
      final transport = PtiloRustFrbTransport(libraryPath: library);
      final client = PtiloCoreClient(transport: transport);
      addTearDown(client.disconnect);
      await client.connect();
      expect(
        PtiloBackendRoutingConfig.singleRustFirst.isRustOnly('mirror.sync'),
        isTrue,
      );
      Future<void> rpc(
        String op, [
        Map<String, Object?> params = const {},
      ]) async {
        final response = await transport.invoke('mirror.$op', params);
        expect(response.backend, 'rust-frb-2.12.0');
        expect(response.ok, isTrue);
      }

      if (!reopen) {
        await rpc('sync_begin', {'mode': 'full'});
        await rpc('sync_page', {
          'items': [
            for (int id = 1; id <= 30; id++) {'id': id},
          ],
          'nextBookmarkId': 99,
        });
        final partial = await client.getBookmarkMirrorState();
        expect(partial['status'], 'SYNCING');
        expect(partial['scannedCount'], 30);
        expect(partial['firstCompletedAt'], 0);
        await rpc('sync_page', {
          'items': [
            {'id': 31, 'title': 'Tail'},
          ],
        });
        await rpc('sync_finish', {'complete': true});
      }
      final state = await client.getBookmarkMirrorState();
      expect(state['totalCount'], 31);
      expect(state['status'], 'READY');
      expect(state['firstCompletedAt'], greaterThan(0));
      final rows = await client.queryBookmarkMirror(
        filter: {'keyword': 'tail'},
      );
      expect((rows['items'] as List).single['targetId'], 31);
      expect(
        (await client.getBookmarkMirrorState(
          shelfKey: 'illust_private',
        ))['totalCount'],
        0,
      );
    },
    skip: library == null || path == null || !path.endsWith('/mirror-test.db')
        ? 'Use a new temporary mirror-test.db and PTILO_RUST_LIB'
        : false,
  );
}
