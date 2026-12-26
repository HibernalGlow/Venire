part of 'ptilo_core_transport.dart';

final Expando<_LoopbackRatingsState> _ratingLoopbackStates =
    Expando<_LoopbackRatingsState>('ptilo_ratings_loopback');

_LoopbackRatingsState _ratingsFor(_LoopbackReactionsState st) =>
    _ratingLoopbackStates[st] ??= _LoopbackRatingsState();

final class _LoopbackRatingsState {
  final Map<String, int> artworkRatings = {};
  final Map<String, int> artistRatings = {};
  final Expando<int> undoPrevRatings = Expando<int>('undo_prev_rating');

  Map<String, int> mapFor(String subject) =>
      subject == 'artist' ? artistRatings : artworkRatings;

  int? tenthsFor(String subject, String key) => mapFor(subject)[key];

  double? ratingFor(String subject, String key) {
    final t = tenthsFor(subject, key);
    return t == null ? null : t.clamp(0, 100) / 10.0;
  }

  void setTenths(String subject, String key, int? tenths) {
    final map = mapFor(subject);
    if (tenths == null) {
      map.remove(key);
    } else {
      map[key] = tenths.clamp(0, 100);
    }
  }
}

void _recordUndoRating(
  _LoopbackReactionsState st,
  _LoopbackUndoEntry entry,
  int? previousTenths,
) {
  _ratingsFor(st).undoPrevRatings[entry] = previousTenths ?? -1;
}

double? _restoreUndoRating(
  _LoopbackReactionsState st,
  _LoopbackUndoEntry entry,
) {
  final rs = _ratingsFor(st);
  final prev = rs.undoPrevRatings[entry];
  if (prev != null && prev >= 0) {
    rs.setTenths(entry.subjectType, entry.subjectKey, prev);
    return prev / 10.0;
  }
  rs.setTenths(entry.subjectType, entry.subjectKey, null);
  return null;
}

int? _clampLoopbackRatingTenths(Object? raw) {
  if (raw == null) return null;
  if (raw is! num || !raw.isFinite) return null;
  return (raw.toDouble().clamp(0.0, 10.0) * 10.0).round();
}

PtiloBridgeResponse _handleReactionRatingSetLoopback(
  LoopbackPtiloTransport transport,
  _LoopbackReactionsState st,
  String id,
  Map<String, Object?> params,
) {
  PtiloBridgeResponse ok(Map<String, Object?> data) =>
      PtiloBridgeResponse(id: id, ok: true, result: {'ok': true, 'data': data});
  PtiloBridgeResponse fail(String code, String msg) => PtiloBridgeResponse(
    id: id,
    ok: false,
    error: PtiloBridgeError(code: code, message: msg),
  );

  final rawRating = params['rating'];
  if (rawRating != null && (rawRating is! num || !rawRating.isFinite)) {
    return fail('INVALID_ARGUMENT', 'rating must be finite number or null');
  }
  final nextTenths = _clampLoopbackRatingTenths(rawRating);
  final rs = _ratingsFor(st);
  final subject = ((params['subjectType'] as String?) ?? 'artwork')
      .toLowerCase();
  final aid = (params['accountId'] as num?)?.toInt() ?? 0;

  if (subject == 'artist') {
    final raw =
        (params['subjectKey'] ??
                params['workspaceId'] ??
                params['artistId'] ??
                '')
            .toString();
    final key = st.normalizeArtistKey(transport, raw);
    final prevTenths = rs.tenthsFor('artist', key);
    final emojis = st.sortedActiveEmojis(st.artistReactions[key]);
    rs.setTenths('artist', key, nextTenths);
    final entry = _LoopbackUndoEntry(
      subjectType: 'artist',
      subjectKey: key,
      previousEmojiIds: emojis,
      accountId: 0,
      previousKept: false,
      previousExplicitKeep: false,
    );
    _recordUndoRating(st, entry, prevTenths);
    final token = 'undo:${st.nextTs()}_${st.seq}';
    st.undoBundles[token] = [entry];
    return ok({
      'subjectType': 'artist',
      'subjectKey': key,
      'rating': rs.ratingFor('artist', key),
      'emojiIds': emojis,
      'isKept': false,
      'explicitKeep': false,
      'autoEnteredKeep': false,
      'autoExitedKeep': false,
      'undoToken': token,
    });
  }

  final key = st.normalizeArtworkKey(params);
  final prevTenths = rs.tenthsFor('artwork', key);
  final prevEmojis = st.sortedActiveEmojis(st.artworkReactions[key]);
  final prevKept = st.isKept(transport, aid, key);
  final prevExplicit = st.isExplicitKeep(transport, aid, key);
  final flagKey = '$aid|$key';
  var autoEntered = false;
  var autoExited = false;
  var nextKept = prevKept;
  var nextExplicit = prevExplicit;

  rs.setTenths('artwork', key, nextTenths);
  if (nextTenths != null) {
    if (!prevKept) {
      st.setKept(transport, aid, key, true);
      st.explicitKeepFlags[flagKey] = false;
      nextKept = true;
      nextExplicit = false;
      autoEntered = true;
    } else {
      st.explicitKeepFlags.putIfAbsent(flagKey, () => prevExplicit);
    }
  } else if (prevKept && !prevExplicit && prevEmojis.isEmpty) {
    st.setKept(transport, aid, key, false);
    st.explicitKeepFlags.remove(flagKey);
    nextKept = false;
    nextExplicit = false;
    autoExited = true;
  }

  final entry = _LoopbackUndoEntry(
    subjectType: 'artwork',
    subjectKey: key,
    previousEmojiIds: prevEmojis,
    accountId: aid,
    previousKept: prevKept,
    previousExplicitKeep: prevExplicit,
  );
  _recordUndoRating(st, entry, prevTenths);
  final token = 'undo:${st.nextTs()}_${st.seq}';
  st.undoBundles[token] = [entry];
  return ok({
    'subjectType': 'artwork',
    'subjectKey': key,
    'rating': rs.ratingFor('artwork', key),
    'emojiIds': prevEmojis,
    'isKept': nextKept,
    'explicitKeep': nextExplicit,
    'autoEnteredKeep': autoEntered,
    'autoExitedKeep': autoExited,
    'undoToken': token,
  });
}

PtiloBridgeResponse _handleSavedViewsLoopback(
  _LoopbackReactionsState st,
  String id,
  String method,
  Map<String, Object?> params,
) {
  PtiloBridgeResponse ok(Map<String, Object?> data) =>
      PtiloBridgeResponse(id: id, ok: true, result: {'ok': true, 'data': data});
  PtiloBridgeResponse fail(String code, String msg) => PtiloBridgeResponse(
    id: id,
    ok: false,
    error: PtiloBridgeError(code: code, message: msg),
  );
  switch (method) {
    case 'saved_views.list':
      final includeDeleted = params['includeDeleted'] == true;
      final list = st.savedViews.values
          .where((v) => includeDeleted || v['deletedAt'] == null)
          .toList()
        ..sort(
          (a, b) => ((a['sortOrder'] as num?)?.toInt() ?? 0).compareTo(
            (b['sortOrder'] as num?)?.toInt() ?? 0,
          ),
        );
      return ok({'items': list});
    case 'saved_views.upsert':
      final rawId = (params['viewId'] as String?)?.trim() ?? '';
      final viewId = rawId.isNotEmpty ? rawId : 'view:${st.nextTs()}_${st.seq}';
      final name = (params['name'] as String?)?.trim() ?? '';
      if (name.isEmpty) {
        return fail('INVALID_ARGUMENT', 'view name is required');
      }
      final ts = st.nextTs();
      final existing = st.savedViews[viewId];
      final row = <String, Object?>{
        'viewId': viewId,
        'name': name,
        'filterJson': (params['filterJson'] as String?) ?? '{}',
        'sortOrder': (params['sortOrder'] as num?)?.toInt() ?? 0,
        'createdAt': existing?['createdAt'] ?? ts,
        'updatedAt': ts,
        'deletedAt': null,
      };
      st.savedViews[viewId] = row;
      return ok({'view': row});
    default:
      final viewId = (params['viewId'] as String?)?.trim() ?? '';
      final existing = st.savedViews[viewId];
      if (existing == null || existing['deletedAt'] != null) {
        return ok({'viewId': viewId, 'deleted': false});
      }
      final ts = st.nextTs();
      existing['deletedAt'] = ts;
      existing['updatedAt'] = ts;
      return ok({'viewId': viewId, 'deleted': true});
  }
}
