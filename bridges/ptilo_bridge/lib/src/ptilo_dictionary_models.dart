part of 'ptilo_core_client_dictionary_ext.dart';

@immutable
final class PtiloDictionaryPreset {
  const PtiloDictionaryPreset({
    required this.id,
    required this.site,
    required this.inputFormat,
    required this.title,
    required this.description,
    required this.approxSizeMb,
    required this.recommended,
    required this.urls,
  });

  final String id;
  final String site;
  final String inputFormat;
  final String title;
  final String description;
  final int approxSizeMb;
  final bool recommended;
  final List<String> urls;

  factory PtiloDictionaryPreset.fromJson(Map<String, Object?> json) =>
      PtiloDictionaryPreset(
        id: _s(json['id']),
        site: _s(json['site']),
        inputFormat: _s(json['inputFormat']),
        title: _s(json['title']),
        description: _s(json['description']),
        approxSizeMb: _i(json['approxSizeMb']),
        recommended: _b(json['recommended']),
        urls: _strList(json['urls']),
      );
}

@immutable
final class PtiloDictionaryVersionEntry {
  const PtiloDictionaryVersionEntry({
    required this.revision,
    required this.fileRelPath,
    required this.sha256,
    required this.rowCount,
    required this.aliasCount,
    required this.translationCount,
    required this.sourceId,
    required this.format,
    required this.createdAt,
  });

  final String revision;
  final String fileRelPath;
  final String sha256;
  final int rowCount;
  final int aliasCount;
  final int translationCount;
  final String sourceId;
  final String format;
  final int createdAt;

  factory PtiloDictionaryVersionEntry.fromJson(Map<String, Object?> json) =>
      PtiloDictionaryVersionEntry(
        revision: _s(json['revision']),
        fileRelPath: _s(json['fileRelPath']),
        sha256: _s(json['sha256']),
        rowCount: _i(json['rowCount']),
        aliasCount: _i(json['aliasCount']),
        translationCount: _i(json['translationCount']),
        sourceId: _s(json['sourceId']),
        format: _s(json['format']),
        createdAt: _i(json['createdAt']),
      );
}

@immutable
final class PtiloDictionarySiteEntry {
  const PtiloDictionarySiteEntry({
    required this.siteNamespace,
    required this.activeRev,
    required this.prevRev,
    required this.fileRelPath,
    required this.sha256,
    required this.rowCount,
    required this.updatedAt,
    required this.versions,
  });

  final String siteNamespace;
  final String activeRev;
  final String? prevRev;
  final String fileRelPath;
  final String sha256;
  final int rowCount;
  final int updatedAt;
  final List<PtiloDictionaryVersionEntry> versions;

  factory PtiloDictionarySiteEntry.fromJson(Map<String, Object?> json) {
    final prev = _s(json['prevRev']);
    return PtiloDictionarySiteEntry(
      siteNamespace: _s(json['siteNamespace']),
      activeRev: _s(json['activeRev']),
      prevRev: prev.isEmpty ? null : prev,
      fileRelPath: _s(json['fileRelPath']),
      sha256: _s(json['sha256']),
      rowCount: _i(json['rowCount']),
      updatedAt: _i(json['updatedAt']),
      versions: _mapList(json['versions'])
          .map(PtiloDictionaryVersionEntry.fromJson)
          .toList(growable: false),
    );
  }
}

@immutable
final class PtiloDictionaryStatus {
  const PtiloDictionaryStatus({
    required this.dictionariesDir,
    required this.tagUserDbInMemory,
    required this.schemaVersion,
    required this.siteCount,
    required this.sites,
    required this.userOverrideCount,
    required this.userAliasCount,
    required this.onlineCacheCount,
    required this.observedArchiveTagCount,
    required this.bookmarkLocalTagCount,
  });

  final String dictionariesDir;
  final bool tagUserDbInMemory;
  final int schemaVersion;
  final int siteCount;
  final List<PtiloDictionarySiteEntry> sites;
  final int userOverrideCount;
  final int userAliasCount;
  final int onlineCacheCount;
  final int observedArchiveTagCount;
  final int bookmarkLocalTagCount;

  factory PtiloDictionaryStatus.fromJson(Map<String, Object?> json) =>
      PtiloDictionaryStatus(
        dictionariesDir: _s(json['dictionariesDir']),
        tagUserDbInMemory: _b(json['tagUserDbInMemory']),
        schemaVersion: _i(json['schemaVersion'], 1),
        siteCount: _i(json['siteCount']),
        sites: _mapList(json['sites'])
            .map(PtiloDictionarySiteEntry.fromJson)
            .toList(growable: false),
        userOverrideCount: _i(json['userOverrideCount']),
        userAliasCount: _i(json['userAliasCount']),
        onlineCacheCount: _i(json['onlineCacheCount']),
        observedArchiveTagCount: _i(json['observedArchiveTagCount']),
        bookmarkLocalTagCount: _i(json['bookmarkLocalTagCount']),
      );
}

@immutable
final class PtiloDictionaryImportReport {
  const PtiloDictionaryImportReport({
    required this.siteNamespace,
    required this.format,
    required this.revision,
    required this.rowCount,
    required this.aliasCount,
    required this.translationCount,
    required this.sha256,
    required this.releasePath,
    required this.rollbackAvailable,
  });

  final String siteNamespace;
  final String format;
  final String revision;
  final int rowCount;
  final int aliasCount;
  final int translationCount;
  final String sha256;
  final String releasePath;
  final bool rollbackAvailable;

  factory PtiloDictionaryImportReport.fromJson(Map<String, Object?> json) =>
      PtiloDictionaryImportReport(
        siteNamespace: _s(json['siteNamespace']),
        format: _s(json['format']),
        revision: _s(json['revision']),
        rowCount: _i(json['rowCount']),
        aliasCount: _i(json['aliasCount']),
        translationCount: _i(json['translationCount']),
        sha256: _s(json['sha256']),
        releasePath: _s(json['releasePath']),
        rollbackAvailable: _b(json['rollbackAvailable']),
      );
}

@immutable
final class PtiloTagTranslationEntry {
  const PtiloTagTranslationEntry({
    required this.displayName,
    required this.locale,
    required this.source,
    required this.revision,
    required this.confidence,
    required this.priorityRank,
    required this.isLocked,
  });

  final String displayName;
  final String locale;
  final String source;
  final String revision;
  final double confidence;
  final int priorityRank;
  final bool isLocked;

  factory PtiloTagTranslationEntry.fromJson(Map<String, Object?> json) =>
      PtiloTagTranslationEntry(
        displayName: _s(json['displayName']),
        locale: _s(json['locale'], 'zh_CN'),
        source: _s(json['source']),
        revision: _s(json['revision']),
        confidence: _d(json['confidence'], 1.0),
        priorityRank: _i(json['priorityRank']),
        isLocked: _b(json['isLocked']),
      );
}

@immutable
final class PtiloResolvedTagCard {
  const PtiloResolvedTagCard({
    required this.siteNamespace,
    required this.subScope,
    required this.rawTag,
    required this.canonicalTag,
    required this.category,
    required this.categories,
    required this.postCount,
    required this.description,
    required this.enName,
    required this.aliases,
    required this.otherNames,
    required this.translations,
    required this.preferredDisplay,
    required this.matchedVia,
  });

  final String siteNamespace;
  final String subScope;
  final String rawTag;
  final String canonicalTag;

  /// Raw upstream category text (kept for search/debug and legacy callers).
  final String category;

  /// Normalized multi-label category tokens from the Rust core
  /// (`character`, `game`, `anime`, `general`, …). Empty when unclassified.
  final List<String> categories;
  final int postCount;
  final String description;
  final String enName;
  final List<String> aliases;

  /// Danbooru wiki `Other names` (cross-site alternative names such as the
  /// Pixiv spelling `黒タイツ` for `pantyhose`). Kept separate from [aliases],
  /// which are recall-only search aliases.
  final List<String> otherNames;
  final List<PtiloTagTranslationEntry> translations;
  final PtiloTagTranslationEntry? preferredDisplay;
  final String matchedVia;

  /// Splits legacy category text for peers that predate `categories`.
  static List<String> _legacyCategories(String raw) => raw
      .split(RegExp(r'[;,|/]'))
      .map((s) => s.trim().toLowerCase())
      .where((s) => s.isNotEmpty)
      .toSet()
      .toList(growable: false);

  factory PtiloResolvedTagCard.fromJson(Map<String, Object?> json) {
    final pref = _asMap(json['preferredDisplay']);
    final rawCategory = _s(json['category']);
    final tokens = _strList(json['categories']);
    return PtiloResolvedTagCard(
      siteNamespace: _s(json['siteNamespace']),
      subScope: _s(json['subScope']),
      rawTag: _s(json['rawTag']),
      canonicalTag: _s(json['canonicalTag']),
      category: rawCategory,
      categories: tokens.isEmpty ? _legacyCategories(rawCategory) : tokens,
      postCount: _i(json['postCount']),
      description: _s(json['description']),
      enName: _s(json['enName']),
      aliases: _strList(json['aliases']),
      otherNames: _strList(json['otherNames']),
      translations: _mapList(json['translations'])
          .map(PtiloTagTranslationEntry.fromJson)
          .toList(growable: false),
      preferredDisplay: pref.isEmpty
          ? null
          : PtiloTagTranslationEntry.fromJson(pref),
      matchedVia: _s(json['matchedVia']),
    );
  }
}

@immutable
final class PtiloTagBatchTranslationItem {
  const PtiloTagBatchTranslationItem({
    required this.tag,
    required this.found,
    required this.displayName,
    required this.card,
  });

  final String tag;
  final bool found;
  final String? displayName;
  final PtiloResolvedTagCard? card;

  factory PtiloTagBatchTranslationItem.fromJson(Map<String, Object?> json) {
    final dn = _s(json['displayName']);
    final cardMap = _asMap(json['card']);
    return PtiloTagBatchTranslationItem(
      tag: _s(json['tag']),
      found: _b(json['found']),
      displayName: dn.isEmpty ? null : dn,
      card: cardMap.isEmpty ? null : PtiloResolvedTagCard.fromJson(cardMap),
    );
  }
}

@immutable
final class PtiloTagBatchTranslationResult {
  const PtiloTagBatchTranslationResult({
    required this.site,
    required this.service,
    required this.locale,
    required this.onlineLookupUsed,
    required this.llmFallbackUsed,
    required this.items,
  });

  final String site;
  final String? service;
  final String locale;
  final bool onlineLookupUsed;
  final bool llmFallbackUsed;
  final List<PtiloTagBatchTranslationItem> items;

  factory PtiloTagBatchTranslationResult.fromJson(Map<String, Object?> json) {
    final svc = _s(json['service']);
    return PtiloTagBatchTranslationResult(
      site: _s(json['site']),
      service: svc.isEmpty ? null : svc,
      locale: _s(json['locale'], 'zh_CN'),
      onlineLookupUsed: _b(json['onlineLookupUsed']),
      llmFallbackUsed: _b(json['llmFallbackUsed']),
      items: _mapList(json['items'])
          .map(PtiloTagBatchTranslationItem.fromJson)
          .toList(growable: false),
    );
  }
}

@immutable
final class PtiloRemoteTagResolutionItem {
  const PtiloRemoteTagResolutionItem({
    required this.input,
    required this.normalizedInput,
    required this.status,
    required this.resolvedTag,
    required this.canonicalTag,
    required this.displayName,
    required this.warning,
    required this.candidates,
  });

  final String input;
  final String normalizedInput;
  final String status;
  final String? resolvedTag;
  final String? canonicalTag;
  final String? displayName;
  final String? warning;
  final List<String> candidates;

  factory PtiloRemoteTagResolutionItem.fromJson(Map<String, Object?> json) {
    String? opt(String key) {
      final v = _s(json[key]);
      return v.isEmpty ? null : v;
    }

    return PtiloRemoteTagResolutionItem(
      input: _s(json['input']),
      normalizedInput: _s(json['normalizedInput']),
      status: _s(json['status']),
      resolvedTag: opt('resolvedTag'),
      canonicalTag: opt('canonicalTag'),
      displayName: opt('displayName'),
      warning: opt('warning'),
      candidates: _strList(json['candidates']),
    );
  }
}

@immutable
final class PtiloRemoteTagResolutionResult {
  const PtiloRemoteTagResolutionResult({
    required this.siteNamespace,
    required this.subScope,
    required this.mode,
    required this.unresolvedCount,
    required this.ambiguousCount,
    required this.resolvedTags,
    required this.items,
  });

  final String siteNamespace;
  final String subScope;
  final String mode;
  final int unresolvedCount;
  final int ambiguousCount;
  final List<String> resolvedTags;
  final List<PtiloRemoteTagResolutionItem> items;

  factory PtiloRemoteTagResolutionResult.fromJson(Map<String, Object?> json) =>
      PtiloRemoteTagResolutionResult(
        siteNamespace: _s(json['siteNamespace']),
        subScope: _s(json['subScope']),
        mode: _s(json['mode']),
        unresolvedCount: _i(json['unresolvedCount']),
        ambiguousCount: _i(json['ambiguousCount']),
        resolvedTags: _strList(json['resolvedTags']),
        items: _mapList(json['items'])
            .map(PtiloRemoteTagResolutionItem.fromJson)
            .toList(growable: false),
      );
}

@immutable
final class PtiloUserTagOverride {
  const PtiloUserTagOverride({
    required this.siteNamespace,
    required this.subScope,
    required this.rawTag,
    required this.locale,
    required this.displayName,
    required this.isLocked,
    required this.note,
    required this.updatedAt,
  });

  final String siteNamespace;
  final String subScope;
  final String rawTag;
  final String locale;
  final String displayName;
  final bool isLocked;
  final String note;
  final int updatedAt;

  factory PtiloUserTagOverride.fromJson(Map<String, Object?> json) =>
      PtiloUserTagOverride(
        siteNamespace: _s(json['siteNamespace']),
        subScope: _s(json['subScope']),
        rawTag: _s(json['rawTag']),
        locale: _s(json['locale'], 'zh_CN'),
        displayName: _s(json['displayName']),
        isLocked: _b(json['isLocked']),
        note: _s(json['note']),
        updatedAt: _i(json['updatedAt']),
      );
}

@immutable
final class PtiloUserTagAlias {
  const PtiloUserTagAlias({
    required this.siteNamespace,
    required this.subScope,
    required this.alias,
    required this.targetCanonical,
    required this.locale,
    required this.updatedAt,
  });

  final String siteNamespace;
  final String subScope;
  final String alias;
  final String targetCanonical;
  final String locale;
  final int updatedAt;

  factory PtiloUserTagAlias.fromJson(Map<String, Object?> json) =>
      PtiloUserTagAlias(
        siteNamespace: _s(json['siteNamespace']),
        subScope: _s(json['subScope']),
        alias: _s(json['alias']),
        targetCanonical: _s(json['targetCanonical']),
        locale: _s(json['locale'], 'zh_CN'),
        updatedAt: _i(json['updatedAt']),
      );
}

@immutable
final class PtiloObservedArchiveTag {
  const PtiloObservedArchiveTag({
    required this.siteNamespace,
    required this.service,
    required this.creatorId,
    required this.rawTag,
    required this.postCount,
    required this.firstSeenAt,
    required this.lastSeenAt,
  });

  final String siteNamespace;
  final String service;
  final String creatorId;
  final String rawTag;
  final int postCount;
  final int firstSeenAt;
  final int lastSeenAt;

  factory PtiloObservedArchiveTag.fromJson(Map<String, Object?> json) =>
      PtiloObservedArchiveTag(
        siteNamespace: _s(json['siteNamespace']),
        service: _s(json['service']),
        creatorId: _s(json['creatorId']),
        rawTag: _s(json['rawTag']),
        postCount: _i(json['postCount']),
        firstSeenAt: _i(json['firstSeenAt']),
        lastSeenAt: _i(json['lastSeenAt']),
      );
}

@immutable
final class PtiloTranslatedTagDisplay {
  const PtiloTranslatedTagDisplay({required this.rawTag, this.displayName});

  final String rawTag;
  final String? displayName;

  factory PtiloTranslatedTagDisplay.fromJson(Map<String, Object?> json) {
    final dn = _s(json['displayName']);
    return PtiloTranslatedTagDisplay(
      rawTag: _s(json['rawTag']),
      displayName: dn.isEmpty ? null : dn,
    );
  }
}

/// One cross-site counterpart of a tag, with the target card when available.
@immutable
final class PtiloCrossSiteLinkCard {
  const PtiloCrossSiteLinkCard({
    required this.targetSite,
    required this.targetCanonical,
    required this.confidence,
    required this.matchedVia,
    required this.card,
  });

  final String targetSite;
  final String targetCanonical;

  /// 0..1 confidence of the derived mapping.
  final double confidence;

  /// Evidence label: `danbooru_name`, `danbooru_alias`, `danbooru_other_name`, …
  final String matchedVia;
  final PtiloResolvedTagCard? card;

  factory PtiloCrossSiteLinkCard.fromJson(Map<String, Object?> json) {
    final cardMap = _asMap(json['card']);
    return PtiloCrossSiteLinkCard(
      targetSite: _s(json['targetSite']),
      targetCanonical: _s(json['targetCanonical']),
      confidence: _d(json['confidence'], 0),
      matchedVia: _s(json['matchedVia']),
      card: cardMap.isEmpty ? null : PtiloResolvedTagCard.fromJson(cardMap),
    );
  }
}

/// Cross-site resolution: the source card plus every linked target card.
@immutable
final class PtiloCrossSiteResolution {
  const PtiloCrossSiteResolution({
    required this.site,
    required this.tag,
    required this.card,
    required this.links,
  });

  final String site;
  final String tag;
  final PtiloResolvedTagCard? card;
  final List<PtiloCrossSiteLinkCard> links;

  factory PtiloCrossSiteResolution.fromJson(Map<String, Object?> json) {
    final cardMap = _asMap(json['card']);
    return PtiloCrossSiteResolution(
      site: _s(json['site']),
      tag: _s(json['tag']),
      card: cardMap.isEmpty ? null : PtiloResolvedTagCard.fromJson(cardMap),
      links: _mapList(json['links'])
          .map(PtiloCrossSiteLinkCard.fromJson)
          .toList(growable: false),
    );
  }
}

/// Result of rebuilding the derived `cross_links` release for one
/// `(source, target)` dictionary pair.
@immutable
final class PtiloCrossSiteBuildReport {
  const PtiloCrossSiteBuildReport({
    required this.sourceSite,
    required this.targetSite,
    required this.sourceRows,
    required this.linkCount,
    required this.byName,
    required this.byAlias,
    required this.byOtherName,
    required this.revision,
  });

  final String sourceSite;
  final String targetSite;
  final int sourceRows;
  final int linkCount;
  final int byName;
  final int byAlias;
  final int byOtherName;
  final String revision;

  factory PtiloCrossSiteBuildReport.fromJson(Map<String, Object?> json) =>
      PtiloCrossSiteBuildReport(
        sourceSite: _s(json['sourceSite']),
        targetSite: _s(json['targetSite']),
        sourceRows: _i(json['sourceRows']),
        linkCount: _i(json['linkCount']),
        byName: _i(json['byName']),
        byAlias: _i(json['byAlias']),
        byOtherName: _i(json['byOtherName']),
        revision: _s(json['revision']),
      );
}

/// Real-time download/import progress for a dictionary sync preset.
@immutable
final class PtiloDictionarySyncProgress {
  const PtiloDictionarySyncProgress({
    required this.presetId,
    required this.site,
    required this.phase,
    required this.downloadedBytes,
    this.totalBytes,
    required this.progress,
    this.activeUrl,
    this.message,
    required this.updatedAtMs,
  });

  final String presetId;
  final String site;

  /// `connecting` | `downloading` | `importing` | `completed` | `failed`
  final String phase;
  final int downloadedBytes;
  final int? totalBytes;

  /// Normalized 0.0..1.0 progress across download + import.
  final double progress;
  final String? activeUrl;
  final String? message;
  final int updatedAtMs;

  bool get isActive =>
      phase == 'connecting' || phase == 'downloading' || phase == 'importing';

  factory PtiloDictionarySyncProgress.fromJson(Map<String, Object?> json) {
    final rawTotal = json['totalBytes'];
    final activeUrl = _s(json['activeUrl']);
    final msg = _s(json['message']);
    return PtiloDictionarySyncProgress(
      presetId: _s(json['presetId']),
      site: _s(json['site']),
      phase: _s(json['phase']),
      downloadedBytes: _i(json['downloadedBytes']),
      totalBytes: rawTotal is num ? rawTotal.toInt() : null,
      progress: _d(json['progress']).clamp(0.0, 1.0),
      activeUrl: activeUrl.isEmpty ? null : activeUrl,
      message: msg.isEmpty ? null : msg,
      updatedAtMs: _i(json['updatedAtMs']),
    );
  }
}

/// Upstream update probe result for a single dictionary preset.
@immutable
final class PtiloDictionaryUpstreamCheckItem {
  const PtiloDictionaryUpstreamCheckItem({
    required this.presetId,
    required this.site,
    required this.installed,
    this.localRevision,
    required this.localRowCount,
    this.localUpdatedAtMs,
    this.remoteEtag,
    this.remoteLastModified,
    this.remoteLastModifiedMs,
    this.remoteSizeBytes,
    this.checkedUrl,
    required this.status,
    this.message,
  });

  final String presetId;
  final String site;
  final bool installed;
  final String? localRevision;
  final int localRowCount;
  final int? localUpdatedAtMs;
  final String? remoteEtag;
  final String? remoteLastModified;
  final int? remoteLastModifiedMs;
  final int? remoteSizeBytes;
  final String? checkedUrl;

  /// `up_to_date` | `update_available` | `not_installed` | `check_failed`
  final String status;
  final String? message;

  bool get hasUpdate => status == 'update_available';

  factory PtiloDictionaryUpstreamCheckItem.fromJson(Map<String, Object?> json) {
    String? optStr(String key) {
      final v = _s(json[key]);
      return v.isEmpty ? null : v;
    }

    int? optInt(String key) {
      final v = json[key];
      return v is num ? v.toInt() : null;
    }

    return PtiloDictionaryUpstreamCheckItem(
      presetId: _s(json['presetId']),
      site: _s(json['site']),
      installed: _b(json['installed']),
      localRevision: optStr('localRevision'),
      localRowCount: _i(json['localRowCount']),
      localUpdatedAtMs: optInt('localUpdatedAtMs'),
      remoteEtag: optStr('remoteEtag'),
      remoteLastModified: optStr('remoteLastModified'),
      remoteLastModifiedMs: optInt('remoteLastModifiedMs'),
      remoteSizeBytes: optInt('remoteSizeBytes'),
      checkedUrl: optStr('checkedUrl'),
      status: _s(json['status'], 'unknown'),
      message: optStr('message'),
    );
  }
}

/// Aggregate result of checking upstream updates across dictionary presets.
@immutable
final class PtiloDictionaryUpdateCheckResult {
  const PtiloDictionaryUpdateCheckResult({
    required this.checkedAtMs,
    required this.mirror,
    required this.updatesAvailable,
    required this.failedCount,
    required this.items,
  });

  final int checkedAtMs;
  final String mirror;
  final int updatesAvailable;
  final int failedCount;
  final List<PtiloDictionaryUpstreamCheckItem> items;

  factory PtiloDictionaryUpdateCheckResult.fromJson(Map<String, Object?> json) =>
      PtiloDictionaryUpdateCheckResult(
        checkedAtMs: _i(json['checkedAtMs']),
        mirror: _s(json['mirror'], 'DIRECT'),
        updatesAvailable: _i(json['updatesAvailable']),
        failedCount: _i(json['failedCount']),
        items: _mapList(json['items'])
            .map(PtiloDictionaryUpstreamCheckItem.fromJson)
            .toList(growable: false),
      );
}
