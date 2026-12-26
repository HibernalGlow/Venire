import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';

import 'bubble_models.dart';
import 'rust_bubble_ffi.dart';
import 'workspace_retention_policy.dart';

export 'bubble_models.dart';

part 'bubble_controller_fallback.dart';

/// Rust 驱动的工作区气泡薄控制器（核心状态机、回退栈、LRU 休眠、持久化均在 `venire_bubbles_core` 执行）：
/// - 原生桌面/移动端通过 `dart:ffi` 直连 `libvenire_bubbles_core`，Dart 侧仅持有不可变 UI 快照并触发 `notifyListeners()`；
/// - 非 FFI 平台（如 Web）自动回退至同构内存状态机，保证全端可用。
final class WorkspaceBubbleController extends ChangeNotifier {
  WorkspaceBubbleController({
    List<WorkspaceBubbleItem> initialWorkspaces = const [],
    String? initialSelectedId,
    this.retentionConfig = const WorkspaceRetentionConfig(),
    this.memorySnapshotProvider,
  }) {
    _rust = RustBubbleEngineHandle.tryCreate({
      'initialWorkspaces': [for (final ws in initialWorkspaces) ws.toJson()],
      if (initialSelectedId != null) 'initialSelectedId': initialSelectedId,
      'retentionConfig': retentionConfig.toJson(),
    });
    if (_rust != null) {
      final snap = _rust!.snapshot();
      if (snap != null) {
        _applyRustSnapshot(snap);
        return;
      }
    }
    _initDartFallback(initialWorkspaces, initialSelectedId);
  }

  static const int maxVisibleExpanded = 5;
  static const int maxVisibleCollapsed = 2;
  static const int lruActiveLimit = 6;

  final WorkspaceRetentionConfig retentionConfig;
  final WorkspaceMemorySnapshot? Function()? memorySnapshotProvider;

  RustBubbleEngineHandle? _rust;

  /// 当前是否由原生 Rust 核心（`venire_bubbles_core`）驱动。
  bool get isRustBackendActive => _rust != null;

  final List<WorkspaceBubbleItem> _workspaces = [];
  final List<String> _focusStack = [];
  final Map<String, WorkspaceResourceUsage> _usageById = {};

  int _seq = 1;
  int _tick = 1;
  int _liveCount = 0;
  int _estimatedRetainedBytes = 0;
  String? _selectedWorkspaceId;
  WorkspaceWindowMode _windowMode = WorkspaceWindowMode.collapsed;

  /// 多气泡减少到单气泡时采用的窗口模式（默认全屏，可在设置中改回悬浮）。
  WorkspaceWindowMode _singleBubbleWindowMode = WorkspaceWindowMode.fullscreen;
  BubbleBarVisualState _barState = BubbleBarVisualState.collapsed;
  bool _overflowOpen = false;
  String? _lastWakeupMessage;
  Timer? _persistDebounce;
  String? _persistenceFilePath;
  bool _restoreOnStartup = true;
  bool _suppressAutoPersist = false;

  /// 当前配置的本地持久化文件路径（Ptilo / Rossi 通用）。
  String? get persistenceFilePath => _persistenceFilePath;

  /// 启动时是否自动恢复持久化气泡。
  bool get restoreOnStartup => _restoreOnStartup;

  void _emitChange() => notifyListeners();

  List<WorkspaceBubbleItem> get workspaces => List.unmodifiable(_workspaces);
  List<String> get focusStack => List.unmodifiable(_focusStack);
  BubbleBarVisualState get barState => _barState;
  WorkspaceWindowMode get windowMode => _windowMode;
  WorkspaceWindowMode get singleBubbleWindowMode => _singleBubbleWindowMode;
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

  @override
  void dispose() {
    final hadPendingPersist = _persistDebounce?.isActive == true;
    _persistDebounce?.cancel();
    _persistDebounce = null;
    if (hadPendingPersist && _restoreOnStartup && _persistenceFilePath != null) {
      saveToFileNow();
    }
    _rust?.dispose();
    _rust = null;
    super.dispose();
  }

  /// 配置本地持久化路径与启动恢复开关（Ptilo / Rossi / 第三方项目通用）。
  void configurePersistence({
    required String? filePath,
    required bool restoreOnStartup,
    bool loadImmediately = false,
    bool collapseWindowOnRestore = true,
  }) {
    _persistenceFilePath = filePath;
    _restoreOnStartup = restoreOnStartup;
    if (!restoreOnStartup) {
      _persistDebounce?.cancel();
    } else if (loadImmediately && filePath != null) {
      loadFromFile(
        filePath,
        restoreEnabled: true,
        collapseWindowOnRestore: collapseWindowOnRestore,
      );
    }
  }

  /// 运行时切换「启动时恢复气泡」开关；关闭时可选清理旧快照文件。
  void setRestoreOnStartup(bool enabled, {bool clearFileWhenDisabled = false}) {
    final changed = _restoreOnStartup != enabled;
    _restoreOnStartup = enabled;
    if (enabled) {
      if (changed) schedulePersist();
    } else {
      _persistDebounce?.cancel();
      if (clearFileWhenDisabled && _persistenceFilePath != null) {
        clearPersistedFile();
      }
    }
    if (changed) notifyListeners();
  }

  /// 从指定 JSON 文件通过 Rust 核心恢复气泡快照。
  bool loadFromFile(
    String path, {
    bool? restoreEnabled,
    bool collapseWindowOnRestore = true,
  }) {
    final effectiveRestore = restoreEnabled ?? _restoreOnStartup;
    if (!effectiveRestore) return false;
    if (_rust != null) {
      _suppressAutoPersist = true;
      try {
        return _dispatchRust(
              {
                'op': 'loadFromFile',
                'path': path,
                'restoreEnabled': effectiveRestore,
                'collapseWindowOnRestore': collapseWindowOnRestore,
                if (_memJson() != null) 'memorySnapshot': _memJson(),
              },
              persist: false,
            ) ==
            true;
      } finally {
        _suppressAutoPersist = false;
      }
    }
    return false;
  }

  /// 立即将当前气泡快照原子写入磁盘（通过 Rust 核心 `.tmp` + `rename`）。
  bool saveToFileNow([String? pathOverride]) {
    final target = pathOverride ?? _persistenceFilePath;
    if (target == null || (!_restoreOnStartup && pathOverride == null)) {
      return false;
    }
    if (_rust != null) {
      return _dispatchRust(
            {'op': 'saveToFile', 'path': target},
            notify: false,
            persist: false,
          ) ==
          true;
    }
    return false;
  }

  /// 清理本地持久化快照文件。
  bool clearPersistedFile([String? pathOverride]) {
    final target = pathOverride ?? _persistenceFilePath;
    if (target == null) return false;
    if (_rust != null) {
      return _dispatchRust(
            {'op': 'clearPersistedFile', 'path': target},
            notify: false,
            persist: false,
          ) ==
          true;
    }
    return false;
  }

  /// 防抖落盘（默认 250ms），避免连续交互触发高频 IO。
  void schedulePersist({Duration delay = const Duration(milliseconds: 250)}) {
    if (_persistenceFilePath == null ||
        !_restoreOnStartup ||
        _suppressAutoPersist) {
      return;
    }
    _persistDebounce?.cancel();
    _persistDebounce = Timer(delay, saveToFileNow);
  }

  Map<String, Object?>? _memJson([WorkspaceMemorySnapshot? override]) {
    final snap = override ?? memorySnapshotProvider?.call();
    return snap?.toJson();
  }

  Object? _dispatchRust(
    Map<String, Object?> cmd, {
    bool notify = true,
    bool persist = true,
  }) {
    final handle = _rust;
    if (handle == null) return null;
    final resp = handle.dispatch(cmd);
    if (resp == null) return null;
    final snap = resp['snapshot'];
    if (snap is Map) {
      _applyRustSnapshot(Map<String, Object?>.from(snap));
      if (persist) schedulePersist();
      if (notify) notifyListeners();
    }
    return resp['result'];
  }

  void _applyRustSnapshot(Map<String, Object?> snap) {
    final rawList = snap['workspaces'];
    final nextItems = <WorkspaceBubbleItem>[];
    if (rawList is List) {
      for (final raw in rawList) {
        final parsed = WorkspaceBubbleItem.fromJson(raw);
        if (parsed != null) nextItems.add(parsed);
      }
    }
    final focusRaw = snap['focusStack'];
    final nextFocus = focusRaw is List
        ? focusRaw.whereType<String>().toList()
        : <String>[];

    _workspaces
      ..clear()
      ..addAll(nextItems);
    _focusStack
      ..clear()
      ..addAll(nextFocus);
    _selectedWorkspaceId = snap['selectedWorkspaceId'] as String?;
    _windowMode =
        bubbleEnumByName(WorkspaceWindowMode.values, snap['windowMode']) ??
        WorkspaceWindowMode.collapsed;
    _barState =
        bubbleEnumByName(BubbleBarVisualState.values, snap['barState']) ??
        BubbleBarVisualState.collapsed;
    _overflowOpen = (snap['overflowOpen'] as bool?) ?? false;
    _lastWakeupMessage = snap['lastWakeupMessage'] as String?;
    _tick = (snap['lastTick'] as num?)?.toInt() ?? _tick;
    _liveCount =
        (snap['liveWorkspaceCount'] as num?)?.toInt() ??
        _workspaces.where((w) => !w.dormant).length;
    _estimatedRetainedBytes =
        (snap['estimatedRetainedCacheBytes'] as num?)?.toInt() ?? 0;
  }

  WorkspaceBubbleItem openArtist({
    required String artistId,
    required String artistName,
    String avatarUrl = '',
    bool forceNew = false,
    bool focus = true,
    WorkspaceWindowMode? initialWindowMode,
  }) {
    if (_rust != null) {
      final res = _dispatchRust({
        'op': 'openArtist',
        'artistId': artistId,
        'artistName': artistName,
        'avatarUrl': avatarUrl,
        'forceNew': forceNew,
        'focus': focus,
        if (initialWindowMode != null)
          'initialWindowMode': initialWindowMode.name,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return WorkspaceBubbleItem.fromJson(res) ?? _workspaces.first;
    }
    return _openArtistDart(
      artistId: artistId,
      artistName: artistName,
      avatarUrl: avatarUrl,
      forceNew: forceNew,
      focus: focus,
      initialWindowMode: initialWindowMode,
    );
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
    if (_rust != null) {
      final res = _dispatchRust({
        'op': 'openNovel',
        'workspaceId': workspaceId,
        'novelTitle': novelTitle,
        'coverUrl': coverUrl,
        'progress': progress,
        'focus': focus,
        if (initialWindowMode != null)
          'initialWindowMode': initialWindowMode.name,
        'pinnedAsBubble': pinnedAsBubble,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return WorkspaceBubbleItem.fromJson(res) ?? _workspaces.first;
    }
    return _openNovelDart(
      workspaceId: workspaceId,
      novelTitle: novelTitle,
      coverUrl: coverUrl,
      progress: progress,
      focus: focus,
      initialWindowMode: initialWindowMode,
      pinnedAsBubble: pinnedAsBubble,
    );
  }

  WorkspaceBubbleItem openNovelSeries({
    required String seriesId,
    required String seriesTitle,
    String coverUrl = '',
    int chapterCount = 0,
    bool focus = true,
    WorkspaceWindowMode initialWindowMode = WorkspaceWindowMode.fullscreen,
  }) {
    if (_rust != null) {
      final res = _dispatchRust({
        'op': 'openNovelSeries',
        'seriesId': seriesId,
        'seriesTitle': seriesTitle,
        'coverUrl': coverUrl,
        'chapterCount': chapterCount,
        'focus': focus,
        'initialWindowMode': initialWindowMode.name,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return WorkspaceBubbleItem.fromJson(res) ?? _workspaces.first;
    }
    return _openNovelSeriesDart(
      seriesId: seriesId,
      seriesTitle: seriesTitle,
      coverUrl: coverUrl,
      chapterCount: chapterCount,
      focus: focus,
      initialWindowMode: initialWindowMode,
    );
  }

  WorkspaceBubbleItem openSpecialPanel(
    SpecialPanelKind panelKind, {
    bool singleInstance = true,
    bool focus = true,
    WorkspaceWindowMode? initialWindowMode,
  }) {
    if (_rust != null) {
      final res = _dispatchRust({
        'op': 'openSpecialPanel',
        'panelKind': panelKind.name,
        'singleInstance': singleInstance,
        'focus': focus,
        if (initialWindowMode != null)
          'initialWindowMode': initialWindowMode.name,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return WorkspaceBubbleItem.fromJson(res) ?? _workspaces.first;
    }
    return _openSpecialPanelDart(
      panelKind,
      singleInstance: singleInstance,
      focus: focus,
      initialWindowMode: initialWindowMode,
    );
  }

  /// 通用打开/聚焦（供 Rossi 漫画气泡或任意外部项目自定义工作区调用）。
  WorkspaceBubbleItem openCustomWorkspace({
    required String workspaceId,
    required String displayTitle,
    WorkspaceBubbleKind kind = WorkspaceBubbleKind.custom,
    String? customKind,
    String? avatarUrl,
    int itemCount = 0,
    double progress = 0.0,
    int chapterCount = 0,
    bool pinnedAsBubble = true,
    bool focus = true,
    WorkspaceWindowMode preferredWindowMode = WorkspaceWindowMode.fullscreen,
    Map<String, String> metadata = const {},
  }) {
    final item = WorkspaceBubbleItem(
      workspaceId: workspaceId,
      displayTitle: displayTitle,
      kind: kind,
      customKind: customKind,
      avatarUrl: avatarUrl,
      itemCount: itemCount,
      progress: progress,
      chapterCount: chapterCount,
      pinnedAsBubble: pinnedAsBubble,
      preferredWindowMode: preferredWindowMode,
      metadata: metadata,
    );
    openOrFocus(item, focus: focus);
    return _workspaces.firstWhere(
      (w) => w.workspaceId == workspaceId,
      orElse: () => item,
    );
  }

  void openOrFocus(WorkspaceBubbleItem item, {bool focus = true}) {
    if (_rust != null) {
      _dispatchRust({
        'op': 'openOrFocus',
        'item': item.toJson(),
        'focus': focus,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return;
    }
    _openOrFocusDart(item, focus: focus);
  }

  void selectWorkspace(
    String workspaceId, {
    bool collapseBar = false,
    bool recordCurrentInBackStack = true,
  }) {
    if (_rust != null) {
      _dispatchRust({
        'op': 'selectWorkspace',
        'workspaceId': workspaceId,
        'collapseBar': collapseBar,
        'recordCurrentInBackStack': recordCurrentInBackStack,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return;
    }
    _selectWorkspaceDart(
      workspaceId,
      collapseBar: collapseBar,
      recordCurrentInBackStack: recordCurrentInBackStack,
    );
  }

  /// 顶栏/底栏气泡左右滑动快切（+1 下一个，-1 上一个；单个气泡时切入/退回）。
  bool swipeCycleWorkspace(int step) {
    if (_rust != null) {
      return _dispatchRust({
            'op': 'swipeCycleWorkspace',
            'step': step,
            if (_memJson() != null) 'memorySnapshot': _memJson(),
          }) ==
          true;
    }
    if (_workspaces.isEmpty) return false;
    if (_workspaces.length == 1) {
      if (isWorkspaceFocused) {
        collapseToFeed();
      } else {
        selectWorkspace(_workspaces.first.workspaceId, collapseBar: true);
      }
      return true;
    }
    final curIdx = _workspaces.indexWhere(
      (w) => w.workspaceId == selectedWorkspaceId,
    );
    final safeIdx = curIdx < 0 ? 0 : curIdx;
    final nextIdx =
        (safeIdx + (step >= 0 ? 1 : -1) + _workspaces.length) %
        _workspaces.length;
    selectWorkspace(_workspaces[nextIdx].workspaceId, collapseBar: true);
    return true;
  }

  void setWindowMode(WorkspaceWindowMode mode) {
    if (_rust != null) {
      _dispatchRust({
        'op': 'setWindowMode',
        'mode': mode.name,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return;
    }
    _setWindowModeDart(mode);
  }

  /// 配置「多气泡减少到单气泡」时采用的窗口模式；默认全屏，可在设置中改回悬浮。
  void setSingleBubbleWindowMode(WorkspaceWindowMode mode) {
    final normalized = mode == WorkspaceWindowMode.collapsed
        ? WorkspaceWindowMode.fullscreen
        : mode;
    if (_singleBubbleWindowMode == normalized) return;
    _singleBubbleWindowMode = normalized;
    if (_rust != null) {
      _dispatchRust({
        'op': 'setSingleBubbleWindowMode',
        'mode': normalized.name,
      }, persist: false);
      return;
    }
    notifyListeners();
  }

  void toggleFloatingMode() {
    if (_rust != null) {
      _dispatchRust({
        'op': 'toggleFloatingMode',
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return;
    }
    switch (_windowMode) {
      case WorkspaceWindowMode.floating:
        setWindowMode(WorkspaceWindowMode.fullscreen);
      case WorkspaceWindowMode.fullscreen:
      case WorkspaceWindowMode.collapsed:
        setWindowMode(WorkspaceWindowMode.floating);
    }
  }

  void collapseToFeed() {
    if (_rust != null) {
      _dispatchRust({'op': 'collapseToFeed'});
      return;
    }
    _focusStack.clear();
    _windowMode = WorkspaceWindowMode.collapsed;
    _overflowOpen = false;
    if (_barState == BubbleBarVisualState.expanded) {
      _barState = BubbleBarVisualState.collapsed;
    }
    notifyListeners();
  }

  void unfocusToMain() => collapseToFeed();

  void pinWorkspaceAsBubble(String workspaceId) {
    if (_rust != null) {
      _dispatchRust({
        'op': 'pinWorkspaceAsBubble',
        'workspaceId': workspaceId,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return;
    }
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

  void openLocalDetail(String workspaceId, String workId) {
    if (_rust != null) {
      _dispatchRust({
        'op': 'openLocalDetail',
        'workspaceId': workspaceId,
        'workId': workId,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return;
    }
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
    _recomputeLruDormancyDart();
    notifyListeners();
  }

  bool popLocalDetail(String workspaceId) {
    if (_rust != null) {
      return _dispatchRust({
            'op': 'popLocalDetail',
            'workspaceId': workspaceId,
          }) ==
          true;
    }
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0 || _workspaces[idx].localDetailStack.isEmpty) return false;
    final s = _workspaces[idx].localDetailStack;
    _workspaces[idx] = _workspaces[idx].copyWith(
      localDetailStack: s.sublist(0, s.length - 1),
    );
    notifyListeners();
    return true;
  }

  bool closeAllLocalDetails(String workspaceId) {
    if (_rust != null) {
      return _dispatchRust({
            'op': 'closeAllLocalDetails',
            'workspaceId': workspaceId,
          }) ==
          true;
    }
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0 || _workspaces[idx].localDetailStack.isEmpty) return false;
    _workspaces[idx] = _workspaces[idx].copyWith(localDetailStack: const []);
    notifyListeners();
    return true;
  }

  bool navigateBackInWorkspace() {
    if (_rust != null) {
      return _dispatchRust({
            'op': 'navigateBackInWorkspace',
            if (_memJson() != null) 'memorySnapshot': _memJson(),
          }) ==
          true;
    }
    return _navigateBackInWorkspaceDart();
  }

  bool popOneLevel() => navigateBackInWorkspace();

  void dismissWorkspace(String workspaceId) {
    if (_rust != null) {
      _dispatchRust({
        'op': 'dismissWorkspace',
        'workspaceId': workspaceId,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return;
    }
    _dismissWorkspaceDart(workspaceId);
  }

  /// 批量关闭指定工作区气泡。
  void dismissWorkspaces(Iterable<String> workspaceIds) {
    for (final id in List<String>.of(workspaceIds)) {
      dismissWorkspace(id);
    }
  }

  /// 关闭除 [keepWorkspaceId] 以外的全部工作区气泡。
  void dismissOtherWorkspaces(String keepWorkspaceId) {
    final ids = [
      for (final w in _workspaces)
        if (w.workspaceId != keepWorkspaceId) w.workspaceId,
    ];
    dismissWorkspaces(ids);
  }

  /// 关闭位于 [workspaceId] 之前（上方/左侧）的全部工作区气泡。
  void dismissWorkspacesBefore(String workspaceId) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx <= 0) return;
    dismissWorkspaces([for (var i = 0; i < idx; i++) _workspaces[i].workspaceId]);
  }

  /// 关闭位于 [workspaceId] 之后（下方/右侧）的全部工作区气泡。
  void dismissWorkspacesAfter(String workspaceId) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0 || idx >= _workspaces.length - 1) return;
    dismissWorkspaces([
      for (var i = idx + 1; i < _workspaces.length; i++)
        _workspaces[i].workspaceId,
    ]);
  }

  /// 关闭当前全部休眠中的工作区气泡。
  void dismissDormantWorkspaces({String? keepWorkspaceId}) {
    final ids = [
      for (final w in _workspaces)
        if (w.dormant && w.workspaceId != keepWorkspaceId) w.workspaceId,
    ];
    dismissWorkspaces(ids);
  }

  /// 关闭全部工作区气泡。
  void dismissAllWorkspaces() {
    dismissWorkspaces([for (final w in _workspaces) w.workspaceId]);
  }

  void setBarState(BubbleBarVisualState state) {
    if (_rust != null) {
      if (_barState == state) return;
      _dispatchRust({'op': 'setBarState', 'state': state.name});
      return;
    }
    if (_barState == state) return;
    _barState = state;
    if (state != BubbleBarVisualState.expanded) _overflowOpen = false;
    notifyListeners();
  }

  void toggleBarExpanded() {
    if (_rust != null) {
      _dispatchRust({'op': 'toggleBarExpanded'});
      return;
    }
    setBarState(
      _barState == BubbleBarVisualState.expanded
          ? BubbleBarVisualState.collapsed
          : BubbleBarVisualState.expanded,
    );
  }

  void toggleOverflow() {
    if (_rust != null) {
      _dispatchRust({'op': 'toggleOverflow'});
      return;
    }
    _overflowOpen = overflowWorkspaces().isNotEmpty ? !_overflowOpen : false;
    notifyListeners();
  }

  void consumeWakeupMessage() {
    if (_lastWakeupMessage == null) return;
    if (_rust != null) {
      _dispatchRust({'op': 'consumeWakeupMessage'});
      return;
    }
    _lastWakeupMessage = null;
    notifyListeners();
  }

  void updateWorkspaceMeta(
    String workspaceId, {
    String? displayTitle,
    String? avatarUrl,
    double? progress,
    int? itemCount,
    int? chapterCount,
  }) {
    if (_rust != null) {
      _dispatchRust({
        'op': 'updateWorkspaceMeta',
        'workspaceId': workspaceId,
        if (displayTitle != null) 'displayTitle': displayTitle,
        if (avatarUrl != null) 'avatarUrl': avatarUrl,
        if (progress != null) 'progress': progress,
        if (itemCount != null) 'itemCount': itemCount,
        if (chapterCount != null) 'chapterCount': chapterCount,
      });
      return;
    }
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0) return;
    final ws = _workspaces[idx];
    _workspaces[idx] = ws.copyWith(
      displayTitle: (displayTitle != null && displayTitle.isNotEmpty)
          ? displayTitle
          : null,
      avatarUrl: (avatarUrl != null && avatarUrl.isNotEmpty) ? avatarUrl : null,
      progress: progress?.clamp(0.0, 1.0),
      itemCount: itemCount != null ? math.max(0, itemCount) : null,
      chapterCount: chapterCount != null ? math.max(0, chapterCount) : null,
    );
    notifyListeners();
  }

  void reportWorkspaceUsage(
    String workspaceId, {
    int estimatedBytes = defaultWorkspaceBaseBytes,
    int itemCount = 0,
    bool isLoading = false,
  }) {
    if (_rust != null) {
      _dispatchRust({
        'op': 'reportWorkspaceUsage',
        'workspaceId': workspaceId,
        'estimatedBytes': estimatedBytes,
        'itemCount': itemCount,
        'isLoading': isLoading,
        if (_memJson() != null) 'memorySnapshot': _memJson(),
      });
      return;
    }
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0 || _workspaces[idx].dormant) return;
    final normalized = WorkspaceResourceUsage(
      estimatedBytes: math.max(defaultWorkspaceBaseBytes, estimatedBytes),
      itemCount: math.max(0, itemCount),
      isLoading: isLoading,
    );
    final prev = _usageById[workspaceId];
    _usageById[workspaceId] = normalized;
    var changed = false;
    if (_workspaces[idx].backgroundLoading != isLoading) {
      _workspaces[idx] = _workspaces[idx].copyWith(
        backgroundLoading: isLoading,
      );
      changed = true;
    }
    if (prev == null || normalized.estimatedBytes > prev.estimatedBytes) {
      if (_recomputeLruDormancyDart() > 0) changed = true;
    }
    if (changed) notifyListeners();
  }

  int trimUnderMemoryPressure([WorkspaceMemorySnapshot? snapshot]) {
    if (_rust != null) {
      final res = _dispatchRust({
        'op': 'trimUnderMemoryPressure',
        if (_memJson(snapshot) != null) 'memorySnapshot': _memJson(snapshot),
      });
      return (res as num?)?.toInt() ?? 0;
    }
    final recycled = _recomputeLruDormancyDart(snapshotOverride: snapshot);
    if (recycled > 0) notifyListeners();
    return recycled;
  }

  int liveWorkspaceCount() => _rust != null
      ? _liveCount
      : _workspaces.where((w) => !w.dormant).length;

  int estimatedRetainedCacheBytes() => _rust != null
      ? _estimatedRetainedBytes
      : _workspaces
          .where((w) => !w.dormant)
          .fold<int>(
            0,
            (sum, ws) =>
                sum +
                (_usageById[ws.workspaceId]?.estimatedBytes ??
                    defaultWorkspaceBaseBytes),
          );

  Map<String, Object?> toJson() {
    if (_rust != null) {
      final res = _dispatchRust(
        {'op': 'toPersistedJson'},
        notify: false,
        persist: false,
      );
      if (res is Map) return Map<String, Object?>.from(res);
    }
    return {
      'workspaces': [
        for (final ws in _workspaces)
          {
            'workspaceId': ws.workspaceId,
            'displayTitle': ws.displayTitle,
            'kind': ws.kind.name,
            if (ws.customKind != null) 'customKind': ws.customKind,
            'artistId': ws.artistId,
            if (ws.avatarUrl != null) 'avatarUrl': ws.avatarUrl,
            'itemCount': ws.itemCount,
            'progress': ws.progress,
            'chapterCount': ws.chapterCount,
            if (ws.specialPanelKind != null)
              'specialPanelKind': ws.specialPanelKind!.name,
            'lastUsedAt': ws.lastUsedAt,
            'pinnedAsBubble': ws.pinnedAsBubble,
            'preferredWindowMode': ws.preferredWindowMode.name,
            'localDetailStack': List<String>.of(ws.localDetailStack),
            if (ws.metadata.isNotEmpty)
              'metadata': Map<String, String>.of(ws.metadata),
          },
      ],
      'selectedWorkspaceId': _selectedWorkspaceId,
      'focusStack': List<String>.of(_focusStack),
      'windowMode': _windowMode.name,
      'barState': _barState.name,
    };
  }

  void restoreFromJson(
    Map<String, Object?>? json, {
    bool collapseWindowOnRestore = false,
  }) {
    if (_rust != null) {
      _suppressAutoPersist = true;
      try {
        _dispatchRust(
          {
            'op': 'restoreFromPersisted',
            'state': json,
            'collapseWindowOnRestore': collapseWindowOnRestore,
            if (_memJson() != null) 'memorySnapshot': _memJson(),
          },
          persist: false,
        );
      } finally {
        _suppressAutoPersist = false;
      }
      return;
    }
    _restoreFromJsonDart(
      json,
      collapseWindowOnRestore: collapseWindowOnRestore,
    );
  }
}
