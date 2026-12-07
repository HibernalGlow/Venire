import 'package:flutter/foundation.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';

/// Immutable Dart view model mirroring Rust `workspace_registry::WorkspaceDefinition`
/// (1:1 with CMP `org.ptilo.core.domain.workspace.WorkspaceDefinition`).
@immutable
final class PtiloWorkspaceDef {
  const PtiloWorkspaceDef({
    required this.id,
    required this.name,
    this.icon = 'PT',
    this.subtitle = '',
    this.providers = const [],
    this.features = const [],
    this.visibleTabNames = const [],
    this.homeTabName = 'RECOMMEND',
    this.defaultGalleryScope = 'ALL_ENABLED',
    this.defaultSearchInstanceId,
    this.builtIn = false,
    this.pinned = false,
    this.lastUsedAt = 0,
  });

  final String id;
  final String name;
  final String icon;
  final String subtitle;
  final List<Map<String, Object?>> providers;
  final List<String> features;
  final List<String> visibleTabNames;
  final String homeTabName;
  final String defaultGalleryScope;
  final String? defaultSearchInstanceId;
  final bool builtIn;
  final bool pinned;
  final int lastUsedAt;

  /// 判断当前工作空间是否启用某导航 Tab（支持 `navigation.visibleTabNames` 显式白名单，
  /// 以及当 `BooruFlow` 等纯外源工作空间未包含 Pixiv 社交/榜单能力时的自动门控）。
  bool allowsTabName(String tabName) {
    final upper = tabName.toUpperCase();
    if (visibleTabNames.isNotEmpty) {
      return visibleTabNames.any((t) => t.toUpperCase() == upper);
    }
    if (features.isEmpty) return true;
    final hasPixivFeed = features.any(
      (f) => f == 'PIXIV_FEED' || f == 'PIXIV_SOCIAL' || f == 'PIXIV_RANKING',
    );
    if (!hasPixivFeed && (upper == 'FOLLOWING' || upper == 'RANKING')) {
      return false;
    }
    return true;
  }

  List<String> get enabledInstanceIds {
    final out = <String>[];
    final seen = <String>{};
    for (final p in providers) {
      if (p['enabled'] == false) continue;
      final id = p['instanceId']?.toString().trim() ?? '';
      if (id.isNotEmpty && seen.add(id)) out.add(id);
    }
    return out;
  }

  factory PtiloWorkspaceDef.fromJson(Map<String, Object?> json) {
    final nav = json['navigation'] is Map
        ? Map<String, Object?>.from(json['navigation'] as Map)
        : const <String, Object?>{};
    final prefs = json['preferences'] is Map
        ? Map<String, Object?>.from(json['preferences'] as Map)
        : const <String, Object?>{};
    final rawProviders = json['providers'] is List
        ? (json['providers'] as List)
              .whereType<Map>()
              .map(Map<String, Object?>.from)
              .toList(growable: false)
        : const <Map<String, Object?>>[];
    final rawFeatures = json['features'] is List
        ? (json['features'] as List).map((e) => e.toString()).toList()
        : const <String>[];
    final rawVisibleTabs = nav['visibleTabNames'] is List
        ? (nav['visibleTabNames'] as List).map((e) => e.toString()).toList()
        : const <String>[];
    return PtiloWorkspaceDef(
      id: json['id']?.toString() ?? 'ptilo',
      name: json['name']?.toString() ?? 'Ptilo',
      icon: json['icon']?.toString() ?? 'PT',
      subtitle: json['subtitle']?.toString() ?? '',
      providers: rawProviders,
      features: rawFeatures,
      visibleTabNames: rawVisibleTabs,
      homeTabName: nav['homeTabName']?.toString() ?? 'RECOMMEND',
      defaultGalleryScope:
          prefs['defaultGalleryScope']?.toString() ?? 'ALL_ENABLED',
      defaultSearchInstanceId: prefs['defaultSearchInstanceId']?.toString(),
      builtIn: json['builtIn'] == true,
      pinned: json['pinned'] == true,
      lastUsedAt: (json['lastUsedAt'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, Object?> toJson() => {
    'id': id,
    'name': name,
    'icon': icon,
    'subtitle': subtitle,
    'providers': providers,
    'features': features,
    'navigation': {
      'visibleTabNames': visibleTabNames,
      'homeTabName': homeTabName,
    },
    'preferences': {
      'defaultGalleryScope': defaultGalleryScope,
      if (defaultSearchInstanceId != null)
        'defaultSearchInstanceId': defaultSearchInstanceId,
      'accentColorArgb': 0,
    },
    'builtIn': builtIn,
    'pinned': pinned,
    'lastUsedAt': lastUsedAt,
  };
}

/// FRB-backed controller mirroring CMP `WorkspaceSettings` + `WorkspaceStateStore`.
/// All mutations go through Rust `workspace.*` RPCs over FRB (single source of truth).
final class PtiloWorkspaceRegistryController extends ChangeNotifier {
  PtiloWorkspaceRegistryController({required this.client});

  final PtiloCoreClient client;

  String activeWorkspaceId = 'ptilo';
  List<PtiloWorkspaceDef> workspaces = const [];
  List<PtiloWorkspaceDef> orderedWorkspaces = const [];
  bool loading = false;

  PtiloWorkspaceDef? get activeWorkspace {
    for (final w in workspaces) {
      if (w.id == activeWorkspaceId) return w;
    }
    return workspaces.isEmpty ? null : workspaces.first;
  }

  void _applyPayload(Map<String, Object?> data) {
    final nextActive = data['activeWorkspaceId']?.toString();
    if (nextActive != null && nextActive.isNotEmpty) {
      activeWorkspaceId = nextActive;
    }
    final rawAll = data['workspaces'];
    if (rawAll is List) {
      workspaces = rawAll
          .whereType<Map>()
          .map((m) => PtiloWorkspaceDef.fromJson(Map<String, Object?>.from(m)))
          .toList(growable: false);
    }
    final rawOrdered = data['orderedWorkspaces'];
    if (rawOrdered is List) {
      orderedWorkspaces = rawOrdered
          .whereType<Map>()
          .map((m) => PtiloWorkspaceDef.fromJson(Map<String, Object?>.from(m)))
          .toList(growable: false);
    } else {
      orderedWorkspaces = workspaces;
    }
    notifyListeners();
  }

  Future<void> refresh() async {
    loading = true;
    notifyListeners();
    try {
      final data = await client.listWorkspaces();
      _applyPayload(data);
    } catch (_) {
      // Offline preview fallback keeps empty/current state.
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<Map<String, Object?>?> switchTo(
    String workspaceId, {
    Map<String, Object?>? currentSessionSnapshot,
  }) async {
    final prevId = activeWorkspaceId;
    if (currentSessionSnapshot != null && prevId.isNotEmpty) {
      try {
        await client.saveWorkspaceSession(
          workspaceId: prevId,
          snapshot: currentSessionSnapshot,
        );
      } catch (_) {}
    }
    try {
      final data = await client.switchWorkspace(workspaceId);
      _applyPayload(data);
      return await client.getWorkspaceSession(workspaceId);
    } catch (_) {
      return null;
    }
  }

  Future<void> upsert(PtiloWorkspaceDef def) async {
    try {
      final data = await client.upsertWorkspace(def.toJson());
      _applyPayload(data);
    } catch (_) {}
  }

  Future<void> delete(String workspaceId) async {
    try {
      final data = await client.deleteWorkspace(workspaceId);
      _applyPayload(data);
    } catch (_) {}
  }

  Future<void> move(int fromIndex, int toIndex) async {
    try {
      final data = await client.moveWorkspace(
        fromIndex: fromIndex,
        toIndex: toIndex,
      );
      _applyPayload(data);
    } catch (_) {}
  }

  Future<void> togglePin(String workspaceId) async {
    try {
      final data = await client.toggleWorkspacePin(workspaceId);
      _applyPayload(data);
    } catch (_) {}
  }
}
