import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'creator_profile_filter.dart';
import 'creator_profile_filter_sheet.dart';
import 'creator_profile_identity_controls.dart';

/// 创作者主页（对标 P 站画师页），支持可自定义顶部工作区与视频 / 附件 / 文字帖瀑布流。
///
/// 只依赖 [CreatorCatalogCapability] 与 `venire_design_system` 公共组件；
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
    this.initialWorkspaceConfig,
    this.persistWorkspaceConfig = true,
    this.onBack,
    this.isFavorite,
    this.onToggleFavorite,
    this.pixivUserId,
    this.onOpenPixiv,
    this.onTapCreatorLink,
    this.onProfileLoaded,
  });

  /// 宿主接管顶栏返回（如 Ptilo 气泡只退一级）；为空时回退到 `Navigator.maybePop`。
  final VoidCallback? onBack;
  final bool? isFavorite;
  final VoidCallback? onToggleFavorite;
  final String? pixivUserId;
  final void Function(String? pixivUserId)? onOpenPixiv;
  final void Function(String url)? onTapCreatorLink;
  final void Function(String bio, List<String> urls, List<String> aliases)?
  onProfileLoaded;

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

  final VenireTopWorkspaceConfig? initialWorkspaceConfig;
  final bool persistWorkspaceConfig;

  @override
  State<CreatorProfilePage> createState() => _CreatorProfilePageState();
}

enum _ProfileSection { all, images, video, attachments, text, announcements }

class _CreatorProfilePageState extends State<CreatorProfilePage> {
  static const int _pageSize = 50;
  static const String _workspacePrefsKey =
      'prisma.creator_profile.top_workspace_v1';

  final _scrollController = ScrollController();

  CreatorProfile? _profile;
  Object? _profileError;

  CreatorWorkFilter _filter = CreatorWorkFilter.all;
  CreatorCollectionFilter _localFilter = CreatorCollectionFilter.empty;
  CreatorLayoutMode _layoutMode = CreatorLayoutMode.masonry;
  bool _showAnnouncements = false;
  bool _showProfileCard = true;
  late VenireTopWorkspaceConfig _workspaceConfig;

  final List<MediaWork> _works = [];
  int _nextOffset = 0;
  bool _loading = false;
  bool _hasMore = true;
  Object? _worksError;
  int _generation = 0;

  bool _selectionMode = false;
  final Set<String> _selected = {};
  Set<CreatorRef> _favorites = const {};
  StreamSubscription<Set<CreatorRef>>? _favSub;

  bool get _selecting => _selectionMode || _selected.isNotEmpty;

  bool get _canDownload =>
      widget.onDownloadWorks != null || VenireCreatorPageHost.canDownloadWorks;

  List<MediaWork> get _visibleWorks =>
      applyCreatorCollectionFilter(_works, _localFilter);

  _ProfileSection get _activeSection {
    if (_showAnnouncements) return _ProfileSection.announcements;
    return switch (_filter) {
      CreatorWorkFilter.all => _ProfileSection.all,
      CreatorWorkFilter.images => _ProfileSection.images,
      CreatorWorkFilter.video => _ProfileSection.video,
      CreatorWorkFilter.attachments => _ProfileSection.attachments,
      CreatorWorkFilter.text => _ProfileSection.text,
    };
  }

  @override
  void initState() {
    super.initState();
    _workspaceConfig =
        widget.initialWorkspaceConfig ??
        const VenireTopWorkspaceConfig(
          showInlineSearch: false,
          mergeHeaderRows: true,
          tabDisplayMode: VenireTopWorkspaceTabMode.expanded,
        );
    if (widget.persistWorkspaceConfig &&
        widget.initialWorkspaceConfig == null) {
      unawaited(_loadWorkspaceConfig());
    }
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

  Future<void> _loadWorkspaceConfig() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_workspacePrefsKey);
      if (raw == null || !mounted) return;
      setState(() {
        _workspaceConfig = VenireTopWorkspaceConfig.tryParseJsonString(raw);
      });
    } catch (_) {}
  }

  Future<void> _saveWorkspaceConfig(VenireTopWorkspaceConfig next) async {
    setState(() => _workspaceConfig = next);
    if (!widget.persistWorkspaceConfig) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_workspacePrefsKey, next.toJsonString());
    } catch (_) {}
  }

  Future<void> _loadProfile() async {
    try {
      final p = await widget.catalog.fetchCreator(widget.creator);
      if (!mounted) return;
      setState(() => _profile = p);
      final report = widget.onProfileLoaded;
      if (report != null) {
        final meta = extractCreatorReportMetadata(
          creator: widget.creator,
          profile: p,
        );
        report(meta.bio, meta.urls, meta.aliases);
      }
    } catch (e) {
      if (mounted) setState(() => _profileError = e);
    }
  }

  Future<void> _reloadWorks() async {
    _generation++;
    setState(() {
      _works.clear();
      _selectionMode = false;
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

  void _selectSection(_ProfileSection section) {
    if (section == _ProfileSection.announcements) {
      if (!_showAnnouncements) setState(() => _showAnnouncements = true);
      return;
    }
    final nextFilter = switch (section) {
      _ProfileSection.all => CreatorWorkFilter.all,
      _ProfileSection.images => CreatorWorkFilter.images,
      _ProfileSection.video => CreatorWorkFilter.video,
      _ProfileSection.attachments => CreatorWorkFilter.attachments,
      _ProfileSection.text => CreatorWorkFilter.text,
      _ProfileSection.announcements => _filter,
    };
    if (!_showAnnouncements && _filter == nextFilter) return;
    _filter = nextFilter;
    _showAnnouncements = false;
    _reloadWorks();
  }

  bool _isVideo(MediaWork w) => isCreatorWorkVideo(w);

  int _fileAttachmentCount(MediaWork w) => creatorWorkAttachmentCount(w);

  bool _isTextPost(MediaWork w) => isCreatorWorkTextPost(w);

  void _openWork(BuildContext context, MediaWork w, List<MediaWork> visible) {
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
    widget.onOpenWork(context, w, List.unmodifiable(visible));
  }

  void _toggleSelect(MediaWork w) {
    setState(() {
      _selectionMode = true;
      if (!_selected.remove(w.id)) _selected.add(w.id);
    });
  }

  void _exitSelectionMode() {
    setState(() {
      _selectionMode = false;
      _selected.clear();
    });
  }

  Future<void> _downloadSelectedWorks(
    BuildContext context,
    List<MediaWork> selectedWorks,
  ) async {
    if (selectedWorks.isEmpty) return;
    final hostCb = widget.onDownloadWorks;
    if (hostCb != null) {
      hostCb(context, selectedWorks);
    } else if (VenireCreatorPageHost.canDownloadWorks) {
      await VenireCreatorPageHost.downloadWorks(selectedWorks);
    } else {
      return;
    }
    if (!mounted) return;
    _exitSelectionMode();
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      SnackBar(content: Text('已将 ${selectedWorks.length} 个作品加入下载队列')),
    );
  }

  String get _name =>
      _profile?.effectiveName ?? widget.initialName ?? widget.creator.creatorId;

  String _serviceLabel(String service) {
    for (final s in CreatorArchiveService.values) {
      if (s.name.toLowerCase() == service.toLowerCase()) return s.label;
    }
    return service;
  }

  List<VenireTopWorkspaceTabOption<_ProfileSection>> _buildTabs() {
    final announcements = _profile?.announcements.length ?? 0;
    return [
      VenireTopWorkspaceTabOption<_ProfileSection>(
        key: const ValueKey('creator_profile_filter_all'),
        value: _ProfileSection.all,
        label: CreatorWorkFilter.all.label,
        iconBuilder: (_) =>
            const GlyphIcon(AppGlyphs.dashboard, fill: 1.0, size: 16),
      ),
      VenireTopWorkspaceTabOption<_ProfileSection>(
        key: const ValueKey('creator_profile_filter_images'),
        value: _ProfileSection.images,
        label: CreatorWorkFilter.images.label,
        iconBuilder: (_) => const GlyphIcon(AppGlyphs.palette, size: 16),
      ),
      VenireTopWorkspaceTabOption<_ProfileSection>(
        key: const ValueKey('creator_profile_filter_video'),
        value: _ProfileSection.video,
        label: CreatorWorkFilter.video.label,
        iconBuilder: (_) => const GlyphIcon(AppGlyphs.playCircle, size: 16),
      ),
      VenireTopWorkspaceTabOption<_ProfileSection>(
        key: const ValueKey('creator_profile_filter_attachments'),
        value: _ProfileSection.attachments,
        label: CreatorWorkFilter.attachments.label,
        iconBuilder: (_) => const GlyphIcon(AppGlyphs.attach, size: 16),
      ),
      VenireTopWorkspaceTabOption<_ProfileSection>(
        key: const ValueKey('creator_profile_filter_text'),
        value: _ProfileSection.text,
        label: CreatorWorkFilter.text.label,
        iconBuilder: (_) => const GlyphIcon(AppGlyphs.textShort, size: 16),
      ),
      if (announcements > 0)
        VenireTopWorkspaceTabOption<_ProfileSection>(
          key: const ValueKey('creator_profile_filter_announcements'),
          value: _ProfileSection.announcements,
          label: '公告',
          badgeText: '$announcements',
          iconBuilder: (_) => const GlyphIcon(AppGlyphs.bell, size: 16),
        ),
    ];
  }

  void _openCollectionFilterSheet() {
    final facets = buildCreatorTagFacets(
      profileTags: _profile?.tags ?? const [],
      works: _works,
    );
    showCreatorCollectionFilterSheet(
      context,
      initialFilter: _localFilter,
      title: _name,
      totalCount: _works.length,
      tagFacets: facets,
      onApply: (next) => setState(() {
        _localFilter = next;
        _selected.clear();
      }),
    );
  }

  List<VenireTopWorkspaceActionSpec> _buildActionSpecs(bool isFav) {
    final originUrl = _profile?.url ?? '';
    final resolvedPixivUid = resolveCreatorPixivUserId(
      creator: widget.creator,
      profile: _profile,
      explicitPixivUserId: widget.pixivUserId,
    );
    return [
      if (!_showAnnouncements)
        VenireTopWorkspaceActionSpec(
          id: 'layout',
          key: const ValueKey('creator_profile_layout_mode'),
          label: '布局：${_layoutMode.label}',
          tooltip: '切换布局（当前：${_layoutMode.label}）',
          icon: VenireAutoGlyphIcon.fromIconData(switch (_layoutMode) {
            CreatorLayoutMode.masonry => Icons.dashboard_rounded,
            CreatorLayoutMode.grid => Icons.grid_view_rounded,
            CreatorLayoutMode.stream => Icons.view_stream_rounded,
          }, size: 18),
          onPressed: () => setState(() => _layoutMode = _layoutMode.next),
        ),
      if (!_showAnnouncements)
        VenireTopWorkspaceActionSpec(
          id: 'filter',
          key: const ValueKey('creator_profile_collection_filter'),
          label: _localFilter.isActive
              ? '筛选 (${_localFilter.activeCount})'
              : '筛选作品',
          tooltip: '筛选作品与标签',
          selected: _localFilter.isActive,
          icon: const GlyphIcon(AppGlyphs.sliders, size: 18),
          onPressed: _openCollectionFilterSheet,
        ),
      if (!_showAnnouncements && _canDownload)
        VenireTopWorkspaceActionSpec(
          id: 'select',
          key: const ValueKey('creator_profile_select_mode'),
          label: '多选',
          tooltip: '多选批量操作',
          selected: _selecting,
          enabled: _visibleWorks.isNotEmpty || _selecting,
          icon: const GlyphIcon(AppGlyphs.checklist, size: 18),
          onPressed: _visibleWorks.isEmpty && !_selecting
              ? null
              : () => setState(() {
                  _selectionMode = !_selectionMode;
                  if (!_selectionMode) _selected.clear();
                }),
        ),
      VenireTopWorkspaceActionSpec(
        id: 'favorite',
        key: const ValueKey('creator_profile_favorite'),
        label: isFav ? '取消收藏' : '收藏画师',
        tooltip: isFav ? '取消收藏' : '收藏',
        selected: isFav,
        icon: VenireAutoGlyphIcon.fromIconData(
          isFav ? Icons.star_rounded : Icons.star_outline_rounded,
          size: 18,
        ),
        onPressed:
            widget.onToggleFavorite ??
            () => widget.catalog.toggleFavorite(widget.creator),
      ),
      if (widget.onOpenPixiv != null)
        VenireTopWorkspaceActionSpec(
          id: 'open_pixiv',
          key: const ValueKey('creator_profile_action_pixiv'),
          label: resolvedPixivUid != null ? '跳转 Pixiv' : 'Pixiv 搜作者',
          tooltip: resolvedPixivUid != null
              ? '跳转 Pixiv (UID: $resolvedPixivUid)'
              : '在 Pixiv 搜索该画师',
          selected: resolvedPixivUid != null,
          icon: GlyphIcon(
            resolvedPixivUid != null ? AppGlyphs.pixiv : AppGlyphs.pixivSearch,
            size: 18,
            color: resolvedPixivUid != null
                ? null
                : Theme.of(context).colorScheme.onSurfaceVariant
                      .withValues(alpha: 0.52),
          ),
          onPressed: () => widget.onOpenPixiv!(resolvedPixivUid),
        ),
      if (widget.onOpenLink != null && originUrl.isNotEmpty)
        VenireTopWorkspaceActionSpec(
          id: 'open_origin',
          key: const ValueKey('creator_profile_open_origin'),
          label: '打开原站',
          tooltip: '打开原站',
          icon: const GlyphIcon(AppGlyphs.openExternal, size: 18),
          onPressed: () => widget.onOpenLink!(originUrl),
        ),
      VenireTopWorkspaceActionSpec(
        id: 'refresh',
        key: const ValueKey('creator_profile_refresh'),
        label: '刷新',
        tooltip: '刷新',
        icon: const GlyphIcon(AppGlyphs.refresh, size: 18),
        onPressed: () {
          _loadProfile();
          _reloadWorks();
        },
      ),
      VenireTopWorkspaceActionSpec(
        id: 'profile_card',
        key: const ValueKey('creator_profile_toggle_card'),
        label: _showProfileCard ? '收起画师资料卡' : '展开画师资料卡',
        tooltip: _showProfileCard ? '收起画师资料卡' : '展开画师资料卡',
        selected: _showProfileCard,
        icon: const GlyphIcon(AppGlyphs.account, size: 18),
        defaultPlacement: VenireTopWorkspaceItemPlacement.overflow,
        onPressed: () => setState(() => _showProfileCard = !_showProfileCard),
      ),
    ];
  }

  Future<void> _openTopWorkspaceCustomizer(bool isFav) async {
    final updated = await showVenireTopWorkspaceCustomizer<_ProfileSection>(
      context,
      title: _name,
      initialConfig: _workspaceConfig,
      actionSpecs: _buildActionSpecs(isFav),
      tabs: _buildTabs(),
      initialSelectedTab: _activeSection,
      supportsInlineSearch: false,
    );
    if (updated != null && mounted) {
      await _saveWorkspaceConfig(updated);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isFav = widget.isFavorite ?? _favorites.contains(widget.creator);
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final visibleWorks = _visibleWorks;
    final visibleIds = {for (final w in visibleWorks) w.id};
    final selectedVisibleCount = _selected.where(visibleIds.contains).length;
    final allVisibleSelected =
        visibleWorks.isNotEmpty && selectedVisibleCount == visibleWorks.length;

    return Scaffold(
      backgroundColor: scheme.surface,
      body: VenireTopEdgeRefresh(
        onRefresh: () async {
          unawaited(_loadProfile());
          await _reloadWorks();
        },
        child: CustomScrollView(
          controller: _scrollController,
          slivers: [
            SliverToBoxAdapter(
              child: _selecting
                  ? VenirePageHeader(
                      title: '已选 ${_selected.length} 项',
                      showBack: true,
                      onBack: _exitSelectionMode,
                      backTooltip: '取消选择',
                      actions: [
                        VenirePageHeaderAction(
                          tooltip: allVisibleSelected ? '取消全选' : '全选当前列表',
                          icon: allVisibleSelected
                              ? Icons.deselect_rounded
                              : Icons.select_all_rounded,
                          onPressed: () => setState(() {
                            if (allVisibleSelected) {
                              _selected.removeAll(visibleIds);
                            } else {
                              _selected.addAll(visibleIds);
                            }
                          }),
                        ),
                        if (_canDownload)
                          VenirePageHeaderAction(
                            key: const ValueKey(
                              'creator_profile_bulk_download',
                            ),
                            tooltip: '批量下载',
                            icon: Icons.download_rounded,
                            onPressed: _selected.isEmpty
                                ? null
                                : () => _downloadSelectedWorks(
                                    context,
                                    visibleWorks
                                        .where((w) => _selected.contains(w.id))
                                        .toList(),
                                  ),
                          ),
                      ],
                    )
                  : VenireTopWorkspaceBar<_ProfileSection>(
                      key: const ValueKey('creator_profile_top_workspace'),
                      showBack: widget.onBack != null ? true : null,
                      onBack: widget.onBack,
                      title: _name,
                      subtitle: _serviceLabel(widget.creator.service),
                      config: _workspaceConfig,
                      actionSpecs: _buildActionSpecs(isFav),
                      tabs: _buildTabs(),
                      selectedTab: _activeSection,
                      onTabChanged: _selectSection,
                      onOpenCustomize: () => _openTopWorkspaceCustomizer(isFav),
                    ),
            ),
            if (_showProfileCard)
              SliverToBoxAdapter(child: _buildHeader(context)),
            if (!_showAnnouncements && _localFilter.isActive)
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
                sliver: SliverToBoxAdapter(
                  child: CreatorActiveFilterChips(
                    filter: _localFilter,
                    totalCount: _works.length,
                    filteredCount: visibleWorks.length,
                    onChanged: (next) => setState(() {
                      _localFilter = next;
                      _selected.clear();
                    }),
                  ),
                ),
              ),
            if (_showAnnouncements)
              ..._buildAnnouncementSlivers(context)
            else
              ..._buildWorkSlivers(context, visibleWorks),
            SliverPadding(padding: EdgeInsets.only(bottom: bottomInset + 88)),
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
      padding: const EdgeInsets.fromLTRB(12, 2, 12, 10),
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
            subtitle:
                '${_serviceLabel(widget.creator.service)} · '
                'ID ${widget.creator.creatorId}',
            avatar: VenireCreatorAvatar(
              name: _name,
              imageUrl: p?.avatarUrl ?? '',
              size: 60,
            ),
            banner: (p?.bannerUrl ?? '').isEmpty
                ? null
                : CachedNetworkImage(
                    imageUrl: p!.bannerUrl,
                    fit: BoxFit.cover,
                    memCacheWidth:
                        (MediaQuery.sizeOf(context).width *
                                MediaQuery.devicePixelRatioOf(context))
                            .round(),
                    fadeInDuration: context
                        .venireMotionRole(VenireMotionRole.microEffect)
                        .duration,
                    placeholder: (_, _) =>
                        ColoredBox(color: scheme.surfaceContainerHighest),
                    errorWidget: (_, _, _) =>
                        ColoredBox(color: scheme.surfaceContainerHighest),
                  ),
            badgeLabel: _serviceLabel(widget.creator.service),
            metrics: metrics,
            actions: [
              if (widget.onOpenPixiv != null)
                buildCreatorPixivActionButton(
                  context,
                  pixivUserId: resolveCreatorPixivUserId(
                    creator: widget.creator,
                    profile: p,
                    explicitPixivUserId: widget.pixivUserId,
                  ),
                  onPressed: () => widget.onOpenPixiv!(
                    resolveCreatorPixivUserId(
                      creator: widget.creator,
                      profile: p,
                      explicitPixivUserId: widget.pixivUserId,
                    ),
                  ),
                ),
              if (widget.onOpenLink != null && (p?.url ?? '').isNotEmpty)
                IconButton.filledTonal(
                  tooltip: '打开原站',
                  onPressed: () => widget.onOpenLink!(p!.url),
                  icon: const GlyphIcon(AppGlyphs.openExternal, size: 18),
                ),
            ],
            footer: links.isEmpty
                ? null
                : buildCreatorLinksFooter(
                    context,
                    creator: widget.creator,
                    profile: p,
                    serviceLabel: _serviceLabel,
                    onTapUrl: widget.onTapCreatorLink ?? widget.onOpenLink,
                    onOpenPixiv: widget.onOpenPixiv,
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildWorkCard(
    BuildContext context,
    MediaWork w,
    List<MediaWork> visibleWorks, {
    double? forcedAspectRatio,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final isVideo = _isVideo(w);
    final text = _isTextPost(w);
    final aspectRatio =
        forcedAspectRatio ??
        (text ? 1.4 : (w.aspectRatio > 0 ? w.aspectRatio : 0.78));
    return VenireCreatorWorkCard(
      key: ValueKey(w.id),
      title: w.title,
      subtitle: w.publishedAt == null ? null : _formatDate(w.publishedAt!),
      aspectRatio: aspectRatio,
      pageCount: w.pageCount,
      attachmentCount: _fileAttachmentCount(w),
      isVideo: isVideo,
      selected: _selected.contains(w.id),
      onTap: () => _openWork(context, w, visibleWorks),
      onLongPress: _canDownload ? () => _toggleSelect(w) : null,
      media: text
          ? _TextPreview(text: w.description)
          : w.previewUrl.isEmpty
          ? ColoredBox(
              color: scheme.surfaceContainerHighest,
              child: VenireAutoGlyphIcon.fromIconData(
                isVideo
                    ? Icons.movie_outlined
                    : Icons.insert_drive_file_outlined,
                color: scheme.onSurfaceVariant,
              ),
            )
          : CachedNetworkImage(
              imageUrl: w.previewUrl,
              httpHeaders: w.mediaHeaders,
              fit: BoxFit.cover,
              // 瀑布流卡片约 240 逻辑像素宽，按 DPR 限制解码尺寸。
              memCacheWidth: (240 * MediaQuery.devicePixelRatioOf(context))
                  .round(),
              fadeInDuration: context
                  .venireMotionRole(VenireMotionRole.microEffect)
                  .duration,
              placeholder: (_, _) =>
                  ColoredBox(color: scheme.surfaceContainerHighest),
              errorWidget: (_, _, _) =>
                  ColoredBox(color: scheme.surfaceContainerHighest),
            ),
    );
  }

  List<Widget> _buildWorkSlivers(
    BuildContext context,
    List<MediaWork> visibleWorks,
  ) {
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
            child: VenireEmptyState(
              compact: true,
              icon: Icons.inbox_outlined,
              title: '这里还没有${_filter.label}内容',
            ),
          ),
        )
      else if (!_loading && visibleWorks.isEmpty && _localFilter.isActive)
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: VenireEmptyState(
              compact: true,
              icon: Icons.filter_alt_off_rounded,
              title: '当前筛选条件暂无匹配作品',
              action: TextButton(
                onPressed: () => setState(() {
                  _localFilter = CreatorCollectionFilter.empty;
                  _selected.clear();
                }),
                child: const Text('清除筛选'),
              ),
            ),
          ),
        ),
      if (visibleWorks.isNotEmpty)
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 12),
          sliver: switch (_layoutMode) {
            CreatorLayoutMode.masonry =>
              VenireSliverMasonryGrid<MediaWork>.adaptive(
                items: visibleWorks,
                itemBuilder: (context, w, _) =>
                    _buildWorkCard(context, w, visibleWorks),
              ),
            CreatorLayoutMode.grid => SliverLayoutBuilder(
              builder: (context, constraints) {
                final cols = (constraints.crossAxisExtent / 220).floor().clamp(
                  2,
                  6,
                );
                return SliverGrid.builder(
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: cols,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 1,
                  ),
                  itemCount: visibleWorks.length,
                  itemBuilder: (context, index) => _buildWorkCard(
                    context,
                    visibleWorks[index],
                    visibleWorks,
                    forcedAspectRatio: 1.0,
                  ),
                );
              },
            ),
            CreatorLayoutMode.stream => SliverList.separated(
              itemCount: visibleWorks.length,
              separatorBuilder: (_, _) => const SizedBox(height: 10),
              itemBuilder: (context, index) => Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 680),
                  child: _buildWorkCard(
                    context,
                    visibleWorks[index],
                    visibleWorks,
                  ),
                ),
              ),
            ),
          },
        ),
      if (_loading)
        const SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Center(child: M3ELoadingIndicator()),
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
            return VenireSurfaceCard(
              padding: const EdgeInsets.all(12),
              pressFeedback: false,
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
            );
          },
        ),
      ),
    ];
  }

  void _showTextPost(BuildContext context, MediaWork w) {
    final links = _extractUrls(w.description);
    VenireAdaptiveSheet.show<void>(
      context: context,
      fitsContent: false,
      builder: (context, controller) => ListView(
        controller: controller,
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
        children: [
          Text(
            w.title,
            style: Theme.of(context).textTheme.titleMedium
                ?.copyWith(fontWeight: FontWeight.w700),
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
                    avatar: const GlyphIcon(AppGlyphs.link, size: 16),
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
          style: Theme.of(context).textTheme.bodySmall
              ?.copyWith(color: scheme.onSecondaryContainer),
        ),
      ),
    );
  }
}
