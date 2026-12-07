import 'package:flutter/material.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_ai_compare_viewer.dart';
import 'ptilo_detail_comments_pane.dart';
import 'ptilo_detail_illust_modes.dart';
import 'ptilo_detail_novel_inspector.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_extra_dialogs.dart';
import 'ptilo_feature_dialogs.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

class PtiloLiveDetailHost extends StatefulWidget {
  const PtiloLiveDetailHost({
    super.key,
    required this.artwork,
    required this.controller,
    required this.isPhone,
    required this.initialPage,
    required this.background,
    required this.onClose,
    this.onPinToBubble,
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
  final VoidCallback? onPinToBubble;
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
  bool _showFullComments = false;
  late int _activePage;

  @override
  void initState() {
    super.initState();
    _activePage = widget.initialPage;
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
    _loadDetail();
  }

  @override
  void didUpdateWidget(covariant PtiloLiveDetailHost oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.artwork.id != widget.artwork.id ||
        oldWidget.artwork.sourceId != widget.artwork.sourceId) {
      _showFullComments = false;
      _activePage = widget.initialPage;
      _commentController.clear();
      _loadDetail();
    }
    if (oldWidget.isPhone != widget.isPhone && widget.isPhone) {
      if (_presentationStyle == PtiloDetailPresentationStyle.sidePanel) {
        _presentationStyle = PtiloDetailPresentationStyle.floatingCenter;
      }
    }
  }

  void _loadDetail() {
    final artwork = widget.artwork;
    final controller = widget.controller;
    controller.loadArtworkDetailExtras(artwork);
    if (artwork.sourceId == 'pixiv' &&
        artwork.mediaType != PtiloMediaLens.novel &&
        !controller.artistIllustsCache.containsKey(artwork.artistId)) {
      controller.loadArtistWorkspace(artwork.artistId);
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
    if (widget.onPinToBubble != null)
      VenireMoreMenuItem(
        icon: Icons.picture_in_picture_alt_rounded,
        label: widget.artwork.mediaType == PtiloMediaLens.novel
            ? '挂入阅读气泡栏'
            : '转为悬浮气泡',
        onPressed: widget.onPinToBubble!,
      ),
    VenireMoreMenuItem(
      icon: Icons.menu_book_rounded,
      label:
          t.ptilo.hand_off_to_the_rossi_reader_for_lossless_full_screen_viewing,
      onPressed: () => _handleMoreAction('handoff_rossi'),
    ),
    VenireMoreMenuItem(
      icon: Icons.subtitles_rounded,
      label: context.t.ptilo.detail_danmaku,
      onPressed: () => _handleMoreAction('danmaku_control'),
    ),
    VenireMoreMenuItem(
      icon: Icons.compare_rounded,
      label: context.t.ptilo.detail_ai_compare,
      onPressed: () => _handleMoreAction('ai_compare'),
    ),
    VenireMoreMenuItem(
      icon: Icons.image_search_rounded,
      label: context.t.ptilo.detail_reverse_search,
      onPressed: () => _handleMoreAction('reverse_search'),
    ),
    VenireMoreMenuItem(
      icon: Icons.close_rounded,
      label: context.t.ptilo.detail_close,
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
        widget.onHandoffToRossi(art, page: _activePage);
      case 'danmaku_control':
        showPtiloDanmakuControlSheet(context, c);
      case 'ai_compare':
        final url = _activePage < pageUrls.length
            ? pageUrls[_activePage]
            : art.previewUrl;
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
    final comments = c.commentsCache[art.id] ?? const <PtiloIllustComment>[];
    final localComments = c.customCommentsByWorkId[art.id] ?? const <String>[];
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
        onPinToBubble: widget.onPinToBubble,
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
        initialPage: _activePage,
        onPageChanged: (page) => _activePage = page,
        onChangeStyle: _handleChangeStyle,
        onTogglePinned: () => setState(() => _sidebarPinned = !_sidebarPinned),
        onPinToBubble: widget.onPinToBubble,
        onClose: widget.onClose,
        onOpenArtwork: (item) => widget.onOpenArtwork(item),
        onOpenArtist: () {
          widget.onClose();
          c.openArtistBubble(art.artistId, art.artistName);
        },
        onOpenTagSearch: widget.onOpenTagSearch,
        onSearchTagFromMenu: widget.onSearchTagFromMenu,
        onOpenReader: (page) => widget.onHandoffToRossi(art, page: page),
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
