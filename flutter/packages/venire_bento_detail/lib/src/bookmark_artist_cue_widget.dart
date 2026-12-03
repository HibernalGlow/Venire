import 'dart:async';

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bookmark_artist_cue.dart';

/// 1:1 对齐 Ptilo `PtiloBookmarkArtistAnchor` 的 Flutter 实现：
/// - 不改变收藏按钮自身占位，杜绝瀑布流重排；
/// - 仅「未收藏 → 已收藏」时播放心形弹性缩放（0.80 → 1.24 → 1.0）并弹出画师快跳胶囊；
/// - 3.2s 自动收回（底部 2dp 进度条），桌面端悬停暂停倒计时，移出后 800ms 宽限收回。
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
  final LayerLink _layerLink = LayerLink();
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
    final targetAnchor = widget.placement == BookmarkArtistCuePlacement.aboveCenter
        ? Alignment.topCenter
        : Alignment.centerLeft;
    final followerAnchor =
        widget.placement == BookmarkArtistCuePlacement.aboveCenter
        ? Alignment.bottomCenter
        : Alignment.centerRight;
    final offset = widget.placement == BookmarkArtistCuePlacement.aboveCenter
        ? const Offset(0, -8)
        : const Offset(-6, 0);

    return OverlayPortal(
      controller: _overlayController,
      overlayChildBuilder: (context) {
        return CompositedTransformFollower(
          link: _layerLink,
          showWhenUnlinked: false,
          targetAnchor: targetAnchor,
          followerAnchor: followerAnchor,
          offset: offset,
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
      child: CompositedTransformTarget(
        link: _layerLink,
        child: ScaleTransition(
          scale: _heartScale,
          child: IconButton(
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
      ),
    );
  }
}
