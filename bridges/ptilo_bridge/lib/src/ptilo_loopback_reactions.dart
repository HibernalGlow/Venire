part of 'ptilo_core_transport.dart';

final Expando<_LoopbackReactionsState> _reactionLoopbackStates =
    Expando<_LoopbackReactionsState>('ptilo_reactions_loopback');

_LoopbackReactionsState _reactionsStateFor(LoopbackPtiloTransport transport) =>
    _reactionLoopbackStates[transport] ??= _LoopbackReactionsState();

final class _LoopbackEmoji {
  _LoopbackEmoji({
    required this.emojiId,
    required this.glyph,
    this.imageRef = '',
    required this.label,
    required this.groupKey,
    required this.builtin,
    required this.sortOrder,
    this.equivalentTag,
    required this.updatedAt,
  });

  final String emojiId;
  String glyph;
  String imageRef;
  String label;
  String groupKey;
  final bool builtin;
  int sortOrder;
  String? equivalentTag;
  int updatedAt;
  int? deletedAt;

  Map<String, Object?> toJson() => {
    'emojiId': emojiId,
    'glyph': glyph,
    'imageRef': imageRef,
    'label': label,
    'groupKey': groupKey,
    'builtin': builtin,
    'sortOrder': sortOrder,
    'equivalentTag': equivalentTag,
    'updatedAt': updatedAt,
    'deletedAt': deletedAt,
  };
}

final class _LoopbackUndoEntry {
  _LoopbackUndoEntry({
    required this.subjectType,
    required this.subjectKey,
    required this.previousEmojiIds,
    required this.accountId,
    required this.previousKept,
    required this.previousExplicitKeep,
  });

  final String subjectType;
  final String subjectKey;
  final List<String> previousEmojiIds;
  final int accountId;
  final bool previousKept;
  final bool previousExplicitKeep;
}

final class _LoopbackReactionsState {
  _LoopbackReactionsState() {
    const specs = [
      ('heart', '❤️', '喜欢', 'favorite', 0),
      ('fire', '🔥', '强烈', 'favorite', 1),
      ('style', '🎨', '画风', 'style', 2),
      ('comp', '✨', '构图', 'composition', 3),
      ('color', '🌸', '色彩', 'color', 4),
      ('pin', '📌', '重看', 'use', 5),
      ('laugh', '😂', '好笑', 'mood', 6),
      ('touch', '😢', '触动', 'mood', 7),
      ('dark', '🖤', '暗黑', 'color', 8),
      ('world', '🧠', '设定', 'other', 9),
      ('story', '📖', '剧情', 'other', 10),
      ('later', '⏳', '待定', 'use', 11),
    ];
    for (final (id, glyph, label, grp, order) in specs) {
      emojis[id] = _LoopbackEmoji(
        emojiId: id,
        glyph: glyph,
        label: label,
        groupKey: grp,
        builtin: true,
        sortOrder: order,
        updatedAt: 1765000000000,
      );
    }
  }

  int seq = 0;
  final Map<String, _LoopbackEmoji> emojis = {};
  final Map<String, Set<String>> artworkReactions = {};
  final Map<String, Set<String>> artistReactions = {};
  final Map<String, bool> explicitKeepFlags = {};
  final List<String> recentArtwork = [];
  final List<String> recentArtist = [];
  final Map<String, String> linkedArtistIdentities = {};
  final Map<String, List<_LoopbackUndoEntry>> undoBundles = {};
  final Map<String, Map<String, Object?>> savedViews = {};

  int nextTs() => 1765000000000 + (++seq);

  String normalizeArtworkKey(Map<String, Object?> params) {
    final rawSubject = (params['subjectKey'] as String?)?.trim() ?? '';
    if (rawSubject.isNotEmpty) {
      if (rawSubject.contains(':') && params['sourceId'] == null) {
        final idx = rawSubject.indexOf(':');
        return '${rawSubject.substring(0, idx).toLowerCase()}:${rawSubject.substring(idx + 1)}';
      }
      final sid = ((params['sourceId'] as String?) ?? 'pixiv')
          .trim()
          .toLowerCase();
      final idx = rawSubject.indexOf(':');
      final nid = (params['nativeId'] as String?)?.trim().isNotEmpty == true
          ? (params['nativeId'] as String).trim()
          : (idx >= 0 ? rawSubject.substring(idx + 1) : rawSubject);
      return '$sid:$nid';
    }
    final sid = ((params['sourceId'] as String?) ?? 'pixiv')
        .trim()
        .toLowerCase();
    final nid =
        (params['nativeId'] as String?)?.trim() ??
        ((params['artworkId'] as num?)?.toInt().toString() ?? '0');
    return '$sid:$nid';
  }

  String normalizeArtistKey(LoopbackPtiloTransport transport, String raw) {
    final trimmed = raw.trim();
    if (trimmed.startsWith('identity:')) return trimmed;
    final linked = linkedArtistIdentities[trimmed];
    if (linked != null && linked.isNotEmpty) {
      return 'identity:$linked';
    }
    if (trimmed.startsWith('artist:')) {
      return 'pixiv:${trimmed.substring('artist:'.length)}';
    }
    if (RegExp(r'^[1-9]\d*$').hasMatch(trimmed)) {
      return 'pixiv:$trimmed';
    }
    if (trimmed.startsWith('booru:')) {
      final rest = trimmed.substring('booru:'.length);
      final parts = rest.split(':');
      if (parts.length >= 3 &&
          const {
            'pawchive',
            'pawarchive',
            'kemono',
            'coomer',
          }.contains(parts[0].toLowerCase())) {
        return '${parts[0].toLowerCase()}:${parts[1].toLowerCase()}:${parts.sublist(2).join(':')}';
      }
      if (parts.length >= 2) {
        return '${parts[0].toLowerCase()}:tag:${parts.sublist(1).join(':')}';
      }
    }
    return trimmed;
  }

  List<String> sortedActiveEmojis(Set<String>? rawIds) {
    if (rawIds == null || rawIds.isEmpty) return const [];
    final active = rawIds
        .where((id) => emojis[id] != null && emojis[id]!.deletedAt == null)
        .toList();
    active.sort((a, b) {
      final ea = emojis[a]!;
      final eb = emojis[b]!;
      final cmp = ea.sortOrder.compareTo(eb.sortOrder);
      return cmp != 0 ? cmp : ea.emojiId.compareTo(eb.emojiId);
    });
    return active;
  }

  List<String> equivalentTagsForArtwork(String canonicalArtKey) {
    final ids = artworkReactions[canonicalArtKey];
    if (ids == null || ids.isEmpty) return const [];
    final out = <String>[];
    for (final id in ids) {
      final emoji = emojis[id];
      if (emoji == null || emoji.deletedAt != null) continue;
      final tag = emoji.equivalentTag?.trim().toLowerCase() ?? '';
      if (tag.isNotEmpty && !out.contains(tag)) {
        out.add(tag);
      }
    }
    return out;
  }

  void touchRecent(String subjectType, String emojiId) {
    final list = subjectType == 'artist' ? recentArtist : recentArtwork;
    list.remove(emojiId);
    list.insert(0, emojiId);
    if (list.length > 12) {
      list.removeRange(12, list.length);
    }
  }

  bool isKept(LoopbackPtiloTransport t, int accountId, String canonical) {
    return (t._accountKeepKeys[accountId] ?? const <String>{}).contains(
      canonical,
    );
  }

  bool isExplicitKeep(
    LoopbackPtiloTransport t,
    int accountId,
    String canonical,
  ) {
    if (!isKept(t, accountId, canonical)) return false;
    final flagKey = '$accountId|$canonical';
    return explicitKeepFlags[flagKey] ?? true;
  }

  void setKept(
    LoopbackPtiloTransport t,
    int accountId,
    String canonical,
    bool kept,
  ) {
    final set = t._accountKeepKeys.putIfAbsent(accountId, () => <String>{});
    if (kept) {
      set.add(canonical);
    } else {
      set.remove(canonical);
    }
  }

  ({
    _LoopbackUndoEntry undo,
    List<String> emojiIds,
    bool isKept,
    bool explicitKeep,
    bool autoEnteredKeep,
    bool autoExitedKeep,
  })
  applyArtworkSet(
    LoopbackPtiloTransport t,
    int accountId,
    String canonical,
    List<String> targetIds,
  ) {
    final prevIds = sortedActiveEmojis(artworkReactions[canonical]);
    final prevKept = isKept(t, accountId, canonical);
    final prevExplicit = isExplicitKeep(t, accountId, canonical);

    final nextSet = <String>{};
    for (final id in targetIds) {
      final e = emojis[id.trim()];
      if (e != null && e.deletedAt == null) {
        nextSet.add(e.emojiId);
        if (!prevIds.contains(e.emojiId)) {
          touchRecent('artwork', e.emojiId);
        }
      }
    }
    artworkReactions[canonical] = nextSet;

    final nextIds = sortedActiveEmojis(nextSet);
    final flagKey = '$accountId|$canonical';
    var autoEntered = false;
    var autoExited = false;
    var nextKept = prevKept;
    var nextExplicit = prevExplicit;

    if (nextIds.isNotEmpty) {
      if (!prevKept) {
        setKept(t, accountId, canonical, true);
        explicitKeepFlags[flagKey] = false;
        nextKept = true;
        nextExplicit = false;
        autoEntered = true;
      } else {
        explicitKeepFlags.putIfAbsent(flagKey, () => prevExplicit);
        nextKept = true;
        nextExplicit = prevExplicit;
      }
    } else if (prevKept) {
      if (prevExplicit) {
        nextKept = true;
        nextExplicit = true;
      } else {
        setKept(t, accountId, canonical, false);
        explicitKeepFlags.remove(flagKey);
        nextKept = false;
        nextExplicit = false;
        autoExited = true;
      }
    } else {
      nextKept = false;
      nextExplicit = false;
    }

    return (
      undo: _LoopbackUndoEntry(
        subjectType: 'artwork',
        subjectKey: canonical,
        previousEmojiIds: prevIds,
        accountId: accountId,
        previousKept: prevKept,
        previousExplicitKeep: prevExplicit,
      ),
      emojiIds: nextIds,
      isKept: nextKept,
      explicitKeep: nextExplicit,
      autoEnteredKeep: autoEntered,
      autoExitedKeep: autoExited,
    );
  }
}

PtiloBridgeResponse? _maybeInvokeReactionsLoopback(
  LoopbackPtiloTransport transport,
  String id,
  String method,
  Map<String, Object?> params,
) {
  final st = _reactionsStateFor(transport);
  PtiloBridgeResponse ok(Map<String, Object?> data) =>
      PtiloBridgeResponse(id: id, ok: true, result: {'ok': true, 'data': data});
  PtiloBridgeResponse fail(String code, String msg) => PtiloBridgeResponse(
    id: id,
    ok: false,
    error: PtiloBridgeError(code: code, message: msg),
  );

  switch (method) {
    case 'keep.list':
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final srcFilter = params['sourceId'] as String?;
      final keys = transport._accountKeepKeys[aid] ?? const <String>{};
      return ok({
        'items': [
          for (final key in keys)
            if (srcFilter == null || key.startsWith('$srcFilter:'))
              () {
                final idx = key.indexOf(':');
                final sid = idx >= 0 ? key.substring(0, idx) : 'pixiv';
                final nid = idx >= 0 ? key.substring(idx + 1) : key;
                final artId = int.tryParse(nid);
                return <String, Object?>{
                  'accountId': aid,
                  'sourceId': sid,
                  'nativeId': nid,
                  'canonicalKey': key,
                  if (artId != null) 'artworkId': artId,
                  'createdAt': 1764700000000,
                  'explicitKeep': st.isExplicitKeep(transport, aid, key),
                  'emojiIds': st.sortedActiveEmojis(st.artworkReactions[key]),
                };
              }(),
        ],
      });
    case 'keep.add':
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final canonical = st.normalizeArtworkKey(params);
      final idx = canonical.indexOf(':');
      final sid = canonical.substring(0, idx);
      final nid = canonical.substring(idx + 1);
      st.setKept(transport, aid, canonical, true);
      st.explicitKeepFlags['$aid|$canonical'] = true;
      return ok({
        'accountId': aid,
        'sourceId': sid,
        'nativeId': nid,
        'kept': true,
        'explicitKeep': true,
      });
    case 'keep.remove':
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final canonical = st.normalizeArtworkKey(params);
      final idx = canonical.indexOf(':');
      final sid = canonical.substring(0, idx);
      final nid = canonical.substring(idx + 1);
      if (params['clearReactions'] == true) {
        st.artworkReactions[canonical] = <String>{};
      }
      final remaining = st.sortedActiveEmojis(st.artworkReactions[canonical]);
      if (remaining.isEmpty) {
        st.setKept(transport, aid, canonical, false);
        st.explicitKeepFlags.remove('$aid|$canonical');
        return ok({
          'accountId': aid,
          'sourceId': sid,
          'nativeId': nid,
          'kept': false,
          'explicitKeep': false,
        });
      }
      st.explicitKeepFlags['$aid|$canonical'] = false;
      return ok({
        'accountId': aid,
        'sourceId': sid,
        'nativeId': nid,
        'kept': true,
        'explicitKeep': false,
      });
    case 'keep.toggle':
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final canonical = st.normalizeArtworkKey(params);
      final idx = canonical.indexOf(':');
      final sid = canonical.substring(0, idx);
      final nid = canonical.substring(idx + 1);
      final wasKept = st.isKept(transport, aid, canonical);
      final wasExplicit = st.isExplicitKeep(transport, aid, canonical);
      final active = st.sortedActiveEmojis(st.artworkReactions[canonical]);
      bool nextKept;
      bool nextExplicit;
      if (!wasKept) {
        st.setKept(transport, aid, canonical, true);
        st.explicitKeepFlags['$aid|$canonical'] = true;
        nextKept = true;
        nextExplicit = true;
      } else if (active.isEmpty || params['clearReactions'] == true) {
        if (params['clearReactions'] == true) {
          st.artworkReactions[canonical] = <String>{};
        }
        st.setKept(transport, aid, canonical, false);
        st.explicitKeepFlags.remove('$aid|$canonical');
        nextKept = false;
        nextExplicit = false;
      } else {
        nextExplicit = !wasExplicit;
        st.explicitKeepFlags['$aid|$canonical'] = nextExplicit;
        nextKept = true;
      }
      return ok({
        'accountId': aid,
        'sourceId': sid,
        'nativeId': nid,
        'artworkId': int.tryParse(nid) ?? 0,
        'kept': nextKept,
        'explicitKeep': nextExplicit,
      });
    case 'keep.status':
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final canonical = st.normalizeArtworkKey(params);
      final idx = canonical.indexOf(':');
      return ok({
        'accountId': aid,
        'sourceId': canonical.substring(0, idx),
        'nativeId': canonical.substring(idx + 1),
        'kept': st.isKept(transport, aid, canonical),
        'explicitKeep': st.isExplicitKeep(transport, aid, canonical),
      });
    case 'keep.clear_account':
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final removed = transport._accountKeepKeys.remove(aid)?.length ?? 0;
      st.explicitKeepFlags.removeWhere((k, _) => k.startsWith('$aid|'));
      return ok({'accountId': aid, 'cleared': removed});

    case 'reactions.catalog.list':
      final includeDeleted = params['includeDeleted'] == true;
      final list =
          st.emojis.values
              .where((e) => includeDeleted || e.deletedAt == null)
              .toList()
            ..sort((a, b) {
              final cmp = a.sortOrder.compareTo(b.sortOrder);
              return cmp != 0 ? cmp : a.emojiId.compareTo(b.emojiId);
            });
      return ok({
        'items': [for (final e in list) e.toJson()],
        'groups': const [
          'favorite',
          'style',
          'composition',
          'color',
          'mood',
          'use',
          'other',
        ],
      });
    case 'reactions.emoji.upsert':
      final rawId = (params['emojiId'] as String?)?.trim() ?? '';
      final emojiId = rawId.isNotEmpty
          ? rawId
          : 'custom:${st.nextTs()}_${st.seq}';
      final existing = st.emojis[emojiId];
      final label = ((params['label'] as String?) ?? existing?.label ?? '')
          .trim();
      if (label.isEmpty) {
        return fail('INVALID_ARGUMENT', 'label is required');
      }
      final glyph = ((params['glyph'] as String?) ?? existing?.glyph ?? '')
          .trim();
      final imageRef =
          ((params['imageRef'] as String?) ?? existing?.imageRef ?? '').trim();
      if (glyph.isEmpty && imageRef.isEmpty) {
        return fail('INVALID_ARGUMENT', 'glyph or imageRef is required');
      }
      final eqTag = params.containsKey('equivalentTag')
          ? (params['equivalentTag'] as String?)?.trim()
          : existing?.equivalentTag;
      final row = _LoopbackEmoji(
        emojiId: emojiId,
        glyph: glyph,
        imageRef: imageRef,
        label: label,
        groupKey: ((params['groupKey'] as String?) ?? existing?.groupKey ?? 'other')
            .trim(),
        builtin: existing?.builtin ?? false,
        sortOrder:
            (params['sortOrder'] as num?)?.toInt() ??
            existing?.sortOrder ??
            st.emojis.length,
        equivalentTag: (eqTag == null || eqTag.isEmpty) ? null : eqTag,
        updatedAt: st.nextTs(),
      );
      st.emojis[emojiId] = row;
      return ok({'emoji': row.toJson()});
    case 'reactions.emoji.delete':
      final emojiId = (params['emojiId'] as String?)?.trim() ?? '';
      final existing = st.emojis[emojiId];
      if (existing == null || existing.deletedAt != null) {
        return ok({'emojiId': emojiId, 'deleted': false});
      }
      if (existing.builtin) {
        return fail('INVALID_ARGUMENT', 'cannot delete builtin emoji: $emojiId');
      }
      final ts = st.nextTs();
      existing.deletedAt = ts;
      existing.updatedAt = ts;
      for (final s in st.artworkReactions.values) {
        s.remove(emojiId);
      }
      for (final s in st.artistReactions.values) {
        s.remove(emojiId);
      }
      return ok({'emojiId': emojiId, 'deleted': true});
    case 'reactions.emoji.reorder':
      final ordered = [
        if (params['emojiIds'] case final List list)
          for (final item in list) '$item'.trim(),
      ];
      final ts = st.nextTs();
      var nextOrder = 0;
      final seen = <String>{};
      for (final eid in ordered) {
        final e = st.emojis[eid];
        if (e != null && seen.add(eid)) {
          e.sortOrder = nextOrder++;
          e.updatedAt = ts;
        }
      }
      final rest = st.emojis.values.where((e) => !seen.contains(e.emojiId)).toList()
        ..sort((a, b) => a.sortOrder.compareTo(b.sortOrder));
      for (final e in rest) {
        e.sortOrder = nextOrder++;
        e.updatedAt = ts;
      }
      final list = st.emojis.values.where((e) => e.deletedAt == null).toList()
        ..sort((a, b) => a.sortOrder.compareTo(b.sortOrder));
      return ok({'items': [for (final e in list) e.toJson()]});
    case 'reactions.get':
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
        return ok({
          'subjectType': 'artist',
          'subjectKey': key,
          'emojiIds': st.sortedActiveEmojis(st.artistReactions[key]),
          'isKept': false,
          'explicitKeep': false,
        });
      }
      final key = st.normalizeArtworkKey(params);
      return ok({
        'subjectType': 'artwork',
        'subjectKey': key,
        'emojiIds': st.sortedActiveEmojis(st.artworkReactions[key]),
        'isKept': st.isKept(transport, aid, key),
        'explicitKeep': st.isExplicitKeep(transport, aid, key),
      });
    case 'reactions.batch_get':
      final subject = ((params['subjectType'] as String?) ?? 'artwork')
          .toLowerCase();
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final rawKeys = [
        if (params['subjectKeys'] case final List list)
          for (final item in list) '$item'.trim(),
      ];
      final items = <String, Object?>{};
      final keepFlags = <String, Object?>{};
      for (final raw in rawKeys) {
        if (subject == 'artist') {
          final key = st.normalizeArtistKey(transport, raw);
          items[raw] = st.sortedActiveEmojis(st.artistReactions[key]);
        } else {
          final key = st.normalizeArtworkKey({'subjectKey': raw});
          items[raw] = st.sortedActiveEmojis(st.artworkReactions[key]);
          keepFlags[raw] = {
            'subjectKey': key,
            'isKept': st.isKept(transport, aid, key),
            'explicitKeep': st.isExplicitKeep(transport, aid, key),
          };
        }
      }
      return ok({
        'subjectType': subject,
        'items': items,
        'keepFlags': keepFlags,
      });
    case 'reactions.toggle':
      final subject = ((params['subjectType'] as String?) ?? 'artwork')
          .toLowerCase();
      final emojiId = (params['emojiId'] as String?)?.trim() ?? '';
      if (st.emojis[emojiId] == null || st.emojis[emojiId]!.deletedAt != null) {
        return fail('NOT_FOUND', 'reaction emoji not found: $emojiId');
      }
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      if (subject == 'artist') {
        final raw =
            (params['subjectKey'] ??
                    params['workspaceId'] ??
                    params['artistId'] ??
                    '')
                .toString();
        final key = st.normalizeArtistKey(transport, raw);
        final prev = st.sortedActiveEmojis(st.artistReactions[key]);
        final next = List<String>.of(prev);
        final active = !next.remove(emojiId);
        if (active) {
          next.add(emojiId);
          st.touchRecent('artist', emojiId);
        }
        st.artistReactions[key] = next.toSet();
        final token = 'undo:${st.nextTs()}_${st.seq}';
        st.undoBundles[token] = [
          _LoopbackUndoEntry(
            subjectType: 'artist',
            subjectKey: key,
            previousEmojiIds: prev,
            accountId: 0,
            previousKept: false,
            previousExplicitKeep: false,
          ),
        ];
        return ok({
          'subjectType': 'artist',
          'subjectKey': key,
          'emojiId': emojiId,
          'active': active,
          'emojiIds': st.sortedActiveEmojis(st.artistReactions[key]),
          'isKept': false,
          'explicitKeep': false,
          'autoEnteredKeep': false,
          'autoExitedKeep': false,
          'undoToken': token,
        });
      }
      final key = st.normalizeArtworkKey(params);
      final prev = st.sortedActiveEmojis(st.artworkReactions[key]);
      final next = List<String>.of(prev);
      final active = !next.remove(emojiId);
      if (active) next.add(emojiId);
      final res = st.applyArtworkSet(transport, aid, key, next);
      final token = 'undo:${st.nextTs()}_${st.seq}';
      st.undoBundles[token] = [res.undo];
      return ok({
        'subjectType': 'artwork',
        'subjectKey': key,
        'emojiId': emojiId,
        'active': active,
        'emojiIds': res.emojiIds,
        'isKept': res.isKept,
        'explicitKeep': res.explicitKeep,
        'autoEnteredKeep': res.autoEnteredKeep,
        'autoExitedKeep': res.autoExitedKeep,
        'undoToken': token,
      });
    case 'reactions.set':
      final subject = ((params['subjectType'] as String?) ?? 'artwork')
          .toLowerCase();
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final targetIds = [
        if (params['emojiIds'] case final List list)
          for (final item in list) '$item'.trim(),
      ];
      if (subject == 'artist') {
        final raw =
            (params['subjectKey'] ??
                    params['workspaceId'] ??
                    params['artistId'] ??
                    '')
                .toString();
        final key = st.normalizeArtistKey(transport, raw);
        final prev = st.sortedActiveEmojis(st.artistReactions[key]);
        final next = <String>{};
        for (final eid in targetIds) {
          if (st.emojis[eid] != null && st.emojis[eid]!.deletedAt == null) {
            next.add(eid);
            if (!prev.contains(eid)) st.touchRecent('artist', eid);
          }
        }
        st.artistReactions[key] = next;
        final token = 'undo:${st.nextTs()}_${st.seq}';
        st.undoBundles[token] = [
          _LoopbackUndoEntry(
            subjectType: 'artist',
            subjectKey: key,
            previousEmojiIds: prev,
            accountId: 0,
            previousKept: false,
            previousExplicitKeep: false,
          ),
        ];
        return ok({
          'subjectType': 'artist',
          'subjectKey': key,
          'emojiIds': st.sortedActiveEmojis(next),
          'isKept': false,
          'explicitKeep': false,
          'autoEnteredKeep': false,
          'autoExitedKeep': false,
          'undoToken': token,
        });
      }
      final key = st.normalizeArtworkKey(params);
      final res = st.applyArtworkSet(transport, aid, key, targetIds);
      final token = 'undo:${st.nextTs()}_${st.seq}';
      st.undoBundles[token] = [res.undo];
      return ok({
        'subjectType': 'artwork',
        'subjectKey': key,
        'emojiIds': res.emojiIds,
        'isKept': res.isKept,
        'explicitKeep': res.explicitKeep,
        'autoEnteredKeep': res.autoEnteredKeep,
        'autoExitedKeep': res.autoExitedKeep,
        'undoToken': token,
      });
    case 'reactions.batch_apply':
      final subject = ((params['subjectType'] as String?) ?? 'artwork')
          .toLowerCase();
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final subjectKeys = [
        if (params['subjectKeys'] case final List list)
          for (final item in list) '$item'.trim(),
      ];
      final addIds = [
        if (params['addEmojiIds'] case final List list)
          for (final item in list) '$item'.trim(),
      ];
      final removeIds = {
        if (params['removeEmojiIds'] case final List list)
          for (final item in list) '$item'.trim(),
      };
      final undoList = <_LoopbackUndoEntry>[];
      final outItems = <Map<String, Object?>>[];
      for (final raw in subjectKeys) {
        if (subject == 'artist') {
          final key = st.normalizeArtistKey(transport, raw);
          final prev = st.sortedActiveEmojis(st.artistReactions[key]);
          final next = {...prev, ...addIds}..removeAll(removeIds);
          for (final added in addIds) {
            if (!prev.contains(added)) st.touchRecent('artist', added);
          }
          st.artistReactions[key] = next;
          undoList.add(
            _LoopbackUndoEntry(
              subjectType: 'artist',
              subjectKey: key,
              previousEmojiIds: prev,
              accountId: 0,
              previousKept: false,
              previousExplicitKeep: false,
            ),
          );
          outItems.add({
            'subjectKey': key,
            'emojiIds': st.sortedActiveEmojis(next),
            'isKept': false,
            'explicitKeep': false,
          });
        } else {
          final key = st.normalizeArtworkKey({'subjectKey': raw});
          final prev = st.sortedActiveEmojis(st.artworkReactions[key]);
          final next = ({...prev, ...addIds}..removeAll(removeIds)).toList();
          final res = st.applyArtworkSet(transport, aid, key, next);
          undoList.add(res.undo);
          outItems.add({
            'subjectKey': key,
            'emojiIds': res.emojiIds,
            'isKept': res.isKept,
            'explicitKeep': res.explicitKeep,
          });
        }
      }
      final token = 'undo:${st.nextTs()}_${st.seq}';
      st.undoBundles[token] = undoList;
      return ok({
        'subjectType': subject,
        'updatedCount': outItems.length,
        'items': outItems,
        'undoToken': token,
      });
    case 'reactions.apply_artist_to_works':
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final rawArtist =
          (params['artistKey'] ?? params['artistId'] ?? '').toString();
      final artistKey = st.normalizeArtistKey(transport, rawArtist);
      final explicit = [
        if (params['emojiIds'] case final List list)
          for (final item in list) '$item'.trim(),
      ];
      final applied = explicit.isEmpty
          ? st.sortedActiveEmojis(st.artistReactions[artistKey])
          : explicit;
      final works = [
        if (params['artworkKeys'] case final List list)
          for (final item in list) '$item'.trim(),
      ];
      final undoList = <_LoopbackUndoEntry>[];
      final outItems = <Map<String, Object?>>[];
      for (final rawArt in works) {
        final key = st.normalizeArtworkKey({'subjectKey': rawArt});
        final prev = st.sortedActiveEmojis(st.artworkReactions[key]);
        final next = {...prev, ...applied}.toList();
        final res = st.applyArtworkSet(transport, aid, key, next);
        undoList.add(res.undo);
        outItems.add({
          'subjectKey': key,
          'emojiIds': res.emojiIds,
          'isKept': res.isKept,
          'explicitKeep': res.explicitKeep,
        });
      }
      final token = 'undo:${st.nextTs()}_${st.seq}';
      st.undoBundles[token] = undoList;
      return ok({
        'artistKey': artistKey,
        'appliedEmojiIds': applied,
        'updatedCount': outItems.length,
        'items': outItems,
        'undoToken': token,
      });
    case 'reactions.undo':
      final token = (params['undoToken'] as String?)?.trim() ?? '';
      final bundle = st.undoBundles.remove(token);
      if (bundle == null) {
        return fail('NOT_FOUND', 'undo token not found: $token');
      }
      final restoredItems = <Map<String, Object?>>[];
      for (final snap in bundle) {
        if (snap.subjectType == 'artist') {
          st.artistReactions[snap.subjectKey] = snap.previousEmojiIds.toSet();
          restoredItems.add({
            'subjectType': 'artist',
            'subjectKey': snap.subjectKey,
            'emojiIds': st.sortedActiveEmojis(
              st.artistReactions[snap.subjectKey],
            ),
            'isKept': false,
            'explicitKeep': false,
          });
        } else {
          st.artworkReactions[snap.subjectKey] = snap.previousEmojiIds.toSet();
          st.setKept(
            transport,
            snap.accountId,
            snap.subjectKey,
            snap.previousKept,
          );
          if (snap.previousKept) {
            st.explicitKeepFlags['${snap.accountId}|${snap.subjectKey}'] =
                snap.previousExplicitKeep;
          } else {
            st.explicitKeepFlags.remove(
              '${snap.accountId}|${snap.subjectKey}',
            );
          }
          restoredItems.add({
            'subjectType': 'artwork',
            'subjectKey': snap.subjectKey,
            'emojiIds': st.sortedActiveEmojis(
              st.artworkReactions[snap.subjectKey],
            ),
            'isKept': snap.previousKept,
            'explicitKeep': snap.previousExplicitKeep,
          });
        }
      }
      return ok({
        'restored': true,
        'restoredCount': restoredItems.length,
        'items': restoredItems,
      });
    case 'reactions.recent.list':
      final subject = ((params['subjectType'] as String?) ?? 'artwork')
          .toLowerCase();
      final limit = ((params['limit'] as num?)?.toInt() ?? 12).clamp(1, 12);
      final src = subject == 'artist' ? st.recentArtist : st.recentArtwork;
      return ok({'subjectType': subject, 'emojiIds': src.take(limit).toList()});
    case 'reactions.keep_vault.summary':
      final aid = (params['accountId'] as num?)?.toInt() ?? 0;
      final srcFilter = (params['sourceId'] as String?)?.trim() ?? '';
      final keys = transport._accountKeepKeys[aid] ?? const <String>{};
      var plain = 0;
      var reacted = 0;
      final counts = <String, int>{};
      final items = <Map<String, Object?>>[];
      for (final key in keys) {
        final idx = key.indexOf(':');
        final sid = idx >= 0 ? key.substring(0, idx) : 'pixiv';
        final nid = idx >= 0 ? key.substring(idx + 1) : key;
        if (srcFilter.isNotEmpty && sid != srcFilter) continue;
        final eids = st.sortedActiveEmojis(st.artworkReactions[key]);
        if (eids.isEmpty) {
          plain++;
        } else {
          reacted++;
          for (final eid in eids) {
            counts[eid] = (counts[eid] ?? 0) + 1;
          }
        }
        items.add({
          'subjectKey': key,
          'sourceId': sid,
          'nativeId': nid,
          'explicitKeep': st.isExplicitKeep(transport, aid, key),
          'emojiIds': eids,
          'createdAt': 1764700000000,
        });
      }
      return ok({
        'accountId': aid,
        'totalKept': items.length,
        'plainKeepCount': plain,
        'reactedKeepCount': reacted,
        'emojiCounts': counts,
        'items': items,
      });
    case 'saved_views.list':
      final includeDeleted = params['includeDeleted'] == true;
      final list = st.savedViews.values
          .where((v) => includeDeleted || v['deletedAt'] == null)
          .toList()
        ..sort(
          (a, b) =>
              ((a['sortOrder'] as num?)?.toInt() ?? 0).compareTo(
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
    case 'saved_views.delete':
      final viewId = (params['viewId'] as String?)?.trim() ?? '';
      final existing = st.savedViews[viewId];
      if (existing == null || existing['deletedAt'] != null) {
        return ok({'viewId': viewId, 'deleted': false});
      }
      final ts = st.nextTs();
      existing['deletedAt'] = ts;
      existing['updatedAt'] = ts;
      return ok({'viewId': viewId, 'deleted': true});
    default:
      return null;
  }
}
