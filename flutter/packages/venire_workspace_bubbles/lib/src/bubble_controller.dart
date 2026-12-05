import 'dart:math' as math;

import 'package:flutter/foundation.dart';

import 'workspace_retention_policy.dart';

/// 1:1 对齐 Ptilo `ArtistWorkspaceState.kt` 的 `WorkspaceKind`（保留 `manga` 供 Rossi 复用）。
enum WorkspaceBubbleKind {
  artist,
  novel,
  novelSeries,
  manga,
  specialPanel,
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

/// 1:1 对齐 Ptilo `FloatingStageStyle`（悬浮台外观：独立悬浮胶囊 vs 融合侧栏/顶栏）。
enum FloatingStageStyle {
  floating,
  fused,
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

/// 单个工作区气泡的领域无关模型（1:1 对齐 `ArtistWorkspace` 核心字段）。
@immutable
final class WorkspaceBubbleItem {
  const WorkspaceBubbleItem({
    required this.workspaceId,
    required this.displayTitle,
    required this.kind,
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
  });

  final String workspaceId;
  final String displayTitle;
  final WorkspaceBubbleKind kind;
  final String artistId;
  final String? avatarUrl;
  final int itemCount;
  final double progress;
  final int chapterCount;
  final SpecialPanelKind? specialPanelKind;
  final int lastUsedAt;
  final bool dormant;
  final bool backgroundLoading;

  /// 是否已固定为气泡：未固定的直接阅读小说返回时直接销毁，已固定时仅收起到气泡栏。
  final bool pinnedAsBubble;

  /// 该工作区偏好的前景窗口形态（悬浮台 vs 独占全屏）。
  final WorkspaceWindowMode preferredWindowMode;

  /// 气泡内部作品详情回退栈（如画师气泡内连续点开相关作品 401 -> 402）。
  final List<String> localDetailStack;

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
    }
    if (dormant) {
      parts.add('休眠');
    } else if (backgroundLoading) {
      parts.add('加载中');
    }
    return parts.join(' · ');
  }

  WorkspaceBubbleItem copyWith({
    String? displayTitle,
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
  }) {
    return WorkspaceBubbleItem(
      workspaceId: workspaceId,
      displayTitle: displayTitle ?? this.displayTitle,
      kind: kind,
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
    );
  }
}

/// 严格对齐 Ptilo CMP `WorkspaceManager` 行为的气泡工作区控制器：
/// - 维护全局有序气泡集合、`BubbleBarVisualState` 三态（stashed/collapsed/expanded）与
///   `WorkspaceWindowMode` 三态（collapsed/floating/fullscreen）；
/// - 维护前台导航逐级回退栈（`focusStack`）与每个气泡内部的 `localDetailStack`；
/// - 未固定气泡（`pinnedAsBubble == false`）返回时自动销毁，已固定气泡仅收起保留；
/// - 完整移植 LRU 休眠回收与内存压力裁剪（`computeDormantWorkspaceIds`）。
final class WorkspaceBubbleController extends ChangeNotifier {
  WorkspaceBubbleController({
    List<WorkspaceBubbleItem> initialWorkspaces = const [],
    String? initialSelectedId,
    this.retentionConfig = const WorkspaceRetentionConfig(),
    this.memorySnapshotProvider,
  }) {
    _workspaces.addAll(initialWorkspaces);
    _seq = _workspaces.length + 1;
    var maxUsed = 0;
    for (final ws in _workspaces) {
      if (ws.lastUsedAt > maxUsed) maxUsed = ws.lastUsedAt;
    }
    _tick = maxUsed + 1;
    if (initialSelectedId != null &&
        _workspaces.any((w) => w.workspaceId == initialSelectedId)) {
      _selectedWorkspaceId = initialSelectedId;
      _focusStack.add(initialSelectedId);
      final target = _workspaces.firstWhere(
        (w) => w.workspaceId == initialSelectedId,
      );
      _windowMode = target.preferredWindowMode == WorkspaceWindowMode.collapsed
          ? WorkspaceWindowMode.fullscreen
          : target.preferredWindowMode;
    }
  }

  static const int maxVisibleExpanded = 5;
  static const int maxVisibleCollapsed = 2;
  static const int lruActiveLimit = 6;

  final WorkspaceRetentionConfig retentionConfig;
  final WorkspaceMemorySnapshot? Function()? memorySnapshotProvider;

  final List<WorkspaceBubbleItem> _workspaces = [];
  final List<String> _focusStack = [];
  final Map<String, WorkspaceResourceUsage> _usageById = {};

  int _seq = 1;
  int _tick = 1;
  String? _selectedWorkspaceId;
  WorkspaceWindowMode _windowMode = WorkspaceWindowMode.collapsed;
  BubbleBarVisualState _barState = BubbleBarVisualState.collapsed;
  bool _overflowOpen = false;
  String? _lastWakeupMessage;

  List<WorkspaceBubbleItem> get workspaces => List.unmodifiable(_workspaces);
  List<String> get focusStack => List.unmodifiable(_focusStack);
  BubbleBarVisualState get barState => _barState;
  WorkspaceWindowMode get windowMode => _windowMode;
  bool get overflowOpen => _overflowOpen;
  String? get lastWakeupMessage => _lastWakeupMessage;
  int get lastTick => _tick;

  String? get selectedWorkspaceId =>
      _windowMode == WorkspaceWindowMode.collapsed
          ? (_focusStack.isEmpty ? null : _focusStack.last)
          : (_selectedWorkspaceId ??
              (_focusStack.isEmpty ? null : _focusStack.last));

  WorkspaceBubbleItem? get activeWorkspace {
    final id = selectedWorkspaceId;
    if (id == null) return null;
    for (final w in _workspaces) {
      if (w.workspaceId == id) return w;
    }
    return null;
  }

  bool get isWorkspaceFocused =>
      _windowMode != WorkspaceWindowMode.collapsed &&
      selectedWorkspaceId != null;

  List<WorkspaceBubbleItem> visibleCollapsedBubbles() =>
      _workspaces.take(maxVisibleCollapsed).toList(growable: false);

  List<WorkspaceBubbleItem> visibleExpandedBubbles() =>
      _workspaces.take(maxVisibleExpanded).toList(growable: false);

  List<WorkspaceBubbleItem> overflowWorkspaces() =>
      _workspaces.length > maxVisibleExpanded
          ? _workspaces.skip(maxVisibleExpanded).toList(growable: false)
          : const [];

  WorkspaceBubbleItem openArtist({
    required String artistId,
    required String artistName,
    String avatarUrl = '',
    bool forceNew = false,
    bool focus = true,
    WorkspaceWindowMode? initialWindowMode,
  }) {
    final targetMode = _activeFocusWindowMode(initialWindowMode);
    if (!forceNew) {
      final idx = _workspaces.indexWhere(
        (w) => w.kind == WorkspaceBubbleKind.artist && w.artistId == artistId,
      );
      if (idx >= 0) {
        if (initialWindowMode != null &&
            initialWindowMode != WorkspaceWindowMode.collapsed) {
          _workspaces[idx] = _workspaces[idx].copyWith(
            preferredWindowMode: initialWindowMode,
          );
        }
        final existingId = _workspaces[idx].workspaceId;
        if (focus) {
          selectWorkspace(existingId, collapseBar: true);
          return activeWorkspace ?? _workspaces[idx];
        }
        _wakeInBackground(existingId);
        return _workspaces.firstWhere((w) => w.workspaceId == existingId);
      }
    }
    final id = 'ws-${_seq++}';
    final now = ++_tick;
    final created = WorkspaceBubbleItem(
      workspaceId: id,
      displayTitle: artistName.isEmpty ? '画师 #$artistId' : artistName,
      kind: WorkspaceBubbleKind.artist,
      artistId: artistId,
      avatarUrl: avatarUrl.isEmpty ? null : avatarUrl,
      lastUsedAt: now,
      dormant: false,
      pinnedAsBubble: true,
      preferredWindowMode: targetMode,
    );
    _workspaces.insert(0, created);
    if (focus) {
      _recordWorkspaceSelection(id);
      _selectedWorkspaceId = id;
      _windowMode = targetMode;
      _barState = BubbleBarVisualState.collapsed;
      _overflowOpen = false;
    }
    _recomputeLruDormancy(protectedId: focus ? id : _selectedWorkspaceId);
    notifyListeners();
    return _workspaces.firstWhere((w) => w.workspaceId == id);
  }

  WorkspaceBubbleItem openNovel({
    required String workspaceId,
    required String novelTitle,
    String coverUrl = '',
    double progress = 0.0,
    bool focus = true,
    WorkspaceWindowMode? initialWindowMode,
    bool pinnedAsBubble = false,
  }) {
    final targetMode = _activeFocusWindowMode(initialWindowMode);
    final idx = _workspaces.indexWhere(
      (w) =>
          w.kind == WorkspaceBubbleKind.novel && w.workspaceId == workspaceId,
    );
    if (idx >= 0) {
      var updated = _workspaces[idx];
      if (initialWindowMode != null &&
          initialWindowMode != WorkspaceWindowMode.collapsed) {
        updated = updated.copyWith(preferredWindowMode: initialWindowMode);
      }
      if (pinnedAsBubble && !updated.pinnedAsBubble) {
        updated = updated.copyWith(pinnedAsBubble: true);
      }
      _workspaces[idx] = updated;
      if (focus) {
        selectWorkspace(workspaceId, collapseBar: true);
        return activeWorkspace ?? _workspaces[idx];
      }
      _wakeInBackground(workspaceId);
      return _workspaces.firstWhere((w) => w.workspaceId == workspaceId);
    }
    final now = ++_tick;
    final created = WorkspaceBubbleItem(
      workspaceId: workspaceId,
      displayTitle: novelTitle.isEmpty ? '本地小说' : novelTitle,
      kind: WorkspaceBubbleKind.novel,
      avatarUrl: coverUrl.isEmpty ? null : coverUrl,
      progress: progress.clamp(0.0, 1.0),
      lastUsedAt: now,
      dormant: false,
      pinnedAsBubble: pinnedAsBubble || !focus,
      preferredWindowMode: targetMode,
    );
    _workspaces.insert(0, created);
    if (focus) {
      _recordWorkspaceSelection(workspaceId);
      _selectedWorkspaceId = workspaceId;
      _windowMode = targetMode;
      _barState = BubbleBarVisualState.collapsed;
      _overflowOpen = false;
    }
    _recomputeLruDormancy(
      protectedId: focus ? workspaceId : _selectedWorkspaceId,
    );
    notifyListeners();
    return _workspaces.firstWhere((w) => w.workspaceId == workspaceId);
  }

  WorkspaceBubbleItem openNovelSeries({
    required String seriesId,
    required String seriesTitle,
    String coverUrl = '',
    int chapterCount = 0,
    bool focus = true,
    WorkspaceWindowMode initialWindowMode = WorkspaceWindowMode.floating,
  }) {
    final targetMode = initialWindowMode == WorkspaceWindowMode.collapsed
        ? WorkspaceWindowMode.floating
        : initialWindowMode;
    final wsId = 'series:$seriesId';
    final idx = _workspaces.indexWhere((w) => w.workspaceId == wsId);
    if (idx >= 0) {
      final cur = _workspaces[idx];
      _workspaces[idx] = cur.copyWith(
        displayTitle: seriesTitle.isEmpty ? cur.displayTitle : seriesTitle,
        avatarUrl: coverUrl.isEmpty ? cur.avatarUrl : coverUrl,
        chapterCount: chapterCount > 0 ? chapterCount : cur.chapterCount,
        preferredWindowMode: targetMode,
      );
      if (focus) {
        selectWorkspace(wsId, collapseBar: true);
        return activeWorkspace ?? _workspaces[idx];
      }
      _wakeInBackground(wsId);
      return _workspaces.firstWhere((w) => w.workspaceId == wsId);
    }
    final now = ++_tick;
    final created = WorkspaceBubbleItem(
      workspaceId: wsId,
      displayTitle: seriesTitle.isEmpty ? '小说系列 #$seriesId' : seriesTitle,
      kind: WorkspaceBubbleKind.novelSeries,
      avatarUrl: coverUrl.isEmpty ? null : coverUrl,
      chapterCount: chapterCount,
      lastUsedAt: now,
      dormant: false,
      pinnedAsBubble: true,
      preferredWindowMode: targetMode,
    );
    _workspaces.insert(0, created);
    if (focus) {
      _recordWorkspaceSelection(wsId);
      _selectedWorkspaceId = wsId;
      _windowMode = targetMode;
      _barState = BubbleBarVisualState.collapsed;
      _overflowOpen = false;
    }
    _recomputeLruDormancy(protectedId: focus ? wsId : _selectedWorkspaceId);
    notifyListeners();
    return _workspaces.firstWhere((w) => w.workspaceId == wsId);
  }

  WorkspaceBubbleItem openSpecialPanel(
    SpecialPanelKind panelKind, {
    bool singleInstance = true,
    bool focus = true,
    WorkspaceWindowMode? initialWindowMode,
  }) {
    final targetMode = _activeFocusWindowMode(initialWindowMode);
    if (singleInstance) {
      final idx = _workspaces.indexWhere(
        (w) =>
            w.kind == WorkspaceBubbleKind.specialPanel &&
            w.specialPanelKind == panelKind,
      );
      if (idx >= 0) {
        if (initialWindowMode != null &&
            initialWindowMode != WorkspaceWindowMode.collapsed) {
          _workspaces[idx] = _workspaces[idx].copyWith(
            preferredWindowMode: initialWindowMode,
          );
        }
        final existingId = _workspaces[idx].workspaceId;
        if (focus) {
          selectWorkspace(existingId, collapseBar: true);
          return activeWorkspace ?? _workspaces[idx];
        }
        _wakeInBackground(existingId);
        return _workspaces.firstWhere((w) => w.workspaceId == existingId);
      }
    }
    final id = 'ws-${_seq++}';
    final now = ++_tick;
    final created = WorkspaceBubbleItem(
      workspaceId: id,
      displayTitle: panelKind.title,
      kind: WorkspaceBubbleKind.specialPanel,
      specialPanelKind: panelKind,
      lastUsedAt: now,
      dormant: false,
      pinnedAsBubble: true,
      preferredWindowMode: targetMode,
    );
    _workspaces.insert(0, created);
    if (focus) {
      _recordWorkspaceSelection(id);
      _selectedWorkspaceId = id;
      _windowMode = targetMode;
      _barState = BubbleBarVisualState.collapsed;
      _overflowOpen = false;
    }
    _recomputeLruDormancy(protectedId: focus ? id : _selectedWorkspaceId);
    notifyListeners();
    return _workspaces.firstWhere((w) => w.workspaceId == id);
  }

  /// 兼容已有通用调用：打开或聚焦一个已构造好的 `WorkspaceBubbleItem`。
  void openOrFocus(WorkspaceBubbleItem item) {
    final now = ++_tick;
    final targetMode = _activeFocusWindowMode(item.preferredWindowMode);
    final existingIdx = _workspaces.indexWhere(
      (w) => w.workspaceId == item.workspaceId,
    );
    if (existingIdx >= 0) {
      final prev = _workspaces[existingIdx];
      _workspaces[existingIdx] = item.copyWith(
        pinnedAsBubble: prev.pinnedAsBubble || item.pinnedAsBubble,
        localDetailStack: prev.localDetailStack,
        lastUsedAt: now,
        dormant: false,
        preferredWindowMode: targetMode,
      );
    } else {
      _workspaces.insert(
        0,
        item.copyWith(lastUsedAt: now, preferredWindowMode: targetMode),
      );
    }
    _recordWorkspaceSelection(item.workspaceId);
    _selectedWorkspaceId = item.workspaceId;
    _windowMode = targetMode;
    _overflowOpen = false;
    _recomputeLruDormancy(protectedId: item.workspaceId);
    notifyListeners();
  }

  void selectWorkspace(
    String workspaceId, {
    bool collapseBar = false,
    bool recordCurrentInBackStack = true,
  }) {
    final index = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (index < 0) return;
    final current = _workspaces[index];
    final wasDormant = current.dormant;
    final now = ++_tick;
    _workspaces[index] = current.copyWith(lastUsedAt: now, dormant: false);
    if (recordCurrentInBackStack) {
      _recordWorkspaceSelection(workspaceId);
    } else {
      _focusStack.remove(workspaceId);
      _focusStack.add(workspaceId);
    }
    _selectedWorkspaceId = workspaceId;
    _windowMode = current.preferredWindowMode == WorkspaceWindowMode.collapsed
        ? WorkspaceWindowMode.fullscreen
        : current.preferredWindowMode;
    _overflowOpen = false;
    if (collapseBar) {
      _barState = BubbleBarVisualState.collapsed;
    }
    _recomputeLruDormancy();
    _lastWakeupMessage =
        wasDormant ? '已从后台休眠恢复 ${current.displayTitle}' : null;
    notifyListeners();
  }

  void setWindowMode(WorkspaceWindowMode mode) {
    if (mode == WorkspaceWindowMode.collapsed) {
      collapseToFeed();
      return;
    }
    final targetId = _selectedWorkspaceId ??
        (_workspaces.isNotEmpty ? _workspaces.first.workspaceId : null);
    if (targetId == null) return;
    if (!isWorkspaceFocused) {
      selectWorkspace(targetId, collapseBar: true);
    }
    _windowMode = mode;
    final idx = _workspaces.indexWhere((w) => w.workspaceId == targetId);
    if (idx >= 0) {
      _workspaces[idx] = _workspaces[idx].copyWith(preferredWindowMode: mode);
    }
    _overflowOpen = false;
    _barState = BubbleBarVisualState.collapsed;
    notifyListeners();
  }

  void toggleFloatingMode() {
    switch (_windowMode) {
      case WorkspaceWindowMode.floating:
        setWindowMode(WorkspaceWindowMode.fullscreen);
      case WorkspaceWindowMode.fullscreen:
      case WorkspaceWindowMode.collapsed:
        setWindowMode(WorkspaceWindowMode.floating);
    }
  }

  /// 返回主界面（保留气泡在栏中存活，不销毁状态）。
  void collapseToFeed() {
    _focusStack.clear();
    _windowMode = WorkspaceWindowMode.collapsed;
    _overflowOpen = false;
    if (_barState == BubbleBarVisualState.expanded) {
      _barState = BubbleBarVisualState.collapsed;
    }
    notifyListeners();
  }

  /// 兼容别名：返回主界面。
  void unfocusToMain() => collapseToFeed();

  /// 将直开工作区主动固定为常驻气泡，并逐级退回上一层。
  void pinWorkspaceAsBubble(String workspaceId) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx >= 0 && !_workspaces[idx].pinnedAsBubble) {
      _workspaces[idx] = _workspaces[idx].copyWith(pinnedAsBubble: true);
    }
    if (selectedWorkspaceId == workspaceId && isWorkspaceFocused) {
      navigateBackInWorkspace();
    } else {
      notifyListeners();
    }
  }

  /// 在指定气泡内部打开作品详情（压入该气泡的局部详情回退栈，不离开当前气泡）。
  void openLocalDetail(String workspaceId, String workId) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0) return;
    final current = _workspaces[idx];
    final nextStack = [
      ...current.localDetailStack.where((id) => id != workId),
      workId,
    ];
    _workspaces[idx] = current.copyWith(
      localDetailStack: nextStack,
      lastUsedAt: ++_tick,
      dormant: false,
    );
    _recomputeLruDormancy();
    notifyListeners();
  }

  /// 1:1 对齐 `WorkspaceManager.navigateBackInWorkspace`（含 Ptilo `23412a3f5` 保活拆层约束）：
  /// 作品详情 -> 当前气泡页 -> 上一层打开它的气泡页 -> 主信息流。
  /// 当特殊面板或画师气泡内部打开了局部详情（`localDetailStack.isNotEmpty`）时，
  /// 返回操作必须只弹出局部详情并保留面板保活状态，绝不能把整个保活工作区一起关闭退场。
  bool navigateBackInWorkspace() {
    if (!isWorkspaceFocused) return false;
    final ws = activeWorkspace;
    if (ws != null && ws.localDetailStack.isNotEmpty) {
      final idx = _workspaces.indexWhere(
        (w) => w.workspaceId == ws.workspaceId,
      );
      if (idx >= 0) {
        _workspaces[idx] = ws.copyWith(
          localDetailStack: ws.localDetailStack.sublist(
            0,
            ws.localDetailStack.length - 1,
          ),
        );
        notifyListeners();
        return true;
      }
    }
    if (ws != null && !ws.pinnedAsBubble) {
      dismissWorkspace(ws.workspaceId);
      return true;
    }
    _focusStack.removeWhere(
      (id) => !_workspaces.any((w) => w.workspaceId == id),
    );
    if (ws != null) {
      _focusStack.remove(ws.workspaceId);
    }
    if (_focusStack.isNotEmpty) {
      selectWorkspace(
        _focusStack.last,
        collapseBar: true,
        recordCurrentInBackStack: false,
      );
      return true;
    }
    collapseToFeed();
    return true;
  }

  /// 兼容别名：逐级回退一层。
  bool popOneLevel() => navigateBackInWorkspace();

  /// 显式关闭并销毁某个气泡，同时从回退栈中移除，自动把焦点交还给栈顶剩余气泡。
  void dismissWorkspace(String workspaceId) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0) return;
    _workspaces.removeAt(idx);
    _usageById.remove(workspaceId);
    _focusStack.removeWhere(
      (id) => !_workspaces.any((w) => w.workspaceId == id),
    );
    if (_selectedWorkspaceId == workspaceId) {
      final returnId =
          isWorkspaceFocused && _focusStack.isNotEmpty ? _focusStack.last : null;
      if (returnId != null) {
        selectWorkspace(
          returnId,
          collapseBar: true,
          recordCurrentInBackStack: false,
        );
        return;
      } else {
        _selectedWorkspaceId = null;
        _lastWakeupMessage = null;
        _focusStack.clear();
        _windowMode = WorkspaceWindowMode.collapsed;
        _barState = BubbleBarVisualState.collapsed;
      }
    }
    if (overflowWorkspaces().isEmpty) {
      _overflowOpen = false;
    }
    _recomputeLruDormancy();
    notifyListeners();
  }

  void setBarState(BubbleBarVisualState state) {
    if (_barState == state) return;
    _barState = state;
    if (state != BubbleBarVisualState.expanded) {
      _overflowOpen = false;
    }
    notifyListeners();
  }

  void toggleBarExpanded() {
    setBarState(
      _barState == BubbleBarVisualState.expanded
          ? BubbleBarVisualState.collapsed
          : BubbleBarVisualState.expanded,
    );
  }

  void toggleOverflow() {
    _overflowOpen = overflowWorkspaces().isNotEmpty ? !_overflowOpen : false;
    notifyListeners();
  }

  void consumeWakeupMessage() {
    if (_lastWakeupMessage == null) return;
    _lastWakeupMessage = null;
    notifyListeners();
  }

  void reportWorkspaceUsage(
    String workspaceId, {
    int estimatedBytes = defaultWorkspaceBaseBytes,
    int itemCount = 0,
    bool isLoading = false,
  }) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0) return;
    final ws = _workspaces[idx];
    if (ws.dormant) return;
    final normalized = WorkspaceResourceUsage(
      estimatedBytes: math.max(defaultWorkspaceBaseBytes, estimatedBytes),
      itemCount: math.max(0, itemCount),
      isLoading: isLoading,
    );
    final prev = _usageById[workspaceId];
    _usageById[workspaceId] = normalized;
    var changed = false;
    if (ws.backgroundLoading != isLoading) {
      _workspaces[idx] = ws.copyWith(backgroundLoading: isLoading);
      changed = true;
    }
    if (prev == null || normalized.estimatedBytes > prev.estimatedBytes) {
      if (_recomputeLruDormancy() > 0) changed = true;
    }
    if (changed) notifyListeners();
  }

  int trimUnderMemoryPressure([WorkspaceMemorySnapshot? snapshot]) {
    final recycled = _recomputeLruDormancy(snapshotOverride: snapshot);
    if (recycled > 0) notifyListeners();
    return recycled;
  }

  int liveWorkspaceCount() => _workspaces.where((w) => !w.dormant).length;

  int estimatedRetainedCacheBytes() => _workspaces
      .where((w) => !w.dormant)
      .fold<int>(
        0,
        (sum, ws) =>
            sum +
            (_usageById[ws.workspaceId]?.estimatedBytes ??
                defaultWorkspaceBaseBytes),
      );

  WorkspaceWindowMode _activeFocusWindowMode([WorkspaceWindowMode? preferred]) {
    if (preferred != null && preferred != WorkspaceWindowMode.collapsed) {
      return preferred;
    }
    return _windowMode == WorkspaceWindowMode.floating
        ? WorkspaceWindowMode.floating
        : WorkspaceWindowMode.fullscreen;
  }

  void _wakeInBackground(String workspaceId) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0) return;
    final now = ++_tick;
    _workspaces[idx] = _workspaces[idx].copyWith(
      lastUsedAt: now,
      dormant: false,
    );
    _recomputeLruDormancy(protectedId: _selectedWorkspaceId ?? workspaceId);
    notifyListeners();
  }

  void _recordWorkspaceSelection(String workspaceId) {
    if (!isWorkspaceFocused) {
      _focusStack.clear();
    } else if (_selectedWorkspaceId != null) {
      _focusStack.remove(_selectedWorkspaceId);
      _focusStack.add(_selectedWorkspaceId!);
    }
    _focusStack.remove(workspaceId);
    _focusStack.add(workspaceId);
  }

  int _recomputeLruDormancy({
    String? protectedId,
    WorkspaceMemorySnapshot? snapshotOverride,
  }) {
    final snapshot = snapshotOverride ?? memorySnapshotProvider?.call();
    final dormantIds = computeDormantWorkspaceIds(
      workspaces: _workspaces,
      protectedWorkspaceId: protectedId ?? _selectedWorkspaceId,
      usageById: _usageById,
      memorySnapshot: snapshot,
      config: retentionConfig,
    );
    var newlyRecycled = 0;
    for (var i = 0; i < _workspaces.length; i++) {
      final ws = _workspaces[i];
      final shouldDormant = dormantIds.contains(ws.workspaceId);
      if (ws.dormant != shouldDormant) {
        if (shouldDormant) {
          _usageById.remove(ws.workspaceId);
          newlyRecycled++;
        }
        _workspaces[i] = ws.copyWith(
          dormant: shouldDormant,
          backgroundLoading: shouldDormant ? false : ws.backgroundLoading,
        );
      }
    }
    return newlyRecycled;
  }
}
