import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'review imports legacy keys and persists the account patch through FRB',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      final client = PtiloCoreClient(transport: transport);
      addTearDown(transport.disconnect);
      const account = 424242;
      await client.setSetting('quickReview.source', 'BOOKMARKS');
      await client.setSetting('quickReview.filterRead', 'false');

      Future<Map<String, Object?>> loadPreferences(int accountId) async {
        final response = await transport.invoke('quick_review.load', {
          'accountId': accountId,
        });
        expect(response.ok, isTrue, reason: response.error?.message);
        expect(response.backend, 'rust-frb-2.12.0');
        final result = response.result! as Map;
        return (result['data']['state']['preferences'] as Map)
            .cast<String, Object?>();
      }

      expect(await loadPreferences(account), {
        'source': 'bookmarks',
        'filterRead': false,
      });
      await client.quickReviewSavePreferencesRust(
        accountId: account,
        preferences: {'source': 'history', 'batchSize': 2},
      );
      await transport.disconnect();
      expect(await loadPreferences(account), {
        'source': 'history',
        'filterRead': false,
        'batchSize': 2,
      });
      expect((await loadPreferences(account + 1))['source'], 'bookmarks');
      final batch = await transport.invoke('quick_review.start_batch', {
        'accountId': account,
        'candidates': ['123', '456', '789'],
      });
      expect(batch.ok, isTrue, reason: batch.error?.message);
      expect((batch.result as Map)['data']['currentBatch']['workIds'], [
        '123',
        '456',
      ]);
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and a disposable PTILO_RUST_DB_PATH'
        : false,
  );
}
