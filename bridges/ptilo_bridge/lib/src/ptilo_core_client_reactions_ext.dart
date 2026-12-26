import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';
import 'ptilo_reaction_models.dart';

extension PtiloCoreClientReactionsExt on PtiloCoreClient {
  Future<Map<String, Object?>> _invokeReactionsData(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final resp = await transport.invoke(method, params);
    if (!resp.ok) {
      throw resp.error ??
          PtiloBridgeError(code: 'BRIDGE_ERROR', message: '$method failed');
    }
    final raw = resp.result;
    if (raw is Map) {
      final env = Map<String, Object?>.from(raw);
      if (env['ok'] == false) {
        final err = env['error'] is Map
            ? Map<String, Object?>.from(env['error'] as Map)
            : const <String, Object?>{};
        throw PtiloBridgeError(
          code: '${err['code'] ?? 'PTILO_ERROR'}',
          message: '${err['message'] ?? '$method failed'}',
          retryable: err['retryable'] == true,
        );
      }
      final data = env['data'];
      if (data is Map) return Map<String, Object?>.from(data);
      return env;
    }
    return const {};
  }

  Future<({List<PtiloReactionEmoji> items, List<String> groups})>
  listReactionCatalog({bool includeDeleted = false}) async {
    final data = await _invokeReactionsData('reactions.catalog.list', {
      'includeDeleted': includeDeleted,
    });
    final items = [
      if (data['items'] case final List list)
        for (final entry in list.whereType<Map>())
          PtiloReactionEmoji.fromJson(Map<String, Object?>.from(entry)),
    ];
    final groups = [
      if (data['groups'] case final List list)
        for (final g in list)
          if ('${g ?? ''}'.trim().isNotEmpty) '$g'.trim(),
    ];
    return (items: items, groups: groups);
  }

  Future<PtiloReactionEmoji> upsertReactionEmoji({
    String? emojiId,
    String? glyph,
    String? imageRef,
    required String label,
    String groupKey = 'other',
    String? equivalentTag,
    int? sortOrder,
  }) async {
    final data = await _invokeReactionsData('reactions.emoji.upsert', {
      if (emojiId != null && emojiId.trim().isNotEmpty)
        'emojiId': emojiId.trim(),
      if (glyph != null) 'glyph': glyph,
      if (imageRef != null) 'imageRef': imageRef,
      'label': label.trim(),
      'groupKey': groupKey,
      if (equivalentTag != null) 'equivalentTag': equivalentTag,
      if (sortOrder != null) 'sortOrder': sortOrder,
    });
    final rawEmoji = data['emoji'];
    if (rawEmoji is Map) {
      return PtiloReactionEmoji.fromJson(Map<String, Object?>.from(rawEmoji));
    }
    return PtiloReactionEmoji.fromJson(data);
  }

  Future<bool> deleteReactionEmoji(String emojiId) async {
    final data = await _invokeReactionsData('reactions.emoji.delete', {
      'emojiId': emojiId,
    });
    return data['deleted'] == true;
  }

  Future<List<PtiloReactionEmoji>> reorderReactionEmojis(
    List<String> emojiIds,
  ) async {
    final data = await _invokeReactionsData('reactions.emoji.reorder', {
      'emojiIds': emojiIds,
    });
    return [
      if (data['items'] case final List list)
        for (final entry in list.whereType<Map>())
          PtiloReactionEmoji.fromJson(Map<String, Object?>.from(entry)),
    ];
  }

  Future<PtiloReactionState> getReactions({
    required PtiloReactionSubject subject,
    required String subjectKey,
    int accountId = 0,
  }) async {
    final data = await _invokeReactionsData('reactions.get', {
      'subjectType': subject.wireValue,
      'subjectKey': subjectKey,
      'accountId': accountId,
    });
    return PtiloReactionState.fromJson(data);
  }

  Future<Map<String, PtiloReactionState>> batchGetReactions({
    required PtiloReactionSubject subject,
    required List<String> subjectKeys,
    int accountId = 0,
  }) async {
    final data = await _invokeReactionsData('reactions.batch_get', {
      'subjectType': subject.wireValue,
      'subjectKeys': subjectKeys,
      'accountId': accountId,
    });
    final itemsMap = data['items'] is Map
        ? Map<String, Object?>.from(data['items'] as Map)
        : const <String, Object?>{};
    final keepMap = data['keepFlags'] is Map
        ? Map<String, Object?>.from(data['keepFlags'] as Map)
        : const <String, Object?>{};
    final ratingsMap = data['ratings'] is Map
        ? Map<String, Object?>.from(data['ratings'] as Map)
        : const <String, Object?>{};
    final out = <String, PtiloReactionState>{};
    for (final key in subjectKeys) {
      final rawIds = itemsMap[key];
      final emojiIds = [
        if (rawIds is List)
          for (final e in rawIds)
            if ('${e ?? ''}'.trim().isNotEmpty) '$e'.trim(),
      ];
      final flag = keepMap[key] is Map
          ? Map<String, Object?>.from(keepMap[key] as Map)
          : const <String, Object?>{};
      out[key] = PtiloReactionState(
        subject: subject,
        subjectKey: '${flag['subjectKey'] ?? key}'.trim(),
        emojiIds: emojiIds,
        rating: (ratingsMap[key] as num?)?.toDouble(),
        isKept: flag['isKept'] == true,
        explicitKeep: flag['explicitKeep'] == true,
      );
    }
    return out;
  }

  Future<PtiloReactionMutationResult> toggleReaction({
    required PtiloReactionSubject subject,
    required String subjectKey,
    required String emojiId,
    int accountId = 0,
  }) async {
    final data = await _invokeReactionsData('reactions.toggle', {
      'subjectType': subject.wireValue,
      'subjectKey': subjectKey,
      'emojiId': emojiId,
      'accountId': accountId,
    });
    return PtiloReactionMutationResult.fromJson(data);
  }

  Future<PtiloReactionMutationResult> setReactions({
    required PtiloReactionSubject subject,
    required String subjectKey,
    required List<String> emojiIds,
    int accountId = 0,
  }) async {
    final data = await _invokeReactionsData('reactions.set', {
      'subjectType': subject.wireValue,
      'subjectKey': subjectKey,
      'emojiIds': emojiIds,
      'accountId': accountId,
    });
    return PtiloReactionMutationResult.fromJson(data);
  }

  Future<PtiloReactionMutationResult> setReactionRating({
    required PtiloReactionSubject subject,
    required String subjectKey,
    required double? rating,
    int accountId = 0,
  }) async {
    final data = await _invokeReactionsData('reactions.rating.set', {
      'subjectType': subject.wireValue,
      'subjectKey': subjectKey,
      'rating': rating,
      'accountId': accountId,
    });
    return PtiloReactionMutationResult.fromJson(data);
  }

  Future<PtiloReactionBatchResult> batchApplyReactions({
    required PtiloReactionSubject subject,
    required List<String> subjectKeys,
    List<String> addEmojiIds = const [],
    List<String> removeEmojiIds = const [],
    int accountId = 0,
  }) async {
    final data = await _invokeReactionsData('reactions.batch_apply', {
      'subjectType': subject.wireValue,
      'subjectKeys': subjectKeys,
      'addEmojiIds': addEmojiIds,
      'removeEmojiIds': removeEmojiIds,
      'accountId': accountId,
    });
    return PtiloReactionBatchResult.fromJson(data);
  }

  Future<PtiloReactionBatchResult> applyArtistReactionsToWorks({
    required String artistKey,
    required List<String> artworkKeys,
    List<String> emojiIds = const [],
    int accountId = 0,
  }) async {
    final data = await _invokeReactionsData('reactions.apply_artist_to_works', {
      'artistKey': artistKey,
      'artworkKeys': artworkKeys,
      if (emojiIds.isNotEmpty) 'emojiIds': emojiIds,
      'accountId': accountId,
    });
    return PtiloReactionBatchResult.fromJson({
      'subjectType': 'artwork',
      ...data,
    });
  }

  Future<({bool restored, int restoredCount, List<PtiloReactionState> items})>
  undoReactions(String undoToken) async {
    final data = await _invokeReactionsData('reactions.undo', {
      'undoToken': undoToken,
    });
    final items = [
      if (data['items'] case final List list)
        for (final entry in list.whereType<Map>())
          PtiloReactionState.fromJson(Map<String, Object?>.from(entry)),
    ];
    return (
      restored: data['restored'] == true,
      restoredCount: (data['restoredCount'] as num?)?.toInt() ?? items.length,
      items: items,
    );
  }

  Future<List<String>> listRecentReactions({
    required PtiloReactionSubject subject,
    int limit = 12,
  }) async {
    final data = await _invokeReactionsData('reactions.recent.list', {
      'subjectType': subject.wireValue,
      'limit': limit,
    });
    return [
      if (data['emojiIds'] case final List list)
        for (final item in list)
          if ('${item ?? ''}'.trim().isNotEmpty) '$item'.trim(),
    ];
  }

  Future<PtiloKeepVaultSummary> getKeepVaultSummary({
    int accountId = 0,
    String? sourceId,
  }) async {
    final data = await _invokeReactionsData('reactions.keep_vault.summary', {
      'accountId': accountId,
      if (sourceId != null && sourceId.trim().isNotEmpty)
        'sourceId': sourceId.trim(),
    });
    return PtiloKeepVaultSummary.fromJson(data);
  }

  Future<List<PtiloSavedReactionView>> listSavedReactionViews({
    bool includeDeleted = false,
  }) async {
    final data = await _invokeReactionsData('saved_views.list', {
      'includeDeleted': includeDeleted,
    });
    return [
      if (data['items'] case final List list)
        for (final entry in list.whereType<Map>())
          PtiloSavedReactionView.fromJson(Map<String, Object?>.from(entry)),
    ];
  }

  Future<PtiloSavedReactionView> upsertSavedReactionView({
    String? viewId,
    required String name,
    required String filterJson,
    int sortOrder = 0,
  }) async {
    final data = await _invokeReactionsData('saved_views.upsert', {
      if (viewId != null && viewId.trim().isNotEmpty) 'viewId': viewId.trim(),
      'name': name.trim(),
      'filterJson': filterJson,
      'sortOrder': sortOrder,
    });
    final rawView = data['view'];
    if (rawView is Map) {
      return PtiloSavedReactionView.fromJson(
        Map<String, Object?>.from(rawView),
      );
    }
    return PtiloSavedReactionView.fromJson(data);
  }

  Future<bool> deleteSavedReactionView(String viewId) async {
    final data = await _invokeReactionsData('saved_views.delete', {
      'viewId': viewId,
    });
    return data['deleted'] == true;
  }
}
