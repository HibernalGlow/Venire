import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

/// 创作者主页（对标 P 站画师页），针对创作者归档站点优化视频 / 附件 / 文字帖。
///
/// 只依赖 [CreatorCatalogCapability] 与 venire_design_system；
/// 打开作品、播放视频、外链等动作通过回调交给宿主（Rossi / 外链兜底）。
class CreatorProfilePage extends StatefulWidget {
  const CreatorProfilePage({
    super.key,
    required this.catalog,
    required this.creator,
    required this.onOpenWork,
    this.initialName,
    this.onPlayVideo,
    this.onOpenLink,
    this.onDownloadWorks,
  });

  final CreatorCatalogCapability catalog;
  final CreatorRef creator;
  final String? initialName;

  /// 图集 / 漫画：交给 Rossi 阅读器（OpenMediaRequest）。
  final void Function(BuildContext context, MediaWork work, List<MediaWork> all)
  onOpenWork;

  /// 视频帖：为空时回退到 [onOpenWork]。
  final void Function(BuildContext context, MediaWork work)? onPlayVideo;

  /// 原站链接 / 关联账号 / 网盘链接。
  final void Function(String url)? onOpenLink;

  /// 长按多选后的批量下载。
  final void Function(BuildContext context, List<MediaWork> works)?
  onDownloadWorks;

  @override
  State<CreatorProfilePage> createState() => _CreatorProfilePageState();
}

class _CreatorProfilePageState extends State<CreatorProfilePage> {
  static const int _pageSize = 50;

  final _scrollController = ScrollController();

  CreatorProfile? _profile;
  Object? _profileError;

  CreatorWorkFilter _filter = CreatorWorkFilter.all;
  bool _showAnnouncements = false;
  final List<MediaWork> _works = [];
  int _nextOffset = 0;
  bool _loading = false;
  bool _hasMore = true;
  Object? _worksError;
  int _generation = 0;

  final Set<String> _selected = {};
  Set<CreatorRef> _favorites = const {};
  StreamSubscription<Set<CreatorRef>>? _favSub;

  bool get _selecting => _selected.isNotEmpty;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
    _favSub = widget.catalog.watchFavorites().listen((next) {
      if (mounted) setState(() => _favorites = next);
    });
    _loadProfile();
    _reloadWorks();
  }

  @override
  void dispose() {
    _favSub?.cancel();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _loadProfile() async {
    try {
      final p = await widget.catalog.fetchCreator(widget.creator);
      if (mounted) setState(() => _profile = p);
    } catch (e) {
      if (mounted) setState(() => _profileError = e);
    }
  }

  Future<void> _reloadWorks() async {
    _generation++;
    setState(() {
      _works.clear();
      _selected.clear();
      _nextOffset = 0;
      _hasMore = true;
      _worksError = null;
    });
    await _loadMore();
  }

  Future<void> _loadMore() async {
    if (_loading || !_hasMore || _showAnnouncements) return;
    final gen = _generation;
    setState(() => _loading = true);
    try {
      // 过滤后的页可能很少，连续拉取直到有结果或到底，避免空白页。
      var added = 0;
      while (added == 0 && _hasMore) {
        final page = await widget.catalog.fetchWorks(
          widget.creator,
          offset: _nextOffset,
          filter: _filter,
        );
        if (!mounted || gen != _generation) return;
        _nextOffset += _pageSize;
        _hasMore = page.hasMore;
        _works.addAll(page.items);
        added += page.items.length;
      }
      if (mounted) setState(() {});
    } catch (e) {
      if (mounted && gen == _generation) setState(() => _worksError = e);
    } finally {
      if (mounted && gen == _generation) setState(() => _loading = false);
    }
  }

  void _onScroll() {
    final pos = _scrollController.position;
    if (pos.pixels >= pos.maxScrollExtent - 800) _loadMore();
  }

  void _setFilter(CreatorWorkFilter f) {
    if (!_showAnnouncements && _filter == f) return;
    _filter = f;
    _showAnnouncements = false;
    _reloadWorks();
  }

  bool _isVideo(MediaWork w) =>
      w.kind == MediaWorkKind.audioVideo ||
      w.attachments.any((a) => a.kind == 'video');

  int _fileAttachmentCount(MediaWork w) => w.attachments
      .where((a) => a.kind != 'photo' && a.kind != 'gif')
      .length;

  bool _isTextPost(MediaWork w) =>
      w.previewUrl.isEmpty &&
      w.originalUrl.isEmpty &&
      w.description.trim().isNotEmpty;

  void _openWork(BuildContext context, MediaWork w) {
    if (_selecting) {
      _toggleSelect(w);
      return;
    }
    if (_isVideo(w) && widget.onPlayVideo != null) {
      widget.onPlayVideo!(context, w);
      return;
    }
    if (_isTextPost(w)) {
      _showTextPost(context, w);
      return;
    }
    widget.onOpenWork(context, w, List.unmodifiable(_works));
  }

  void _toggleSelect(MediaWork w) {
    setState(() {
      if (!_selected.remove(w.id)) _selected.add(w.id);
    });
  }

  String get _name =>
      _profile?.effectiveName ?? widget.initialName ?? widget.creator.creatorId;

  String _serviceLabel(String service) {
    for (final s in CreatorArchiveService.values) {
      if (s.name.toLowerCase() == service.toLowerCase()) return s.label;
    }
    return service;
  }

  @override
  Widget build(BuildContext context) {
    final isFav = _favorites.contains(widget.creator);
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return Scaffold(
      appBar: AppBar(
        title: Text(
          _selecting ? '已选 ${_selected.length} 项' : _name,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        leading: _selecting
            ? IconButton(
                tooltip: '取消选择',
                onPressed: () => setState(_selected.clear),
                icon: const Icon(Icons.close_rounded),
              )
            : null,
        actions: [
          if (_selecting && widget.onDownloadWorks != null)
            IconButton(
              key: const ValueKey('creator_profile_bulk_download'),
              tooltip: '批量下载',
              onPressed: () => widget.onDownloadWorks!(
                context,
                _works.where((w) => _selected.contains(w.id)).toList(),
              ),
              icon: const Icon(Icons.download_rounded),
            ),
          if (!_selecting)
            IconButton(
              key: const ValueKey('creator_profile_favorite'),
              tooltip: isFav ? '取消收藏' : '收藏',
              onPressed: () => widget.catalog.toggleFavorite(widget.creator),
              icon: Icon(
                isFav ? Icons.star_rounded : Icons.star_outline_rounded,
              ),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          unawaited(_loadProfile());
          await _reloadWorks();
        },
        child: CustomScrollView(
          controller: _scrollController,
          slivers: [
            SliverToBoxAdapter(child: _buildHeader(context)),
            SliverToBoxAdapter(child: _buildFilterBar(context)),
            if (_showAnnouncements)
              ..._buildAnnouncementSlivers(context)
            else
              ..._buildWorkSlivers(context),
            SliverPadding(
              padding: EdgeInsets.only(bottom: bottomInset + 104),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    final p = _profile;
    final scheme = Theme.of(context).colorScheme;
    final metrics = <({String label, bool highlighted})>[
      if (p?.postCount != null) (label: '${p!.postCount} 帖', highlighted: true),
      if (p?.updatedAt != null)
        (label: '更新 ${_formatDate(p!.updatedAt!)}', highlighted: false),
      if (p != null && p.tags.isNotEmpty)
        (label: '${p.tags.length} 个标签', highlighted: false),
    ];
    final links = p?.links ?? const <SourceCreatorLink>[];
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 8,
        children: [
          if (_profileError != null && p == null)
            VenireStatusBanner(
              title: '画师资料加载失败',
              subtitle: '$_profileError',
              icon: Icons.error_outline_rounded,
              tone: VenireTone.error,
              action: TextButton(
                onPressed: _loadProfile,
                child: const Text('重试'),
              ),
            ),
          VenireCreatorHeaderCard(
            name: _name,
            subtitle: '${_serviceLabel(widget.creator.service)} · '
                'ID ${widget.creator.creatorId}',
            avatar: VenireCreatorAvatar(
              name: _name,
              imageUrl: p?.avatarUrl ?? '',
              size: 60,
            ),
            banner: (p?.bannerUrl ?? '').isEmpty
                ? null
                : Image.network(
                    p!.bannerUrl,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) =>
                        ColoredBox(color: scheme.surfaceContainerHighest),
                  ),
            badgeLabel: _serviceLabel(widget.creator.service),
            metrics: metrics,
            actions: [
              if (widget.onOpenLink != null && (p?.url ?? '').isNotEmpty)
                IconButton.filledTonal(
                  tooltip: '打开原站',
                  onPressed: () => widget.onOpenLink!(p!.url),
                  icon: const Icon(Icons.open_in_new_rounded, size: 18),
                ),
            ],
            footer: links.isEmpty
                ? null
                : Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final l in links)
                        VenireBadge(
                          label: '${_serviceLabel(l.service)} · ${l.name}',
                          icon: Icons.link_rounded,
                          tone: VenireTone.secondary,
                        ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterBar(BuildContext context) {
    final announcements = _profile?.announcements.length ?? 0;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
      child: Row(
        spacing: 6,
        children: [
          for (final f in CreatorWorkFilter.values)
            VenireSelectablePill(
              key: ValueKey('creator_profile_filter_${f.name}'),
              selected: !_showAnnouncements && _filter == f,
              label: f.label,
              icon: switch (f) {
                CreatorWorkFilter.all => Icons.grid_view_rounded,
                CreatorWorkFilter.images => Icons.palette_outlined,
                CreatorWorkFilter.video => Icons.videocam_outlined,
                CreatorWorkFilter.attachments => Icons.attach_file_rounded,
                CreatorWorkFilter.text => Icons.notes_rounded,
              },
              onTap: () => _setFilter(f),
            ),
          if (announcements > 0)
            VenireSelectablePill(
              key: const ValueKey('creator_profile_filter_announcements'),
              selected: _showAnnouncements,
              label: '公告 $announcements',
              icon: Icons.campaign_outlined,
              onTap: () => setState(() => _showAnnouncements = true),
            ),
        ],
      ),
    );
  }

  List<Widget> _buildWorkSlivers(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return [
      if (_worksError != null && _works.isEmpty)
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: VenireStatusBanner(
              title: '作品加载失败',
              subtitle: '$_worksError',
              icon: Icons.error_outline_rounded,
              tone: VenireTone.error,
              action: TextButton(
                onPressed: _reloadWorks,
                child: const Text('重试'),
              ),
            ),
          ),
        )
      else if (!_loading && _works.isEmpty)
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: VenireStatusBanner(
              title: '这里还没有${_filter.label}内容',
              icon: Icons.inbox_outlined,
              tone: VenireTone.neutral,
            ),
          ),
        ),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        sliver: VenireSliverMasonryGrid<MediaWork>.adaptive(
          items: _works,
          itemBuilder: (context, w, _) {
            final isVideo = _isVideo(w);
            final text = _isTextPost(w);
            return VenireCreatorWorkCard(
              key: ValueKey(w.id),
              title: w.title,
              subtitle: w.publishedAt == null
                  ? null
                  : _formatDate(w.publishedAt!),
              aspectRatio: text
                  ? 1.4
                  : (w.aspectRatio > 0 ? w.aspectRatio : 0.78),
              pageCount: w.pageCount,
              attachmentCount: _fileAttachmentCount(w),
              isVideo: isVideo,
              selected: _selected.contains(w.id),
              onTap: () => _openWork(context, w),
              onLongPress: widget.onDownloadWorks == null
                  ? null
                  : () => _toggleSelect(w),
              media: text
                  ? _TextPreview(text: w.description)
                  : w.previewUrl.isEmpty
                  ? ColoredBox(
                      color: scheme.surfaceContainerHighest,
                      child: Icon(
                        isVideo
                            ? Icons.movie_outlined
                            : Icons.insert_drive_file_outlined,
                        color: scheme.onSurfaceVariant,
                      ),
                    )
                  : Image.network(
                      w.previewUrl,
                      fit: BoxFit.cover,
                      errorBuilder: (_, _, _) =>
                          ColoredBox(color: scheme.surfaceContainerHighest),
                    ),
            );
          },
        ),
      ),
      if (_loading)
        const SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Center(child: CircularProgressIndicator()),
          ),
        ),
    ];
  }

  List<Widget> _buildAnnouncementSlivers(BuildContext context) {
    final theme = Theme.of(context);
    final items = _profile?.announcements ?? const [];
    return [
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        sliver: SliverList.separated(
          itemCount: items.length,
          separatorBuilder: (_, _) => const SizedBox(height: 8),
          itemBuilder: (context, i) {
            final a = items[i];
            return Card.filled(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 6,
                  children: [
                    if (a.addedAt != null)
                      Text(
                        _formatDate(a.addedAt!),
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    SelectionArea(child: Text(a.content)),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    ];
  }

  void _showTextPost(BuildContext context, MediaWork w) {
    final links = _extractUrls(w.description);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.7,
        builder: (context, controller) => ListView(
          controller: controller,
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
          children: [
            Text(
              w.title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 12),
            SelectionArea(child: Text(w.description)),
            if (links.isNotEmpty && widget.onOpenLink != null) ...[
              const SizedBox(height: 12),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final url in links)
                    ActionChip(
                      avatar: const Icon(Icons.link_rounded, size: 16),
                      label: Text(
                        Uri.tryParse(url)?.host ?? url,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      onPressed: () => widget.onOpenLink!(url),
                    ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }

  static final RegExp _urlPattern = RegExp(r'https?://[^\s<>"]+');

  static List<String> _extractUrls(String text) => _urlPattern
      .allMatches(text)
      .map((m) => m.group(0)!.replaceAll(RegExp(r'[.,)]+$'), ''))
      .toSet()
      .toList(growable: false);

  static String _formatDate(DateTime d) {
    final diff = DateTime.now().difference(d);
    if (!diff.isNegative && diff.inHours < 1) return '刚刚';
    if (!diff.isNegative && diff.inHours < 24) return '${diff.inHours} 小时前';
    if (!diff.isNegative && diff.inDays < 7) return '${diff.inDays} 天前';
    String two(int v) => v.toString().padLeft(2, '0');
    return '${d.year}-${two(d.month)}-${two(d.day)}';
  }
}

class _TextPreview extends StatelessWidget {
  const _TextPreview({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return ColoredBox(
      color: scheme.secondaryContainer,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Text(
          text.trim(),
          maxLines: 6,
          overflow: TextOverflow.fade,
          style: Theme.of(context).textTheme.bodySmall?.copyWith(
            color: scheme.onSecondaryContainer,
          ),
        ),
      ),
    );
  }
}
