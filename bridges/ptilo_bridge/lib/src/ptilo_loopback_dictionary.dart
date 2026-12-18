part of 'ptilo_core_transport.dart';

final Expando<_LoopbackDictState> _dictLoopbackStates =
    Expando<_LoopbackDictState>('ptilo_dict_loopback');

_LoopbackDictState _dictStateFor(LoopbackPtiloTransport transport) =>
    _dictLoopbackStates[transport] ??= _LoopbackDictState();

final class _LoopbackDictEntry {
  _LoopbackDictEntry({
    required this.site,
    required this.rawTag,
    required this.canonicalTag,
    this.category = 'general',
    this.postCount = 100,
    this.description = '',
    this.enName = '',
    this.zhName = '',
    List<String>? aliases,
    List<String>? otherNames,
  }) : aliases = aliases ?? <String>[],
       otherNames = otherNames ?? <String>[];

  final String site;
  final String rawTag;
  final String canonicalTag;
  final String category;
  final int postCount;
  final String description;
  final String enName;
  String zhName;
  final List<String> aliases;
  final List<String> otherNames;
}

final class _LoopbackDictState {
  int seq = 0;

  final List<Map<String, Object?>> presets = _loopbackDictionaryPresets();

  final Map<String, Map<String, Object?>> sites = {
    'pixiv': {
      'siteNamespace': 'pixiv',
      'activeRev': '20261214-r1',
      'prevRev': '20261201-r0',
      'fileRelPath': 'pixiv/20261214-r1/dict.sqlite',
      'sha256': 'pixiv_sha_loopback',
      'rowCount': 169441,
      'updatedAt': 1765000000000,
      'versions': [
        {
          'revision': '20261214-r1',
          'fileRelPath': 'pixiv/20261214-r1/dict.sqlite',
          'sha256': 'pixiv_sha_loopback',
          'rowCount': 169441,
          'aliasCount': 12598,
          'translationCount': 169441,
          'sourceId': 'ffdkj_pixiv',
          'format': 'ffdkj_pixiv_sqlite',
          'createdAt': 1765000000000,
        },
        {
          'revision': '20261201-r0',
          'fileRelPath': 'pixiv/20261201-r0/dict.sqlite',
          'sha256': 'pixiv_prev_sha',
          'rowCount': 168900,
          'aliasCount': 12400,
          'translationCount': 168900,
          'sourceId': 'ffdkj_pixiv',
          'format': 'ffdkj_pixiv_sqlite',
          'createdAt': 1764000000000,
        },
      ],
    },
    'danbooru': {
      'siteNamespace': 'danbooru',
      'activeRev': '20261214-r1',
      'prevRev': null,
      'fileRelPath': 'danbooru/20261214-r1/dict.sqlite',
      'sha256': 'danbooru_sha_loopback',
      'rowCount': 342361,
      'updatedAt': 1765000000000,
      'versions': [
        {
          'revision': '20261214-r1',
          'fileRelPath': 'danbooru/20261214-r1/dict.sqlite',
          'sha256': 'danbooru_sha_loopback',
          'rowCount': 342361,
          'aliasCount': 0,
          'translationCount': 342361,
          'sourceId': 'ffdkj_danbooru',
          'format': 'ffdkj_danbooru_sqlite',
          'createdAt': 1765000000000,
        },
      ],
    },
  };

  final List<_LoopbackDictEntry> entries = _loopbackDictionaryEntries();

  final Map<String, Map<String, Object?>> overrides = {};
  final Map<String, Map<String, Object?>> aliases = {};
  final Map<String, String> onlineCache = {};
  final Map<String, List<String>> localTags = {
    'pixiv::::120001': ['精选', '光影参考'],
  };
  final Map<String, List<String>> remoteBookmarkTags = {
    'pixiv::::120001': ['初音ミク', '風景'],
  };
  final List<Map<String, Object?>> observedArchive = [
    {
      'siteNamespace': 'pawchive',
      'service': 'fanbox',
      'creatorId': 'creator_99',
      'rawTag': '高画質版',
      'postCount': 24,
      'firstSeenAt': 1764000000000,
      'lastSeenAt': 1765000000000,
    },
    {
      'siteNamespace': 'pawchive',
      'service': 'patreon',
      'creatorId': 'creator_21',
      'rawTag': 'sketchbook',
      'postCount': 12,
      'firstSeenAt': 1764100000000,
      'lastSeenAt': 1765000100000,
    },
  ];
  final Map<String, Map<String, Object?>> plans = {};
  final Map<String, Map<String, Object?>> syncProgress = {};

  String overrideKey(String site, String service, String rawTag, String loc) =>
      '${site.toLowerCase()}::${service.toLowerCase()}::$rawTag::$loc';

  String workKey(String site, String service, String workId) =>
      '${site.toLowerCase()}::${service.toLowerCase()}::$workId';

  Map<String, Object?>? buildCard(
    String site,
    String service,
    String rawOrAlias,
    String locale,
  ) {
    final normSite = site.trim().toLowerCase();
    final normSvc = service.trim().toLowerCase();
    final normTag = rawOrAlias.trim();
    if (normTag.isEmpty) return null;

    var resolvedCanonical = normTag;
    var matchedVia = 'raw_tag';
    final aliasRec = aliases[overrideKey(normSite, normSvc, normTag, locale)];
    if (aliasRec != null) {
      resolvedCanonical = '${aliasRec['targetCanonical']}';
      matchedVia = 'user_alias';
    } else {
      for (final e in entries) {
        if (e.site == normSite && e.aliases.contains(normTag.toLowerCase())) {
          resolvedCanonical = e.canonicalTag;
          matchedVia = 'alias';
          break;
        }
      }
    }

    _LoopbackDictEntry? entry;
    for (final e in entries) {
      if (e.site == normSite &&
          (e.rawTag == resolvedCanonical ||
              e.canonicalTag == resolvedCanonical)) {
        entry = e;
        break;
      }
    }

    final ov =
        overrides[overrideKey(normSite, normSvc, resolvedCanonical, locale)] ??
        overrides[overrideKey(normSite, '', resolvedCanonical, locale)];
    final cached = onlineCache['$normSite::$resolvedCanonical::$locale'];

    if (entry == null && ov == null && cached == null) return null;

    final translations = <Map<String, Object?>>[
      if (ov != null)
        {
          'displayName': ov['displayName'],
          'locale': ov['locale'],
          'source': (ov['isLocked'] == true)
              ? 'user_manual_locked'
              : 'user_manual',
          'revision': 'local',
          'confidence': 1.0,
          'priorityRank': (ov['isLocked'] == true) ? 100 : 90,
          'isLocked': ov['isLocked'] == true,
        },
      if (entry != null && entry.zhName.isNotEmpty)
        {
          'displayName': entry.zhName,
          'locale': locale,
          'source': 'curated_community',
          'revision': '${sites[normSite]?['activeRev'] ?? 'local'}',
          'confidence': 0.95,
          'priorityRank': 70,
          'isLocked': false,
        },
      if (cached != null)
        {
          'displayName': cached,
          'locale': locale,
          'source': 'online_cache',
          'revision': 'online',
          'confidence': 0.8,
          'priorityRank': 50,
          'isLocked': false,
        },
    ];
    final preferred = translations.isEmpty ? null : translations.first;
    return {
      'siteNamespace': normSite,
      'subScope': normSvc,
      'rawTag': entry?.rawTag ?? resolvedCanonical,
      'canonicalTag': entry?.canonicalTag ?? resolvedCanonical,
      'category': entry?.category ?? 'general',
      // Mirrors the Rust `normalize_category_tokens` contract (comma multi-label
      // for Pixiv, single semantic label for booru sites).
      'categories': (entry?.category ?? 'general')
          .split(RegExp(r'[;,|/]'))
          .map((s) => s.trim().toLowerCase())
          .where((s) => s.isNotEmpty)
          .toSet()
          .toList(growable: false),
      'postCount': entry?.postCount ?? 0,
      'description': entry?.description ?? '',
      'enName': entry?.enName ?? '',
      'aliases': entry?.aliases ?? const <String>[],
      'otherNames': entry?.otherNames ?? const <String>[],
      'translations': translations,
      'preferredDisplay': preferred,
      'matchedVia': matchedVia,
    };
  }
}

PtiloBridgeResponse? _maybeInvokeDictionaryAndAgentLoopback(
  LoopbackPtiloTransport transport,
  String id,
  String method,
  Map<String, Object?> params,
) {
  final st = _dictStateFor(transport);
  PtiloBridgeResponse okData(Object? data) =>
      PtiloBridgeResponse(id: id, ok: true, result: {'ok': true, 'data': data});
  PtiloBridgeResponse errMsg(String code, String msg) => PtiloBridgeResponse(
    id: id,
    ok: true,
    result: {
      'ok': false,
      'error': {'code': code, 'message': msg, 'retryable': false},
    },
  );

  String str(String key, [String fallback = '']) {
    final v = params[key];
    if (v == null) return fallback;
    final t = '$v'.trim();
    return t.isEmpty ? fallback : t;
  }

  List<String> strList(String key) {
    final raw = params[key];
    if (raw is! List) return const [];
    return raw
        .map((e) => '$e'.trim())
        .where((e) => e.isNotEmpty)
        .toList(growable: false);
  }

  final now = DateTime.now().millisecondsSinceEpoch;
  switch (method) {
    case 'dictionary.presets':
      return okData({'count': st.presets.length, 'items': st.presets});
    case 'dictionary.status':
      return okData({
        'dictionariesDir': '/tmp/freya/ptilo/dictionaries',
        'tagUserDbInMemory': false,
        'schemaVersion': 1,
        'siteCount': st.sites.length,
        'sites': st.sites.values.toList(growable: false),
        'userOverrideCount': st.overrides.length,
        'userAliasCount': st.aliases.length,
        'onlineCacheCount': st.onlineCache.length,
        'observedArchiveTagCount': st.observedArchive.length,
        'bookmarkLocalTagCount': st.localTags.values.fold<int>(
          0,
          (acc, list) => acc + list.length,
        ),
      });
    case 'dictionary.sync_progress':
      final presetFilter = str('preset');
      final items = st.syncProgress.values
          .where((e) => presetFilter.isEmpty || e['presetId'] == presetFilter)
          .toList(growable: false);
      return okData({'count': items.length, 'items': items});
    case 'dictionary.check_updates':
      final requested = strList('presets');
      final mirror = str('mirror', 'DIRECT');
      final targetPresets = requested.isEmpty
          ? st.presets
          : st.presets
                .where((p) => requested.contains('${p['id']}'))
                .toList(growable: false);
      var updatesAvailable = 0;
      final checkItems = <Map<String, Object?>>[];
      for (final p in targetPresets) {
        final pid = '${p['id']}';
        final site = '${p['site']}';
        final format = '${p['inputFormat']}';
        final ns = pid == 'deepghs_danbooru_wiki' ? 'danbooru_wiki' : site;
        final siteEntry = st.sites[ns];
        final versions = ((siteEntry?['versions'] as List?) ?? const [])
            .whereType<Map>();
        Map<dynamic, dynamic>? matchedVer;
        for (final v in versions) {
          if (v['sourceId'] == pid || v['format'] == format) {
            matchedVer = v;
            break;
          }
        }
        final installed = matchedVer != null;
        final localUpdated = (matchedVer?['createdAt'] as num?)?.toInt();
        // Simulate one installed preset having a newer upstream release until synced.
        final isStaleDefault =
            installed && pid == 'ffdkj_pixiv' && (localUpdated ?? 0) <= 1765000000000;
        final status = !installed
            ? 'not_installed'
            : isStaleDefault
            ? 'update_available'
            : 'up_to_date';
        if (status == 'update_available') updatesAvailable += 1;
        final approxBytes = ((p['approxSizeMb'] as num?)?.toInt() ?? 10) * 1024 * 1024;
        checkItems.add({
          'presetId': pid,
          'site': site,
          'installed': installed,
          'localRevision': matchedVer?['revision'],
          'localRowCount': (matchedVer?['rowCount'] as num?)?.toInt() ?? 0,
          'localUpdatedAtMs': localUpdated,
          'remoteEtag': '"etag-$pid"',
          'remoteLastModified': 'Tue, 16 Dec 2026 08:00:00 GMT',
          'remoteLastModifiedMs': now,
          'remoteSizeBytes': approxBytes,
          'checkedUrl': ((p['urls'] as List?)?.isNotEmpty ?? false)
              ? '${(p['urls'] as List).first}'
              : null,
          'status': status,
          'message': switch (status) {
            'update_available' => '上游有新版本可同步',
            'up_to_date' => '已是最新',
            _ => '本地尚未下载',
          },
        });
      }
      return okData({
        'checkedAtMs': now,
        'mirror': mirror,
        'count': checkItems.length,
        'updatesAvailable': updatesAvailable,
        'failedCount': 0,
        'items': checkItems,
      });
    case 'dictionary.list_versions':
      final site = str('site').toLowerCase();
      final items = site.isEmpty
          ? st.sites.values.toList(growable: false)
          : [if (st.sites[site] != null) st.sites[site]!];
      return okData({'count': items.length, 'items': items});
    case 'dictionary.sync':
    case 'dictionary.import':
      final presetId = str('preset');
      Map<String, Object?>? preset;
      for (final p in st.presets) {
        if (p['id'] == presetId) {
          preset = p;
          break;
        }
      }
      final site = str(
        'site',
        (preset?['site'] as String?) ??
            (presetId.contains('danbooru') ? 'danbooru' : 'pixiv'),
      ).toLowerCase();
      // The wiki mirror publishes into its own namespace, mirroring Rust.
      final resolvedSite = presetId == 'deepghs_danbooru_wiki'
          ? 'danbooru_wiki'
          : site;
      final format = str(
        'inputFormat',
        (preset?['inputFormat'] as String?) ?? 'ffdkj_pixiv_sqlite',
      );
      final rev = str('revision', '20261215-r${++st.seq}');
      final existing = st.sites[resolvedSite];
      final prev = existing?['activeRev'] as String?;
      final versions =
          List<Map<String, Object?>>.from(
            (existing?['versions'] as List?) ?? const [],
          )..insert(0, {
            'revision': rev,
            'fileRelPath': '$resolvedSite/$rev/dict.sqlite',
            'sha256': 'sha_$rev',
            'rowCount': 170000,
            'aliasCount': 12600,
            'translationCount': 170000,
            'sourceId': presetId.isEmpty ? 'local_import' : presetId,
            'format': format,
            'createdAt': now,
          });
      st.sites[resolvedSite] = {
        'siteNamespace': resolvedSite,
        'activeRev': rev,
        'prevRev': prev,
        'fileRelPath': '$resolvedSite/$rev/dict.sqlite',
        'sha256': 'sha_$rev',
        'rowCount': 170000,
        'updatedAt': now,
        'versions': versions,
      };
      if (presetId.isNotEmpty) {
        final approxBytes =
            ((preset?['approxSizeMb'] as num?)?.toInt() ?? 15) * 1024 * 1024;
        st.syncProgress[presetId] = {
          'presetId': presetId,
          'site': resolvedSite,
          'phase': 'completed',
          'downloadedBytes': approxBytes,
          'totalBytes': approxBytes,
          'progress': 1.0,
          'activeUrl': null,
          'message': '170000 条已导入',
          'updatedAtMs': now,
        };
      }
      return okData({
        'siteNamespace': resolvedSite,
        'format': format,
        'revision': rev,
        'rowCount': 170000,
        'aliasCount': 12600,
        'translationCount': 170000,
        'sha256': 'sha_$rev',
        'releasePath': '/tmp/freya/ptilo/dictionaries/$site/$rev/dict.sqlite',
        'rollbackAvailable': prev != null,
      });
    case 'dictionary.rollback':
      final site = str('site').toLowerCase();
      final entry = st.sites[site];
      if (entry == null) return errMsg('NOT_FOUND', 'no dictionary for $site');
      final versions = List<Map<String, Object?>>.from(
        (entry['versions'] as List?) ?? const [],
      );
      final targetRev = str('revision', '${entry['prevRev'] ?? ''}');
      if (targetRev.isEmpty) {
        return errMsg('INVALID_ARGUMENT', 'no previous revision available');
      }
      final prev = entry['activeRev'];
      entry['prevRev'] = prev;
      entry['activeRev'] = targetRev;
      entry['updatedAt'] = now;
      entry['versions'] = versions;
      return okData(Map<String, Object?>.from(entry));
    case 'dictionary.crosslink.build':
      final source = str('source', 'pixiv').toLowerCase();
      final target = str('target', 'danbooru').toLowerCase();
      if (source == target) {
        return errMsg(
          'INVALID_ARGUMENT',
          'cross-site mapping requires two distinct sites',
        );
      }
      if (st.sites[source] == null) {
        return errMsg(
          'INVALID_ARGUMENT',
          "source dictionary '$source' is not imported",
        );
      }
      if (st.sites[target] == null) {
        return errMsg(
          'INVALID_ARGUMENT',
          "target dictionary '$target' is not imported",
        );
      }
      const linkCount = 62140;
      const byName = 10722;
      const byAlias = 2912;
      const byOtherName = 48506;
      final rev = 'cross-$source-$target-${++st.seq}';
      final existing = st.sites['cross_links'];
      final prev = existing?['activeRev'] as String?;
      final versions =
          List<Map<String, Object?>>.from(
            (existing?['versions'] as List?) ?? const [],
          )..insert(0, {
            'revision': rev,
            'fileRelPath': 'cross_links/$rev/dict.sqlite',
            'sha256': 'sha_$rev',
            'rowCount': linkCount,
            'aliasCount': byAlias,
            'translationCount': linkCount,
            'sourceId': 'cross_${source}_$target',
            'format': 'cross_links_jsonl',
            'createdAt': now,
          });
      st.sites['cross_links'] = {
        'siteNamespace': 'cross_links',
        'activeRev': rev,
        'prevRev': prev,
        'fileRelPath': 'cross_links/$rev/dict.sqlite',
        'sha256': 'sha_$rev',
        'rowCount': linkCount,
        'updatedAt': now,
        'versions': versions,
      };
      return okData({
        'sourceSite': source,
        'targetSite': target,
        'sourceRows': st.sites[source]!['rowCount'] ?? 0,
        'linkCount': linkCount,
        'byName': byName,
        'byAlias': byAlias,
        'byOtherName': byOtherName,
        'revision': rev,
      });
    case 'dictionary.override.list':
      final site = str('site').toLowerCase();
      final items = st.overrides.values
          .where((e) => site.isEmpty || e['siteNamespace'] == site)
          .toList(growable: false);
      return okData({'count': items.length, 'items': items});
    case 'dictionary.override.set':
      final site = str('site').toLowerCase();
      final svc = str('service').toLowerCase();
      final rawTag = str('rawTag');
      final locale = str('locale', 'zh_CN');
      final display = str('displayName');
      if (site.isEmpty || rawTag.isEmpty || display.isEmpty) {
        return errMsg('INVALID_ARGUMENT', 'site, rawTag, displayName required');
      }
      final rec = {
        'siteNamespace': site,
        'subScope': svc,
        'rawTag': rawTag,
        'locale': locale,
        'displayName': display,
        'isLocked': params['isLocked'] == true,
        'note': str('note'),
        'updatedAt': now,
      };
      st.overrides[st.overrideKey(site, svc, rawTag, locale)] = rec;
      return okData(rec);
    case 'dictionary.override.delete':
      final removed = st.overrides.remove(
        st.overrideKey(
          str('site').toLowerCase(),
          str('service').toLowerCase(),
          str('rawTag'),
          str('locale', 'zh_CN'),
        ),
      );
      return okData({'deleted': removed != null});
    case 'dictionary.alias.list':
      final site = str('site').toLowerCase();
      final items = st.aliases.values
          .where((e) => site.isEmpty || e['siteNamespace'] == site)
          .toList(growable: false);
      return okData({'count': items.length, 'items': items});
    case 'dictionary.alias.add':
      final site = str('site').toLowerCase();
      final svc = str('service').toLowerCase();
      final alias = str('alias');
      final target = str('targetCanonical');
      final locale = str('locale', 'zh_CN');
      final rec = {
        'siteNamespace': site,
        'subScope': svc,
        'alias': alias,
        'targetCanonical': target,
        'locale': locale,
        'updatedAt': now,
      };
      st.aliases[st.overrideKey(site, svc, alias, locale)] = rec;
      return okData(rec);
    case 'dictionary.alias.delete':
      final removed = st.aliases.remove(
        st.overrideKey(
          str('site').toLowerCase(),
          str('service').toLowerCase(),
          str('alias'),
          str('locale', 'zh_CN'),
        ),
      );
      return okData({'deleted': removed != null});
    case 'tags.lookup':
      final card = st.buildCard(
        str('site', 'pixiv'),
        str('service'),
        str('tag'),
        str('locale', 'zh_CN'),
      );
      return okData({'found': card != null, 'card': card});
    case 'tags.search':
      final site = str('site', 'pixiv').toLowerCase();
      final svc = str('service').toLowerCase();
      final q = str('query').toLowerCase();
      final loc = str('locale', 'zh_CN');
      final matches = <Map<String, Object?>>[];
      for (final e in st.entries) {
        if (e.site != site) continue;
        if (e.rawTag.toLowerCase().contains(q) ||
            e.zhName.toLowerCase().contains(q) ||
            e.enName.toLowerCase().contains(q) ||
            e.aliases.any((a) => a.toLowerCase().contains(q))) {
          final card = st.buildCard(site, svc, e.rawTag, loc);
          if (card != null) matches.add(card);
        }
      }
      return okData({'count': matches.length, 'items': matches});
    case 'tags.translate_batch':
      final site = str('site', 'pixiv').toLowerCase();
      final svc = str('service').toLowerCase();
      final loc = str('locale', 'zh_CN');
      final tags = strList('tags');
      final allowOnline = params['allowOnlineLookup'] == true;
      final allowLlm = params['allowLlmFallback'] == true;
      var usedOnline = false;
      if (allowOnline) {
        for (final t in tags) {
          if (st.buildCard(site, svc, t, loc) == null) {
            st.onlineCache['$site::$t::$loc'] = '$t (在线词条)';
            usedOnline = true;
          }
        }
      }
      final items = [
        for (final t in tags)
          () {
            final card = st.buildCard(site, svc, t, loc);
            final pref = card?['preferredDisplay'] as Map<String, Object?>?;
            return {
              'tag': t,
              'found': card != null,
              'displayName': pref?['displayName'],
              'card': card,
            };
          }(),
      ];
      return okData({
        'site': site,
        'service': svc.isEmpty ? null : svc,
        'locale': loc,
        'onlineLookupUsed': usedOnline,
        'llmFallbackUsed': allowLlm,
        'count': items.length,
        'items': items,
      });
    case 'tags.correspond':
      final site = str('site', 'pixiv').toLowerCase();
      final svc = str('service').toLowerCase();
      final tag = str('tag');
      final loc = str('locale', 'zh_CN');
      final card = st.buildCard(site, svc, tag, loc);
      final anchor =
          (card?['canonicalTag'] as String?) ??
          (card?['rawTag'] as String?) ??
          tag;
      String normalize(String value) =>
          value.trim().toLowerCase().replaceAll(RegExp(r'[\s\-.]'), '_');
      final requestedTargets = strList('targets')
          .map((t) => t.toLowerCase())
          .where((t) => t.isNotEmpty)
          .toSet();
      final links = <Map<String, Object?>>[];
      for (final target in st.entries) {
        if (target.site == site) continue;
        if (requestedTargets.isNotEmpty &&
            !requestedTargets.contains(target.site)) {
          continue;
        }
        final sourceKeys = <String>{
          normalize(anchor),
          if (card != null) normalize((card['enName'] as String?) ?? ''),
        }..remove('');
        final targetKeys = <String>{
          normalize(target.rawTag),
          normalize(target.canonicalTag),
          ...target.aliases.map(normalize),
        }..remove('');
        final otherKeys = target.otherNames.map(normalize).toSet();
        String? via;
        var confidence = 0.0;
        if (sourceKeys.any(targetKeys.contains)) {
          via = '${target.site}_name';
          confidence = 0.95;
        } else if (sourceKeys.any(otherKeys.contains)) {
          via = '${target.site}_other_name';
          confidence = 0.8;
        }
        if (via == null) continue;
        links.add({
          'targetSite': target.site,
          'targetCanonical': target.canonicalTag,
          'confidence': confidence,
          'matchedVia': via,
          'card': st.buildCard(target.site, '', target.rawTag, loc),
        });
      }
      return okData({
        'site': site,
        'tag': anchor,
        'card': card,
        'links': links,
      });
    case 'tags.resolve_for_remote':
      return okData(_resolveForRemoteLoopback(st, params));
    case 'tags.archive.observed_list':
      final site = str('site', 'pawchive').toLowerCase();
      final svc = str('service').toLowerCase();
      final kw = str('keyword').toLowerCase();
      final items = st.observedArchive
          .where(
            (e) =>
                e['siteNamespace'] == site &&
                (svc.isEmpty || e['service'] == svc) &&
                (kw.isEmpty || '${e['rawTag']}'.toLowerCase().contains(kw)),
          )
          .toList(growable: false);
      return okData({'count': items.length, 'items': items});
    case 'bookmarks.inspect':
      final src = str('source', 'pixiv').toLowerCase();
      final svc = str('service').toLowerCase();
      final wid = str('workId');
      final loc = str('locale', 'zh_CN');
      final remote =
          st.remoteBookmarkTags[st.workKey(src, svc, wid)] ??
          (src == 'pixiv' ? const ['初音ミク', '風景'] : const ['blue_eyes']);
      final local = st.localTags[st.workKey(src, svc, wid)] ?? const <String>[];
      return okData({
        'source': src,
        if (svc.isNotEmpty) 'service': svc,
        'workId': wid,
        'title': 'Work #$wid',
        'isBookmarked': true,
        'restrict': 'public',
        'stateSource': src == 'pixiv'
            ? 'local_mirror'
            : 'local_source_bookmark',
        'remoteSyncSupported': src == 'pixiv',
        'remoteTags': remote,
        'translatedTags': [
          for (final raw in remote)
            {
              'rawTag': raw,
              'displayName':
                  (st.buildCard(src, svc, raw, loc)?['preferredDisplay']
                      as Map<String, Object?>?)?['displayName'],
            },
        ],
        'localTags': local,
      });
    case 'bookmarks.local_tags.patch':
      final src = str('source', 'pixiv').toLowerCase();
      final svc = str('service').toLowerCase();
      final wid = str('workId');
      final key = st.workKey(src, svc, wid);
      final current = List<String>.from(st.localTags[key] ?? const []);
      current.removeWhere((t) => strList('removeTags').contains(t));
      for (final a in strList('addTags')) {
        if (!current.contains(a)) current.add(a);
      }
      st.localTags[key] = current;
      return okData({
        'source': src,
        'service': svc,
        'workId': wid,
        'localTags': current,
      });
    case 'agent_ops.bookmarks.plan':
      return okData(_planAgentLoopback(st, params, now));
    case 'agent_ops.bookmarks.apply':
    case 'agent_ops.bookmarks.retry':
      return okData(_applyAgentLoopback(st, params, now));
    case 'agent_ops.bookmarks.list':
      final items = st.plans.values
          .map((e) => Map<String, Object?>.from(e['plan']! as Map))
          .toList(growable: false);
      return okData({'count': items.length, 'items': items});
    case 'agent_ops.bookmarks.inspect':
      final detail = st.plans[str('planId')];
      if (detail == null) return errMsg('NOT_FOUND', 'plan not found');
      return okData(detail);
    case 'agent_ops.bookmarks.rollback':
      final pid = str('planId');
      final detail = st.plans[pid];
      if (detail == null) return errMsg('NOT_FOUND', 'plan not found');
      if (params['confirmedByUser'] != true) {
        return errMsg('INVALID_ARGUMENT', 'confirmedByUser=true required');
      }
      final plan = detail['plan']! as Map<String, Object?>;
      final items = List<Map<String, Object?>>.from(detail['items']! as List);
      for (final item in items) {
        final before = List<String>.from(
          ((item['beforeState'] as Map?)?['tags'] as List?) ?? const [],
        );
        final key = st.workKey(
          '${item['sourceId']}',
          '${item['service']}',
          '${item['workId']}',
        );
        if (plan['targetScope'] == 'local_tags') {
          st.localTags[key] = before;
        } else {
          st.remoteBookmarkTags[key] = before;
        }
        item['status'] = 'ROLLED_BACK';
      }
      plan['status'] = 'ROLLED_BACK';
      return okData({
        'planId': pid,
        'status': 'ROLLED_BACK',
        'rolledBackCount': items.length,
        'failedCount': 0,
      });
    default:
      return null;
  }
}

Map<String, Object?> _resolveForRemoteLoopback(
  _LoopbackDictState st,
  Map<String, Object?> params,
) {
  final site = '${params['site'] ?? 'pixiv'}'.trim().toLowerCase();
  final svc = '${params['service'] ?? ''}'.trim().toLowerCase();
  final mode = '${params['mode'] ?? 'strict_raw'}'.trim();
  final tags = (params['tags'] as List? ?? const [])
      .map((e) => '$e'.trim())
      .where((e) => e.isNotEmpty);
  var unresolved = 0;
  final resolved = <String>[];
  final items = <Map<String, Object?>>[];
  for (final tag in tags) {
    final displayMatches = st.entries
        .where((e) => e.site == site && e.zhName == tag)
        .map((e) => e.rawTag)
        .toList(growable: false);
    if (displayMatches.isNotEmpty &&
        mode == 'strict_raw' &&
        !st.entries.any((e) => e.site == site && e.rawTag == tag)) {
      unresolved += 1;
      items.add({
        'input': tag,
        'normalizedInput': tag,
        'status': 'UNRESOLVED',
        'resolvedTag': null,
        'canonicalTag': null,
        'displayName': tag,
        'warning':
            'UNRESOLVED_DISPLAY_TAG: "$tag" is a display translation; resolve to raw tag (${displayMatches.join(', ')})',
        'candidates': displayMatches,
      });
    } else if (displayMatches.length == 1 && mode == 'resolve_to_canonical') {
      resolved.add(displayMatches.first);
      items.add({
        'input': tag,
        'normalizedInput': tag,
        'status': 'RESOLVED_CANONICAL',
        'resolvedTag': displayMatches.first,
        'canonicalTag': displayMatches.first,
        'displayName': tag,
        'warning': null,
        'candidates': displayMatches,
      });
    } else {
      resolved.add(tag);
      items.add({
        'input': tag,
        'normalizedInput': tag,
        'status': 'RESOLVED_RAW',
        'resolvedTag': tag,
        'canonicalTag': tag,
        'displayName': null,
        'warning': null,
        'candidates': const <String>[],
      });
    }
  }
  return {
    'siteNamespace': site,
    'subScope': svc,
    'mode': mode,
    'unresolvedCount': unresolved,
    'ambiguousCount': 0,
    'resolvedTags': resolved,
    'items': items,
  };
}

Map<String, Object?> _planAgentLoopback(
  _LoopbackDictState st,
  Map<String, Object?> params,
  int now,
) {
  final source = '${params['source'] ?? 'pixiv'}'.trim().toLowerCase();
  final svc = '${params['service'] ?? ''}'.trim().toLowerCase();
  final scope = '${params['targetScope'] ?? 'remote_bookmark_tags'}'.trim();
  final mode = '${params['tagResolutionMode'] ?? 'strict_raw'}'.trim();
  final wids = (params['workIds'] as List? ?? const [])
      .map((e) => '$e'.trim())
      .where((e) => e.isNotEmpty)
      .toList(growable: false);
  final addTags = (params['addTags'] as List? ?? const [])
      .map((e) => '$e'.trim())
      .where((e) => e.isNotEmpty)
      .toList(growable: false);
  final rmTags = (params['removeTags'] as List? ?? const [])
      .map((e) => '$e'.trim())
      .where((e) => e.isNotEmpty)
      .toList(growable: false);
  final pid = 'plan_${++st.seq}_$now';
  final pHash = 'hash_$pid';
  var unresolved = 0;
  final warnings = <Map<String, Object?>>[];
  final items = <Map<String, Object?>>[];

  for (var i = 0; i < wids.length; i++) {
    final wid = wids[i];
    List<String> resolvedAdd = addTags;
    List<String> resolvedRm = rmTags;
    var resStatus = scope == 'local_tags' ? 'LOCAL_ONLY' : 'RESOLVED_RAW';
    if (scope == 'remote_bookmark_tags') {
      final rep = _resolveForRemoteLoopback(st, {
        'site': source,
        'service': svc,
        'mode': mode,
        'tags': addTags,
      });
      resolvedAdd = List<String>.from(rep['resolvedTags']! as List);
      final u = rep['unresolvedCount']! as int;
      if (u > 0) {
        unresolved += u;
        resStatus = 'UNRESOLVED';
        for (final r in (rep['items']! as List).whereType<Map>()) {
          if (r['warning'] != null) {
            warnings.add({
              'workId': wid,
              'input': r['input'],
              'status': r['status'],
              'warning': r['warning'],
              'candidates': r['candidates'],
            });
          }
        }
      }
    }
    items.add({
      'itemId': '$pid:item:$i',
      'planId': pid,
      'seq': i,
      'sourceId': source,
      'service': svc,
      'workId': wid,
      'expectedRestrict': '${params['expectedRestrict'] ?? 'public'}',
      'requestedAdd': addTags,
      'requestedRemove': rmTags,
      'resolvedAdd': resolvedAdd,
      'resolvedRemove': resolvedRm,
      'resolutionStatus': resStatus,
      'status': 'PLANNED',
      'beforeState': const <String, Object?>{},
      'afterState': const <String, Object?>{},
      'attempts': 0,
      'errorMessage': '',
      'updatedAt': now,
    });
  }

  final planStatus = unresolved > 0 ? 'BLOCKED_UNRESOLVED' : 'PLANNED';
  final plan = {
    'planId': pid,
    'planHash': pHash,
    'sourceId': source,
    'service': svc,
    'targetScope': scope,
    'tagResolutionMode': mode,
    'status': planStatus,
    'unresolvedCount': unresolved,
    'idempotencyKey': null,
    'createdAt': now,
    'expiresAt': now + 900000,
    'appliedAt': null,
    'summary': {'plannedItems': items.length, 'unresolvedCount': unresolved},
  };
  st.plans[pid] = {'plan': plan, 'items': items};
  return {
    'planId': pid,
    'planHash': pHash,
    'source': source,
    'service': svc,
    'targetScope': scope,
    'tagResolutionMode': mode,
    'status': planStatus,
    'unresolvedCount': unresolved,
    'expiresAt': now + 900000,
    'displayTagWarnings': warnings,
    'items': items,
  };
}

Map<String, Object?> _applyAgentLoopback(
  _LoopbackDictState st,
  Map<String, Object?> params,
  int now,
) {
  final pid = '${params['planId'] ?? ''}'.trim();
  final detail = st.plans[pid];
  if (detail == null) {
    return {
      'planId': pid,
      'planHash': '',
      'status': 'FAILED',
      'idempotentReplay': false,
      'succeededCount': 0,
      'skippedIdempotentCount': 0,
      'failedCount': 1,
      'items': const <Object?>[],
    };
  }
  final plan = detail['plan']! as Map<String, Object?>;
  final items = List<Map<String, Object?>>.from(detail['items']! as List);
  final idem = '${params['idempotencyKey'] ?? ''}'.trim();
  if (idem.isNotEmpty && plan['idempotencyKey'] == idem) {
    return {
      'planId': pid,
      'planHash': plan['planHash'],
      'status': plan['status'],
      'idempotentReplay': true,
      'succeededCount': 0,
      'skippedIdempotentCount': items.length,
      'failedCount': 0,
      'items': items,
    };
  }
  for (final item in items) {
    final key = st.workKey(
      '${item['sourceId']}',
      '${item['service']}',
      '${item['workId']}',
    );
    final isLocal = plan['targetScope'] == 'local_tags';
    final store = isLocal ? st.localTags : st.remoteBookmarkTags;
    final before = List<String>.from(
      store[key] ?? (isLocal ? const [] : const ['初音ミク', '風景']),
    );
    final after = List<String>.from(before)
      ..removeWhere((t) => (item['resolvedRemove'] as List).contains(t));
    for (final a in (item['resolvedAdd'] as List)) {
      if (!after.contains('$a')) after.add('$a');
    }
    store[key] = after;
    item['beforeState'] = {'tags': before};
    item['afterState'] = {'tags': after};
    item['status'] = 'SUCCEEDED';
    item['attempts'] = ((item['attempts'] as int?) ?? 0) + 1;
    item['updatedAt'] = now;
  }
  plan['status'] = 'APPLIED';
  plan['idempotencyKey'] = idem;
  plan['appliedAt'] = now;
  return {
    'planId': pid,
    'planHash': plan['planHash'],
    'status': 'APPLIED',
    'idempotentReplay': false,
    'succeededCount': items.length,
    'skippedIdempotentCount': 0,
    'failedCount': 0,
    'items': items,
  };
}
