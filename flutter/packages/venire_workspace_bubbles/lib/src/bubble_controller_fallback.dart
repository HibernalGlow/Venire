part of 'bubble_controller.dart';

extension _WorkspaceBubbleControllerDartFallback on WorkspaceBubbleController {
  void _initDartFallback(
    List<WorkspaceBubbleItem> initialWorkspaces,
    String? initialSelectedId,
  ) {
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

  WorkspaceBubbleItem _openArtistDart({
    required String artistId,
    required String artistName,
    required String avatarUrl,
    required bool forceNew,
    required bool focus,
    WorkspaceWindowMode? initialWindowMode,
  }) {
    final targetMode = _activeFocusWindowModeDart(initialWindowMode);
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
          _selectWorkspaceDart(existingId, collapseBar: true);
          return activeWorkspace ?? _workspaces[idx];
        }
        _wakeInBackgroundDart(existingId);
        return _workspaces.firstWhere((w) => w.workspaceId == existingId);
      }
    }
    final id = 'ws-${_seq++}';
    final created = WorkspaceBubbleItem(
      workspaceId: id,
      displayTitle: artistName.isEmpty ? '画师 #$artistId' : artistName,
      kind: WorkspaceBubbleKind.artist,
      artistId: artistId,
      avatarUrl: avatarUrl.isEmpty ? null : avatarUrl,
      lastUsedAt: ++_tick,
      preferredWindowMode: targetMode,
    );
    _workspaces.insert(0, created);
    if (focus) {
      _recordSelectionDart(id);
      _selectedWorkspaceId = id;
      _windowMode = targetMode;
      _barState = BubbleBarVisualState.collapsed;
      _overflowOpen = false;
    }
    _recomputeLruDormancyDart(protectedId: focus ? id : _selectedWorkspaceId);
    _emitChange();
    return _workspaces.firstWhere((w) => w.workspaceId == id);
  }

  WorkspaceBubbleItem _openNovelDart({
    required String workspaceId,
    required String novelTitle,
    required String coverUrl,
    required double progress,
    required bool focus,
    WorkspaceWindowMode? initialWindowMode,
    required bool pinnedAsBubble,
  }) {
    final targetMode = _activeFocusWindowModeDart(initialWindowMode);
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
        _selectWorkspaceDart(workspaceId, collapseBar: true);
        return activeWorkspace ?? _workspaces[idx];
      }
      _wakeInBackgroundDart(workspaceId);
      return _workspaces.firstWhere((w) => w.workspaceId == workspaceId);
    }
    final created = WorkspaceBubbleItem(
      workspaceId: workspaceId,
      displayTitle: novelTitle.isEmpty ? '本地小说' : novelTitle,
      kind: WorkspaceBubbleKind.novel,
      avatarUrl: coverUrl.isEmpty ? null : coverUrl,
      progress: progress.clamp(0.0, 1.0),
      lastUsedAt: ++_tick,
      pinnedAsBubble: pinnedAsBubble || !focus,
      preferredWindowMode: targetMode,
    );
    _workspaces.insert(0, created);
    if (focus) {
      _recordSelectionDart(workspaceId);
      _selectedWorkspaceId = workspaceId;
      _windowMode = targetMode;
      _barState = BubbleBarVisualState.collapsed;
      _overflowOpen = false;
    }
    _recomputeLruDormancyDart(
      protectedId: focus ? workspaceId : _selectedWorkspaceId,
    );
    _emitChange();
    return _workspaces.firstWhere((w) => w.workspaceId == workspaceId);
  }

  WorkspaceBubbleItem _openNovelSeriesDart({
    required String seriesId,
    required String seriesTitle,
    required String coverUrl,
    required int chapterCount,
    required bool focus,
    required WorkspaceWindowMode initialWindowMode,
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
        _selectWorkspaceDart(wsId, collapseBar: true);
        return activeWorkspace ?? _workspaces[idx];
      }
      _wakeInBackgroundDart(wsId);
      return _workspaces.firstWhere((w) => w.workspaceId == wsId);
    }
    final created = WorkspaceBubbleItem(
      workspaceId: wsId,
      displayTitle: seriesTitle.isEmpty ? '小说系列 #$seriesId' : seriesTitle,
      kind: WorkspaceBubbleKind.novelSeries,
      avatarUrl: coverUrl.isEmpty ? null : coverUrl,
      chapterCount: chapterCount,
      lastUsedAt: ++_tick,
      preferredWindowMode: targetMode,
    );
    _workspaces.insert(0, created);
    if (focus) {
      _recordSelectionDart(wsId);
      _selectedWorkspaceId = wsId;
      _windowMode = targetMode;
      _barState = BubbleBarVisualState.collapsed;
      _overflowOpen = false;
    }
    _recomputeLruDormancyDart(protectedId: focus ? wsId : _selectedWorkspaceId);
    _emitChange();
    return _workspaces.firstWhere((w) => w.workspaceId == wsId);
  }

  WorkspaceBubbleItem _openSpecialPanelDart(
    SpecialPanelKind panelKind, {
    required bool singleInstance,
    required bool focus,
    WorkspaceWindowMode? initialWindowMode,
  }) {
    final targetMode = _activeFocusWindowModeDart(initialWindowMode);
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
          _selectWorkspaceDart(existingId, collapseBar: true);
          return activeWorkspace ?? _workspaces[idx];
        }
        _wakeInBackgroundDart(existingId);
        return _workspaces.firstWhere((w) => w.workspaceId == existingId);
      }
    }
    final id = 'ws-${_seq++}';
    final created = WorkspaceBubbleItem(
      workspaceId: id,
      displayTitle: panelKind.title,
      kind: WorkspaceBubbleKind.specialPanel,
      specialPanelKind: panelKind,
      lastUsedAt: ++_tick,
      preferredWindowMode: targetMode,
    );
    _workspaces.insert(0, created);
    if (focus) {
      _recordSelectionDart(id);
      _selectedWorkspaceId = id;
      _windowMode = targetMode;
      _barState = BubbleBarVisualState.collapsed;
      _overflowOpen = false;
    }
    _recomputeLruDormancyDart(protectedId: focus ? id : _selectedWorkspaceId);
    _emitChange();
    return _workspaces.firstWhere((w) => w.workspaceId == id);
  }

  void _openOrFocusDart(WorkspaceBubbleItem item, {required bool focus}) {
    final now = ++_tick;
    final targetMode = _activeFocusWindowModeDart(item.preferredWindowMode);
    final existingIdx = _workspaces.indexWhere(
      (w) => w.workspaceId == item.workspaceId,
    );
    if (existingIdx >= 0) {
      final prev = _workspaces[existingIdx];
      _workspaces[existingIdx] = item.copyWith(
        pinnedAsBubble: prev.pinnedAsBubble || item.pinnedAsBubble,
        localDetailStack: item.localDetailStack.isEmpty
            ? prev.localDetailStack
            : item.localDetailStack,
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
    if (focus) {
      _recordSelectionDart(item.workspaceId);
      _selectedWorkspaceId = item.workspaceId;
      _windowMode = targetMode;
      _overflowOpen = false;
    }
    _recomputeLruDormancyDart(
      protectedId: focus ? item.workspaceId : _selectedWorkspaceId,
    );
    _emitChange();
  }

  void _selectWorkspaceDart(
    String workspaceId, {
    bool collapseBar = false,
    bool recordCurrentInBackStack = true,
  }) {
    final index = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (index < 0) return;
    final current = _workspaces[index];
    final wasDormant = current.dormant;
    _workspaces[index] = current.copyWith(lastUsedAt: ++_tick, dormant: false);
    if (recordCurrentInBackStack) {
      _recordSelectionDart(workspaceId);
    } else {
      _focusStack.remove(workspaceId);
      _focusStack.add(workspaceId);
    }
    final preserveFloating = _windowMode == WorkspaceWindowMode.floating;
    _selectedWorkspaceId = workspaceId;
    _windowMode = preserveFloating
        ? WorkspaceWindowMode.floating
        : (current.preferredWindowMode == WorkspaceWindowMode.collapsed
            ? WorkspaceWindowMode.fullscreen
            : current.preferredWindowMode);
    if (preserveFloating) {
      _workspaces[index] = _workspaces[index].copyWith(
        preferredWindowMode: WorkspaceWindowMode.floating,
      );
    }
    _overflowOpen = false;
    if (collapseBar) _barState = BubbleBarVisualState.collapsed;
    _recomputeLruDormancyDart();
    _lastWakeupMessage =
        wasDormant ? '已从后台休眠恢复 ${current.displayTitle}' : null;
    _emitChange();
  }

  void _setWindowModeDart(WorkspaceWindowMode mode) {
    if (mode == WorkspaceWindowMode.collapsed) {
      collapseToFeed();
      return;
    }
    final targetId = _selectedWorkspaceId ??
        (_workspaces.isNotEmpty ? _workspaces.first.workspaceId : null);
    if (targetId == null) return;
    if (!isWorkspaceFocused) {
      _selectWorkspaceDart(targetId, collapseBar: true);
    }
    _windowMode = mode;
    final idx = _workspaces.indexWhere((w) => w.workspaceId == targetId);
    if (idx >= 0) {
      _workspaces[idx] = _workspaces[idx].copyWith(preferredWindowMode: mode);
    }
    _overflowOpen = false;
    _barState = BubbleBarVisualState.collapsed;
    _emitChange();
  }

  bool _navigateBackInWorkspaceDart() {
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
        _emitChange();
        return true;
      }
    }
    if (ws != null && !ws.pinnedAsBubble) {
      _dismissWorkspaceDart(ws.workspaceId);
      return true;
    }
    _focusStack.removeWhere(
      (id) => !_workspaces.any((w) => w.workspaceId == id),
    );
    if (ws != null) _focusStack.remove(ws.workspaceId);
    if (_focusStack.isNotEmpty) {
      _selectWorkspaceDart(
        _focusStack.last,
        collapseBar: true,
        recordCurrentInBackStack: false,
      );
      return true;
    }
    collapseToFeed();
    return true;
  }

  void _dismissWorkspaceDart(String workspaceId) {
    final previousLen = _workspaces.length;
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
        _selectWorkspaceDart(
          returnId,
          collapseBar: true,
          recordCurrentInBackStack: false,
        );
        _applySingleBubbleWindowModeDart(previousLen);
        return;
      } else {
        _selectedWorkspaceId = null;
        _lastWakeupMessage = null;
        _focusStack.clear();
        _windowMode = WorkspaceWindowMode.collapsed;
        _barState = BubbleBarVisualState.collapsed;
      }
    }
    if (overflowWorkspaces().isEmpty) _overflowOpen = false;
    _recomputeLruDormancyDart();
    _applySingleBubbleWindowModeDart(previousLen);
    _emitChange();
  }

  void _applySingleBubbleWindowModeDart(int previousLen) {
    if (previousLen <= 1 ||
        _workspaces.length != 1 ||
        !isWorkspaceFocused ||
        _selectedWorkspaceId == null) {
      return;
    }
    final mode = _singleBubbleWindowMode;
    _windowMode = mode;
    final idx = _workspaces.indexWhere(
      (w) => w.workspaceId == _selectedWorkspaceId,
    );
    if (idx >= 0) {
      _workspaces[idx] = _workspaces[idx].copyWith(preferredWindowMode: mode);
    }
  }

  void _restoreFromJsonDart(
    Map<String, Object?>? json, {
    bool collapseWindowOnRestore = false,
  }) {
    final items = <WorkspaceBubbleItem>[];
    final seen = <String>{};
    final rawList = json?['workspaces'];
    if (rawList is List) {
      for (final raw in rawList) {
        final parsed = WorkspaceBubbleItem.fromJson(raw);
        if (parsed != null && seen.add(parsed.workspaceId)) {
          items.add(parsed.copyWith(dormant: false, backgroundLoading: false));
        }
      }
    }
    final selRaw = json?['selectedWorkspaceId'];
    final selected = selRaw is String && seen.contains(selRaw) ? selRaw : null;
    final focusRaw = json?['focusStack'];
    final focus = focusRaw is List
        ? focusRaw.whereType<String>().where(seen.contains).toList()
        : <String>[];
    final windowMode = (selected == null || collapseWindowOnRestore)
        ? WorkspaceWindowMode.collapsed
        : (bubbleEnumByName(WorkspaceWindowMode.values, json?['windowMode']) ??
              WorkspaceWindowMode.collapsed);
    final barState = collapseWindowOnRestore
        ? BubbleBarVisualState.collapsed
        : (bubbleEnumByName(BubbleBarVisualState.values, json?['barState']) ??
              BubbleBarVisualState.collapsed);

    _workspaces
      ..clear()
      ..addAll(items);
    _focusStack
      ..clear()
      ..addAll(focus);
    _usageById.clear();
    _selectedWorkspaceId = selected;
    _windowMode = windowMode;
    _barState = barState;
    _overflowOpen = false;
    _lastWakeupMessage = null;
    _seq = _workspaces.length + 1;
    var maxUsed = 0;
    for (final ws in _workspaces) {
      if (ws.lastUsedAt > maxUsed) maxUsed = ws.lastUsedAt;
    }
    _tick = maxUsed + 1;
    _recomputeLruDormancyDart(protectedId: _selectedWorkspaceId);
    _emitChange();
  }

  WorkspaceWindowMode _activeFocusWindowModeDart([
    WorkspaceWindowMode? preferred,
  ]) {
    if (preferred != null && preferred != WorkspaceWindowMode.collapsed) {
      return preferred;
    }
    return _windowMode == WorkspaceWindowMode.floating
        ? WorkspaceWindowMode.floating
        : WorkspaceWindowMode.fullscreen;
  }

  void _wakeInBackgroundDart(String workspaceId) {
    final idx = _workspaces.indexWhere((w) => w.workspaceId == workspaceId);
    if (idx < 0) return;
    _workspaces[idx] = _workspaces[idx].copyWith(
      lastUsedAt: ++_tick,
      dormant: false,
    );
    _recomputeLruDormancyDart(protectedId: _selectedWorkspaceId ?? workspaceId);
    _emitChange();
  }

  void _recordSelectionDart(String workspaceId) {
    if (!isWorkspaceFocused) {
      _focusStack.clear();
    } else if (_selectedWorkspaceId != null) {
      _focusStack.remove(_selectedWorkspaceId);
      _focusStack.add(_selectedWorkspaceId!);
    }
    _focusStack.remove(workspaceId);
    _focusStack.add(workspaceId);
  }

  int _recomputeLruDormancyDart({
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
