import 'package:flutter/material.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_action_controls.dart';
import 'ptilo_async_image.dart';
import 'ptilo_extra_pages_and_panes.dart';
import 'ptilo_me_widgets.dart';
import 'ptilo_novel_reader_view.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 对齐原版 `PtiloStatisticsPage.kt`（`22_statistics.png`）：
/// 时间维度（7 天/30 天/90 天/半年/全年/全部）+ 5 子页（总览/浏览/兴趣/发现/图库）
/// + Rust `history.compute_stats` 驱动指标卡、活动趋势折线、7x10 热力图、标签偏好与周月年对比。
class PtiloStatsView extends StatefulWidget {
  const PtiloStatsView({
    super.key,
    required this.controller,
    this.showBackButton = false,
    this.onBack,
  });

  final PtiloWorkspaceController controller;
  final bool showBackButton;
  final VoidCallback? onBack;

  @override
  State<PtiloStatsView> createState() => _PtiloStatsViewState();
}

class _PtiloStatsViewState extends State<PtiloStatsView> {
  static const _ranges = [
    ('7d', '7 天'),
    ('30d', '30 天'),
    ('90d', '90 天'),
    ('6m', '半年'),
    ('1y', '全年'),
    ('all', '全部'),
  ];
  static const _subTabs = ['总览', '浏览', '兴趣', '发现', '图库'];

  int _rangeIndex = 1;
  int _subTabIndex = 0;
  int _heatmapMetric = 0;
  int _tagMode = 0;
  Map<String, Object?>? _rustStats;
  int _lastStatsSig = -1;

  Future<void> _syncStatsFromRust() async {
    final c = widget.controller;
    final range = _ranges[_rangeIndex].$1;
    final sig = Object.hash(
      range,
      c.browseHistory.length,
      c.activeBookmarkList.length,
      c.downloadTasks.length,
      c.keptIds.length,
      c.watchLaterItems.length,
    );
    if (sig == _lastStatsSig) return;
    _lastStatsSig = sig;
    try {
      final res = await c.client.computeStatsOverviewRust(
        range: range,
        keptCount: c.keptIds.length,
        watchLaterCount: c.watchLaterItems.length,
        followingArtistCount: c.followedArtistIds.length,
        historyItems: [
          for (final h in c.browseHistory)
            {
              'id': h.workId.toString(),
              'authorName': h.authorName,
              'workType': h.workType,
              'tags': h.tags,
              'sourceId': h.sourceId,
            },
        ],
        bookmarks: [
          for (final b in c.activeBookmarkList)
            {
              'id': b.id,
              'authorName': b.artistName,
              'workType': b.mediaType.apiValue,
              'tags': b.tags,
              'sourceId': b.sourceId,
            },
        ],
        downloads: [
          for (final d in c.downloadTasks)
            {
              'taskId': d.taskId,
              'workId': d.workId,
              'title': d.title,
              'status': d.status,
              'totalBytes': d.totalBytes,
            },
        ],
        knownPool: [
          for (final a in c.knownArtworksPool)
            {
              'id': a.id,
              'authorName': a.artistName,
              'workType': a.mediaType.apiValue,
              'tags': a.tags,
              'sourceId': a.sourceId,
            },
        ],
      );
      if (!mounted) return;
      setState(() => _rustStats = res);
    } catch (_) {
      // Loopback fallback handled synchronously in build().
    }
  }

  @override
  Widget build(BuildContext context) {
    _syncStatsFromRust();
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final width = VenireViewportScope.widthOf(context);
    final isPhone = width < 600;
    final padH = isPhone ? 12.0 : 24.0;
    final cap = c.capabilities;
    final isLive = c.isLiveBackend;

    final ov = (_rustStats?['overview'] as Map<String, Object?>?) ?? const {};
    final totalViews = (ov['totalViews'] as num?)?.toInt() ?? c.browseHistory.length;
    final uniqueWorks = (ov['uniqueWorksViewed'] as num?)?.toInt() ?? c.browseHistory.length;
    final totalBm = (ov['totalBookmarks'] as num?)?.toInt() ?? c.activeBookmarkList.length;
    final totalDl = (ov['totalDownloads'] as num?)?.toInt() ?? c.downloadTasks.length;
    final uniqueAuthors = (ov['uniqueAuthorsViewed'] as num?)?.toInt() ?? c.followedArtistIds.length;
    final uniqueTags = (ov['uniqueTagsViewed'] as num?)?.toInt() ?? c.favoriteTags.length;
    final convRate = (ov['conversionRatePercent'] as num?)?.toInt() ?? 0;

    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 1080),
        child: ListView(
          key: const ValueKey('ptilo_stats_page'),
          padding: EdgeInsets.fromLTRB(padH, 16, padH, isPhone ? 110 : 40),
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (widget.showBackButton && widget.onBack != null) ...[
                  IconButton.filledTonal(
                    onPressed: widget.onBack,
                    icon: const Icon(Icons.arrow_back_rounded, size: 18),
                    tooltip: t.ptilo.back,
                  ),
                  const SizedBox(width: 8),
                ],
                M3EShapeContainer(
                  kind: M3EShapeKind.clover4Leaf,
                  width: 14,
                  height: 14,
                  color: scheme.primary,
                  child: const SizedBox.shrink(),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        t.ptilo.data_center,
                        style: textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800),
                      ),
                      Text(
                        t.ptilo.data_statistics_performance_monitoring_center,
                        style: textTheme.bodySmall?.copyWith(color: scheme.onSurfaceVariant),
                      ),
                      Text(
                        cap?.backendEngine ?? 'ptilo-pure-kotlin-cmp',
                        style: textTheme.labelSmall?.copyWith(color: scheme.onSurfaceVariant),
                      ),
                    ],
                  ),
                ),
                if (!isPhone) ...[
                  FilledButton.tonal(
                    onPressed: () {},
                    style: FilledButton.styleFrom(visualDensity: VisualDensity.compact, shape: const StadiumBorder()),
                    child: const Text('导出 CSV'),
                  ),
                  const SizedBox(width: 6),
                  FilledButton.tonal(
                    onPressed: () {},
                    style: FilledButton.styleFrom(visualDensity: VisualDensity.compact, shape: const StadiumBorder()),
                    child: Text(t.ptilo.export_json),
                  ),
                  const SizedBox(width: 6),
                  OutlinedButton(
                    onPressed: () {},
                    style: OutlinedButton.styleFrom(visualDensity: VisualDensity.compact, shape: const StadiumBorder()),
                    child: const Text('清理'),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (var i = 0; i < _ranges.length; i++)
                  FilterChip(
                    selected: _rangeIndex == i,
                    onSelected: (_) => setState(() {
                      _rangeIndex = i;
                      _lastStatsSig = -1;
                    }),
                    label: Text(_ranges[i].$2),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: ptiloConnectedTabScope(
                context,
                child: M3EButtonGroup(
                  type: M3EButtonGroupType.connected,
                  size: ptiloConnectedTabSize,
                  style: M3EButtonStyle.tonal,
                  selectedIndex: _subTabIndex,
                  selectionRequired: true,
                  onSelectedIndexChanged: (idx) {
                    if (idx != null) setState(() => _subTabIndex = idx);
                  },
                  actions: [for (final label in _subTabs) M3EButtonGroupAction(label: Text(label))],
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Container(
                  width: 4,
                  height: 16,
                  decoration: BoxDecoration(color: scheme.primary, borderRadius: BorderRadius.circular(999)),
                ),
                const SizedBox(width: 8),
                Text('数据中心小组件', style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800)),
                const Spacer(),
                FilledButton.tonalIcon(
                  onPressed: () {},
                  style: FilledButton.styleFrom(visualDensity: VisualDensity.compact, shape: const StadiumBorder()),
                  icon: const Icon(Icons.edit_rounded, size: 15),
                  label: const Text('定制布局'),
                ),
              ],
            ),
            const SizedBox(height: 10),
            GridView.count(
              crossAxisCount: isPhone ? 2 : 4,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
              childAspectRatio: isPhone ? 1.35 : 1.45,
              children: [
                PtiloStatsMetricTile(
                  icon: Icons.view_day_rounded,
                  title: '浏览作品',
                  value: '$totalViews',
                  caption: '独立 $uniqueWorks 件',
                  accentBg: scheme.primaryContainer,
                  accentFg: scheme.onPrimaryContainer,
                ),
                PtiloStatsMetricTile(
                  icon: Icons.favorite_rounded,
                  title: '收藏作品',
                  value: '$totalBm',
                  caption: '转化 $convRate%',
                  accentBg: scheme.secondaryContainer,
                  accentFg: scheme.onSecondaryContainer,
                ),
                PtiloStatsMetricTile(
                  icon: Icons.person_rounded,
                  title: '浏览画师',
                  value: '$uniqueAuthors',
                  caption: '标签 $uniqueTags 个',
                  accentBg: scheme.tertiaryContainer,
                  accentFg: scheme.onTertiaryContainer,
                ),
                PtiloStatsMetricTile(
                  icon: Icons.download_rounded,
                  title: '下载作品',
                  value: '$totalDl',
                  caption: '${c.keptIds.length} 留存 · ${c.watchLaterItems.length} 稍后',
                  accentBg: scheme.surfaceContainerHighest,
                  accentFg: scheme.onSurfaceVariant,
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (!isPhone)
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: _buildTrendCard(context, totalViews, totalBm)),
                  const SizedBox(width: 12),
                  Expanded(child: _buildHeatmapCard(context)),
                ],
              )
            else ...[
              _buildTrendCard(context, totalViews, totalBm),
              const SizedBox(height: 10),
              _buildHeatmapCard(context),
            ],
            const SizedBox(height: 12),
            if (!isPhone)
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: _buildTagPreferenceCard(context)),
                  const SizedBox(width: 12),
                  Expanded(child: _buildPeriodBreakdownCard(context)),
                ],
              )
            else ...[
              _buildTagPreferenceCard(context),
              const SizedBox(height: 10),
              _buildPeriodBreakdownCard(context),
            ],
            const SizedBox(height: 12),
            PtiloStatsSummaryWidgets(controller: c),
            const SizedBox(height: 12),
            Card(
              child: ListTile(
                leading: Icon(
                  isLive ? Icons.verified_rounded : Icons.science_outlined,
                  color: isLive ? scheme.primary : scheme.tertiary,
                ),
                title: Text(
                  isLive
                      ? t.ptilo.pure_kotlin_backend_direct_connection_ready_adr_0011
                      : t.ptilo.currently_in_protocol_loopback_mode_offline_test_no_daemon,
                ),
                subtitle: Text(
                  'Transport: ${c.client.transport.transportName} · ${c.authStatus?.activeUserName ?? t.ptilo.guest}',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTrendCard(BuildContext context, int views, int bookmarks) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return VenireSurfaceCard(
      padding: const EdgeInsets.all(14),
      borderRadius: BorderRadius.circular(22),
      child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                M3EShapeContainer(
                  kind: M3EShapeKind.sunny,
                  width: 32,
                  height: 32,
                  color: scheme.primaryContainer,
                  child: Icon(Icons.show_chart_rounded, size: 16, color: scheme.onPrimaryContainer),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('活动趋势', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                      Text('浏览 $views · 收藏 $bookmarks', style: textTheme.labelSmall?.copyWith(color: scheme.onSurfaceVariant)),
                    ],
                  ),
                ),
                const Icon(Icons.chevron_right_rounded, size: 18),
              ],
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 112,
              width: double.infinity,
              child: CustomPaint(
                painter: PtiloTrendLinePainter(
                  color: scheme.primary,
                  gridColor: scheme.outlineVariant.withValues(alpha: 0.35),
                ),
              ),
            ),
          ],
        ),
    );
  }

  Widget _buildHeatmapCard(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final cells =
        (_rustStats?['heatmapCells'] as List<Object?>?)?.whereType<Map<String, Object?>>().toList() ?? const [];
    const metrics = ['浏览', '收藏', '下载', '搜索'];
    const weekDays = ['一', '二', '三', '四', '五', '六', '日'];

    return VenireSurfaceCard(
      padding: const EdgeInsets.all(14),
      borderRadius: BorderRadius.circular(22),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              M3EShapeContainer(
                kind: M3EShapeKind.clover4Leaf,
                width: 32,
                height: 32,
                color: scheme.tertiaryContainer,
                child: Icon(Icons.calendar_month_rounded, size: 16, color: scheme.onTertiaryContainer),
              ),
              const SizedBox(width: 8),
              Expanded(child: Text('活动日历', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
              const Icon(Icons.chevron_right_rounded, size: 18),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              for (var i = 0; i < metrics.length; i++) ...[
                Expanded(
                  child: ChoiceChip(
                    label: Center(child: Text(metrics[i], style: const TextStyle(fontSize: 11))),
                    selected: _heatmapMetric == i,
                    onSelected: (_) => setState(() => _heatmapMetric = i),
                    visualDensity: VisualDensity.compact,
                    showCheckmark: false,
                    shape: const StadiumBorder(),
                  ),
                ),
                if (i < metrics.length - 1) const SizedBox(width: 4),
              ],
            ],
          ),
          const SizedBox(height: 10),
          for (var day = 0; day < 7; day++)
            Padding(
              padding: const EdgeInsets.only(bottom: 3),
              child: Row(
                children: [
                  SizedBox(width: 16, child: Text(weekDays[day], style: textTheme.labelSmall?.copyWith(fontSize: 10))),
                  const SizedBox(width: 6),
                  for (var week = 0; week < 10; week++)
                    Builder(
                      builder: (_) {
                        final idx = week * 7 + day;
                        final intensity = idx < cells.length ? ((cells[idx]['intensity'] as num?)?.toInt() ?? 0) : 0;
                        final cellColor = intensity == 0
                            ? scheme.surfaceContainerHigh
                            : scheme.primary.withValues(alpha: (0.25 + intensity * 0.18).clamp(0.2, 1.0));
                        return Container(
                          width: 14,
                          height: 14,
                          margin: const EdgeInsets.only(right: 3),
                          decoration: BoxDecoration(color: cellColor, borderRadius: BorderRadius.circular(4)),
                        );
                      },
                    ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildTagPreferenceCard(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final rawTags =
        (_rustStats?['topTagsByViews'] as List<Object?>?)?.whereType<Map<String, Object?>>().toList() ?? const [];
    final labels = rawTags.isNotEmpty
        ? [for (final t in rawTags.take(6)) '#${t['name']} (${t['views']})']
        : [for (final t in widget.controller.favoriteTags.take(6)) '#$t'];

    return VenireSurfaceCard(
      padding: const EdgeInsets.all(14),
      borderRadius: BorderRadius.circular(22),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              M3EShapeContainer(
                kind: M3EShapeKind.cookie7Sided,
                width: 32,
                height: 32,
                color: scheme.secondaryContainer,
                child: Icon(Icons.favorite_rounded, size: 16, color: scheme.onSecondaryContainer),
              ),
              const SizedBox(width: 8),
              Expanded(child: Text('标签偏好', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              for (var i = 0; i < 3; i++) ...[
                Expanded(
                  child: ChoiceChip(
                    label: Center(child: Text(const ['浏览 Top', '收藏 Top', '收藏率'][i], style: const TextStyle(fontSize: 11))),
                    selected: _tagMode == i,
                    onSelected: (_) => setState(() => _tagMode = i),
                    visualDensity: VisualDensity.compact,
                    showCheckmark: false,
                    shape: const StadiumBorder(),
                  ),
                ),
                if (i < 2) const SizedBox(width: 4),
              ],
            ],
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [for (final tag in labels) Chip(label: Text(tag, style: textTheme.labelSmall), visualDensity: VisualDensity.compact)],
          ),
        ],
      ),
    );
  }

  Widget _buildPeriodBreakdownCard(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final periods =
        (_rustStats?['periodComparison'] as List<Object?>?)?.whereType<Map<String, Object?>>().toList() ??
        const [
          {'label': '最近 7 天', 'views': 0, 'bookmarks': 0, 'downloads': 0},
          {'label': '最近 30 天', 'views': 0, 'bookmarks': 0, 'downloads': 0},
          {'label': '最近 1 年', 'views': 0, 'bookmarks': 0, 'downloads': 0},
        ];

    return VenireSurfaceCard(
      padding: const EdgeInsets.all(14),
      borderRadius: BorderRadius.circular(22),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              M3EShapeContainer(
                kind: M3EShapeKind.circle,
                width: 32,
                height: 32,
                color: scheme.primaryContainer,
                child: Icon(Icons.timeline_rounded, size: 16, color: scheme.onPrimaryContainer),
              ),
              const SizedBox(width: 8),
              Expanded(child: Text('来源转化与周月年对比', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
            ],
          ),
          const SizedBox(height: 10),
          for (final p in periods)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(color: scheme.surfaceContainerHigh, borderRadius: BorderRadius.circular(14)),
                child: Row(
                  children: [
                    Expanded(child: Text('${p['label'] ?? ''}', style: textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w700))),
                    Text(
                      '浏览 ${p['views'] ?? 0} · 收藏 ${p['bookmarks'] ?? 0} · 下载 ${p['downloads'] ?? 0}',
                      style: textTheme.labelSmall?.copyWith(color: scheme.onSurfaceVariant),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// 我的：轻量账号与同步卡片。
class PtiloMeView extends StatelessWidget {
  const PtiloMeView({super.key, required this.controller});

  final PtiloWorkspaceController controller;

  @override
  Widget build(BuildContext context) {
    final auth = controller.authStatus;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Card(
          child: ListTile(
            leading: PtiloAvatarImage(
              url: auth?.activeAvatarUrl ?? '',
              name: auth?.activeUserName ?? t.ptilo.guest,
              client: controller.client,
              size: 40,
            ),
            title: Text(
              auth?.authenticated == true
                  ? '${auth!.activeUserName} (@${auth.activeUserAccount})'
                  : t.ptilo.not_signed_in_to_pixiv,
            ),
            trailing: FilledButton.tonal(
              onPressed: controller.triggerCloudSync,
              child: Text(t.ptilo.cloud_sync),
            ),
          ),
        ),
      ],
    );
  }
}

/// 1:1 对齐原版 `PtiloDownloadsPage.kt`（`18_downloads.png`）：
/// 顶部三联汇总卡 + Rust `download.summarize_queue` 过滤统计 + 任务卡片/画廊视图 + 模板迁移。
class PtiloDownloadsView extends StatefulWidget {
  const PtiloDownloadsView({
    super.key,
    required this.controller,
    this.showBackButton = false,
    this.onBack,
  });

  final PtiloWorkspaceController controller;
  final bool showBackButton;
  final VoidCallback? onBack;

  @override
  State<PtiloDownloadsView> createState() => _PtiloDownloadsViewState();
}

class _PtiloDownloadsViewState extends State<PtiloDownloadsView> {
  late final TextEditingController _templateController;
  final Set<String> _selectedTaskIds = <String>{};
  int _filterIndex = 0;
  int _viewMode = 0;
  bool _showTemplateEditor = false;
  ({int running, int completed, int failed, Set<String> filteredIds})? _rustSummary;
  int _lastQueueSig = -1;

  @override
  void initState() {
    super.initState();
    _templateController = TextEditingController(text: widget.controller.downloadPathTemplate);
  }

  @override
  void dispose() {
    _templateController.dispose();
    super.dispose();
  }

  Future<void> _syncQueueFromRust() async {
    final tasks = widget.controller.downloadTasks;
    final stateFilter = switch (_filterIndex) {
      1 => 'running',
      2 => 'completed',
      3 => 'failed',
      _ => 'all',
    };
    final sig = Object.hash(stateFilter, Object.hashAll([for (final t in tasks) Object.hash(t.taskId, t.status)]));
    if (sig == _lastQueueSig) return;
    _lastQueueSig = sig;
    try {
      final res = await widget.controller.client.summarizeDownloadQueueRust(
        stateFilter: stateFilter,
        tasks: [
          for (final t in tasks)
            {
              'taskId': t.taskId,
              'workId': t.workId,
              'title': t.title,
              'status': t.status,
              'totalBytes': t.totalBytes,
              'outputPath': t.outputPath,
            },
        ],
      );
      final ids = (res['filteredTaskIds'] as List<Object?>? ?? const []).whereType<String>().toSet();
      if (!mounted) return;
      setState(() {
        _rustSummary = (
          running: (res['running'] as num?)?.toInt() ?? 0,
          completed: (res['completed'] as num?)?.toInt() ?? 0,
          failed: (res['failed'] as num?)?.toInt() ?? 0,
          filteredIds: ids,
        );
      });
    } catch (_) {
      // Loopback fallback handled synchronously in build().
    }
  }

  @override
  Widget build(BuildContext context) {
    _syncQueueFromRust();
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final width = VenireViewportScope.widthOf(context);
    final isPhone = width < 600;
    final padH = isPhone ? 12.0 : 24.0;

    final tasks = c.downloadTasks;
    final runningCount = _rustSummary?.running ??
        tasks.where((t) => t.status == 'downloading' || t.status == 'queued' || t.status == 'running' || t.status == 'paused').length;
    final completedCount = _rustSummary?.completed ?? tasks.where((t) => t.status == 'completed').length;
    final failedCount = _rustSummary?.failed ?? tasks.where((t) => t.status == 'failed' || t.status == 'cancelled').length;

    final filteredTasks = _rustSummary != null
        ? [for (final t in tasks) if (_rustSummary!.filteredIds.contains(t.taskId)) t]
        : switch (_filterIndex) {
            1 => tasks.where((t) => t.status == 'downloading' || t.status == 'queued' || t.status == 'running' || t.status == 'paused').toList(),
            2 => tasks.where((t) => t.status == 'completed').toList(),
            3 => tasks.where((t) => t.status == 'failed' || t.status == 'cancelled').toList(),
            _ => tasks,
          };

    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 1080),
        child: ListView(
          key: const ValueKey('ptilo_downloads_page'),
          padding: EdgeInsets.fromLTRB(padH, 16, padH, isPhone ? 110 : 40),
          children: [
            Row(
              children: [
                if (widget.showBackButton && widget.onBack != null) ...[
                  IconButton.filledTonal(
                    onPressed: widget.onBack,
                    icon: const Icon(Icons.arrow_back_rounded, size: 18),
                    tooltip: t.ptilo.back,
                  ),
                  const SizedBox(width: 8),
                ],
                M3EShapeContainer(
                  kind: M3EShapeKind.softBurst,
                  width: 14,
                  height: 14,
                  color: scheme.primary,
                  child: const SizedBox.shrink(),
                ),
                const SizedBox(width: 8),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text('下载中心', style: textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(color: scheme.secondaryContainer, borderRadius: BorderRadius.circular(999)),
                          child: Text(
                            '${filteredTasks.length}/${tasks.length}',
                            style: textTheme.labelSmall?.copyWith(color: scheme.onSecondaryContainer, fontWeight: FontWeight.w700),
                          ),
                        ),
                      ],
                    ),
                    Text(t.ptilo.download_center_reversible_template_migration, style: textTheme.labelSmall?.copyWith(color: scheme.onSurfaceVariant)),
                  ],
                ),
                const Spacer(),
                if (!isPhone) ...[
                  ptiloConnectedTabScope(
                    context,
                    child: M3EButtonGroup(
                      type: M3EButtonGroupType.connected,
                      size: ptiloConnectedTabSize,
                      style: M3EButtonStyle.tonal,
                      selectedIndex: _viewMode,
                      selectionRequired: true,
                      onSelectedIndexChanged: (idx) {
                        if (idx != null) setState(() => _viewMode = idx);
                      },
                      actions: const [M3EButtonGroupAction(label: Text('任务卡片')), M3EButtonGroupAction(label: Text('作品画廊'))],
                    ),
                  ),
                  const SizedBox(width: 8),
                ],
                IconButton.filledTonal(onPressed: c.hydrateFromBackend, icon: const Icon(Icons.refresh_rounded, size: 18), tooltip: t.ptilo.refresh),
                const SizedBox(width: 6),
                if (failedCount > 0 && !isPhone) ...[
                  FilledButton.tonalIcon(
                    onPressed: c.hydrateFromBackend,
                    style: FilledButton.styleFrom(backgroundColor: scheme.errorContainer, foregroundColor: scheme.onErrorContainer, shape: const StadiumBorder()),
                    icon: const Icon(Icons.restart_alt_rounded, size: 16),
                    label: const Text('全部重试'),
                  ),
                  const SizedBox(width: 6),
                ],
                FilledButton.tonalIcon(
                  key: const ValueKey('downloads_batch_novel_merge_btn'),
                  onPressed: () {
                    final selectedTasks = _selectedTaskIds.isEmpty ? tasks : tasks.where((t) => _selectedTaskIds.contains(t.taskId)).toList(growable: false);
                    final items = [
                      for (final task in selectedTasks)
                        PtiloNovelMergeItem(id: '${task.workId}', title: task.title, authorName: t.ptilo.unknown_author, content: task.outputPath),
                    ];
                    showPtiloNovelMergeStudioSheet(context, items: items, client: c.client);
                  },
                  style: FilledButton.styleFrom(shape: const StadiumBorder()),
                  icon: const Icon(Icons.folder_rounded, size: 16),
                  label: Text(isPhone ? '目录' : '打开下载目录'),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: PtiloDownloadMetricCard(
                    label: '进行中',
                    value: runningCount,
                    bg: scheme.primaryContainer,
                    fg: scheme.onPrimaryContainer,
                    selected: _filterIndex == 1,
                    onTap: () => setState(() {
                      _filterIndex = _filterIndex == 1 ? 0 : 1;
                      _lastQueueSig = -1;
                    }),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: PtiloDownloadMetricCard(
                    label: '已完成',
                    value: completedCount,
                    bg: scheme.secondaryContainer,
                    fg: scheme.onSecondaryContainer,
                    selected: _filterIndex == 2,
                    onTap: () => setState(() {
                      _filterIndex = _filterIndex == 2 ? 0 : 2;
                      _lastQueueSig = -1;
                    }),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: PtiloDownloadMetricCard(
                    label: isPhone ? t.ptilo.failed : '失败 / 取消',
                    value: failedCount,
                    bg: scheme.errorContainer,
                    fg: scheme.onErrorContainer,
                    selected: _filterIndex == 3,
                    onTap: () => setState(() {
                      _filterIndex = _filterIndex == 3 ? 0 : 3;
                      _lastQueueSig = -1;
                    }),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: ptiloConnectedTabScope(
                      context,
                      child: M3EButtonGroup(
                        type: M3EButtonGroupType.connected,
                        size: ptiloConnectedTabSize,
                        style: M3EButtonStyle.tonal,
                        selectedIndex: _filterIndex,
                        selectionRequired: true,
                        onSelectedIndexChanged: (idx) {
                          if (idx != null) {
                            setState(() {
                              _filterIndex = idx;
                              _lastQueueSig = -1;
                            });
                          }
                        },
                        actions: [
                          M3EButtonGroupAction(label: Text('${t.ptilo.all} (${tasks.length})')),
                          M3EButtonGroupAction(label: Text('进行中 ($runningCount)')),
                          M3EButtonGroupAction(label: Text('已完成 ($completedCount)')),
                          M3EButtonGroupAction(label: Text('${t.ptilo.failed} ($failedCount)')),
                        ],
                      ),
                    ),
                  ),
                ),
                IconButton(
                  tooltip: t.ptilo.downloadpathplanner_path_template,
                  onPressed: () => setState(() => _showTemplateEditor = !_showTemplateEditor),
                  icon: const Icon(Icons.tune_rounded, size: 18),
                ),
              ],
            ),
            if (_showTemplateEditor) ...[
              const SizedBox(height: 8),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _templateController,
                          decoration: InputDecoration(isDense: true, labelText: t.ptilo.downloadpathplanner_path_template, border: const OutlineInputBorder()),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton.tonal(
                        onPressed: () => c.updateDownloadPathTemplate(_templateController.text),
                        child: Text(t.ptilo.apply_template),
                      ),
                      if (c.previousPathTemplate != null) ...[
                        const SizedBox(width: 6),
                        OutlinedButton(
                          onPressed: () {
                            c.rollbackDownloadPathTemplate();
                            _templateController.text = c.downloadPathTemplate;
                          },
                          child: Text(t.ptilo.rollback),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ],
            const SizedBox(height: 12),
            if (filteredTasks.isEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Center(child: Text(t.ptilo.no_download_tasks_yet_tap_download_original_on_an_artwork_card_or_detail_page)),
                ),
              )
            else
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: filteredTasks.length,
                gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: isPhone ? 1 : 2,
                  crossAxisSpacing: 12,
                  mainAxisSpacing: 10,
                  mainAxisExtent: 146,
                ),
                itemBuilder: (context, idx) {
                  final task = filteredTasks[idx];
                  return PtiloDownloadTaskCard(
                    task: task,
                    onTogglePause: () => c.togglePauseDownload(task.taskId),
                    onCancel: () => c.cancelDownload(task.taskId),
                    onRetry: c.hydrateFromBackend,
                  );
                },
              ),
          ],
        ),
      ),
    );
  }
}
