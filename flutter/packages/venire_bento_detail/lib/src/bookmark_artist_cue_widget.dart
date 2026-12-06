import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bookmark_artist_cue.dart';

/// 1:1 对齐 Ptilo `PtiloBookmarkArtistAnchor` 的 Flutter 实现：
/// - 不改变收藏按钮自身占位，杜绝瀑布流重排；
/// - 仅「未收藏 → 已收藏」时播放心形弹性缩放（0.80 → 1.24 → 1.0）并弹出画师快跳胶囊；
/// - 3.2s 自动收回（底部 2dp 进度条），桌面端悬停暂停倒计时，移出后 800ms 宽限收回。
/// - 胶囊几何对齐 Kotlin `resolveBookmarkArtistPlacement`：START_ATTACHED 贴合按钮左侧，
///   左侧空间不足自动翻到按钮正上方；ABOVE_CENTER 悬于按钮正上方、顶部不足翻下方；
///   全局统一 8px 边距夹取。胶囊经 OverlayPortal 挂载到顶层，绝不参与卡片布局。
class BookmarkArtistAnchor extends StatefulWidget {
  const BookmarkArtistAnchor({
    super.key,
    required this.store,
    required this.sourceKey,
    required this.workId,
    required this.artistName,
    required this.bookmarked,
    required this.onToggleBookmark,
    required this.onOpenArtist,
    this.placement = BookmarkArtistCuePlacement.startAttached,
  });

  final BookmarkArtistCueStore store;
  final String sourceKey;
  final String workId;
  final String artistName;
  final bool bookmarked;
  final VoidCallback onToggleBookmark;
  final VoidCallback onOpenArtist;
  final BookmarkArtistCuePlacement placement;

  @override
  State<BookmarkArtistAnchor> createState() => _BookmarkArtistAnchorState();
}

class _BookmarkArtistAnchorState extends State<BookmarkArtistAnchor>
    with TickerProviderStateMixin {
  final GlobalKey _buttonKey = GlobalKey();
  final OverlayPortalController _overlayController = OverlayPortalController();

  late final AnimationController _heartController;
  late final Animation<double> _heartScale;
  late final AnimationController _countdownController;

  bool _hovered = false;
  bool _wasHovered = false;
  Timer? _graceTimer;

  @override
  void initState() {
    super.initState();
    _heartController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 260),
    );
    _heartScale = TweenSequence<double>([
      TweenSequenceItem(tween: Tween(begin: 1.0, end: 0.80), weight: 20),
      TweenSequenceItem(tween: Tween(begin: 0.80, end: 1.24), weight: 40),
      TweenSequenceItem(tween: Tween(begin: 1.24, end: 1.0), weight: 40),
    ]).animate(CurvedAnimation(parent: _heartController, curve: Curves.easeOut));

    _countdownController =
        AnimationController(
          vsync: this,
          duration: kBookmarkArtistCueDuration,
          value: 1.0,
        )..addStatusListener((status) {
          if (status == AnimationStatus.dismissed) {
            widget.store.dismiss(widget.sourceKey);
          }
        });

    widget.store.addListener(_syncOverlay);
  }

  @override
  void didUpdateWidget(covariant BookmarkArtistAnchor oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.bookmarked && oldWidget.bookmarked) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) widget.store.dismiss(widget.sourceKey);
      });
    } else if (widget.bookmarked && !oldWidget.bookmarked) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _syncOverlay();
      });
    }
  }

  void _syncOverlay() {
    final active =
        widget.bookmarked &&
        widget.store.isActive(widget.sourceKey, widget.workId);
    if (active) {
      if (!_overlayController.isShowing) {
        _wasHovered = false;
        _hovered = false;
        _overlayController.show();
      }
      _startOrResumeCountdown(reset: true);
    } else {
      _graceTimer?.cancel();
      if (_overlayController.isShowing) {
        _overlayController.hide();
      }
    }
  }

  void _startOrResumeCountdown({bool reset = false}) {
    _graceTimer?.cancel();
    if (_hovered) {
      _countdownController.stop();
      return;
    }
    if (reset) {
      _countdownController.value = 1.0;
    }
    final duration = _wasHovered
        ? kBookmarkArtistCueHoverGrace
        : Duration(
            milliseconds:
                (kBookmarkArtistCueDuration.inMilliseconds *
                        _countdownController.value)
                    .round()
                    .clamp(200, kBookmarkArtistCueDuration.inMilliseconds),
          );
    _countdownController.duration = duration;
    _countdownController.reverse(from: _countdownController.value);
  }

  void _handleTap() {
    final nextBookmarked = !widget.bookmarked;
    widget.onToggleBookmark();
    if (shouldTriggerBookmarkArtistCue(
      wasBookmarked: widget.bookmarked,
      nowBookmarked: nextBookmarked,
      hasArtistTarget: widget.artistName.isNotEmpty,
    )) {
      _heartController.forward(from: 0);
      widget.store.show(
        sourceKey: widget.sourceKey,
        workId: widget.workId,
        artistName: widget.artistName,
      );
    } else {
      widget.store.dismiss(widget.sourceKey);
    }
  }

  @override
  void dispose() {
    _graceTimer?.cancel();
    widget.store.removeListener(_syncOverlay);
    _heartController.stop();
    _countdownController.stop();
    _heartController.dispose();
    _countdownController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tokens = context.venireTokens;

    return OverlayPortal(
      controller: _overlayController,
      overlayChildBuilder: (context) {
        return _CuePositioner(
          anchorKey: _buttonKey,
          placement: widget.placement,
          gap: widget.placement == BookmarkArtistCuePlacement.aboveCenter
              ? 8
              : 6,
          child: MouseRegion(
            onEnter: (_) {
              _hovered = true;
              _wasHovered = true;
              _countdownController.stop();
            },
            onExit: (_) {
              _hovered = false;
              _startOrResumeCountdown();
            },
            child: Material(
              color: _hovered
                  ? scheme.secondaryContainer
                  : scheme.surfaceContainerHighest,
              elevation: 6,
              shape: StadiumBorder(
                side: BorderSide(
                  color: scheme.tertiary.withValues(alpha: 0.34),
                ),
              ),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: () {
                  widget.store.dismiss(widget.sourceKey);
                  widget.onOpenArtist();
                },
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 196),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 5,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            CircleAvatar(
                              radius: 10,
                              backgroundColor: scheme.primaryContainer,
                              child: Text(
                                widget.artistName.isEmpty
                                    ? '?'
                                    : widget.artistName.substring(0, 1),
                                style: TextStyle(
                                  fontSize: 10,
                                  color: scheme.onPrimaryContainer,
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Flexible(
                              child: Text(
                                widget.artistName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.labelMedium,
                              ),
                            ),
                            const SizedBox(width: 2),
                            Icon(
                              Icons.keyboard_arrow_right_rounded,
                              size: 16,
                              color: scheme.tertiary,
                            ),
                          ],
                        ),
                      ),
                      AnimatedBuilder(
                        animation: _countdownController,
                        builder: (context, _) {
                          return SizedBox(
                            height: 2,
                            child: LinearProgressIndicator(
                              value: _countdownController.value,
                              backgroundColor: scheme.tertiary.withValues(
                                alpha: 0.14,
                              ),
                              color: scheme.tertiary.withValues(alpha: 0.75),
                            ),
                          );
                        },
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
      child: ScaleTransition(
        scale: _heartScale,
        child: IconButton(
          key: _buttonKey,
          icon: Icon(
            widget.bookmarked ? Icons.favorite : Icons.favorite_border,
            size: 18,
            color: widget.bookmarked
                ? const Color(0xFF81D4C2)
                : Colors.white70,
          ),
          tooltip: '收藏（${tokens.styleId} 联体画师胶囊）',
          onPressed: _handleTap,
        ),
      ),
    );
  }
}

/// 1:1 移植 Kotlin `resolveBookmarkArtistPlacement`：胶囊在窗口坐标系内定位，
/// 8px 边距夹取；START_ATTACHED 左侧优先、空间不足翻上方，ABOVE_CENTER 上方优先、翻下方。
class _CuePositioner extends StatefulWidget {
  const _CuePositioner({
    required this.anchorKey,
    required this.placement,
    required this.gap,
    required this.child,
  });

  final GlobalKey anchorKey;
  final BookmarkArtistCuePlacement placement;
  final double gap;
  final Widget child;

  @override
  State<_CuePositioner> createState() => _CuePositionerState();
}

class _CuePositionerState extends State<_CuePositioner> {
  static const double _cueMargin = 8;

  Size? _pillSize;

  void _measurePill(Size size) {
    if (_pillSize == size) return;
    setState(() => _pillSize = size);
  }

  Offset _resolveOffset(Size windowSize) {
    final anchorContext = widget.anchorKey.currentContext;
    if (anchorContext == null) return Offset.zero;
    final anchorBox = anchorContext.findRenderObject() as RenderBox?;
    if (anchorBox == null || !anchorBox.hasSize) return Offset.zero;
    final anchorTopLeft = anchorBox.localToGlobal(Offset.zero);
    final anchorSize = anchorBox.size;

    final pillSize = _pillSize ?? const Size(196, 34);
    final margin = _cueMargin;
    final maxX = (windowSize.width - pillSize.width - margin)
        .clamp(margin, double.infinity);
    final maxY = (windowSize.height - pillSize.height - margin)
        .clamp(margin, double.infinity);

    double x, y;
    if (widget.placement == BookmarkArtistCuePlacement.aboveCenter) {
      x = anchorTopLeft.dx + (anchorSize.width - pillSize.width) / 2;
      final aboveY = anchorTopLeft.dy - pillSize.height - widget.gap;
      y = aboveY >= margin
          ? aboveY
          : anchorTopLeft.dy + anchorSize.height + widget.gap;
    } else {
      final leftX = anchorTopLeft.dx - pillSize.width - widget.gap;
      if (leftX >= margin) {
        x = leftX;
        y = anchorTopLeft.dy + (anchorSize.height - pillSize.height) / 2;
      } else {
        x = anchorTopLeft.dx + (anchorSize.width - pillSize.width) / 2;
        final aboveY = anchorTopLeft.dy - pillSize.height - widget.gap;
        y = aboveY >= margin
            ? aboveY
            : anchorTopLeft.dy + anchorSize.height + widget.gap;
      }
    }
    return Offset(x.clamp(margin, maxX), y.clamp(margin, maxY));
  }

  @override
  Widget build(BuildContext context) {
    // 构建期禁止读取 Overlay 尺寸：改由 LayoutBuilder 在布局阶段提供窗口约束，
    // 此时锚点已完成布局，localToGlobal 结果也稳定。
    return LayoutBuilder(
      builder: (context, constraints) {
        final windowSize = constraints.biggest.isFinite
            ? constraints.biggest
            : MediaQuery.sizeOf(context);
        final offset = _resolveOffset(windowSize);
        return Stack(
          children: [
            Positioned(
              left: offset.dx,
              top: offset.dy,
              child: _PillMeasurer(
                onMeasured: (size) {
                  // 布局完成后修正估位尺寸，避免渲染帧中 setState。
                  WidgetsBinding.instance.addPostFrameCallback((_) {
                    if (mounted) _measurePill(size);
                  });
                },
                child: widget.child,
              ),
            ),
          ],
        );
      },
    );
  }
}

/// 首帧未测量时用名义胶囊尺寸（196×34）估位，布局后修正为真实尺寸。
class _PillMeasurer extends SingleChildRenderObjectWidget {
  const _PillMeasurer({required this.onMeasured, required super.child});

  final ValueChanged<Size> onMeasured;

  @override
  _RenderPillMeasurer createRenderObject(BuildContext context) =>
      _RenderPillMeasurer(onMeasured);
}

class _RenderPillMeasurer extends RenderProxyBox {
  _RenderPillMeasurer(this.onMeasured);

  final ValueChanged<Size> onMeasured;

  @override
  void performLayout() {
    super.performLayout();
    onMeasured(size);
  }
}
