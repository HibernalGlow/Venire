import 'package:flutter/foundation.dart';

/// 1:1 对齐 Ptilo `ArtistWorkspaceState.kt` 的 `WorkspaceKind`，
/// 同时保留 `manga` 供 Rossi 复用，并提供 `custom` 供任意外部项目扩展。
enum WorkspaceBubbleKind {
  artist,
  novel,
  novelSeries,
  manga,
  specialPanel,
  custom,
}

/// 1:1 对齐 Ptilo `BubbleBarVisualState`（Android 17 AOSP BubbleBarView 三态视觉模型）。
enum BubbleBarVisualState {
  stashed,
  collapsed,
  expanded,
}

/// 1:1 对齐 Ptilo `WorkspaceWindowMode`（气泡窗口三态呈现模型）。
enum WorkspaceWindowMode {
  collapsed,
  floating,
  fullscreen,
}

/// 1:1 对齐 Ptilo `FloatingStageStyle`（悬浮台外观：独立悬浮胶囊 / 融合侧栏 / 嵌入主侧栏）。
enum FloatingStageStyle {
  floating,
  fused,
  sidebar,
}

/// 1:1 对齐 Ptilo `SpecialPanelKind`。
enum SpecialPanelKind {
  recommendedArtists('推荐画师', '按创作者分组预览作品'),
  quickReview('快速回顾', '补看关注更新与收藏历史'),
  search('搜索', '插画、画师与小说搜索'),
  localRanking('本地热度榜', '按搜索预设持续采集与排序'),
  settings('设置', '外观、网络、导航与同步偏好');

  const SpecialPanelKind(this.title, this.subtitle);

  final String title;
  final String subtitle;
}

/// 单个工作区气泡的领域无关模型（1:1 对齐 Rust `WorkspaceBubbleItem` 与 Ptilo `ArtistWorkspace`）。
@immutable
final class WorkspaceBubbleItem {
  const WorkspaceBubbleItem({
    required this.workspaceId,
    required this.displayTitle,
    required this.kind,
    this.customKind,
    this.artistId = '',
    this.avatarUrl,
    this.itemCount = 0,
    this.progress = 0.0,
    this.chapterCount = 0,
    this.specialPanelKind,
    this.lastUsedAt = 0,
    this.dormant = false,
    this.backgroundLoading = false,
    this.pinnedAsBubble = true,
    this.preferredWindowMode = WorkspaceWindowMode.fullscreen,
    this.localDetailStack = const [],
    this.metadata = const {},
  });

  final String workspaceId;
  final String displayTitle;
  final WorkspaceBubbleKind kind;
  final String? customKind;
  final String artistId;
  final String? avatarUrl;
  final int itemCount;
  final double progress;
  final int chapterCount;
  final SpecialPanelKind? specialPanelKind;
  final int lastUsedAt;
  final bool dormant;
  final bool backgroundLoading;
  final bool pinnedAsBubble;
  final WorkspaceWindowMode preferredWindowMode;
  final List<String> localDetailStack;
  final Map<String, String> metadata;

  String? get activeLocalDetailId =>
      localDetailStack.isEmpty ? null : localDetailStack.last;

  bool get hasOpenLocalDetail =>
      kind != WorkspaceBubbleKind.novel && localDetailStack.isNotEmpty;

  bool get isSquare =>
      kind == WorkspaceBubbleKind.novel ||
      kind == WorkspaceBubbleKind.novelSeries ||
      kind == WorkspaceBubbleKind.manga;

  String get subtitle {
    final parts = <String>[];
    switch (kind) {
      case WorkspaceBubbleKind.specialPanel:
        parts.add(specialPanelKind?.subtitle ?? '特殊界面');
      case WorkspaceBubbleKind.novel:
        parts.add('小说 ${(progress * 100).round().clamp(0, 100)}%');
      case WorkspaceBubbleKind.novelSeries:
        parts.add(chapterCount > 0 ? '小说系列 · $chapterCount 章' : '小说系列');
      case WorkspaceBubbleKind.manga:
        parts.add('漫画 ${(progress * 100).round().clamp(0, 100)}%');
      case WorkspaceBubbleKind.artist:
        if (itemCount > 0) parts.add('$itemCount 作品');
      case WorkspaceBubbleKind.custom:
        final label = metadata['subtitle'] ?? customKind ?? '';
        if (label.isNotEmpty) parts.add(label);
    }
    if (dormant) {
      parts.add('休眠');
    } else if (backgroundLoading) {
      parts.add('加载中');
    }
    return parts.join(' · ');
  }

  Map<String, Object?> toJson() => {
    'workspaceId': workspaceId,
    'displayTitle': displayTitle,
    'kind': kind.name,
    if (customKind != null) 'customKind': customKind,
    'artistId': artistId,
    if (avatarUrl != null) 'avatarUrl': avatarUrl,
    'itemCount': itemCount,
    'progress': progress,
    'chapterCount': chapterCount,
    if (specialPanelKind != null) 'specialPanelKind': specialPanelKind!.name,
    'lastUsedAt': lastUsedAt,
    'dormant': dormant,
    'backgroundLoading': backgroundLoading,
    'pinnedAsBubble': pinnedAsBubble,
    'preferredWindowMode': preferredWindowMode.name,
    'localDetailStack': List<String>.of(localDetailStack),
    if (metadata.isNotEmpty) 'metadata': Map<String, String>.of(metadata),
  };

  static WorkspaceBubbleItem? fromJson(Object? raw) {
    if (raw is! Map) return null;
    final id = (raw['workspaceId'] as String?)?.trim() ?? '';
    final kind = bubbleEnumByName(WorkspaceBubbleKind.values, raw['kind']);
    if (id.isEmpty || kind == null) return null;
    final stackRaw = raw['localDetailStack'];
    final metaRaw = raw['metadata'];
    return WorkspaceBubbleItem(
      workspaceId: id,
      displayTitle: (raw['displayTitle'] as String?) ?? id,
      kind: kind,
      customKind: raw['customKind'] as String?,
      artistId: (raw['artistId'] as String?) ?? '',
      avatarUrl: raw['avatarUrl'] as String?,
      itemCount: (raw['itemCount'] as num?)?.toInt() ?? 0,
      progress: (raw['progress'] as num?)?.toDouble() ?? 0.0,
      chapterCount: (raw['chapterCount'] as num?)?.toInt() ?? 0,
      specialPanelKind: bubbleEnumByName(
        SpecialPanelKind.values,
        raw['specialPanelKind'],
      ),
      lastUsedAt: (raw['lastUsedAt'] as num?)?.toInt() ?? 0,
      dormant: (raw['dormant'] as bool?) ?? false,
      backgroundLoading: (raw['backgroundLoading'] as bool?) ?? false,
      pinnedAsBubble: (raw['pinnedAsBubble'] as bool?) ?? true,
      preferredWindowMode:
          bubbleEnumByName(
            WorkspaceWindowMode.values,
            raw['preferredWindowMode'],
          ) ??
          WorkspaceWindowMode.fullscreen,
      localDetailStack: stackRaw is List
          ? stackRaw.whereType<String>().toList(growable: false)
          : const [],
      metadata: metaRaw is Map
          ? {
              for (final e in metaRaw.entries)
                if (e.key is String && e.value is String)
                  e.key as String: e.value as String,
            }
          : const {},
    );
  }

  WorkspaceBubbleItem copyWith({
    String? displayTitle,
    String? customKind,
    String? artistId,
    String? avatarUrl,
    int? itemCount,
    double? progress,
    int? chapterCount,
    SpecialPanelKind? specialPanelKind,
    int? lastUsedAt,
    bool? dormant,
    bool? backgroundLoading,
    bool? pinnedAsBubble,
    WorkspaceWindowMode? preferredWindowMode,
    List<String>? localDetailStack,
    Map<String, String>? metadata,
  }) {
    return WorkspaceBubbleItem(
      workspaceId: workspaceId,
      displayTitle: displayTitle ?? this.displayTitle,
      kind: kind,
      customKind: customKind ?? this.customKind,
      artistId: artistId ?? this.artistId,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      itemCount: itemCount ?? this.itemCount,
      progress: progress ?? this.progress,
      chapterCount: chapterCount ?? this.chapterCount,
      specialPanelKind: specialPanelKind ?? this.specialPanelKind,
      lastUsedAt: lastUsedAt ?? this.lastUsedAt,
      dormant: dormant ?? this.dormant,
      backgroundLoading: backgroundLoading ?? this.backgroundLoading,
      pinnedAsBubble: pinnedAsBubble ?? this.pinnedAsBubble,
      preferredWindowMode: preferredWindowMode ?? this.preferredWindowMode,
      localDetailStack: localDetailStack ?? this.localDetailStack,
      metadata: metadata ?? this.metadata,
    );
  }
}

T? bubbleEnumByName<T extends Enum>(List<T> values, Object? raw) {
  if (raw is! String) return null;
  for (final v in values) {
    if (v.name == raw) return v;
  }
  return null;
}

/// 气泡栏里靠头像无法区分的工作区归为同一组（同画师、同特殊面板、同自定义类型等）。
/// 返回 [item] 在组内的 1-based 序号；组内只有一个工作区时返回 `null`。
///
/// 同一类型的多个气泡（例如开了两个搜索）头像完全一样，[WorkspaceBubbleTile]
/// 与折叠气泡胶囊用它给每个实例标 1 / 2，避免分不清点的是哪一个。
int? workspaceInstanceOrdinal(
  WorkspaceBubbleItem item,
  Iterable<WorkspaceBubbleItem> all,
) {
  final group = _workspaceInstanceGroup(item);
  if (group == null) return null;
  final peers = [
    for (final workspace in all)
      if (_workspaceInstanceGroup(workspace) == group) workspace,
  ];
  if (peers.length < 2) return null;
  final index = peers.indexWhere((w) => w.workspaceId == item.workspaceId);
  return index < 0 ? null : index + 1;
}

String? _workspaceInstanceGroup(WorkspaceBubbleItem item) =>
    switch (item.kind) {
      WorkspaceBubbleKind.artist =>
        item.artistId.isEmpty ? null : 'artist:${item.artistId}',
      WorkspaceBubbleKind.specialPanel =>
        'panel:${item.specialPanelKind?.name ?? item.workspaceId}',
      WorkspaceBubbleKind.custom =>
        'custom:${item.customKind ?? item.workspaceId}',
      WorkspaceBubbleKind.novel => 'novel',
      WorkspaceBubbleKind.novelSeries => 'novelSeries',
      WorkspaceBubbleKind.manga => 'manga',
    };
