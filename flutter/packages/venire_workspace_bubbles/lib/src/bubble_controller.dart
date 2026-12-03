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
    );
  }
}

/// 严格对齐 Ptilo 行为的气泡工作区控制器：
/// - 维护全局有序气泡集合；
/// - 维护「逐级回退栈（focusStack）」：在画师气泡里打开搜索气泡后关闭搜索，
///   必须精确退回上一层画师气泡，而不是一次性清空整条栈；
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

  bool get isWorkspaceFocused => _focusStack.isNotEmpty;

  void openOrFocus(WorkspaceBubbleItem item) {
    final existingIdx = _workspaces.indexWhere(
      (w) => w.workspaceId == item.workspaceId,
    );
    if (existingIdx >= 0) {
      _workspaces[existingIdx] = item;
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

  /// 逐级回退一层：关闭当前顶层气泡视图并恢复上一层气泡焦点；若栈空则返回主界面。
  bool popOneLevel() {
    if (_focusStack.isEmpty) return false;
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
