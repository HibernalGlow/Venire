import 'package:flutter/foundation.dart';

import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';

part 'ptilo_bookmark_agent_models.dart';
part 'ptilo_dictionary_models.dart';

String _s(Object? value, [String fallback = '']) {
  if (value == null) return fallback;
  final text = '$value'.trim();
  return text.isEmpty ? fallback : text;
}

int _i(Object? value, [int fallback = 0]) =>
    value is num ? value.toInt() : fallback;

double _d(Object? value, [double fallback = 0.0]) =>
    value is num ? value.toDouble() : fallback;

bool _b(Object? value, [bool fallback = false]) =>
    value is bool ? value : fallback;

List<String> _strList(Object? value) {
  if (value is! List) return const [];
  return value
      .map((e) => _s(e))
      .where((e) => e.isNotEmpty)
      .toList(growable: false);
}

Map<String, Object?> _asMap(Object? value) =>
    value is Map ? Map<String, Object?>.from(value) : const {};

List<Map<String, Object?>> _mapList(Object? value) {
  if (value is! List) return const [];
  return value
      .whereType<Map>()
      .map((e) => Map<String, Object?>.from(e))
      .toList(growable: false);
}

extension PtiloCoreClientDictionaryExt on PtiloCoreClient {
  Future<Map<String, Object?>> _invokeDictData(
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
        final err = _asMap(env['error']);
        throw PtiloBridgeError(
          code: _s(err['code'], 'PTILO_ERROR'),
          message: _s(err['message'], '$method failed'),
          retryable: _b(err['retryable']),
        );
      }
      final data = env['data'];
      if (data is Map) return Map<String, Object?>.from(data);
      return env;
    }
    return const {};
  }

  Future<List<PtiloDictionaryPreset>> dictionaryPresets() async {
    final data = await _invokeDictData('dictionary.presets');
    return _mapList(data['items'])
        .map(PtiloDictionaryPreset.fromJson)
        .toList(growable: false);
  }

  Future<PtiloDictionaryStatus> dictionaryStatus() async {
    final data = await _invokeDictData('dictionary.status');
    return PtiloDictionaryStatus.fromJson(data);
  }

  /// Queries live download/import progress for all or one dictionary preset.
  Future<List<PtiloDictionarySyncProgress>> dictionarySyncProgress({
    String? preset,
  }) async {
    final data = await _invokeDictData('dictionary.sync_progress', {
      if (preset != null && preset.trim().isNotEmpty) 'preset': preset.trim(),
    });
    return _mapList(data['items'])
        .map(PtiloDictionarySyncProgress.fromJson)
        .toList(growable: false);
  }

  /// Probes upstream HTTP headers (`HEAD`) to detect whether newer dictionary
  /// releases are available compared with locally imported revisions.
  Future<PtiloDictionaryUpdateCheckResult> dictionaryCheckUpdates({
    List<String>? presets,
    String mirror = 'DIRECT',
  }) async {
    final data = await _invokeDictData('dictionary.check_updates', {
      if (presets != null && presets.isNotEmpty) 'presets': presets,
      'mirror': mirror,
    });
    return PtiloDictionaryUpdateCheckResult.fromJson(data);
  }

  Future<List<PtiloDictionarySiteEntry>> dictionaryListVersions({
    String? site,
  }) async {
    final data = await _invokeDictData('dictionary.list_versions', {
      if (site != null && site.trim().isNotEmpty) 'site': site.trim(),
    });
    return _mapList(data['items'])
        .map(PtiloDictionarySiteEntry.fromJson)
        .toList(growable: false);
  }

  Future<PtiloDictionaryImportReport> dictionaryImport({
    required String site,
    required String inputFormat,
    String? path,
    String? url,
    String? revision,
    String mirror = 'direct',
    bool mergeWithActive = true,
  }) async {
    final data = await _invokeDictData('dictionary.import', {
      'site': site.trim(),
      'inputFormat': inputFormat.trim(),
      if (path != null && path.trim().isNotEmpty) 'path': path.trim(),
      if (url != null && url.trim().isNotEmpty) 'url': url.trim(),
      if (revision != null && revision.trim().isNotEmpty)
        'revision': revision.trim(),
      'mirror': mirror,
      'mergeWithActive': mergeWithActive,
    });
    return PtiloDictionaryImportReport.fromJson(data);
  }

  Future<PtiloDictionaryImportReport> dictionarySync({
    String? preset,
    String? site,
    String? inputFormat,
    String? url,
    String? path,
    String mirror = 'direct',
  }) async {
    final data = await _invokeDictData('dictionary.sync', {
      if (preset != null && preset.trim().isNotEmpty) 'preset': preset.trim(),
      if (site != null && site.trim().isNotEmpty) 'site': site.trim(),
      if (inputFormat != null && inputFormat.trim().isNotEmpty)
        'inputFormat': inputFormat.trim(),
      if (url != null && url.trim().isNotEmpty) 'url': url.trim(),
      if (path != null && path.trim().isNotEmpty) 'path': path.trim(),
      'mirror': mirror,
    });
    return PtiloDictionaryImportReport.fromJson(data);
  }

  Future<PtiloDictionarySiteEntry> dictionaryRollback({
    required String site,
    String? revision,
  }) async {
    final data = await _invokeDictData('dictionary.rollback', {
      'site': site.trim(),
      if (revision != null && revision.trim().isNotEmpty)
        'revision': revision.trim(),
    });
    return PtiloDictionarySiteEntry.fromJson(data);
  }

  /// Rebuilds the derived `cross_links` release for one `(source, target)`
  /// dictionary pair from the currently active releases.
  Future<PtiloCrossSiteBuildReport> dictionaryBuildCrossLinks({
    String sourceSite = 'pixiv',
    String targetSite = 'danbooru',
  }) async {
    final data = await _invokeDictData('dictionary.crosslink.build', {
      'source': sourceSite.trim(),
      'target': targetSite.trim(),
    });
    return PtiloCrossSiteBuildReport.fromJson(data);
  }

  Future<List<PtiloUserTagOverride>> dictionaryListOverrides({
    String? site,
    String? service,
    String? locale,
  }) async {
    final data = await _invokeDictData('dictionary.override.list', {
      if (site != null && site.trim().isNotEmpty) 'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      if (locale != null && locale.trim().isNotEmpty) 'locale': locale.trim(),
    });
    return _mapList(data['items'])
        .map(PtiloUserTagOverride.fromJson)
        .toList(growable: false);
  }

  Future<PtiloUserTagOverride> dictionarySetOverride({
    required String site,
    String? service,
    required String rawTag,
    required String displayName,
    String locale = 'zh_CN',
    bool isLocked = true,
    String note = '',
  }) async {
    final data = await _invokeDictData('dictionary.override.set', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'rawTag': rawTag.trim(),
      'locale': locale.trim(),
      'displayName': displayName.trim(),
      'isLocked': isLocked,
      'note': note.trim(),
    });
    return PtiloUserTagOverride.fromJson(data);
  }

  Future<bool> dictionaryDeleteOverride({
    required String site,
    String? service,
    required String rawTag,
    String locale = 'zh_CN',
  }) async {
    final data = await _invokeDictData('dictionary.override.delete', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'rawTag': rawTag.trim(),
      'locale': locale.trim(),
    });
    return _b(data['deleted']);
  }

  Future<List<PtiloUserTagAlias>> dictionaryListAliases({
    String? site,
    String? service,
    String? locale,
  }) async {
    final data = await _invokeDictData('dictionary.alias.list', {
      if (site != null && site.trim().isNotEmpty) 'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      if (locale != null && locale.trim().isNotEmpty) 'locale': locale.trim(),
    });
    return _mapList(data['items'])
        .map(PtiloUserTagAlias.fromJson)
        .toList(growable: false);
  }

  Future<PtiloUserTagAlias> dictionaryAddAlias({
    required String site,
    String? service,
    required String alias,
    required String targetCanonical,
    String locale = 'zh_CN',
  }) async {
    final data = await _invokeDictData('dictionary.alias.add', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'alias': alias.trim(),
      'targetCanonical': targetCanonical.trim(),
      'locale': locale.trim(),
    });
    return PtiloUserTagAlias.fromJson(data);
  }

  Future<bool> dictionaryDeleteAlias({
    required String site,
    String? service,
    required String alias,
    String locale = 'zh_CN',
  }) async {
    final data = await _invokeDictData('dictionary.alias.delete', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'alias': alias.trim(),
      'locale': locale.trim(),
    });
    return _b(data['deleted']);
  }

  Future<PtiloResolvedTagCard?> lookupTag({
    required String site,
    String? service,
    required String tag,
    String locale = 'zh_CN',
  }) async {
    final data = await _invokeDictData('tags.lookup', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'tag': tag.trim(),
      'locale': locale.trim(),
    });
    if (!_b(data['found'])) return null;
    final card = _asMap(data['card']);
    return card.isEmpty ? null : PtiloResolvedTagCard.fromJson(card);
  }

  /// Resolves a tag across sites using the derived `cross_links` layer.
  ///
  /// Returns the source card plus linked target cards (Danbooru category,
  /// post count, aliases, wiki other names). No network access.
  Future<PtiloCrossSiteResolution> correspondTag({
    required String site,
    String? service,
    required String tag,
    String locale = 'zh_CN',
    List<String>? targets,
  }) async {
    final data = await _invokeDictData('tags.correspond', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'tag': tag.trim(),
      'locale': locale.trim(),
      if (targets != null && targets.isNotEmpty) 'targets': targets,
    });
    return PtiloCrossSiteResolution.fromJson(data);
  }

  Future<List<PtiloResolvedTagCard>> searchTags({
    required String site,
    String? service,
    required String query,
    String locale = 'zh_CN',
    int limit = 20,
  }) async {
    final data = await _invokeDictData('tags.search', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'query': query.trim(),
      'locale': locale.trim(),
      'limit': limit,
    });
    return _mapList(data['items'])
        .map(PtiloResolvedTagCard.fromJson)
        .toList(growable: false);
  }

  Future<PtiloTagBatchTranslationResult> translateTagsBatch({
    required String site,
    String? service,
    required List<String> tags,
    String locale = 'zh_CN',
    bool allowOnlineLookup = false,
    bool allowLlmFallback = false,
  }) async {
    final data = await _invokeDictData('tags.translate_batch', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'tags': tags,
      'locale': locale.trim(),
      'allowOnlineLookup': allowOnlineLookup,
      'allowLlmFallback': allowLlmFallback,
    });
    return PtiloTagBatchTranslationResult.fromJson(data);
  }

  Future<PtiloRemoteTagResolutionResult> resolveTagsForRemote({
    required String site,
    String? service,
    required List<String> tags,
    String mode = 'strict_raw',
    String locale = 'zh_CN',
  }) async {
    final data = await _invokeDictData('tags.resolve_for_remote', {
      'site': site.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'tags': tags,
      'mode': mode,
      'locale': locale.trim(),
    });
    return PtiloRemoteTagResolutionResult.fromJson(data);
  }

  Future<List<PtiloObservedArchiveTag>> listObservedArchiveTags({
    String site = 'pawchive',
    required String service,
    String? creatorId,
    String? keyword,
    int limit = 50,
  }) async {
    final data = await _invokeDictData('tags.archive.observed_list', {
      'site': site.trim(),
      'service': service.trim(),
      if (creatorId != null && creatorId.trim().isNotEmpty)
        'creatorId': creatorId.trim(),
      if (keyword != null && keyword.trim().isNotEmpty)
        'keyword': keyword.trim(),
      'limit': limit,
    });
    return _mapList(data['items'])
        .map(PtiloObservedArchiveTag.fromJson)
        .toList(growable: false);
  }

  Future<PtiloUnifiedBookmarkInspect> inspectUnifiedBookmark({
    required String source,
    String? service,
    required String workId,
    String locale = 'zh_CN',
  }) async {
    final data = await _invokeDictData('bookmarks.inspect', {
      'source': source.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'workId': workId.trim(),
      'locale': locale.trim(),
    });
    return PtiloUnifiedBookmarkInspect.fromJson(data);
  }

  Future<List<String>> patchBookmarkLocalTags({
    required String source,
    String? service,
    required String workId,
    List<String> addTags = const [],
    List<String> removeTags = const [],
  }) async {
    final data = await _invokeDictData('bookmarks.local_tags.patch', {
      'source': source.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'workId': workId.trim(),
      'addTags': addTags,
      'removeTags': removeTags,
    });
    return _strList(data['localTags']);
  }

  Future<PtiloAgentPlanResult> createBookmarkOrganizePlan({
    required String source,
    String? service,
    required List<String> workIds,
    required String targetScope,
    String tagResolutionMode = 'strict_raw',
    String locale = 'zh_CN',
    String? expectedRestrict,
    List<String> addTags = const [],
    List<String> removeTags = const [],
  }) async {
    final data = await _invokeDictData('agent_ops.bookmarks.plan', {
      'source': source.trim(),
      if (service != null && service.trim().isNotEmpty)
        'service': service.trim(),
      'workIds': workIds,
      'targetScope': targetScope,
      'tagResolutionMode': tagResolutionMode,
      'locale': locale.trim(),
      if (expectedRestrict != null && expectedRestrict.isNotEmpty)
        'expectedRestrict': expectedRestrict,
      'addTags': addTags,
      'removeTags': removeTags,
    });
    return PtiloAgentPlanResult.fromJson(data);
  }

  Future<PtiloAgentApplyReport> applyBookmarkOrganizePlan({
    required String planId,
    required String expectedPlanHash,
    required bool confirmedByUser,
    required String idempotencyKey,
  }) async {
    final data = await _invokeDictData('agent_ops.bookmarks.apply', {
      'planId': planId,
      'expectedPlanHash': expectedPlanHash,
      'confirmedByUser': confirmedByUser,
      'idempotencyKey': idempotencyKey,
    });
    return PtiloAgentApplyReport.fromJson(data);
  }

  Future<List<PtiloAgentPlanSummary>> listBookmarkOrganizePlans({
    String? status,
    int limit = 20,
  }) async {
    final data = await _invokeDictData('agent_ops.bookmarks.list', {
      if (status != null && status.trim().isNotEmpty) 'status': status.trim(),
      'limit': limit,
    });
    return _mapList(data['items'])
        .map(PtiloAgentPlanSummary.fromJson)
        .toList(growable: false);
  }

  Future<PtiloAgentPlanDetail> inspectBookmarkOrganizePlan(
    String planId,
  ) async {
    final data = await _invokeDictData('agent_ops.bookmarks.inspect', {
      'planId': planId,
    });
    return PtiloAgentPlanDetail.fromJson(data);
  }

  Future<PtiloAgentApplyReport> retryBookmarkOrganizePlan({
    required String planId,
    required bool confirmedByUser,
    String? idempotencyKey,
  }) async {
    final data = await _invokeDictData('agent_ops.bookmarks.retry', {
      'planId': planId,
      'confirmedByUser': confirmedByUser,
      if (idempotencyKey != null && idempotencyKey.isNotEmpty)
        'idempotencyKey': idempotencyKey,
    });
    return PtiloAgentApplyReport.fromJson(data);
  }

  Future<PtiloAgentRollbackReport> rollbackBookmarkOrganizePlan({
    required String planId,
    required bool confirmedByUser,
  }) async {
    final data = await _invokeDictData('agent_ops.bookmarks.rollback', {
      'planId': planId,
      'confirmedByUser': confirmedByUser,
    });
    return PtiloAgentRollbackReport.fromJson(data);
  }
}
