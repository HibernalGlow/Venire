import 'package:flutter/foundation.dart';

import 'ptilo_core_client.dart';

@immutable
final class PtiloArtistPlatformId {
  const PtiloArtistPlatformId({
    required this.platform,
    this.service = '',
    required this.nativeId,
    this.handleKind = 'user',
    this.workspaceId = '',
    this.profileUrl = '',
    this.displayLabel = '',
    this.confidence = 0.9,
    this.linkOrigin = 'auto',
    this.isActive = true,
  });

  final String platform;
  final String service;
  final String nativeId;
  final String handleKind;
  final String workspaceId;
  final String profileUrl;
  final String displayLabel;
  final double confidence;
  final String linkOrigin;
  final bool isActive;

  factory PtiloArtistPlatformId.fromJson(Map<String, Object?> json) {
    final nativeId = '${json['nativeId'] ?? ''}'.trim();
    final label = '${json['displayLabel'] ?? ''}'.trim();
    return PtiloArtistPlatformId(
      platform: '${json['platform'] ?? ''}'.trim().toLowerCase(),
      service: '${json['service'] ?? ''}'.trim().toLowerCase(),
      nativeId: nativeId,
      handleKind: '${json['handleKind'] ?? 'user'}'.trim(),
      workspaceId: '${json['workspaceId'] ?? ''}'.trim(),
      profileUrl: '${json['profileUrl'] ?? ''}'.trim(),
      displayLabel: label.isEmpty ? nativeId : label,
      confidence: (json['confidence'] as num?)?.toDouble() ?? 0.9,
      linkOrigin: '${json['linkOrigin'] ?? 'auto'}'.trim(),
      isActive: (json['isActive'] as bool?) ?? true,
    );
  }

  Map<String, Object?> toJson() => {
    'platform': platform,
    'service': service,
    'nativeId': nativeId,
    'handleKind': handleKind,
    'workspaceId': workspaceId,
    'profileUrl': profileUrl,
    'displayLabel': displayLabel,
    'confidence': confidence,
    'linkOrigin': linkOrigin,
    'isActive': isActive,
  };
}

@immutable
final class PtiloArtistIdentitySnapshot {
  const PtiloArtistIdentitySnapshot({
    this.identityId = '',
    this.displayName = '',
    this.primary = '',
    this.pixivUserId,
    this.bio = '',
    this.bioMarkdown = '',
    this.avatarUrl = '',
    this.bannerUrl = '',
    this.aliases = const [],
    this.rawUrls = const [],
    this.sourceMeta = const {},
    this.platformIds = const [],
    this.handles = const [],
    this.fetchedFromRemote = false,
    this.updatedAt = 0,
  });

  final String identityId;
  final String displayName;
  final String primary;
  final String? pixivUserId;
  final String bio;
  final String bioMarkdown;
  final String avatarUrl;
  final String bannerUrl;
  final List<String> aliases;
  final List<String> rawUrls;
  final Map<String, Object?> sourceMeta;
  final List<PtiloArtistPlatformId> platformIds;
  final List<Map<String, Object?>> handles;
  final bool fetchedFromRemote;
  final int updatedAt;

  factory PtiloArtistIdentitySnapshot.fromJson(Map<String, Object?> json) {
    final rawPid = json['pixivUserId']?.toString().trim();
    final pixivUid =
        rawPid != null && RegExp(r'^[1-9]\d*$').hasMatch(rawPid)
        ? rawPid
        : null;
    final platformIds = <PtiloArtistPlatformId>[
      if (json['platformIds'] case final List list)
        for (final entry in list.whereType<Map>())
          PtiloArtistPlatformId.fromJson(Map<String, Object?>.from(entry)),
    ];
    final handles = <Map<String, Object?>>[
      if (json['handles'] case final List list)
        for (final entry in list.whereType<Map>())
          Map<String, Object?>.from(entry),
    ];
    String? fallbackUid = pixivUid;
    if (fallbackUid == null) {
      for (final p in platformIds) {
        if (p.platform == 'pixiv' && RegExp(r'^[1-9]\d*$').hasMatch(p.nativeId)) {
          fallbackUid = p.nativeId;
          break;
        }
      }
    }
    if (fallbackUid == null) {
      for (final h in handles) {
        final eng = '${h['engine'] ?? ''}'.trim().toLowerCase();
        final ws = '${h['workspaceId'] ?? ''}'.trim();
        final conf = (h['confidence'] as num?)?.toDouble() ?? 0;
        if (eng == 'pixiv' &&
            conf >= 0.5 &&
            RegExp(r'^[1-9]\d*$').hasMatch(ws)) {
          fallbackUid = ws;
          break;
        }
      }
    }
    return PtiloArtistIdentitySnapshot(
      identityId: '${json['identityId'] ?? ''}'.trim(),
      displayName: '${json['displayName'] ?? ''}'.trim(),
      primary: '${json['primary'] ?? ''}'.trim(),
      pixivUserId: fallbackUid,
      bio: '${json['bio'] ?? ''}'.trim(),
      bioMarkdown: '${json['bioMarkdown'] ?? ''}'.trim(),
      avatarUrl: '${json['avatarUrl'] ?? ''}'.trim(),
      bannerUrl: '${json['bannerUrl'] ?? ''}'.trim(),
      aliases: [
        if (json['aliases'] case final List list)
          for (final item in list)
            if (item != null && '$item'.trim().isNotEmpty) '$item'.trim(),
      ],
      rawUrls: [
        if (json['rawUrls'] case final List list)
          for (final item in list)
            if (item != null && '$item'.trim().isNotEmpty) '$item'.trim(),
      ],
      sourceMeta: json['sourceMeta'] is Map
          ? Map<String, Object?>.from(json['sourceMeta'] as Map)
          : const {},
      platformIds: platformIds,
      handles: handles,
      fetchedFromRemote: (json['fetchedFromRemote'] as bool?) ?? false,
      updatedAt: (json['updatedAt'] as num?)?.toInt() ?? 0,
    );
  }
}

extension PtiloCoreClientArtistIdentityExtensions on PtiloCoreClient {
  Future<Map<String, Object?>> _invokeArtistDataMap(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final resp = await transport.invoke(method, params);
    final result = resp.result;
    if (result is Map) {
      final map = Map<String, Object?>.from(result);
      final data = map['data'];
      if (data is Map) return Map<String, Object?>.from(data);
      return map;
    }
    return const {};
  }

  Future<PtiloArtistIdentitySnapshot> resolveArtistIdentityRust({
    required String workspaceId,
    String displayName = '',
    List<Object?> links = const [],
    List<String> postSources = const [],
    String? bio,
    String? bioMarkdown,
    List<String> aliases = const [],
    String? avatarUrl,
    String? bannerUrl,
    String? sourceId,
    String? engine,
    String? baseUrl,
    String? apiKey,
    String? userId,
    String? login,
    String? cookie,
    bool forceRefresh = false,
    bool? fetchRemote,
  }) async {
    final data = await _invokeArtistDataMap('artist.resolve', {
      'workspaceId': workspaceId,
      if (displayName.isNotEmpty) 'displayName': displayName,
      if (links.isNotEmpty) 'links': links,
      if (postSources.isNotEmpty) 'postSources': postSources,
      if (bio != null && bio.isNotEmpty) 'bio': bio,
      if (bioMarkdown != null && bioMarkdown.isNotEmpty)
        'bioMarkdown': bioMarkdown,
      if (aliases.isNotEmpty) 'aliases': aliases,
      if (avatarUrl != null && avatarUrl.isNotEmpty) 'avatarUrl': avatarUrl,
      if (bannerUrl != null && bannerUrl.isNotEmpty) 'bannerUrl': bannerUrl,
      if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
      if (engine != null && engine.isNotEmpty) 'engine': engine,
      if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
      if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
      if (userId != null && userId.isNotEmpty) 'userId': userId,
      if (login != null && login.isNotEmpty) 'login': login,
      if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
      if (forceRefresh) 'forceRefresh': true,
      if (fetchRemote != null) 'fetchRemote': fetchRemote,
    });
    return PtiloArtistIdentitySnapshot.fromJson(data);
  }

  Future<PtiloArtistIdentitySnapshot?> getArtistIdentityRust({
    String? identityId,
    String? workspaceId,
    String? platform,
    String? service,
    String? nativeId,
  }) async {
    final data = await _invokeArtistDataMap('artist.identities.get', {
      if (identityId != null && identityId.isNotEmpty) 'identityId': identityId,
      if (workspaceId != null && workspaceId.isNotEmpty)
        'workspaceId': workspaceId,
      if (platform != null && platform.isNotEmpty) 'platform': platform,
      if (service != null && service.isNotEmpty) 'service': service,
      if (nativeId != null && nativeId.isNotEmpty) 'nativeId': nativeId,
    });
    final raw = data['identity'];
    if (raw is! Map) return null;
    return PtiloArtistIdentitySnapshot.fromJson(Map<String, Object?>.from(raw));
  }

  Future<List<PtiloArtistIdentitySnapshot>> listArtistIdentitiesRust({
    String? platform,
    String? query,
    int limit = 100,
    int offset = 0,
  }) async {
    final data = await _invokeArtistDataMap('artist.identities.list', {
      if (platform != null && platform.isNotEmpty) 'platform': platform,
      if (query != null && query.isNotEmpty) 'query': query,
      'limit': limit,
      'offset': offset,
    });
    final items = data['items'];
    if (items is! List) return const [];
    return [
      for (final item in items.whereType<Map>())
        PtiloArtistIdentitySnapshot.fromJson(Map<String, Object?>.from(item)),
    ];
  }

  Future<PtiloArtistIdentitySnapshot> upsertArtistIdentityRust({
    required String workspaceId,
    String displayName = '',
    List<Object?> links = const [],
    List<String> postSources = const [],
    String? bio,
    String? bioMarkdown,
    List<String> aliases = const [],
    String? avatarUrl,
    String? bannerUrl,
    String? pixivUserId,
    List<PtiloArtistPlatformId> platformIds = const [],
  }) async {
    final data = await _invokeArtistDataMap('artist.identities.upsert', {
      'workspaceId': workspaceId,
      if (displayName.isNotEmpty) 'displayName': displayName,
      if (links.isNotEmpty) 'links': links,
      if (postSources.isNotEmpty) 'postSources': postSources,
      if (bio != null && bio.isNotEmpty) 'bio': bio,
      if (bioMarkdown != null && bioMarkdown.isNotEmpty)
        'bioMarkdown': bioMarkdown,
      if (aliases.isNotEmpty) 'aliases': aliases,
      if (avatarUrl != null && avatarUrl.isNotEmpty) 'avatarUrl': avatarUrl,
      if (bannerUrl != null && bannerUrl.isNotEmpty) 'bannerUrl': bannerUrl,
      if (pixivUserId != null && pixivUserId.isNotEmpty)
        'pixivUserId': pixivUserId,
      if (platformIds.isNotEmpty)
        'platformIds': [for (final p in platformIds) p.toJson()],
    });
    return PtiloArtistIdentitySnapshot.fromJson(data);
  }

  Future<PtiloArtistIdentitySnapshot> linkArtistIdentityRust({
    required String workspaceId,
    required String targetWorkspaceId,
  }) async {
    final data = await _invokeArtistDataMap('artist.link', {
      'workspaceId': workspaceId,
      'targetWorkspaceId': targetWorkspaceId,
    });
    return PtiloArtistIdentitySnapshot.fromJson(data);
  }

  Future<PtiloArtistIdentitySnapshot> unlinkArtistIdentityRust({
    required String workspaceId,
    required String targetWorkspaceId,
  }) async {
    final data = await _invokeArtistDataMap('artist.unlink', {
      'workspaceId': workspaceId,
      'targetWorkspaceId': targetWorkspaceId,
    });
    return PtiloArtistIdentitySnapshot.fromJson(data);
  }
}
