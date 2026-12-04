import 'package:flutter/foundation.dart';

/// 气泡类型：画师/创作者为圆形，小说/漫画阅读进度为圆角方形。
enum WorkspaceBubbleKind {
  artist,
  novel,
  novelSeries,
  manga,
  specialPanel,
}

enum BubbleBarVisualState {
  collapsed,
  expanded,
}

/// 单个工作区气泡的领域无关模型（Ptilo / Rossi / Fushi / Prisma 通用）。
@immutable
final class WorkspaceBubbleItem {
  const WorkspaceBubbleItem({
    required this.workspaceId,
    required this.displayTitle,
    required this.kind,
    this.avatarUrl,
    this.itemCount = 0,
    this.progress = 0.0,
    this.chapterCount = 0,
    this.dormant = false,
    this.backgroundLoading = false,
    this.pinnedAsBubble = true,
    this.localDetailStack = const [],
  });

  final String workspaceId;
  final String displayTitle;
  final WorkspaceBubbleKind kind;
  final String? avatarUrl;
  final int itemCount;
  final double progress;
  final int chapterCount;
  final bool dormant;
  final bool backgroundLoading;

  /// 是否已固定为气泡：未固定的直接阅读小说返回时直接销毁，已固定时仅收起到气泡栏。
  final bool pinnedAsBubble;

  /// 气泡内部作品详情回退栈（如画师气泡内连续点开相关作品 401 -> 402）。
  final List<String> localDetailStack;

  String? get activeLocalDetailId =>
      localDetailStack.isEmpty ? null : localDetailStack.last;

  bool get hasOpenLocalDetail => localDetailStack.isNotEmpty;

  bool get isSquare =>
      kind == WorkspaceBubbleKind.novel ||
      kind == WorkspaceBubbleKind.novelSeries ||
      kind == WorkspaceBubbleKind.manga;

  String get subtitle {
    final parts = <String>[];
    switch (kind) {
      case WorkspaceBubbleKind.specialPanel:
        parts.add('特殊界面');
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
    String? avatarUrl,
    int? itemCount,
    double? progress,
    int? chapterCount,
    bool? dormant,
    bool? backgroundLoading,
    bool? pinnedAsBubble,
    List<String>? localDetailStack,
  }) {
    return WorkspaceBubbleItem(
      workspaceId: workspaceId,
      displayTitle: displayTitle ?? this.displayTitle,
      kind: kind,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      itemCount: itemCount ?? this.itemCount,
      progress: progress ?? this.progress,
      chapterCount: chapterCount ?? this.chapterCount,
      dormant: dormant ?? this.dormant,
      backgroundLoading: backgroundLoading ?? this.backgroundLoading,
      pinnedAsBubble: pinnedAsBubble ?? this.pinnedAsBubble,
      localDetailStack: localDetailStack ?? this.localDetailStack,
    );
  }
}

/// 严格对齐 Ptilo CMP `WorkspaceManager` 行为的气泡工作区控制器：
/// - 维护全局有序气泡集合；
/// - 维护「逐级回退栈（focusStack）」与每个气泡内部的 `localDetailStack`：
///   在画师气泡内连续打开作品详情，返回时先逐层弹出作品详情，再返回上一层气泡或主界面；
/// - 未固定气泡（`pinnedAsBubble == false`）返回时自动销毁，已固定气泡仅收起保留；
/// - 切换气泡全程保活，除非显式 dismiss。
final class WorkspaceBubbleController extends ChangeNotifier {
  final List<WorkspaceBubbleItem> _workspaces = [];
  final List<String> _focusStack = [];
  BubbleBarVisualState _barState = BubbleBarVisualState.collapsed;

  List<WorkspaceBubbleItem> get workspaces => List.unmodifiable(_workspaces);
  List<String> get focusStack => List.unmodifiable(_focusStack);
  BubbleBarVisualState get barState => _barState;

  String? get selectedWorkspaceId =>
      _focusStack.isEmpty ? null : _focusStack.last;

  WorkspaceBubbleItem? get activeWorkspace {
    final id = selectedWorkspaceId;
    if (id == null) return null;
    for (final w in _workspaces) {
      if (w.workspaceId == id) return w;
    }
    return null;
  }

  bool get isWorkspaceFocused => _focusStack.isNotEmpty;

  void openOrFocus(WorkspaceBubbleItem item) {
    final existingIdx = _workspaces.indexWhere(
      (w) => w.workspaceId == item.workspaceId,
    );
    if (existingIdx >= 0) {
      final prev = _workspaces[existingIdx];
      _workspaces[existingIdx] = item.copyWith(
        pinnedAsBubble: prev.pinnedAsBubble || item.pinnedAsBubble,
        localDetailStack: prev.localDetailStack,
      );
    } else {
      _workspaces.insert(0, item);
    }
    _focusStack.remove(item.workspaceId);
    _focusStack.add(item.workspaceId);
    notifyListeners();
  }

  void selectWorkspace(String workspaceId) {
    if (!_workspaces.any((w) => w.workspaceId == workspaceId)) return;
    _focusStack.remove(workspaceId);
    _focusStack.add(workspaceId);
    notifyListeners();
  }

  /// 将直开工作区主动固定为常驻气泡，并收起到气泡栏。
  void pinWorkspaceAsBubble(String workspaceId) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0) return;
    _workspaces[idx] = _workspaces[idx].copyWith(pinnedAsBubble: true);
    _focusStack.remove(workspaceId);
    notifyListeners();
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
    _workspaces[idx] = current.copyWith(localDetailStack: nextStack);
    notifyListeners();
  }

  /// 逐级回退一层：
  /// 1. 若当前气泡内存在打开的作品详情，先弹出最顶层作品详情并停留在当前气泡；
  /// 2. 否则若当前气泡未固定（如直开小说），返回直接销毁；
  /// 3. 否则弹出焦点栈回到上一层气泡或主界面。
  bool popOneLevel() {
    if (_focusStack.isEmpty) return false;
    final currentId = _focusStack.last;
    final idx = _workspaces.indexWhere((w) => w.workspaceId == currentId);
    if (idx >= 0) {
      final current = _workspaces[idx];
      if (current.localDetailStack.isNotEmpty) {
        final nextStack = current.localDetailStack.sublist(
          0,
          current.localDetailStack.length - 1,
        );
        _workspaces[idx] = current.copyWith(localDetailStack: nextStack);
        notifyListeners();
        return true;
      }
      if (!current.pinnedAsBubble) {
        dismissWorkspace(currentId);
        return true;
      }
    }
    _focusStack.removeLast();
    notifyListeners();
    return true;
  }

  /// 返回主界面（保留气泡在栏中存活，不销毁状态）。
  void unfocusToMain() {
    if (_focusStack.isEmpty) return;
    _focusStack.clear();
    notifyListeners();
  }

  /// 显式关闭并销毁某个气泡，同时从回退栈中移除，自动把焦点交还给栈顶剩余气泡。
  void dismissWorkspace(String workspaceId) {
    _workspaces.removeWhere((w) => w.workspaceId == workspaceId);
    _focusStack.removeWhere((id) => id == workspaceId);
    if (_workspaces.isEmpty) {
      _barState = BubbleBarVisualState.collapsed;
    }
    notifyListeners();
  }

  void setBarState(BubbleBarVisualState state) {
    if (_barState == state) return;
    _barState = state;
    notifyListeners();
  }

  void toggleBarExpanded() {
    setBarState(
      _barState == BubbleBarVisualState.expanded
          ? BubbleBarVisualState.collapsed
          : BubbleBarVisualState.expanded,
    );
  }
}
