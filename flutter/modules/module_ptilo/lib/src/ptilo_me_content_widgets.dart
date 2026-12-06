import 'package:flutter/material.dart' hide WidgetSpan;

import 'package:module_ptilo/i18n/strings.g.dart';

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
    this.iconShape = M3EShapeKind.cookie7Sided,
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
  final M3EShapeKind iconShape;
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
                  M3EShapeContainer(
                    kind: iconShape,
                    width: 32,
                    height: 32,
                    color: accentBg,
                    child: Center(child: Icon(icon, size: 16, color: accentFg)),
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
                  if (badgeText != null && !scope.isEditing) ...[
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 9,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: scheme.surfaceContainerHigh,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        badgeText!,
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                  ],
                  if (scope.isEditing && editControls != null)
                    editControls!
                  else if (onOpenFullView != null)
                    IconButton.filledTonal(
                      visualDensity: VisualDensity.compact,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints.tightFor(
                        width: 28,
                        height: 28,
                      ),
                      style: IconButton.styleFrom(
                        backgroundColor: scheme.surfaceContainerHigh,
                        foregroundColor: scheme.onSurfaceVariant,
                      ),
                      tooltip: t.ptilo.expand_full_page,
                      onPressed: onOpenFullView,
                      icon: const Icon(Icons.chevron_right_rounded, size: 18),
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
      title: t.ptilo.bookmarks_footprints,
      subtitle: widget.scope.isCompact
          ? null
          : t.ptilo.bookmarks_watch_later_browse_history,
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
                      t.ptilo.bookmark,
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
                        t.ptilo.later_watchlater_length(ph1: watchLater.length),
                        scheme.secondaryContainer,
                        scheme.onSecondaryContainer,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: MeTinyBadge(
                        t.ptilo.history_history_length(ph1: history.length),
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
                      label: t.ptilo.bookmark,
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
                      label: t.ptilo.watch_later,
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
                      label: t.ptilo.history,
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
                        text: t.ptilo.bookmarks_bookmarks_length(
                          ph1: bookmarks.length,
                        ),
                        selected: _previewTab == 0,
                        onTap: () => setState(() => _previewTab = 0),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: MeSelectablePill(
                        text: t.ptilo.later_watchlater_length(
                          ph1: watchLater.length,
                        ),
                        selected: _previewTab == 1,
                        onTap: () => setState(() => _previewTab = 1),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: MeSelectablePill(
                        text: t.ptilo.history_history_length(
                          ph1: history.length,
                        ),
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
                      url: art.cardThumbnailUrl,
                      client: c.client,
                      fit: BoxFit.cover,
                      headers: art.mediaHeaders.isEmpty ? null : art.mediaHeaders,
                      fallbackTopColor: art.topColor,
                      fallbackBottomColor: art.bottomColor,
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
      0 => t.ptilo.no_local_cache_preview_for_bookmarks_yet,
      1 => t.ptilo.watch_later_c_watchlateritems_length_2(
        ph1: c.watchLaterItems.length,
      ),
      _ => t.ptilo.browse_history_c_browsehistory_length_2(
        ph1: c.browseHistory.length,
      ),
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
            child: Text(t.ptilo.open_bookmark_library),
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
      title: t.ptilo.download_queue,
      subtitle: scope.isCompact
          ? null
          : t.ptilo.done_completed_active_active_failed_failed(
              ph1: completed,
              ph2: active,
              ph3: failed,
            ),
      badgeText: scope.isWide ? pct : null,
      accentRole: WidgetAccentRole.tertiary,
      iconShape: M3EShapeKind.softBurst,
      onCardTap: scope.isCompact ? onOpenDownloads : null,
      onOpenFullView: scope.isCompact ? null : onOpenDownloads,
      editControls: editControls,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: M3EProgressIndicator.linear(value: progress),
          ),
          Row(
            children: [
              MeTinyBadge(
                t.ptilo.done_completed(ph1: completed),
                scheme.tertiaryContainer,
                scheme.onTertiaryContainer,
              ),
              const SizedBox(width: 5),
              if (active > 0)
                MeTinyBadge(
                  t.ptilo.downloading_active(ph1: active),
                  scheme.primaryContainer,
                  scheme.onPrimaryContainer,
                )
              else if (failed > 0)
                MeTinyBadge(
                  t.ptilo.failed_failed(ph1: failed),
                  scheme.errorContainer,
                  scheme.onErrorContainer,
                ),
              const Spacer(),
              if (!scope.isCompact) ...[
                FilledButton.tonalIcon(
                  onPressed: onOpenDownloads,
                  style: FilledButton.styleFrom(
                    visualDensity: VisualDensity.compact,
                    backgroundColor: scheme.surfaceContainerHigh,
                    foregroundColor: scheme.onSurface,
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    minimumSize: const Size(0, 30),
                  ),
                  icon: const Icon(Icons.folder_rounded, size: 13),
                  label: const Text('目录', style: TextStyle(fontSize: 11)),
                ),
                const SizedBox(width: 4),
                FilledButton.tonalIcon(
                  onPressed: controller.hydrateFromBackend,
                  style: FilledButton.styleFrom(
                    visualDensity: VisualDensity.compact,
                    backgroundColor: scheme.surfaceContainerHigh,
                    foregroundColor: scheme.onSurface,
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    minimumSize: const Size(0, 30),
                  ),
                  icon: const Icon(Icons.refresh_rounded, size: 13),
                  label: const Text('刷新', style: TextStyle(fontSize: 11)),
                ),
                const SizedBox(width: 4),
              ],
              FilledButton(
                onPressed: onOpenDownloads,
                style: FilledButton.styleFrom(
                  visualDensity: VisualDensity.compact,
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  minimumSize: const Size(0, 30),
                ),
                child: Text(
                  failed > 0 ? '重试' : t.ptilo.queue,
                  style: const TextStyle(fontSize: 11),
                ),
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
      title: t.ptilo.quick_review,
      subtitle: scope.isCompact
          ? null
          : t
                .ptilo
                .catch_up_on_followed_artist_updates_and_historical_bookmarks,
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
                text: t.ptilo.card_stack,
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
                text: t.ptilo.standard_feed,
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
              child: Text(t.ptilo.start),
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
      title: t.ptilo.data_center,
      subtitle: scope.isCompact
          ? null
          : t.ptilo.browse_behavior_tag_preferences_and_engine_status,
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
                  t.ptilo.bookmarks_controller_activebookmarklist_length(
                    ph1: controller.activeBookmarkList.length,
                  ),
                  scheme.primaryContainer,
                  scheme.onPrimaryContainer,
                ),
              ),
              const SizedBox(width: 4),
              Expanded(
                child: MeTinyBadge(
                  t.ptilo.downloads_controller_downloadtasks_length(
                    ph1: controller.downloadTasks.length,
                  ),
                  scheme.tertiaryContainer,
                  scheme.onTertiaryContainer,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            t.ptilo
                .keep_controller_keptids_length_history_controller_browsehistory_length(
                  ph1: controller.keptIds.length,
                  ph2: controller.browseHistory.length,
                ),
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
      title: t.ptilo.followed_artists,
      subtitle: scope.isCompact
          ? null
          : t.ptilo.public_private_followed_artist_management,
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
                t.ptilo.positions_active,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
            ],
          ),
          const SizedBox(height: 6),
          MeTinyBadge(
            t.ptilo.public_private_management,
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
    this.leadingDotColor,
  });

  final String text;
  final bool selected;
  final VoidCallback onTap;
  final Color? leadingDotColor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return FilledButton.tonal(
      onPressed: onTap,
      style: FilledButton.styleFrom(
        visualDensity: VisualDensity.compact,
        minimumSize: const Size(0, 32),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 0),
        backgroundColor: selected
            ? scheme.primaryContainer
            : scheme.surfaceContainerHigh,
        foregroundColor: selected
            ? scheme.onPrimaryContainer
            : scheme.onSurfaceVariant,
        shape: StadiumBorder(
          side: selected
              ? BorderSide(color: scheme.primary, width: 1.0)
              : BorderSide.none,
        ),
      ),
      child: Row(
        mainAxisAlignment: leadingDotColor != null
            ? MainAxisAlignment.start
            : MainAxisAlignment.center,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (leadingDotColor != null) ...[
            Container(
              width: 10,
              height: 10,
              decoration: BoxDecoration(
                color: leadingDotColor,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 6),
          ],
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: selected
                    ? scheme.onPrimaryContainer
                    : scheme.onSurfaceVariant,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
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
