import 'package:flutter/material.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_ai_compare_viewer.dart';
import 'ptilo_detail_comments_pane.dart';
import 'ptilo_detail_illust_modes.dart';
import 'ptilo_detail_novel_inspector.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_detail_spherical_cap.dart';
import 'ptilo_extra_dialogs.dart';
import 'ptilo_feature_dialogs.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 主工作区实时详情宿主：将全部 18 种 CMP 详情形态（46a-d 侧栏停靠/悬浮、47a-c 悬浮居中三画幅、
/// 47d 圆顶展开、47e 球冠空间、48a-b 小说详情）直接接入主工作区点击链路，支持无刷新实时切换。
class PtiloLiveDetailHost extends StatefulWidget {
  const PtiloLiveDetailHost({
    super.key,
    required this.artwork,
    required this.controller,
    required this.isPhone,
    required this.initialPage,
    required this.background,
    required this.onClose,
    required this.onOpenArtwork,
    required this.onOpenTagSearch,
    this.onSearchTagFromMenu,
    required this.onHandoffToRossi,
    required this.onHandoffNovel,
    this.settingsStore,
  });

  final PtiloArtworkItem artwork;
  final PtiloWorkspaceController controller;
  final bool isPhone;
  final int initialPage;
  final Widget background;
  final VoidCallback onClose;
  final void Function(PtiloArtworkItem art, {int page}) onOpenArtwork;
  final ValueChanged<String> onOpenTagSearch;
  final ValueChanged<String>? onSearchTagFromMenu;
  final void Function(PtiloArtworkItem art, {int page}) onHandoffToRossi;
  final Future<void> Function({
    required String novelId,
    required String title,
    required String contentText,
    String? authorName,
    String? seriesId,
    String? seriesTitle,
  })
  onHandoffNovel;
  final PtiloSettingsStore? settingsStore;

  @override
  State<PtiloLiveDetailHost> createState() => _PtiloLiveDetailHostState();
}

class _PtiloLiveDetailHostState extends State<PtiloLiveDetailHost> {
  final TextEditingController _commentController = TextEditingController();

  late PtiloDetailPresentationStyle _presentationStyle;
  PtiloDetailSidebarSide _sidebarSide = PtiloDetailSidebarSide.right;
  bool _sidebarPinned = true;
  double _sidebarWidth = 420;
  PtiloDetailContentLayout _contentLayout = PtiloDetailContentLayout.classic;
  bool _showFullComments = false;

  @override
  void initState() {
    super.initState();
    _presentationStyle = widget.isPhone
        ? PtiloDetailPresentationStyle.floatingCenter
        : PtiloDetailPresentationStyle.sidePanel;
    final savedWidth = widget.settingsStore?.doubleValue(
      'detail.sidebarWidth',
      420.0,
    );
    if (savedWidth != null && savedWidth >= 280.0 && savedWidth <= 820.0) {
      _sidebarWidth = savedWidth;
    }
    widget.controller.loadArtworkDetailExtras(widget.artwork);
  }

  @override
  void didUpdateWidget(covariant PtiloLiveDetailHost oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.artwork.id != widget.artwork.id) {
      _showFullComments = false;
      widget.controller.loadArtworkDetailExtras(widget.artwork);
    }
    if (oldWidget.isPhone != widget.isPhone && widget.isPhone) {
      if (_presentationStyle == PtiloDetailPresentationStyle.sidePanel) {
        _presentationStyle = PtiloDetailPresentationStyle.floatingCenter;
      }
    }
  }

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  PtiloDetailPlacement get _effectivePlacement {
    if (widget.isPhone) {
      return _presentationStyle == PtiloDetailPresentationStyle.domeSheet
          ? PtiloDetailPlacement.dome
          : PtiloDetailPlacement.center;
    }
    return switch (_presentationStyle) {
      PtiloDetailPresentationStyle.sidePanel => switch ((
        _sidebarSide,
        _sidebarPinned,
      )) {
        (PtiloDetailSidebarSide.right, true) =>
          PtiloDetailPlacement.dockedRight,
        (PtiloDetailSidebarSide.left, true) => PtiloDetailPlacement.dockedLeft,
        (PtiloDetailSidebarSide.right, false) =>
          PtiloDetailPlacement.floatingRight,
        (PtiloDetailSidebarSide.left, false) =>
          PtiloDetailPlacement.floatingLeft,
      },
      PtiloDetailPresentationStyle.floatingCenter =>
        PtiloDetailPlacement.center,
      PtiloDetailPresentationStyle.domeSheet => PtiloDetailPlacement.dome,
    };
  }

  void _handleChangeStyle(
    PtiloDetailPresentationStyle style,
    PtiloDetailSidebarSide side,
  ) {
    setState(() {
      _presentationStyle = style;
      _sidebarSide = side;
    });
  }

  List<VenireMoreMenuItem> _buildMoreMenuItems(BuildContext context) => [
    VenireMoreMenuItem(
      icon: Icons.menu_book_rounded,
      label:
          t.ptilo.hand_off_to_the_rossi_reader_for_lossless_full_screen_viewing,
      onPressed: () => _handleMoreAction('handoff_rossi'),
    ),
    VenireMoreMenuItem(
      icon: Icons.public_rounded,
      label: '切换球冠空间视图',
      onPressed: () => _handleMoreAction('spherical_cap'),
    ),
    VenireMoreMenuItem(
      icon: Icons.subtitles_rounded,
      label: '弹幕数据源与过滤抽屉',
      onPressed: () => _handleMoreAction('danmaku_control'),
    ),
    VenireMoreMenuItem(
      icon: Icons.compare_rounded,
      label: 'AI 增强分屏对比',
      onPressed: () => _handleMoreAction('ai_compare'),
    ),
    VenireMoreMenuItem(
      icon: Icons.image_search_rounded,
      label: '以图搜图 (SauceNAO / IQDB)',
      onPressed: () => _handleMoreAction('reverse_search'),
    ),
    VenireMoreMenuItem(
      icon: Icons.close_rounded,
      label: '关闭作品详情',
      dividerBefore: true,
      onPressed: () => _handleMoreAction('close_detail'),
    ),
  ];

  void _handleMoreAction(String action) {
    final c = widget.controller;
    final art = widget.artwork;
    final detail = c.detailCache[art.id];
    final pageUrls = (detail != null && detail.pageUrls.isNotEmpty)
        ? detail.pageUrls
        : art.resolvedMediaUrls;
    switch (action) {
      case 'handoff_rossi':
        widget.onHandoffToRossi(art, page: widget.initialPage);
      case 'spherical_cap':
        setState(
          () => _contentLayout =
              _contentLayout == PtiloDetailContentLayout.sphericalCap
              ? PtiloDetailContentLayout.classic
              : PtiloDetailContentLayout.sphericalCap,
        );
      case 'danmaku_control':
        showPtiloDanmakuControlSheet(context, c);
      case 'ai_compare':
        final url = pageUrls.isNotEmpty ? pageUrls.first : art.previewUrl;
        showPtiloAiCompareDialog(
          context,
          title: art.displayTitle(c.translationStyle, c.translationEnabled),
          originalUrl: url,
          enhancedUrl: url,
          client: c.client,
          fallbackTopColor: art.topColor,
          fallbackBottomColor: art.bottomColor,
        );
      case 'reverse_search':
        showPtiloReverseSearchDialog(
          context,
          artworkTitle: art.title,
          imageUrl: art.previewUrl,
        );
      case 'close_detail':
        widget.onClose();
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final art = widget.artwork;
    final detail = c.detailCache[art.id];
    final pageUrls = (detail != null && detail.pageUrls.isNotEmpty)
        ? detail.pageUrls
        : art.resolvedMediaUrls;
    final totalPages = pageUrls.isNotEmpty ? pageUrls.length : art.pageCount;
    final comments = c.commentsCache[art.id] ?? const <PtiloIllustComment>[];
    final localComments = c.customCommentsByWorkId[art.id] ?? const <String>[];
    final related = c.relatedCache[art.id] ??
        PtiloWorkspaceController.catalog
            .where((e) => e.id != art.id)
            .toList(growable: false);

    // 47e 球冠空间视图（正交覆盖全屏宇宙舞台）
    if (art.mediaType != PtiloMediaLens.novel &&
        _contentLayout == PtiloDetailContentLayout.sphericalCap) {
      return PtiloSphericalCapInspector(
        artwork: art,
        controller: c,
        isPhone: widget.isPhone,
        activePage: widget.initialPage,
        totalPages: totalPages,
        comments: comments,
        related: related,
        presentationStyle: _presentationStyle,
        sidebarSide: _sidebarSide,
        onChangeStyle: (style, side) {
          setState(() {
            _presentationStyle = style;
            _sidebarSide = side;
            _contentLayout = PtiloDetailContentLayout.classic;
          });
        },
        onSwitchToClassic: () =>
            setState(() => _contentLayout = PtiloDetailContentLayout.classic),
        onSelectArtwork: (item) => widget.onOpenArtwork(item),
        onTapTag: widget.onOpenTagSearch,
        onOpenArtist: () {
          widget.onClose();
          c.openArtistBubble(art.artistId, art.artistName);
        },
        onOpenReader: () =>
            widget.onHandoffToRossi(art, page: widget.initialPage),
        onClose: widget.onClose,
      );
    }

    final Widget detailPane;
    if (_showFullComments) {
      detailPane = Material(
        color: Theme.of(context).colorScheme.surfaceContainerLow,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: PtiloDetailFullCommentsPane(
            comments: comments,
            localComments: localComments,
            commentController: _commentController,
            client: c.client,
            onBack: () => setState(() => _showFullComments = false),
            onSendComment: () {
              final text = _commentController.text.trim();
              if (text.isEmpty) return;
              c.addComment(art.id, text);
              _commentController.clear();
            },
          ),
        ),
      );
    } else if (art.mediaType == PtiloMediaLens.novel) {
      detailPane = PtiloNovelInspectorPane(
        novel: art,
        controller: c,
        presentationStyle: _presentationStyle,
        sidebarSide: _sidebarSide,
        isPhone: widget.isPhone,
        onChangeStyle: _handleChangeStyle,
        onStartReading: () => widget.onHandoffNovel(
          novelId: art.id,
          title: art.title,
          contentText: art.caption.isNotEmpty ? art.caption : art.title,
          authorName: art.artistName,
          seriesTitle: art.seriesTitle,
        ),
        onOpenArtist: () {
          widget.onClose();
          c.openArtistBubble(art.artistId, art.artistName);
        },
        onTapTag: widget.onOpenTagSearch,
        onToggleBookmark: () => c.toggleBookmark(art),
        onClose: widget.onClose,
        comments: comments,
      );
    } else {
      detailPane = PtiloIllustInspectorPane(
        artwork: art,
        controller: c,
        presentationStyle: _presentationStyle,
        sidebarSide: _sidebarSide,
        sidebarPinned: _sidebarPinned,
        isPhone: widget.isPhone,
        initialPage: widget.initialPage,
        onChangeStyle: _handleChangeStyle,
        onTogglePinned: () => setState(() => _sidebarPinned = !_sidebarPinned),
        onClose: widget.onClose,
        onOpenArtwork: (item) => widget.onOpenArtwork(item),
        onOpenArtist: () {
          widget.onClose();
          c.openArtistBubble(art.artistId, art.artistName);
        },
        onOpenTagSearch: widget.onOpenTagSearch,
        onSearchTagFromMenu: widget.onSearchTagFromMenu,
        onOpenReader: (page) => widget.onHandoffToRossi(art, page: page),
        onSwitchSpherical: () => setState(
          () => _contentLayout = PtiloDetailContentLayout.sphericalCap,
        ),
        onOpenFullComments: () => setState(() => _showFullComments = true),
        moreMenuItemsBuilder: _buildMoreMenuItems,
      );
    }

    return PtiloDetailOverlayHost(
      placement: _effectivePlacement,
      isPhone: widget.isPhone,
      sidebarWidth: _sidebarWidth,
      onResizeSidebarDelta: (delta) => setState(
        () => _sidebarWidth = (_sidebarWidth + delta).clamp(280.0, 820.0),
      ),
      onResizeSidebarEnd: () => widget.settingsStore?.setValue(
        'detail.sidebarWidth',
        _sidebarWidth.round(),
      ),
      onClose: widget.onClose,
      background: widget.background,
      detail: detailPane,
    );
  }
}
