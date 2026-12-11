import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';

import 'venire_detail_media_mode.dart';
import 'venire_detail_thumbnail_strip.dart';

/// 侧栏详情多图区：在面板内部切页，不再依赖外部 dock。
///
/// - 选中页由本组件持有，tabs ↔ strip 切换时保持不变；
/// - 底座复用 `CenteredMediaCarousel`（关闭其内置缩略条）；
/// - strip 模式使用 [VenireDetailThumbnailStrip]（移植自 CMP，可按
///   [thumbnailSettings] 自定义）；
/// - tabs 模式用 SDK `TabBar`（可滚动），不手搓控件；
/// - 键盘左右切页；标签与无障碍文案由宿主通过 [pageLabel] 提供（宿主走 slang）。
class VenireDetailMediaView extends StatefulWidget {
  const VenireDetailMediaView({
    super.key,
    required this.config,
    required this.pageCount,
    required this.pageBuilder,
    required this.pageLabel,
    this.initialPage = 0,
    this.onPageChanged,
    this.onOpenPage,
    this.thumbnailSettings = const VenireThumbnailBarSettings(),
    this.thumbnailBuilder,
    this.onOpenAllPages,
    this.onOpenCustomization,
    this.indicatorSemanticsLabel,
    this.customizeTooltip,
    this.outsideTabsBuilder,
  });

  final VenireSideDetailConfig config;
  final int pageCount;
  final Widget Function(BuildContext context, int index, bool active)
  pageBuilder;

  /// 页签文字与语义标签，例如 `context.t.ptilo.detail_page(n: i + 1)`。
  final String Function(int index) pageLabel;
  final int initialPage;
  final ValueChanged<int>? onPageChanged;

  /// 点击聚焦页：进入 `VenireImageReaderHost` 阅读器由宿主处理。
  final ValueChanged<int>? onOpenPage;

  /// 缩略条外观（纯值对象，持久化由宿主负责）。
  final VenireThumbnailBarSettings thumbnailSettings;

  /// 缩略图内容；为空时缩略条显示页码。
  final Widget Function(BuildContext context, int index)? thumbnailBuilder;

  /// 点击页码角标：展开全部页面（宿主负责弹出网格）。
  final VoidCallback? onOpenAllPages;

  /// 长按角标或点自定义按钮：宿主弹出外观自定义面板。
  final VoidCallback? onOpenCustomization;
  final String Function(int active, int total)? indicatorSemanticsLabel;
  final String? customizeTooltip;

  /// `tabsPlacement == outside` 时：宿主把标签栏摆到详情页合适区域。
  /// 参数 `tabs` 为已绑定选中状态的标签栏；为空时置于图片下方。
  final Widget Function(BuildContext context, Widget media, Widget tabs)?
  outsideTabsBuilder;

  @override
  State<VenireDetailMediaView> createState() => _VenireDetailMediaViewState();
}

class _VenireDetailMediaViewState extends State<VenireDetailMediaView>
    with TickerProviderStateMixin {
  late int _page;
  final FocusNode _focus = FocusNode(debugLabel: "venire_side_detail_media");
  TabController? _tabs;

  int get _count => widget.pageCount.clamp(1, 200);

  @override
  void initState() {
    super.initState();
    _page = widget.initialPage.clamp(0, _count - 1);
    _syncTabController();
  }

  @override
  void didUpdateWidget(covariant VenireDetailMediaView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pageCount != widget.pageCount) {
      _page = _page.clamp(0, _count - 1);
      _syncTabController();
    }
  }

  void _syncTabController() {
    _tabs?.dispose();
    _tabs = _count > 1
        ? (TabController(length: _count, initialIndex: _page, vsync: this)
            ..addListener(() {
              final i = _tabs!.index;
              if (!_tabs!.indexIsChanging) _select(i);
            }))
        : null;
  }

  void _select(int index) {
    final i = index.clamp(0, _count - 1);
    if (i == _page) return;
    setState(() => _page = i);
    if (_tabs != null && _tabs!.index != i) {
      final reduce = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
      _tabs!.animateTo(i, duration: reduce ? Duration.zero : null);
    }
    widget.onPageChanged?.call(i);
  }

  KeyEventResult _onKey(FocusNode _, KeyEvent e) {
    if (e is! KeyDownEvent || _count <= 1) return KeyEventResult.ignored;
    if (e.logicalKey == LogicalKeyboardKey.arrowLeft) {
      _select(_page - 1);
      return KeyEventResult.handled;
    }
    if (e.logicalKey == LogicalKeyboardKey.arrowRight) {
      _select(_page + 1);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  Widget _withCounter(BuildContext context, Widget child) {
    if (_count <= 1) return child;
    final scheme = Theme.of(context).colorScheme;
    return Stack(
      children: [
        Positioned.fill(child: child),
        Positioned(
          top: 10,
          right: 14,
          child: IgnorePointer(
            child: ExcludeSemantics(
              child: DecoratedBox(
                key: const ValueKey('venire_side_detail_page_counter'),
                decoration: ShapeDecoration(
                  color: scheme.surfaceContainerHigh.withValues(alpha: 0.82),
                  shape: const StadiumBorder(),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  child: Text(
                    '${_page + 1}/$_count',
                    style: Theme.of(context).textTheme.labelMedium,
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  /// 宿主未提供缩略图时：把页面内容缩放裁剪为缩略图（恢复旧内置缩略条效果）。
  Widget _defaultThumbnail(BuildContext context, int index) => IgnorePointer(
    child: ExcludeSemantics(
      child: FittedBox(
        fit: BoxFit.cover,
        clipBehavior: Clip.hardEdge,
        child: SizedBox.square(
          dimension: 240,
          child: widget.pageBuilder(context, index, false),
        ),
      ),
    ),
  );

  /// 宿主未接管「展开全部」时：包内默认弹出全部页面网格，点选即切页。
  Future<void> _showAllPages(BuildContext context) async {
    final picked = await showModalBottomSheet<int>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      useSafeArea: true,
      builder: (sheetCtx) => SizedBox(
        height: MediaQuery.sizeOf(sheetCtx).height * 0.7,
        child: GridView.builder(
          key: const ValueKey('venire_side_detail_all_pages_grid'),
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
            maxCrossAxisExtent: 160,
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
          ),
          itemCount: _count,
          itemBuilder: (ctx, i) {
            final scheme = Theme.of(ctx).colorScheme;
            final selected = i == _page;
            return Semantics(
              button: true,
              selected: selected,
              label: widget.pageLabel(i),
              child: Material(
                clipBehavior: Clip.antiAlias,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(
                    color: selected ? scheme.primary : scheme.outlineVariant,
                    width: selected ? 2 : 1,
                  ),
                ),
                child: InkWell(
                  key: ValueKey('venire_side_detail_all_pages_$i'),
                  onTap: () => Navigator.of(sheetCtx).pop(i),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      (widget.thumbnailBuilder ?? _defaultThumbnail)(ctx, i),
                      Positioned(
                        right: 6,
                        bottom: 6,
                        child: DecoratedBox(
                          decoration: ShapeDecoration(
                            color: scheme.surfaceContainerHigh.withValues(
                              alpha: 0.82,
                            ),
                            shape: const StadiumBorder(),
                          ),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            child: Text(
                              '${i + 1}',
                              style: Theme.of(ctx).textTheme.labelSmall,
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
        ),
      ),
    );
    if (picked != null && mounted) _select(picked);
  }

  @override
  void dispose() {
    _tabs?.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, box) {
        final mode = resolveVenireDetailMediaMode(
          widget.config,
          width: box.maxWidth,
          count: _count,
        );
        final carousel = CenteredMediaCarousel(
          key: const ValueKey('venire_side_detail_carousel'),
          pageCount: _count,
          initialPage: _page,
          activePage: _page,
          focusBeforeOpen: true,
          showThumbnailStrip: false,
          onPageChanged: _select,
          onPageTap: widget.onOpenPage,
          pageBuilder: (ctx, i, active) => Semantics(
            label: widget.pageLabel(i),
            selected: active,
            child: widget.pageBuilder(ctx, i, active),
          ),
        );
        final Widget body;
        if (mode == VenireDetailMediaMode.tabs &&
            _tabs != null &&
            widget.config.tabsPlacement == VenireDetailTabsPlacement.outside) {
          final tabs = TabBar(
            key: const ValueKey('venire_side_detail_tabs'),
            controller: _tabs,
            isScrollable: true,
            tabAlignment: TabAlignment.start,
            tabs: [
              for (var i = 0; i < _count; i++) Tab(text: widget.pageLabel(i)),
            ],
          );
          final media = _withCounter(context, carousel);
          final custom = widget.outsideTabsBuilder;
          body = custom != null
              ? custom(context, media, tabs)
              : Column(
                  children: [
                    Expanded(child: media),
                    const SizedBox(height: 8),
                    tabs,
                  ],
                );
        } else if (mode == VenireDetailMediaMode.tabs && _tabs != null) {
          // 标签融合进媒体组件：以半透明胶囊叠加在画布顶部，不额外占一行。
          final scheme = Theme.of(context).colorScheme;
          body = Stack(
            children: [
              Positioned.fill(child: carousel),
              Positioned(
                top: 8,
                left: 12,
                right: 12,
                child: Align(
                  alignment: Alignment.topLeft,
                  child: DecoratedBox(
                    key: const ValueKey('venire_side_detail_tabs_overlay'),
                    decoration: ShapeDecoration(
                      color: scheme.surfaceContainerHigh.withValues(
                        alpha: 0.82,
                      ),
                      shape: const StadiumBorder(),
                    ),
                    child: TabBar(
                      key: const ValueKey('venire_side_detail_tabs'),
                      controller: _tabs,
                      isScrollable: true,
                      tabAlignment: TabAlignment.start,
                      dividerColor: Colors.transparent,
                      indicatorSize: TabBarIndicatorSize.label,
                      labelPadding: const EdgeInsets.symmetric(
                        horizontal: 12,
                      ),
                      tabs: [
                        for (var i = 0; i < _count; i++)
                          Tab(height: 34, text: widget.pageLabel(i)),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          );
        } else if (mode == VenireDetailMediaMode.strip && _count > 1) {
          // 角标已在缩略条内显示时，不再叠加右上角计数，避免重复。
          final stage = widget.thumbnailSettings.showPageIndicator
              ? carousel
              : _withCounter(context, carousel);
          body = Column(
            children: [
              Expanded(child: stage),
              const SizedBox(height: 8),
              Center(
                child: VenireDetailThumbnailStrip(
                  pageCount: _count,
                  activePage: _page,
                  onSelectPage: _select,
                  settings: widget.thumbnailSettings,
                  thumbnailBuilder:
                      widget.thumbnailBuilder ?? _defaultThumbnail,
                  pageLabel: widget.pageLabel,
                  indicatorSemanticsLabel: widget.indicatorSemanticsLabel,
                  customizeTooltip: widget.customizeTooltip,
                  onOpenAllPages:
                      widget.onOpenAllPages ?? () => _showAllPages(context),
                  onOpenCustomization: widget.onOpenCustomization,
                ),
              ),
            ],
          );
        } else {
          body = _withCounter(context, carousel);
        }
        return Material(
          type: MaterialType.transparency,
          child: Focus(
            focusNode: _focus,
            autofocus: true,
            onKeyEvent: _onKey,
            child: Listener(
              onPointerDown: (_) => _focus.requestFocus(),
              child: body,
            ),
          ),
        );
      },
    );
  }
}
