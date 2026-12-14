part of 'ptilo_core_transport.dart';

PtiloBridgeResponse _invokeCollectionFilterLoopback(
  LoopbackPtiloTransport transport,
  String id,
  Map<String, Object?> params,
) {
  final scope = (params['scope'] as String?) ?? 'generic';
  final rawItems = params['items'] is List
      ? (params['items'] as List)
            .whereType<Map>()
            .map((e) => Map<String, Object?>.from(e))
            .toList(growable: false)
      : const <Map<String, Object?>>[];
  final accountId = (params['accountId'] as num?)?.toInt() ?? 0;
  final tag = (params['tag'] as String?)?.trim().toLowerCase() ?? '';
  final query =
      ((params['query'] ?? params['keyword']) as String?)
          ?.trim()
          .toLowerCase() ??
      '';
  final minBm = (params['minBookmarks'] as num?)?.toInt() ?? 0;
  final maxBm = (params['maxBookmarks'] as num?)?.toInt();
  final r18Mode = (params['r18Mode'] as String?)?.trim().toLowerCase() ?? 'all';
  final aiMode = (params['aiMode'] as String?)?.trim().toLowerCase() ?? 'all';
  final hideBookmarked = params['hideBookmarked'] == true;
  final rf = params['reactionFilter'] is Map
      ? Map<String, Object?>.from(params['reactionFilter'] as Map)
      : const <String, Object?>{};

  List<String> strList(Object? raw) => [
    if (raw is List)
      for (final v in raw)
        if ('${v ?? ''}'.trim().isNotEmpty) '$v'.trim(),
  ];

  final artIds = strList(rf['artworkEmojiIds']);
  final artMode =
      (rf['artworkMatchMode'] as String?)?.trim().toLowerCase() ?? 'any';
  final artistIds = strList(rf['artistEmojiIds']);
  final artistMode =
      (rf['artistMatchMode'] as String?)?.trim().toLowerCase() ?? 'any';
  final keepScope =
      (rf['keepScope'] as String?)?.trim().toLowerCase() ?? 'all';

  bool matchSet(Set<String> active, List<String> required, String mode) {
    if (required.isEmpty) return true;
    return switch (mode) {
      'all' => required.every(active.contains),
      'exclude' => !required.any(active.contains),
      _ => required.any(active.contains),
    };
  }

  final reactions = _reactionsStateFor(transport);
  final keptAccountSet = transport._accountKeepKeys[accountId] ?? const <String>{};

  final filtered = <Map<String, Object?>>[];
  for (final item in rawItems) {
    final bm =
        ((item['totalBookmarks'] ?? item['bookmarkCount']) as num?)?.toInt() ??
        0;
    if (bm < minBm) continue;
    if (maxBm != null && maxBm > 0 && bm > maxBm) continue;
    final isR18 = item['isR18'] == true;
    if (r18Mode == 'safe' && isR18) continue;
    if (r18Mode == 'r18' && !isR18) continue;
    final isAi = item['isAi'] == true || item['isAiGenerated'] == true;
    if ((aiMode == 'hide_ai' || aiMode == 'exclude_ai') && isAi) continue;
    if (aiMode == 'only_ai' && !isAi) continue;
    if (hideBookmarked && item['isBookmarked'] == true) continue;

    final sid = ((item['sourceId'] as String?) ?? 'pixiv').trim().toLowerCase();
    final nid = '${item['id'] ?? item['numericId'] ?? ''}'.trim();
    final artKey = '$sid:$nid';
    final tags = [
      if (item['tags'] case final List tList)
        for (final t in tList) '${t ?? ''}'.trim().toLowerCase(),
      for (final eq in reactions.equivalentTagsForArtwork(artKey)) eq,
    ];
    if (tag.isNotEmpty && !tags.contains(tag)) continue;
    if (query.isNotEmpty) {
      final hay = [
        '${item['title'] ?? ''}'.toLowerCase(),
        '${item['translatedTitle'] ?? ''}'.toLowerCase(),
        '${item['artistName'] ?? ''}'.toLowerCase(),
        ...tags,
      ];
      if (!hay.any((h) => h.contains(query))) continue;
    }

    final inlineArt = strList(item['artworkReactions']);
    final activeArt = <String>{
      ...inlineArt,
      ...?reactions.artworkReactions[artKey],
    };
    if (!matchSet(activeArt, artIds, artMode)) continue;

    final identityId = (item['artistIdentityId'] as String?)?.trim() ?? '';
    final rawArtist = identityId.isNotEmpty
        ? (identityId.startsWith('identity:')
              ? identityId
              : 'identity:$identityId')
        : '${item['artistKey'] ?? item['artistId'] ?? item['numericArtistId'] ?? ''}'
              .trim();
    final canonicalArtist = rawArtist.isEmpty
        ? ''
        : reactions.normalizeArtistKey(transport, rawArtist);
    final activeArtist = <String>{
      ...strList(item['artistReactions']),
      if (canonicalArtist.isNotEmpty)
        ...?reactions.artistReactions[canonicalArtist],
      if (rawArtist.isNotEmpty && rawArtist != canonicalArtist)
        ...?reactions.artistReactions[rawArtist],
    };
    if (!matchSet(activeArtist, artistIds, artistMode)) continue;

    final explicitKept =
        item['isKept'] == true ||
        keptAccountSet.contains(artKey) ||
        activeArt.isNotEmpty;
    final passKeep = switch (keepScope) {
      'plain_keep_only' => explicitKept && activeArt.isEmpty,
      'reacted_only' => activeArt.isNotEmpty,
      'kept_only' => explicitKept,
      _ => true,
    };
    if (!passKeep) continue;

    filtered.add(item);
  }

  return PtiloBridgeResponse(
    id: id,
    ok: true,
    result: {
      'ok': true,
      'data': {
        'scope': scope,
        'totalBefore': rawItems.length,
        'totalCount': filtered.length,
        'items': filtered,
        'facets': const <Object?>[],
      },
    },
  );
}
