import 'package:flutter/material.dart' hide WidgetSpan;

import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';

import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_widget_board/venire_widget_board.dart';
import 'package:venire_widget_grid/venire_widget_grid.dart';

import 'ptilo_async_image.dart';
import 'ptilo_me_dialogs.dart';
import 'ptilo_me_widgets.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_recommendation_history_page.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻原版 `PtiloMePage.kt`（Material 3 Expressive「我的」小组件控制台）：
/// - 顶部精简 Expressive 账号条（头像、登录态胶囊、主页/切换账号弹窗入口）；
/// - 主体基于 `venire_widget_board` 的 `packWidgetSlots` 驱动 9 枚响应式小组件（桌面 4 列 / 手机 2 列，0 空隙拼合）；
/// - 支持编辑布局模式（切换 1×1 / 2×1 / 2×2 / 4×2 跨度、调整顺序、一键恢复默认），并持久化至 Kotlin 后端。
class PtiloMePage extends StatefulWidget {
  const PtiloMePage({
    super.key,
    required this.controller,
    required this.settingsStore,
    required this.sidebarExpanded,
    required this.onToggleSidebarExpanded,
    required this.onNavigateTab,
    required this.onOpenDetail,
  });

  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final bool sidebarExpanded;
  final VoidCallback onToggleSidebarExpanded;
  final ValueChanged<PtiloTab> onNavigateTab;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;

  @override
  State<PtiloMePage> createState() => _PtiloMePageState();
}

class _PtiloMePageState extends State<PtiloMePage> {
  bool _isEditing = false;
  WidgetPackResult? _rustPacked;
  int _lastPackKey = -1;

  static const _cycleSpans = [
    WidgetSpan.compact1x1,
    WidgetSpan.wide2x1,
    WidgetSpan.medium2x2,
    WidgetSpan.expanded4x2,
  ];

  Future<void> _syncPackFromRust(
    List<PtiloMeWidgetPlacement> placements,
    int columns,
  ) async {
    final key = Object.hash(
      columns,
      Object.hashAll([
        for (final p in placements)
          Object.hash(p.id, p.span.cols, p.span.rows, p.visible),
      ]),
    );
    if (key == _lastPackKey) return;
    _lastPackKey = key;
    try {
      final res = await widget.controller.client.packWidgetSlotsRust(
        items: [for (final p in placements) p.toJson()],
        columns: columns,
      );
      final rawRects = res['rects'] as List<Object?>? ?? const [];
      final rects = <WidgetSlotRect>[
        for (final item in rawRects.whereType<Map<String, Object?>>())
          WidgetSlotRect(
            id: (item['id'] as String?) ?? '',
            index: (item['index'] as num?)?.toInt() ?? 0,
            col: (item['col'] as num?)?.toInt() ?? 0,
            row: (item['row'] as num?)?.toInt() ?? 0,
            colSpan: (item['colSpan'] as num?)?.toInt() ?? 1,
            rowSpan: (item['rowSpan'] as num?)?.toInt() ?? 1,
          ),
      ];
      final totalRows = (res['totalRows'] as num?)?.toInt() ?? 0;
      if (!mounted || rects.isEmpty) return;
      setState(() {
        _rustPacked = WidgetPackResult(
          rects: rects,
          totalRows: totalRows,
          columns: (res['columns'] as num?)?.toInt() ?? columns,
        );
      });
    } catch (_) {
      // Compatible fallback via synchronous packWidgetSlots() in build().
    }
  }

  void _cycleWidgetSpan(String id) {
    final current = widget.settingsStore.mePlacements;
    final next = current
        .map((p) {
          if (p.id != id) return p;
          final idx = _cycleSpans.indexOf(p.span);
          final nextSpan = _cycleSpans[(idx + 1) % _cycleSpans.length];
          return p.copyWith(span: nextSpan);
        })
        .toList(growable: false);
    widget.settingsStore.updateMePlacements(next);
  }

  void _moveWidget(String id, int delta) {
    final list = List<PtiloMeWidgetPlacement>.of(
      widget.settingsStore.mePlacements,
    );
    final idx = list.indexWhere((e) => e.id == id);
    if (idx == -1) return;
    final target = (idx + delta).clamp(0, list.length - 1);
    if (target == idx) return;
    final item = list.removeAt(idx);
    list.insert(target, item);
    widget.settingsStore.updateMePlacements(list);
  }

  void _reorderWidgetsFromGrid(List<GridItem> reordered) {
    final byId = {for (final p in widget.settingsStore.mePlacements) p.id: p};
    final orderedIds = <String>[
      for (final item in reordered)
        if (item.key is ValueKey<String>)
          (item.key! as ValueKey<String>).value,
    ];
    final next = <PtiloMeWidgetPlacement>[
      for (final id in orderedIds)
        if (byId.containsKey(id)) byId[id]!,
      for (final p in widget.settingsStore.mePlacements)
        if (!orderedIds.contains(p.id)) p,
    ];
    widget.settingsStore.updateMePlacements(next);
  }

  void _resizeWidgetFromGrid(Key key, int widthSpan, int heightSpan) {
    if (key is! ValueKey<String>) return;
    final id = key.value;
    final nextSpan = WidgetSpan(
      cols: widthSpan.clamp(1, 4),
      rows: heightSpan.clamp(1, 3),
    );
    final next = widget.settingsStore.mePlacements
        .map((p) => p.id == id ? p.copyWith(span: nextSpan) : p)
        .toList(growable: false);
    widget.settingsStore.updateMePlacements(next);
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([widget.controller, widget.settingsStore]),
      builder: (context, _) {
        final width = VenireViewportScope.widthOf(context);
        final isPhone = width < 600;
        final columns = isPhone ? 2 : 4;
        final cellHeight = isPhone ? 156.0 : 158.0;
        final spacing = isPhone ? 10.0 : 12.0;
        final horizontalPad = isPhone ? 14.0 : 24.0;

        final placements = widget.settingsStore.mePlacements
            .where((p) => p.visible)
            .toList(growable: false);
        _syncPackFromRust(placements, columns);
        final packed = (_rustPacked != null &&
                _rustPacked!.columns == columns &&
                _rustPacked!.rects.length == placements.length)
            ? _rustPacked!
            : packWidgetSlots(
                items: [for (final p in placements) (id: p.id, span: p.span)],
                columns: columns,
              );

        return Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1080),
            child: ListView(
              key: const ValueKey('ptilo_me_page'),
              padding: EdgeInsets.fromLTRB(
                horizontalPad,
                16,
                horizontalPad,
                isPhone ? 110 : 40,
              ),
              children: [
                _MeCompactAccountHeader(
                  controller: widget.controller,
                  isPhone: isPhone,
                  onOpenAuth: () =>
                      showPtiloAuthManageDialog(context, widget.controller),
                  onOpenProfile: () => showPtiloPersonalProfileDialog(
                    context,
                    widget.controller,
                    onOpenLibrary: () => widget.onNavigateTab(PtiloTab.library),
                    onOpenFollowing: () =>
                        widget.onNavigateTab(PtiloTab.following),
                  ),
                ),
                ListTile(
                  leading: const Icon(Icons.history),
                  title: Text(t.ptilo.recommend_history),
                  onTap: () => openPtiloRecommendationHistory(
                    context,
                    widget.controller,
                    widget.onOpenDetail,
                    settingsStore: widget.settingsStore,
                  ),
                ),
                SizedBox(height: isPhone ? 16 : 20),
                _MeWorkbenchSectionHeader(
                  isEditing: _isEditing,
                  onToggleEditing: () =>
                      setState(() => _isEditing = !_isEditing),
                  onResetBoard: widget.settingsStore.resetMePlacements,
                ),
                SizedBox(height: isPhone ? 10 : 12),
                LayoutBuilder(
                  builder: (context, constraints) {
                    final totalW = constraints.maxWidth;
                    final cellW = (totalW - spacing * (columns - 1)) / columns;
                    return SuperGrid(
                      key: const ValueKey('ptilo_me_super_grid'),
                      editing: _isEditing,
                      crossAxisCount: columns,
                      mainAxisSpacing: spacing,
                      crossAxisSpacing: spacing,
                      mainAxisExtent: cellHeight,
                      maxHeightSpan: (_) => 3,
                      onChanged: _reorderWidgetsFromGrid,
                      onResizeCard: _resizeWidgetFromGrid,
                      onToggleEditing: () =>
                          setState(() => _isEditing = !_isEditing),
                      children: [
                        for (final rect in packed.rects)
                          GridItem(
                            key: ValueKey<String>(rect.id),
                            crossAxisCellCount:
                                rect.colSpan.clamp(1, columns),
                            mainAxisCellCount: rect.rowSpan.toDouble(),
                            logicalWidthSpan: rect.colSpan.clamp(1, 4),
                            child: KeyedSubtree(
                              key: ValueKey('me_slot_${rect.id}'),
                              child: _buildWidgetForSlot(
                                context,
                                rect: rect,
                                widthDp:
                                    rect.colSpan * cellW +
                                    (rect.colSpan - 1) * spacing,
                                heightDp:
                                    rect.rowSpan * cellHeight +
                                    (rect.rowSpan - 1) * spacing,
                              ),
                            ),
                          ),
                      ],
                    );
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildWidgetForSlot(
    BuildContext context, {
    required WidgetSlotRect rect,
    required double widthDp,
    required double heightDp,
  }) {
    final effectiveSpan = WidgetSpan(cols: rect.colSpan, rows: rect.rowSpan);
    final scope = VenireWidgetScope(
      id: rect.id,
      effectiveSpan: effectiveSpan,
      declaredSpan: effectiveSpan,
      widthDp: widthDp,
      heightDp: heightDp,
      isEditing: _isEditing,
    );

    final editControls = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          visualDensity: VisualDensity.compact,
          padding: EdgeInsets.zero,
          constraints: const BoxConstraints.tightFor(width: 24, height: 24),
          tooltip: t.ptilo.move_forward,
          onPressed: () => _moveWidget(rect.id, -1),
          icon: const Icon(Icons.arrow_upward_rounded, size: 14),
        ),
        IconButton(
          visualDensity: VisualDensity.compact,
          padding: EdgeInsets.zero,
          constraints: const BoxConstraints.tightFor(width: 24, height: 24),
          tooltip: t.ptilo.move_back,
          onPressed: () => _moveWidget(rect.id, 1),
          icon: const Icon(Icons.arrow_downward_rounded, size: 14),
        ),
        ActionChip(
          visualDensity: VisualDensity.compact,
          padding: EdgeInsets.zero,
          label: Text(
            '${rect.colSpan}×${rect.rowSpan}',
            style: const TextStyle(fontSize: 10),
          ),
          onPressed: () => _cycleWidgetSpan(rect.id),
        ),
      ],
    );

    return switch (rect.id) {
      PtiloMeWidgetIds.library => MeLibraryWidget(
        scope: scope,
        controller: widget.controller,
        onOpenLibrary: () => widget.onNavigateTab(PtiloTab.library),
        onOpenDetail: widget.onOpenDetail,
        editControls: editControls,
      ),
      PtiloMeWidgetIds.downloads => MeDownloadsWidget(
        scope: scope,
        controller: widget.controller,
        onOpenDownloads: () => widget.onNavigateTab(PtiloTab.downloads),
        editControls: editControls,
      ),
      PtiloMeWidgetIds.cardStyle => MeCardStyleWidget(
        scope: scope,
        controller: widget.controller,
        settingsStore: widget.settingsStore,
        onOpenCardSettings: () => widget.onNavigateTab(PtiloTab.settings),
        editControls: editControls,
      ),
      PtiloMeWidgetIds.appearance => MeAppearanceWidget(
        scope: scope,
        settingsStore: widget.settingsStore,
        onOpenThemeSettings: () => widget.onNavigateTab(PtiloTab.settings),
        editControls: editControls,
      ),
      PtiloMeWidgetIds.dockNav => MeDockNavWidget(
        scope: scope,
        sidebarExpanded: widget.sidebarExpanded,
        onToggleSidebarExpanded: widget.onToggleSidebarExpanded,
        settingsStore: widget.settingsStore,
        onOpenNavSettings: () => widget.onNavigateTab(PtiloTab.settings),
        editControls: editControls,
      ),
      PtiloMeWidgetIds.systemQuick => MeSystemQuickWidget(
        scope: scope,
        controller: widget.controller,
        settingsStore: widget.settingsStore,
        onOpenNetworkSettings: () => widget.onNavigateTab(PtiloTab.settings),
        editControls: editControls,
      ),
      PtiloMeWidgetIds.quickReview => MeQuickReviewWidget(
        scope: scope,
        settingsStore: widget.settingsStore,
        onOpenQuickReview: () => widget.onNavigateTab(PtiloTab.quickReview),
        editControls: editControls,
      ),
      PtiloMeWidgetIds.statistics => MeStatisticsWidget(
        scope: scope,
        controller: widget.controller,
        onOpenStats: () => widget.onNavigateTab(PtiloTab.stats),
        editControls: editControls,
      ),
      PtiloMeWidgetIds.followingArtists => MeFollowingArtistsWidget(
        scope: scope,
        controller: widget.controller,
        onOpenFollowingUsers: () =>
            showPtiloFollowingUsersDialog(context, widget.controller),
        editControls: editControls,
      ),
      _ => const SizedBox.shrink(),
    };
  }
}

class _MeWorkbenchSectionHeader extends StatelessWidget {
  const _MeWorkbenchSectionHeader({
    required this.isEditing,
    required this.onToggleEditing,
    required this.onResetBoard,
  });

  final bool isEditing;
  final VoidCallback onToggleEditing;
  final VoidCallback onResetBoard;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Container(
          width: 4,
          height: 16,
          decoration: BoxDecoration(
            color: scheme.primary,
            borderRadius: BorderRadius.circular(999),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          '我的工作台',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
            fontWeight: FontWeight.w800,
          ),
        ),
        const Spacer(),
        if (isEditing) ...[
          OutlinedButton(
            onPressed: onResetBoard,
            style: OutlinedButton.styleFrom(
              visualDensity: VisualDensity.compact,
              shape: const StadiumBorder(),
            ),
            child: Text(t.ptilo.restore_defaults),
          ),
          const SizedBox(width: 8),
        ],
        FilledButton.tonalIcon(
          key: const ValueKey('me_board_edit_toggle'),
          onPressed: onToggleEditing,
          style: FilledButton.styleFrom(
            backgroundColor: isEditing
                ? scheme.primaryContainer
                : scheme.surfaceContainerHigh,
            foregroundColor: isEditing
                ? scheme.onPrimaryContainer
                : scheme.onSurface,
            visualDensity: VisualDensity.compact,
            shape: const StadiumBorder(),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          ),
          icon: Icon(
            isEditing ? Icons.check_rounded : Icons.edit_rounded,
            size: 15,
          ),
          label: Text(
            isEditing ? t.ptilo.finish_layout : '定制布局',
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ],
    );
  }
}

class _MeCompactAccountHeader extends StatelessWidget {
  const _MeCompactAccountHeader({
    required this.controller,
    required this.isPhone,
    required this.onOpenAuth,
    required this.onOpenProfile,
  });

  final PtiloWorkspaceController controller;
  final bool isPhone;
  final VoidCallback onOpenAuth;
  final VoidCallback onOpenProfile;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final auth = controller.authStatus;
    final isAuthenticated = auth?.authenticated == true;

    return Material(
      key: const ValueKey('me_compact_account_header'),
      color: scheme.surfaceContainerLow,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(28),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.28)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned(
            right: -22,
            top: -28,
            child: IgnorePointer(
              child: M3EShapeContainer(
                kind: M3EShapeKind.flower,
                width: isPhone ? 116 : 148,
                height: isPhone ? 116 : 148,
                color: scheme.primaryContainer.withValues(alpha: 0.24),
                child: const SizedBox.shrink(),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.symmetric(
              horizontal: isPhone ? 16 : 22,
              vertical: isPhone ? 16 : 20,
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    GestureDetector(
                      onTap: isAuthenticated ? onOpenProfile : onOpenAuth,
                      child: M3EShapeContainer(
                        kind: M3EShapeKind.cookie9Sided,
                        width: isPhone ? 54 : 60,
                        height: isPhone ? 54 : 60,
                        color: scheme.primaryContainer,
                        child: PtiloAvatarImage(
                          url: auth?.activeAvatarUrl ?? '',
                          name: auth?.activeUserName ?? t.ptilo.guest,
                          client: controller.client,
                          size: isPhone ? 54 : 60,
                        ),
                      ),
                    ),
                    SizedBox(width: isPhone ? 12 : 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Flexible(
                                child: Text(
                                  isAuthenticated
                                      ? (auth!.activeUserName ??
                                            t.ptilo.pixiv_user)
                                      : t.ptilo.not_signed_in_to_pixiv,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style:
                                      (isPhone
                                              ? Theme.of(context)
                                                    .textTheme
                                                    .titleMedium
                                              : Theme.of(context)
                                                    .textTheme
                                                    .titleLarge)
                                          ?.copyWith(
                                            fontWeight: FontWeight.w800,
                                          ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: isAuthenticated
                                      ? scheme.primaryContainer
                                      : scheme.surfaceContainerHighest,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  isAuthenticated
                                      ? t.ptilo.signed_in
                                      : t.ptilo.not_signed_in,
                                  style: Theme.of(context).textTheme.labelSmall
                                      ?.copyWith(
                                        color: isAuthenticated
                                            ? scheme.onPrimaryContainer
                                            : scheme.onSurfaceVariant,
                                        fontWeight: FontWeight.w700,
                                      ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 3),
                          Text(
                            isAuthenticated
                                ? '@${auth!.activeUserAccount} · UID ${auth.activeUserId}'
                                : t.ptilo
                                      .shares_multi_account_sign_in_with_desktop_cli_controller_client_transport_transportname(
                                        ph1: controller
                                            .client
                                            .transport
                                            .transportName,
                                      ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodySmall
                                ?.copyWith(color: scheme.onSurfaceVariant),
                          ),
                        ],
                      ),
                    ),
                    if (!isPhone) ...[
                      const SizedBox(width: 12),
                      FilledButton.tonalIcon(
                        onPressed: onOpenProfile,
                        style: FilledButton.styleFrom(
                          shape: const StadiumBorder(),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 10,
                          ),
                        ),
                        icon: const Icon(Icons.person_outline_rounded, size: 16),
                        label: Text(t.ptilo.homepage),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        key: const ValueKey('me_header_auth_button'),
                        onPressed: onOpenAuth,
                        style: FilledButton.styleFrom(
                          shape: const StadiumBorder(),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 18,
                            vertical: 10,
                          ),
                        ),
                        child: Text(
                          isAuthenticated
                              ? t.ptilo.switch_account
                              : t.ptilo.sign_in_now,
                        ),
                      ),
                    ],
                  ],
                ),
                if (isPhone) ...[
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: FilledButton.tonalIcon(
                          onPressed: onOpenProfile,
                          style: FilledButton.styleFrom(
                            shape: const StadiumBorder(),
                            padding: const EdgeInsets.symmetric(vertical: 11),
                          ),
                          icon: const Icon(Icons.person_outline_rounded, size: 16),
                          label: const Text('个人主页'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: FilledButton(
                          key: const ValueKey('me_header_auth_button'),
                          onPressed: onOpenAuth,
                          style: FilledButton.styleFrom(
                            shape: const StadiumBorder(),
                            padding: const EdgeInsets.symmetric(vertical: 11),
                          ),
                          child: Text(
                            isAuthenticated
                                ? t.ptilo.switch_account
                                : t.ptilo.sign_in_now,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
