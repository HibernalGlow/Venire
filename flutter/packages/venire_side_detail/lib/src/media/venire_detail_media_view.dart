import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';

import 'venire_detail_media_mode.dart';

/// 侧栏详情多图区：在面板内部切页，不再依赖外部 dock。
///
/// - 选中页由本组件持有，tabs ↔ strip 切换时保持不变；
/// - 底座复用 `CenteredMediaCarousel`（strip 模式即其内置缩略条）；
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
          showThumbnailStrip: mode == VenireDetailMediaMode.strip,
          onPageChanged: _select,
          onPageTap: widget.onOpenPage,
          pageBuilder: (ctx, i, active) => Semantics(
            label: widget.pageLabel(i),
            selected: active,
            child: widget.pageBuilder(ctx, i, active),
          ),
        );
        final body = (mode == VenireDetailMediaMode.tabs && _tabs != null)
            ? Column(
                children: [
                  TabBar(
                    key: const ValueKey('venire_side_detail_tabs'),
                    controller: _tabs,
                    isScrollable: true,
                    tabAlignment: TabAlignment.start,
                    tabs: [
                      for (var i = 0; i < _count; i++)
                        Tab(text: widget.pageLabel(i)),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Expanded(child: _withCounter(context, carousel)),
                ],
              )
            : _withCounter(context, carousel);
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
