import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bookmark_artist_cue.dart';

/// 1:1 移植 Kotlin `resolveBookmarkArtistPlacement`：
/// 胶囊在目标 Overlay 坐标系内定位，统一 8px 边距夹取；
/// `startAttached` 贴合按钮左侧，左侧空间不足自动翻到正上方（顶部不足翻下方）；
/// `aboveCenter` 悬于按钮正上方，顶部空间不足自动翻到下方。
Offset resolveBookmarkArtistPlacement({
  required Rect anchorBounds,
  required Size popupSize,
  required Size overlaySize,
  required BookmarkArtistCuePlacement placement,
  required double gap,
  double margin = 8.0,
}) {
  if (!overlaySize.isFinite || overlaySize.isEmpty) {
    return Offset.zero;
  }
  final maxX =
      (overlaySize.width - popupSize.width - margin).clamp(margin, double.infinity);
  final maxY =
      (overlaySize.height - popupSize.height - margin).clamp(margin, double.infinity);

  final double x;
  final double y;
  switch (placement) {
    case BookmarkArtistCuePlacement.aboveCenter:
      x = anchorBounds.left + (anchorBounds.width - popupSize.width) / 2;
      final aboveY = anchorBounds.top - popupSize.height - gap;
      y = aboveY >= margin ? aboveY : anchorBounds.bottom + gap;
    case BookmarkArtistCuePlacement.startAttached:
      final leftX = anchorBounds.left - popupSize.width - gap;
      if (leftX >= margin) {
        x = leftX;
        y = anchorBounds.top + (anchorBounds.height - popupSize.height) / 2;
      } else {
        x = anchorBounds.left + (anchorBounds.width - popupSize.width) / 2;
        final aboveY = anchorBounds.top - popupSize.height - gap;
        y = aboveY >= margin ? aboveY : anchorBounds.bottom + gap;
      }
  }

  return Offset(x.clamp(margin, maxX), y.clamp(margin, maxY));
}

/// 1:1 对齐 Ptilo `PtiloBookmarkArtistAnchor` 的 Flutter 实现：
/// - 不改变收藏按钮自身占位，杜绝瀑布流重排；
/// - 仅「未收藏 → 已收藏」时播放心形弹性缩放（0.80 → 1.24 → 1.0）并弹出画师快跳胶囊；
/// - 3.2s 自动收回（底部 2dp 进度条），桌面端悬停暂停倒计时，移出后 800ms 宽限收回；
/// - 胶囊经 `OverlayPortal.overlayChildLayoutBuilder` + `CustomSingleChildLayout`
///   在目标 Overlay 坐标系内首帧精准定位，自动跟随滚动且不参与卡片布局。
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
    this.compact = false,
    this.onReactionHoldStart,
    this.onReactionDragUpdate,
    this.onReactionDragEnd,
    this.onReactionDragCancel,
    this.reactionHoldTimeout,
  });

  final BookmarkArtistCueStore store;
  final String sourceKey;
  final String workId;
  final String artistName;
  final bool bookmarked;
  final VoidCallback onToggleBookmark;
  final VoidCallback onOpenArtist;
  final BookmarkArtistCuePlacement placement;

  /// 紧凑尺寸：按钮收敛到 32dp / 图标 16dp，用于卡片 OVERLAY 浮层的
  /// 窄高度预算（对齐 CMP `PtiloExpressiveBookmarkButton(size = 32.dp)`）。
  final bool compact;

  /// Optional hold/drag reaction wheel callbacks on `[♥]`.
  /// When active, the 3.2s Artist Quick-Jump cue is suppressed to prevent overlay overlap.
  final void Function(BuildContext anchorContext, Offset globalPosition)?
  onReactionHoldStart;
  final void Function(Offset globalPosition)? onReactionDragUpdate;
  final VoidCallback? onReactionDragEnd;
  final VoidCallback? onReactionDragCancel;
  final Duration? reactionHoldTimeout;

  @override
  State<BookmarkArtistAnchor> createState() => _BookmarkArtistAnchorState();
}

class _BookmarkArtistAnchorState extends State<BookmarkArtistAnchor>
    with TickerProviderStateMixin {
  final OverlayPortalController _overlayController = OverlayPortalController();

  late final AnimationController _heartController;
  late final Animation<double> _heartScale;
  late final AnimationController _countdownController;

  bool _hovered = false;
  bool _wasHovered = false;
  bool _reactionHoldActive = false;

  @override
  void initState() {
    super.initState();
    _heartController = AnimationController(
      vsync: this,
      duration: VenireMotion.defaultEffects,
    );
    _heartScale = TweenSequence<double>([
      TweenSequenceItem(tween: Tween(begin: 1.0, end: 0.80), weight: 20),
      TweenSequenceItem(tween: Tween(begin: 0.80, end: 1.24), weight: 40),
      TweenSequenceItem(tween: Tween(begin: 1.24, end: 1.0), weight: 40),
    ]).animate(
      CurvedAnimation(
        parent: _heartController,
        curve: VenireMotion.standardSpatialCurve,
      ),
    );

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
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _syncOverlay();
    });
  }

  @override
  void didUpdateWidget(covariant BookmarkArtistAnchor oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.store != oldWidget.store) {
      oldWidget.store.removeListener(_syncOverlay);
      widget.store.addListener(_syncOverlay);
    }
    final identityChanged =
        widget.store != oldWidget.store ||
        widget.sourceKey != oldWidget.sourceKey ||
        widget.workId != oldWidget.workId;

    if (!widget.bookmarked && oldWidget.bookmarked) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) widget.store.dismiss(widget.sourceKey);
      });
    } else if ((widget.bookmarked && !oldWidget.bookmarked) || identityChanged) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _syncOverlay();
      });
    }
  }

  void _syncOverlay() {
    if (!mounted) return;
    if (SchedulerBinding.instance.schedulerPhase ==
        SchedulerPhase.persistentCallbacks) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _syncOverlay();
      });
      return;
    }

    final active =
        !_reactionHoldActive &&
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
      if (_overlayController.isShowing) {
        _overlayController.hide();
      }
    }
  }

  void _startOrResumeCountdown({bool reset = false}) {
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
    widget.store.removeListener(_syncOverlay);
    _heartController.stop();
    _countdownController.stop();
    _heartController.dispose();
    _countdownController.dispose();
    if (widget.store.isActive(widget.sourceKey, widget.workId)) {
      final store = widget.store;
      final sourceKey = widget.sourceKey;
      final workId = widget.workId;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (store.isActive(sourceKey, workId)) {
          store.dismiss(sourceKey);
        }
      });
    }
    super.dispose();
  }

  Widget _buildCuePill(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final initial = widget.artistName.isEmpty
        ? '?'
        : widget.artistName.characters.first;

    return MouseRegion(
      onEnter: (_) {
        if (mounted) {
          setState(() {
            _hovered = true;
            _wasHovered = true;
          });
        }
        _countdownController.stop();
      },
      onExit: (_) {
        if (mounted) {
          setState(() => _hovered = false);
        }
        _startOrResumeCountdown();
      },
      child: Material(
        color: _hovered
            ? scheme.secondaryContainer
            : scheme.surfaceContainerHighest,
        elevation: 6,
        shape: StadiumBorder(
          side: BorderSide(color: scheme.tertiary.withValues(alpha: 0.34)),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () {
            widget.store.dismiss(widget.sourceKey);
            widget.onOpenArtist();
          },
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 196),
            child: Stack(
              alignment: Alignment.centerLeft,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(6, 5, 9, 7),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      CircleAvatar(
                        radius: 10,
                        backgroundColor: scheme.primaryContainer,
                        child: Text(
                          initial,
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
                      GlyphIcon(AppGlyphs.chevronForward, size: 16, color: scheme.tertiary),
                    ],
                  ),
                ),
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 2,
                  child: ColoredBox(
                    color: scheme.tertiary.withValues(alpha: 0.14),
                    child: AnimatedBuilder(
                      animation: _countdownController,
                      builder: (context, _) {
                        return Align(
                          alignment: Alignment.centerLeft,
                          child: FractionallySizedBox(
                            widthFactor:
                                _countdownController.value.clamp(0.0, 1.0),
                            heightFactor: 1.0,
                            child: ColoredBox(
                              color: scheme.tertiary.withValues(alpha: 0.75),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _wrapReactionTrigger({
    required BuildContext context,
    required Widget child,
  }) {
    if (widget.onReactionHoldStart == null) return child;
    final holdTimeout =
        widget.reactionHoldTimeout ??
        const Duration(milliseconds: 160);
    return RawGestureDetector(
      behavior: HitTestBehavior.translucent,
      gestures: {
        LongPressGestureRecognizer:
            GestureRecognizerFactoryWithHandlers<LongPressGestureRecognizer>(
              () => LongPressGestureRecognizer(duration: holdTimeout),
              (instance) {
                instance.onLongPressStart = (details) {
                  _reactionHoldActive = true;
                  widget.store.dismiss(widget.sourceKey);
                  _syncOverlay();
                  widget.onReactionHoldStart?.call(
                    context,
                    details.globalPosition,
                  );
                };
                instance.onLongPressMoveUpdate = (details) {
                  widget.onReactionDragUpdate?.call(details.globalPosition);
                };
                instance.onLongPressEnd = (_) {
                  _reactionHoldActive = false;
                  widget.onReactionDragEnd?.call();
                };
                instance.onLongPressCancel = () {
                  _reactionHoldActive = false;
                  widget.onReactionDragCancel?.call();
                };
              },
            ),
      },
      child: child,
    );
  }

  @override
  Widget build(BuildContext context) {
    final tokens = context.venireTokens;
    final gap =
        widget.placement == BookmarkArtistCuePlacement.aboveCenter ? 8.0 : 6.0;

    return OverlayPortal.overlayChildLayoutBuilder(
      controller: _overlayController,
      overlayChildBuilder: (overlayContext, info) {
        final anchorBounds = MatrixUtils.transformRect(
          info.childPaintTransform,
          Offset.zero & info.childSize,
        );
        return CustomSingleChildLayout(
          delegate: _BookmarkArtistCueLayoutDelegate(
            anchorBounds: anchorBounds,
            overlaySize: info.overlaySize,
            placement: widget.placement,
            gap: gap,
          ),
          child: _buildCuePill(overlayContext),
        );
      },
      child: ScaleTransition(
        scale: _heartScale,
        child: _wrapReactionTrigger(
          context: context,
          child: IconButton(
            icon: VenireAutoGlyphIcon.fromIconData(widget.bookmarked ? Icons.favorite : Icons.favorite_border, size: widget.compact ? 16 : 18, color: widget.bookmarked
                  ? const Color(0xFF81D4C2)
                  : Colors.white70),
            padding: widget.compact ? EdgeInsets.zero : null,
            constraints: widget.compact
                ? const BoxConstraints.tightFor(width: 32, height: 32)
                : null,
            tooltip: '收藏（${tokens.styleId} 联体画师胶囊）',
            onPressed: _handleTap,
          ),
        ),
      ),
    );
  }
}

class _BookmarkArtistCueLayoutDelegate extends SingleChildLayoutDelegate {
  const _BookmarkArtistCueLayoutDelegate({
    required this.anchorBounds,
    required this.overlaySize,
    required this.placement,
    required this.gap,
  });

  final Rect anchorBounds;
  final Size overlaySize;
  final BookmarkArtistCuePlacement placement;
  final double gap;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) =>
      BoxConstraints.loose(constraints.biggest);

  @override
  Offset getPositionForChild(Size size, Size childSize) =>
      resolveBookmarkArtistPlacement(
        anchorBounds: anchorBounds,
        popupSize: childSize,
        overlaySize: size,
        placement: placement,
        gap: gap,
      );

  @override
  bool shouldRelayout(covariant _BookmarkArtistCueLayoutDelegate oldDelegate) =>
      anchorBounds != oldDelegate.anchorBounds ||
      overlaySize != oldDelegate.overlaySize ||
      placement != oldDelegate.placement ||
      gap != oldDelegate.gap;
}
