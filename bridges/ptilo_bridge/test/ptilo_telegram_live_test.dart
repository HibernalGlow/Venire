import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

/// Explicit opt-in only. Use an existing, authorized Ptilo project database.
/// Never print peers, queries, message content, file paths or account data.
void main() {
  final db = Platform.environment['PTILO_TELEGRAM_LIVE_DB'];
  final library = Platform.environment['PTILO_RUST_LIB'];
  test(
    'authorized Telegram search and history via generated FRB',
    () async {
      if (db == null ||
          !File(db).existsSync() ||
          library == null ||
          !File(library).existsSync()) {
        fail('An existing Ptilo database and built Rust library are required');
      }
      final temp = Directory.systemTemp.createTempSync('ptilo-live-cache-');
      addTearDown(() => temp.deleteSync(recursive: true));
      final client = PtiloCoreClient(
        transport: PtiloBackendRouter(
          kotlinTransport: LoopbackPtiloTransport(),
          rustTransport: PtiloRustFrbTransport(
            libraryPath: library,
            prepareHost: () async => (cacheDir: temp.path, storageSpec: db),
          ),
          config: PtiloBackendRoutingConfig.singleRustFirst,
        ),
      );
      addTearDown(client.disconnect);
      final status = await client.telegramStatus();
      expect(status['authenticated'] == true, isTrue, reason: 'Login required');
      final chats = await client.telegramSearchChats('Telegram', limit: 3);
      final messages = await client.telegramSearchMessages(
        'Telegram',
        limit: 3,
      );
      List<dynamic> items(Map<String, Object?> page) {
        final values = page['items'];
        if (values is! List) fail('Missing result list');
        return values;
      }

      final peers = items(chats);
      final hits = items(messages);
      expect(peers.length, inInclusiveRange(1, 3));
      expect(peers.every((item) => item is Map && item['id'] is int), isTrue);
      // A newly created account may have no messages containing the query.
      expect(hits.length, inInclusiveRange(0, 3));
      expect(
        hits.every(
          (item) =>
              item is Map &&
              item['id'] is int &&
              item['chatId'] is int &&
              item['text'] is String,
        ),
        isTrue,
      );
      final dialogs = items(await client.telegramChats(limit: 100));
      final saved = dialogs.whereType<Map<String, Object?>>().where(
        (d) => d['kind'] == 'saved',
      );
      if (saved.length != 1 || saved.single['id'] is! int) {
        fail('Saved Messages not found in recent dialogs');
      }
      final id = saved.single['id'] as int;
      final history = items(await client.telegramHistory(id, limit: 2));
      expect(history.length, inInclusiveRange(0, 2));
      expect(history.every((m) => m is Map && m['chatId'] == id), isTrue);
      print(
        'chats=${peers.length} messages=${hits.length} history=${history.length}',
      );
    },
    skip: db == null
        ? 'Set PTILO_TELEGRAM_LIVE_DB and PTILO_RUST_LIB for read-only verification'
        : false,
    timeout: const Timeout(Duration(minutes: 3)),
  );
}
