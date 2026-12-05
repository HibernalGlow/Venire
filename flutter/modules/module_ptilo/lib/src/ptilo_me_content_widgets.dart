import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

import 'ptilo_async_image.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 通用「我的」小组件卡片外框（1:1 对齐 `PtiloWidgetCardShell`）。
class PtiloMeWidgetCardShell extends StatelessWidget {
  const PtiloMeWidgetCardShell({
    super.key,
    required this.scope,
    required this.icon,
    required this.title,
    this.subtitle,
    this.badgeText,
    required this.accentRole,
    this.onCardTap,
    this.onOpenFullView,
    this.editControls,
    required this.child,
  });

  final VenireWidgetScope scope;
  final IconData icon;
  final String title;
  final String? subtitle;
  final String? badgeText;
  final WidgetAccentRole accentRole;
  final VoidCallback? onCardTap;
  final VoidCallback? onOpenFullView;
  final Widget? editControls;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final (accentBg, accentFg) = switch (accentRole) {
      WidgetAccentRole.primary => (
        scheme.primaryContainer,
        scheme.onPrimaryContainer,
      ),
      WidgetAccentRole.secondary => (
        scheme.secondaryContainer,
        scheme.onSecondaryContainer,
      ),
      WidgetAccentRole.tertiary => (
        scheme.tertiaryContainer,
        scheme.onTertiaryContainer,
      ),
      WidgetAccentRole.neutral => (
        scheme.surfaceContainerHighest,
        scheme.onSurfaceVariant,
      ),
    };

    return Material(
      key: ValueKey('me_widget_${scope.id}'),
      color: scheme.surfaceContainerLow,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: BorderSide(
          color: scope.isEditing
              ? scheme.primary.withValues(alpha: 0.6)
              : scheme.outlineVariant.withValues(alpha: 0.32),
          width: scope.isEditing ? 1.5 : 1.0,
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: scope.isEditing ? null : onCardTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 30,
                    height: 30,
                    decoration: BoxDecoration(
                      color: accentBg,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    alignment: Alignment.center,
                    child: Icon(icon, size: 16, color: accentFg),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleSmall
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                        if (subtitle != null)
                          Text(
                            subtitle!,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.labelSmall
                                ?.copyWith(color: scheme.onSurfaceVariant),
                          ),
                      ],
                    ),
                  ),
                  if (badgeText != null && !scope.isEditing)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: accentBg,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        badgeText!,
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: accentFg,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  if (scope.isEditing && editControls != null)
                    editControls!
                  else if (onOpenFullView != null)
                    IconButton(
                      visualDensity: VisualDensity.compact,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints.tightFor(
                        width: 28,
                        height: 28,
                      ),
                      tooltip: '展开完整页面',
                      onPressed: onOpenFullView,
                      icon: Icon(
                        Icons.open_in_new_rounded,
                        size: 16,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Expanded(child: child),
            ],
          ),
        ),
      ),
    );
  }
}

/// 1. 收藏与足迹小组件（`me_library`，2×2 默认）。
class MeLibraryWidget extends StatefulWidget {
  const MeLibraryWidget({
    super.key,
    required this.scope,
    required this.controller,
    required this.onOpenLibrary,
    required this.onOpenDetail,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloWorkspaceController controller;
  final VoidCallback onOpenLibrary;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final Widget? editControls;

  @override
  State<MeLibraryWidget> createState() => _MeLibraryWidgetState();
}

class _MeLibraryWidgetState extends State<MeLibraryWidget> {
  int _previewTab = 0; // 0: 收藏, 1: 稍后再看, 2: 历史

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final bookmarks = c.activeBookmarkList;
    final watchLater = c.watchLaterItems;
    final history = c.browseHistory;

    return PtiloMeWidgetCardShell(
      scope: widget.scope,
      icon: Icons.favorite_rounded,
      title: '收藏与足迹',
      subtitle: widget.scope.isCompact ? null : '收藏 · 稍后再看 · 浏览历史',
      accentRole: WidgetAccentRole.primary,
      onCardTap: widget.scope.isCompact ? widget.onOpenLibrary : null,
      onOpenFullView: widget.scope.isCompact ? null : widget.onOpenLibrary,
      editControls: widget.editControls,
      child: widget.scope.isCompact
          ? Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      '${bookmarks.length}',
                      style: Theme.of(context).textTheme.headlineSmall
                          ?.copyWith(
                            fontWeight: FontWeight.w800,
                            color: scheme.primary,
                          ),
                    ),
                    const SizedBox(width: 4),
                    Text(
                      '收藏',
                      style: Theme.of(context).textTheme.labelSmall
                          ?.copyWith(color: scheme.onSurfaceVariant),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: MeTinyBadge(
                        '稍后 ${watchLater.length}',
                        scheme.secondaryContainer,
                        scheme.onSecondaryContainer,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: MeTinyBadge(
                        '历史 ${history.length}',
                        scheme.tertiaryContainer,
                        scheme.onTertiaryContainer,
                      ),
                    ),
                  ],
                ),
              ],
            )
          : widget.scope.isWide
          ? Align(
              alignment: Alignment.bottomCenter,
              child: Row(
                children: [
                  Expanded(
                    child: MeCountPill(
                      icon: Icons.favorite_rounded,
                      label: '收藏',
                      count: bookmarks.length,
                      bg: scheme.primaryContainer,
                      fg: scheme.onPrimaryContainer,
                      onTap: widget.onOpenLibrary,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: MeCountPill(
                      icon: Icons.bookmark_rounded,
                      label: '稍后再看',
                      count: watchLater.length,
                      bg: scheme.secondaryContainer,
                      fg: scheme.onSecondaryContainer,
                      onTap: widget.onOpenLibrary,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: MeCountPill(
                      icon: Icons.history_rounded,
                      label: '历史',
                      count: history.length,
                      bg: scheme.tertiaryContainer,
                      fg: scheme.onTertiaryContainer,
                      onTap: widget.onOpenLibrary,
                    ),
                  ),
                ],
              ),
            )
          : Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: MeSelectablePill(
                        text: '收藏 ${bookmarks.length}',
                        selected: _previewTab == 0,
                        onTap: () => setState(() => _previewTab = 0),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: MeSelectablePill(
                        text: '稍后 ${watchLater.length}',
                        selected: _previewTab == 1,
                        onTap: () => setState(() => _previewTab = 1),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: MeSelectablePill(
                        text: '历史 ${history.length}',
                        selected: _previewTab == 2,
                        onTap: () => setState(() => _previewTab = 2),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Expanded(child: _buildPreviewStrip(context, c, bookmarks)),
              ],
            ),
    );
  }

  Widget _buildPreviewStrip(
    BuildContext context,
    PtiloWorkspaceController c,
    List<PtiloArtworkItem> bookmarks,
  ) {
    final scheme = Theme.of(context).colorScheme;
    if (_previewTab == 0 && bookmarks.isNotEmpty) {
      return ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: bookmarks.length.clamp(0, 8),
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, idx) {
          final art = bookmarks[idx];
          return GestureDetector(
            onTap: widget.scope.isEditing
                ? null
                : () => widget.onOpenDetail(art),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: AspectRatio(
                aspectRatio: 0.84,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    PtiloAsyncImage(
                      url: art.previewUrl,
                      client: c.client,
                      fit: BoxFit.cover,
                    ),
                    Align(
                      alignment: Alignment.bottomCenter,
                      child: Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [
                              Colors.transparent,
                              Colors.black.withValues(alpha: 0.72),
                            ],
                          ),
                        ),
                        child: Text(
                          art.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      );
    }

    final emptyLabel = switch (_previewTab) {
      0 => '收藏暂无本地缓存预览',
      1 => '稍后再看共 ${c.watchLaterItems.length} 项',
      _ => '浏览历史共 ${c.browseHistory.length} 项',
    };
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHigh.withValues(alpha: 0.72),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            emptyLabel,
            style: Theme.of(context).textTheme.titleSmall
                ?.copyWith(fontWeight: FontWeight.w600),
          ),
          FilledButton.tonal(
            onPressed: widget.onOpenLibrary,
            style: FilledButton.styleFrom(
              visualDensity: VisualDensity.compact,
              padding: const EdgeInsets.symmetric(horizontal: 12),
            ),
            child: const Text('打开收藏库'),
          ),
        ],
      ),
    );
  }
}

/// 2. 下载队列小组件（`me_downloads`，2×1 默认）。
class MeDownloadsWidget extends StatelessWidget {
  const MeDownloadsWidget({
    super.key,
    required this.scope,
    required this.controller,
    required this.onOpenDownloads,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloWorkspaceController controller;
  final VoidCallback onOpenDownloads;
  final Widget? editControls;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tasks = controller.downloadTasks;
    final completed = tasks.where((t) => t.status == 'completed').length;
    final active = tasks
        .where((t) => t.status == 'downloading' || t.status == 'queued')
        .length;
    final failed = tasks.where((t) => t.status == 'failed').length;
    final progress = tasks.isEmpty
        ? 1.0
        : (completed / tasks.length).clamp(0.0, 1.0);
    final pct = '${(progress * 100).round()}%';

    return PtiloMeWidgetCardShell(
      scope: scope,
      icon: Icons.download_for_offline_rounded,
      title: '下载队列',
      subtitle: scope.isCompact
          ? null
          : '完成 $completed · 进行中 $active · 失败 $failed',
      badgeText: scope.isWide ? pct : null,
      accentRole: WidgetAccentRole.tertiary,
      onCardTap: scope.isCompact ? onOpenDownloads : null,
      onOpenFullView: scope.isCompact ? null : onOpenDownloads,
      editControls: editControls,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 6,
              color: scheme.tertiary,
              backgroundColor: scheme.surfaceContainerHighest,
            ),
          ),
          Row(
            children: [
              MeTinyBadge(
                '完成 $completed',
                scheme.tertiaryContainer,
                scheme.onTertiaryContainer,
              ),
              const SizedBox(width: 6),
              if (active > 0)
                MeTinyBadge(
                  '下载中 $active',
                  scheme.primaryContainer,
                  scheme.onPrimaryContainer,
                )
              else if (failed > 0)
                MeTinyBadge(
                  '失败 $failed',
                  scheme.errorContainer,
                  scheme.onErrorContainer,
                ),
              const Spacer(),
              FilledButton.tonal(
                onPressed: onOpenDownloads,
                style: FilledButton.styleFrom(
                  visualDensity: VisualDensity.compact,
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                ),
                child: const Text('队列'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// 7. 快速回顾小组件（`me_quick_review`，2×1 默认）。
class MeQuickReviewWidget extends StatelessWidget {
  const MeQuickReviewWidget({
    super.key,
    required this.scope,
    required this.settingsStore,
    required this.onOpenQuickReview,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloSettingsStore settingsStore;
  final VoidCallback onOpenQuickReview;
  final Widget? editControls;

  @override
  Widget build(BuildContext context) {
    final useStack = settingsStore.boolValue(
      'ptiloExtensions.quickReviewUseStackMode',
      true,
    );
    return PtiloMeWidgetCardShell(
      scope: scope,
      icon: Icons.play_circle_fill_rounded,
      title: '快速回顾',
      subtitle: scope.isCompact ? null : '补看关注画师更新与历史收藏',
      accentRole: WidgetAccentRole.secondary,
      onCardTap: scope.isCompact ? onOpenQuickReview : null,
      onOpenFullView: scope.isCompact ? null : onOpenQuickReview,
      editControls: editControls,
      child: Align(
        alignment: Alignment.bottomCenter,
        child: Row(
          children: [
            Expanded(
              child: MeSelectablePill(
                text: '卡片栈',
                selected: useStack,
                onTap: () => settingsStore.setValue(
                  'ptiloExtensions.quickReviewUseStackMode',
                  true,
                ),
              ),
            ),
            const SizedBox(width: 6),
            Expanded(
              child: MeSelectablePill(
                text: '标准流',
                selected: !useStack,
                onTap: () => settingsStore.setValue(
                  'ptiloExtensions.quickReviewUseStackMode',
                  false,
                ),
              ),
            ),
            const SizedBox(width: 8),
            FilledButton(
              onPressed: onOpenQuickReview,
              style: FilledButton.styleFrom(
                visualDensity: VisualDensity.compact,
                padding: const EdgeInsets.symmetric(horizontal: 12),
              ),
              child: const Text('开始'),
            ),
          ],
        ),
      ),
    );
  }
}

/// 8. 数据中心小组件（`me_statistics`，1×1 默认）。
class MeStatisticsWidget extends StatelessWidget {
  const MeStatisticsWidget({
    super.key,
    required this.scope,
    required this.controller,
    required this.onOpenStats,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloWorkspaceController controller;
  final VoidCallback onOpenStats;
  final Widget? editControls;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return PtiloMeWidgetCardShell(
      scope: scope,
      icon: Icons.query_stats_rounded,
      title: '数据中心',
      subtitle: scope.isCompact ? null : '浏览行为、标签偏好与内核状态',
      accentRole: WidgetAccentRole.primary,
      onCardTap: onOpenStats,
      onOpenFullView: scope.isCompact ? null : onOpenStats,
      editControls: editControls,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          Row(
            children: [
              Expanded(
                child: MeTinyBadge(
                  '藏 ${controller.activeBookmarkList.length}',
                  scheme.primaryContainer,
                  scheme.onPrimaryContainer,
                ),
              ),
              const SizedBox(width: 4),
              Expanded(
                child: MeTinyBadge(
                  '下 ${controller.downloadTasks.length}',
                  scheme.tertiaryContainer,
                  scheme.onTertiaryContainer,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            '留存 ${controller.keptIds.length} · 历史 ${controller.browseHistory.length}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.labelSmall
                ?.copyWith(color: scheme.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

/// 9. 关注画师小组件（`me_following_artists`，1×1 默认）。
class MeFollowingArtistsWidget extends StatelessWidget {
  const MeFollowingArtistsWidget({
    super.key,
    required this.scope,
    required this.controller,
    required this.onOpenFollowingUsers,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloWorkspaceController controller;
  final VoidCallback onOpenFollowingUsers;
  final Widget? editControls;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final uniqueArtists = <String>{
      for (final a in controller.activeFollowingList) a.artistId,
    };

    return PtiloMeWidgetCardShell(
      scope: scope,
      icon: Icons.people_alt_rounded,
      title: '关注画师',
      subtitle: scope.isCompact ? null : '公开与私密关注画师管理',
      accentRole: WidgetAccentRole.secondary,
      onCardTap: onOpenFollowingUsers,
      onOpenFullView: scope.isCompact ? null : onOpenFollowingUsers,
      editControls: editControls,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '${uniqueArtists.length}',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: scheme.secondary,
                ),
              ),
              const SizedBox(width: 4),
              Text(
                '位活跃',
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
            ],
          ),
          const SizedBox(height: 6),
          MeTinyBadge(
            '公开 · 私密管理',
            scheme.secondaryContainer,
            scheme.onSecondaryContainer,
          ),
        ],
      ),
    );
  }
}

class MeCountPill extends StatelessWidget {
  const MeCountPill({
    required this.icon,
    required this.label,
    required this.count,
    required this.bg,
    required this.fg,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final int count;
  final Color bg;
  final Color fg;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return M3ECard(
      variant: M3ECardVariant.filled,
      color: bg,
      borderRadius: BorderRadius.circular(14),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      elevation: 0,
      onPressed: onTap,
      child: Row(
        children: [
          Icon(icon, size: 16, color: fg),
          const SizedBox(width: 6),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '$count',
                  style: Theme.of(context).textTheme.titleSmall
                      ?.copyWith(color: fg, fontWeight: FontWeight.w800),
                ),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall
                      ?.copyWith(color: fg.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class MeSelectablePill extends StatelessWidget {
  const MeSelectablePill({
    required this.text,
    required this.selected,
    required this.onTap,
  });

  final String text;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return M3EButton.tonal(
      size: M3EButtonSize.xs,
      isSelected: selected,
      onPressed: onTap,
      decoration: M3EButtonDecoration(
        padding: const EdgeInsets.symmetric(horizontal: 8),
        backgroundColor: WidgetStatePropertyAll(
          selected ? scheme.primaryContainer : scheme.surfaceContainerHigh,
        ),
        foregroundColor: WidgetStatePropertyAll(
          selected ? scheme.onPrimaryContainer : scheme.onSurfaceVariant,
        ),
        textStyle: Theme.of(context).textTheme.labelSmall?.copyWith(
          fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
        ),
      ),
      label: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis),
    );
  }
}

class MeMiniToggle extends StatelessWidget {
  const MeMiniToggle({
    required this.label,
    required this.checked,
    required this.onToggle,
  });

  final String label;
  final bool checked;
  final ValueChanged<bool> onToggle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      type: MaterialType.transparency,
      child: ListTile(
        dense: true,
        minTileHeight: 36,
        minVerticalPadding: 0,
        contentPadding: const EdgeInsets.symmetric(horizontal: 10),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        tileColor: checked
            ? scheme.primaryContainer.withValues(alpha: 0.55)
            : scheme.surfaceContainerHigh,
        onTap: () => onToggle(!checked),
        title: Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: Theme.of(context).textTheme.labelSmall
              ?.copyWith(fontWeight: FontWeight.w600),
        ),
        trailing: SizedBox(
          height: 36,
          child: FittedBox(
            child: M3ESwitch(
              value: checked,
              onChanged: onToggle,
              semanticLabel: label,
            ),
          ),
        ),
      ),
    );
  }
}

class MeTinyBadge extends StatelessWidget {
  const MeTinyBadge(this.text, this.bg, this.fg);

  final String text;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      alignment: Alignment.center,
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: Theme.of(context).textTheme.labelSmall
            ?.copyWith(color: fg, fontWeight: FontWeight.w600),
      ),
    );
  }
}
