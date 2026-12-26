import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  test('reaction catalog, custom emoji lifecycle, and reorder round-trip', () async {
    final transport = LoopbackPtiloTransport();
    final client = PtiloCoreClient(transport: transport);

    final catalog = await client.listReactionCatalog();
    expect(catalog.items, hasLength(12));
    expect(catalog.items.first.emojiId, 'heart');
    expect(catalog.groups, containsAll(['favorite', 'style', 'use', 'other']));

    final created = await client.upsertReactionEmoji(
      emojiId: 'custom:spark',
      glyph: '⚡',
      label: '张力',
      groupKey: 'composition',
      equivalentTag: 'dynamic_angle',
    );
    expect(created.emojiId, 'custom:spark');
    expect(created.equivalentTag, 'dynamic_angle');

    final reordered = await client.reorderReactionEmojis([
      'custom:spark',
      'fire',
      'heart',
    ]);
    expect(reordered.first.emojiId, 'custom:spark');
    expect(reordered[1].emojiId, 'fire');

    expect(await client.deleteReactionEmoji('custom:spark'), isTrue);
    final afterDelete = await client.listReactionCatalog();
    expect(afterDelete.items, hasLength(12));
  });

  test('Keep unification preserves legacy keep, auto-enters/exits, and undoes', () async {
    final transport = LoopbackPtiloTransport();
    final client = PtiloCoreClient(transport: transport);

    // Loopback seeds pixiv:120002 as an existing plain Keep.
    final legacy = await client.getReactions(
      subject: PtiloReactionSubject.artwork,
      subjectKey: 'pixiv:120002',
    );
    expect(legacy.isKept, isTrue);
    expect(legacy.explicitKeep, isTrue);
    expect(legacy.emojiIds, isEmpty);

    // Non-kept work auto-enters Keep on first emoji, auto-exits on last remove, and undo restores.
    final added = await client.toggleReaction(
      subject: PtiloReactionSubject.artwork,
      subjectKey: 'danbooru:2002',
      emojiId: 'style',
    );
    expect(added.active, isTrue);
    expect(added.isKept, isTrue);
    expect(added.explicitKeep, isFalse);
    expect(added.autoEnteredKeep, isTrue);

    final removed = await client.toggleReaction(
      subject: PtiloReactionSubject.artwork,
      subjectKey: 'danbooru:2002',
      emojiId: 'style',
    );
    expect(removed.active, isFalse);
    expect(removed.isKept, isFalse);
    expect(removed.autoExitedKeep, isTrue);
    expect(removed.undoToken, isNotNull);

    final undoRes = await client.undoReactions(removed.undoToken!);
    expect(undoRes.restored, isTrue);
    final restored = await client.getReactions(
      subject: PtiloReactionSubject.artwork,
      subjectKey: 'danbooru:2002',
    );
    expect(restored.isKept, isTrue);
    expect(restored.emojiIds, ['style']);

    final vault = await client.getKeepVaultSummary();
    expect(vault.totalKept, 2);
    expect(vault.plainKeepCount, 1);
    expect(vault.reactedKeepCount, 1);
  });

  test('dual scope isolation, batch apply, artist apply-to-works, and saved views', () async {
    final transport = LoopbackPtiloTransport();
    final client = PtiloCoreClient(transport: transport);

    await client.toggleReaction(
      subject: PtiloReactionSubject.artist,
      subjectKey: '123456',
      emojiId: 'style',
    );
    await client.setReactions(
      subject: PtiloReactionSubject.artwork,
      subjectKey: 'pixiv:123456',
      emojiIds: ['heart'],
    );

    final artState = await client.getReactions(
      subject: PtiloReactionSubject.artwork,
      subjectKey: 'pixiv:123456',
    );
    final artistState = await client.getReactions(
      subject: PtiloReactionSubject.artist,
      subjectKey: '123456',
    );
    expect(artState.emojiIds, ['heart']);
    expect(artistState.emojiIds, ['style']);

    final applied = await client.applyArtistReactionsToWorks(
      artistKey: '123456',
      artworkKeys: ['pixiv:123456', 'pixiv:888'],
    );
    expect(applied.updatedCount, 2);
    final afterBatch = await client.batchGetReactions(
      subject: PtiloReactionSubject.artwork,
      subjectKeys: ['pixiv:123456', 'pixiv:888'],
    );
    expect(afterBatch['pixiv:123456']?.emojiIds, ['heart', 'style']);
    expect(afterBatch['pixiv:888']?.emojiIds, ['style']);
    expect(afterBatch['pixiv:888']?.isKept, isTrue);

    await client.undoReactions(applied.undoToken!);
    final afterUndo = await client.getReactions(
      subject: PtiloReactionSubject.artwork,
      subjectKey: 'pixiv:888',
    );
    expect(afterUndo.isKept, isFalse);
    expect(afterUndo.emojiIds, isEmpty);

    final view = await client.upsertSavedReactionView(
      viewId: 'v_art',
      name: '画风收藏',
      filterJson: '{"artworkEmojiIds":["style"]}',
    );
    expect(view.viewId, 'v_art');
    expect((await client.listSavedReactionViews()).length, 1);
    expect(await client.deleteSavedReactionView('v_art'), isTrue);
    expect(await client.listSavedReactionViews(), isEmpty);
  });

  test(
    'rating RPC unifies with Keep, undo, filter, and sort unrated last',
    () => _verifyRatings(LoopbackPtiloTransport()),
  );

  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'rating RPC round-trips through generated FRB and isolated SQLite',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      await transport.connect();
      await _verifyRatings(transport);
      expect(File(database!).lengthSync(), greaterThan(0));
    },
    skip:
        library == null ||
            database == null ||
            database.isEmpty ||
            File(database).existsSync()
        ? 'Provide PTILO_RUST_LIB and a fresh PTILO_RUST_DB_PATH'
        : false,
  );
}

Future<void> _verifyRatings(PtiloCoreTransport transport) async {
  final client = PtiloCoreClient(transport: transport);

  final rated = await client.setReactionRating(
    subject: PtiloReactionSubject.artwork,
    subjectKey: 'pixiv:501',
    rating: 8.64,
  );
  expect(rated.rating, 8.6);
  expect(rated.isKept, isTrue);
  expect(rated.explicitKeep, isFalse);
  expect(rated.autoEnteredKeep, isTrue);

  await client.toggleReaction(
    subject: PtiloReactionSubject.artwork,
    subjectKey: 'pixiv:501',
    emojiId: 'heart',
  );
  final remEmoji = await client.toggleReaction(
    subject: PtiloReactionSubject.artwork,
    subjectKey: 'pixiv:501',
    emojiId: 'heart',
  );
  expect(remEmoji.isKept, isTrue);
  expect(remEmoji.autoExitedKeep, isFalse);

  final cleared = await client.setReactionRating(
    subject: PtiloReactionSubject.artwork,
    subjectKey: 'pixiv:501',
    rating: null,
  );
  expect(cleared.rating, isNull);
  expect(cleared.isKept, isFalse);
  expect(cleared.autoExitedKeep, isTrue);

  await client.undoReactions(cleared.undoToken!);
  final batch = await client.batchGetReactions(
    subject: PtiloReactionSubject.artwork,
    subjectKeys: ['pixiv:501', 'pixiv:502'],
  );
  expect(batch['pixiv:501']?.rating, 8.6);
  expect(batch['pixiv:502']?.rating, isNull);

  await client.setReactionRating(
    subject: PtiloReactionSubject.artwork,
    subjectKey: 'pixiv:502',
    rating: 9.8,
  );
  final summary = await client.getKeepVaultSummary();
  expect(summary.ratedKeepCount, 2);

  final items = [
    {'id': '503', 'sourceId': 'pixiv', 'title': 'Unrated'},
    {'id': '501', 'sourceId': 'pixiv', 'title': 'Mid'},
    {'id': '502', 'sourceId': 'pixiv', 'title': 'High'},
  ];
  final descResp = await transport.invoke('collection.filter', {
    'items': items,
    'sort': 'rating_desc',
  });
  final descIds = ((descResp.result! as Map)['data'] as Map)['items'] as List;
  expect(descIds.map((e) => (e as Map)['id']).toList(), ['502', '501', '503']);

  final ascResp = await transport.invoke('collection.filter', {
    'items': items,
    'sort': 'rating_asc',
  });
  final ascIds = ((ascResp.result! as Map)['data'] as Map)['items'] as List;
  expect(ascIds.map((e) => (e as Map)['id']).toList(), ['501', '502', '503']);
}
