import 'dart:math' as math;

import 'package:flutter/gestures.dart';
// VenireTheme and its hosts still use Flutter SDK ThemeData.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../motion/venire_motion_role.dart';

/// Formats a 0.0–10.0 rating (`"8.6"`, full 10 as `"10"`); `null` stays `null`.
String? formatVenireRating(double? rating) {
  if (rating == null || !rating.isFinite) return null;
  final tenths = (rating.clamp(0.0, 10.0) * 10.0).round();
  if (tenths >= 100) return '10';
  return '${tenths ~/ 10}.${tenths % 10}';
}

/// Snaps a raw score into `[0.0, 10.0]` in `0.1` increments.
double snapVenireRating(double raw) {
  if (!raw.isFinite) return 0.0;
  return (raw.clamp(0.0, 10.0) * 10.0).round() / 10.0;
}

/// Maps a local vertical coordinate (`0` = top = `10.0`, `height` = bottom = `0.0`).
double venireRatingAtVertical(double localY, double height) {
  if (height <= 0) return 0.0;
  return snapVenireRating((1.0 - localY / height) * 10.0);
}

/// Maps a local horizontal coordinate (`0` = left = `0.0`, `width` = right = `10.0`).
double venireRatingAtHorizontal(double localX, double width) {
  if (width <= 0) return 0.0;
  return snapVenireRating((localX / width) * 10.0);
}

bool _isReducedMotion(BuildContext context) =>
    MediaQuery.disableAnimationsOf(context) ||
    context.venireMotionRole(VenireMotionRole.microEffect).isInstant;

RRect _capsuleRRect(Rect rect) => RRect.fromRectAndRadius(
  rect,
  Radius.circular(math.min(rect.width, rect.height) / 2),
);

/// Shared capsule bar painter with Yoin-style two-tone split tabular label.
class VenireRatingBarPainter extends CustomPainter {
  const VenireRatingBarPainter({
    required this.fraction,
    required this.vertical,
    required this.trackColor,
    required this.fillColor,
    required this.label,
    required this.labelAlpha,
    required this.labelStyle,
    required this.trackLabelColor,
    required this.fillLabelColor,
    required this.textDirection,
    required this.textScaler,
  });

  final double fraction;
  final bool vertical;
  final Color trackColor;
  final Color fillColor;
  final String label;
  final double labelAlpha;
  final TextStyle labelStyle;
  final Color trackLabelColor;
  final Color fillLabelColor;
  final TextDirection textDirection;
  final TextScaler textScaler;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final f = fraction.clamp(0.0, 1.0);
    final trackRect = Offset.zero & size;
    final trackRRect = _capsuleRRect(trackRect);
    canvas.drawRRect(trackRRect, Paint()..color = trackColor);

    Path? fillPath;
    if (f > 0) {
      final fillRect = vertical
          ? Rect.fromLTWH(
              0,
              size.height * (1.0 - f),
              size.width,
              size.height * f,
            )
          : Rect.fromLTWH(0, 0, size.width * f, size.height);
      final rawFill = Path()..addRRect(_capsuleRRect(fillRect));
      final extent = vertical ? fillRect.height : fillRect.width;
      final cross = vertical ? size.width : size.height;
      fillPath = extent >= cross
          ? rawFill
          : Path.combine(
              PathOperation.intersect,
              Path()..addRRect(trackRRect),
              rawFill,
            );
      canvas.drawPath(fillPath, Paint()..color = fillColor);
    }

    if (labelAlpha <= 0.001 || label.isEmpty) return;
    TextPainter makeLabel(Color color) =>
        TextPainter(
          text: TextSpan(
            text: label,
            style: labelStyle.copyWith(color: color),
          ),
          textAlign: vertical ? TextAlign.center : TextAlign.end,
          textDirection: textDirection,
          textScaler: textScaler,
          maxLines: 1,
        )..layout(
          minWidth: math.min(34.0, size.width),
          maxWidth: math.max(1.0, vertical ? size.width : size.width - 20.0),
        );

    final trackTp = makeLabel(trackLabelColor.withValues(alpha: labelAlpha));
    final offset = vertical
        ? Offset((size.width - trackTp.width) / 2, 10.0)
        : Offset(
            size.width - trackTp.width - 14.0,
            (size.height - trackTp.height) / 2,
          );
    trackTp.paint(canvas, offset);

    if (fillPath == null) return;
    final overlaps = vertical
        ? size.height * (1.0 - f) < offset.dy + trackTp.height
        : size.width * f > offset.dx;
    if (!overlaps) return;
    canvas.save();
    canvas.clipPath(fillPath);
    makeLabel(fillLabelColor.withValues(alpha: labelAlpha))
        .paint(canvas, offset);
    canvas.restore();
  }

  @override
  bool shouldRepaint(VenireRatingBarPainter old) =>
      old.fraction != fraction ||
      old.vertical != vertical ||
      old.trackColor != trackColor ||
      old.fillColor != fillColor ||
      old.label != label ||
      old.labelAlpha != labelAlpha ||
      old.labelStyle != labelStyle ||
      old.trackLabelColor != trackLabelColor ||
      old.fillLabelColor != fillLabelColor ||
      old.textDirection != textDirection ||
      old.textScaler != textScaler;
}

/// Exclusive single-pointer recognizer so parent scrollables do not steal drags.
class _RatingBarPointerRecognizer extends OneSequenceGestureRecognizer {
  void Function(PointerDownEvent event)? onDown;
  void Function(PointerMoveEvent event)? onMove;
  void Function(PointerUpEvent event)? onUp;
  void Function()? onCancel;
  int? _pointer;

  @override
  String get debugDescription => 'venire rating bar pointer';

  @override
  void addAllowedPointer(PointerDownEvent event) {
    if (_pointer != null) return;
    _pointer = event.pointer;
    startTrackingPointer(event.pointer, event.transform);
    resolve(GestureDisposition.accepted);
    onDown?.call(event);
  }

  @override
  void handleEvent(PointerEvent event) {
    if (event.pointer != _pointer) return;
    if (event is PointerMoveEvent) {
      onMove?.call(event);
    } else if (event is PointerUpEvent) {
      stopTrackingPointer(event.pointer);
      _pointer = null;
      onUp?.call(event);
    } else if (event is PointerCancelEvent) {
      stopTrackingPointer(event.pointer);
      _pointer = null;
      onCancel?.call();
    }
  }

  @override
  void didStopTrackingLastPointer(int pointer) {
    if (_pointer == pointer) _pointer = null;
  }

  @override
  void rejectGesture(int pointer) {
    super.rejectGesture(pointer);
    if (_pointer == pointer) {
      stopTrackingPointer(pointer);
      _pointer = null;
      onCancel?.call();
    }
  }
}

/// Destructive clear slot morphing to error-filled `Cookie9Sided` when hovered.
class VenireRatingClearBadge extends StatelessWidget {
  const VenireRatingClearBadge({
    super.key,
    required this.over,
    this.size = 40.0,
    this.tooltip = 'Clear rating',
    this.onTap,
  });

  final bool over;
  final double size;
  final String tooltip;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final reduced = _isReducedMotion(context);
    final shape = over
        ? VenireEntityShape.destructiveClear.toShapeBorder()
        : VenireShapes.allShape(12.0);
    final bg = over ? scheme.error : scheme.surfaceContainerHighest;
    final fg = over ? scheme.onError : scheme.onSurfaceVariant;
    final scale = (over && !reduced) ? 1.12 : 1.0;

    return Tooltip(
      message: tooltip,
      excludeFromSemantics: true,
      child: Semantics(
        button: onTap != null,
        label: tooltip,
        child: MouseRegion(
          cursor: onTap != null
              ? SystemMouseCursors.click
              : SystemMouseCursors.basic,
          child: AnimatedScale(
            scale: scale,
            duration: reduced ? Duration.zero : VenireMotion.fastEffects,
            curve: VenireMotion.fastSpatialCurve,
            child: Material(
              key: const ValueKey('venire_rating_clear_badge'),
              color: bg,
              shape: shape,
              clipBehavior: Clip.antiAlias,
              animationDuration: reduced
                  ? Duration.zero
                  : VenireMotion.fastEffects,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: onTap,
                child: SizedBox.square(
                  dimension: size,
                  child: Icon(
                    over ? Icons.delete_rounded : Icons.delete_outline_rounded,
                    size: (size * 0.48).clamp(16.0, 22.0),
                    color: fg,
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Standing Yoin-style vertical rating column (`0.0`–`10.0`, step `0.1`).
///
/// Supports direct drag/click scoring and dragging down into an optional
/// [VenireRatingClearBadge] (`Cookie9Sided`) to clear the score.
class VenireVerticalRatingColumn extends StatefulWidget {
  const VenireVerticalRatingColumn({
    super.key,
    required this.rating,
    required this.onCommit,
    this.onClear,
    this.width = 48.0,
    this.height = 168.0,
    this.clearSize = 40.0,
    this.clearGap = 8.0,
    this.showClearSlot = true,
    this.readOnlyPreview = false,
    this.overClearPreview = false,
    this.hapticsEnabled = true,
    this.semanticLabel = 'Rating',
    this.clearLabel = 'Clear rating',
    this.unratedLabel = 'Unrated',
  });

  final double? rating;
  final ValueChanged<double>? onCommit;
  final VoidCallback? onClear;
  final double width;
  final double height;
  final double clearSize;
  final double clearGap;
  final bool showClearSlot;
  final bool readOnlyPreview;
  final bool overClearPreview;
  final bool hapticsEnabled;
  final String semanticLabel;
  final String clearLabel;
  final String unratedLabel;

  @override
  State<VenireVerticalRatingColumn> createState() =>
      _VenireVerticalRatingColumnState();
}

class _VenireVerticalRatingColumnState extends State<VenireVerticalRatingColumn>
    with TickerProviderStateMixin {
  late final AnimationController _fill = AnimationController.unbounded(
    vsync: this,
    value: (widget.rating ?? 0.0).clamp(0.0, 10.0) / 10.0,
  );
  late final AnimationController _labelAlpha = AnimationController(
    vsync: this,
    duration: VenireMotion.fastEffects,
    value: widget.rating == null ? 0.0 : 1.0,
  );
  final GlobalKey _clearKey = GlobalKey();
  String _lastLabel = '';
  double? _draft;
  bool _held = false;
  bool _overClear = false;
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    final initial = formatVenireRating(widget.rating);
    if (initial != null) _lastLabel = initial;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = _isReducedMotion(context);
  }

  @override
  void didUpdateWidget(covariant VenireVerticalRatingColumn oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!_held && oldWidget.rating != widget.rating) {
      _syncVisuals();
    } else if (oldWidget.overClearPreview != widget.overClearPreview) {
      _syncVisuals();
    }
  }

  @override
  void dispose() {
    _fill.dispose();
    _labelAlpha.dispose();
    super.dispose();
  }

  bool get _effectiveOverClear =>
      widget.readOnlyPreview ? widget.overClearPreview : _overClear;

  double? get _shownRating {
    if (_effectiveOverClear) return null;
    if (_draft != null) return _draft;
    return widget.rating;
  }

  void _syncVisuals() {
    final shown = _shownRating;
    final formatted = formatVenireRating(shown);
    if (formatted != null) _lastLabel = formatted;
    final targetFill = (shown ?? 0.0).clamp(0.0, 10.0) / 10.0;
    final targetAlpha = shown == null ? 0.0 : 1.0;
    if (_reduced) {
      _fill.value = targetFill;
      _labelAlpha.value = targetAlpha;
    } else {
      _fill.animateWith(
        SpringSimulation(
          VenireMotion.defaultSpatial,
          _fill.value,
          targetFill,
          _fill.velocity,
        ),
      );
      _labelAlpha.animateTo(targetAlpha, curve: Curves.easeOut);
    }
  }

  bool _hitsClear(Offset globalPosition) {
    if (widget.onClear == null || !widget.showClearSlot) return false;
    final canClear = widget.rating != null || _draft != null;
    if (!canClear) return false;
    final box = _clearKey.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return false;
    final rect = (box.localToGlobal(Offset.zero) & box.size).inflate(10.0);
    return rect.contains(globalPosition);
  }

  void _onDown(PointerDownEvent event) {
    if (widget.readOnlyPreview || widget.onCommit == null) return;
    _held = true;
    _overClear = false;
    final next = venireRatingAtVertical(event.localPosition.dy, widget.height);
    if (widget.hapticsEnabled && next != _draft) {
      HapticFeedback.selectionClick();
    }
    setState(() => _draft = next);
    _syncVisuals();
  }

  void _onMove(PointerMoveEvent event) {
    if (!_held) return;
    final onBar =
        event.localPosition.dx >= 0 &&
        event.localPosition.dx <= widget.width &&
        event.localPosition.dy >= 0 &&
        event.localPosition.dy <= widget.height;
    final nowOverClear = !onBar && _hitsClear(event.position);
    if (nowOverClear != _overClear) {
      if (widget.hapticsEnabled && nowOverClear) {
        HapticFeedback.mediumImpact();
      }
      setState(() => _overClear = nowOverClear);
      _syncVisuals();
    }
    if (nowOverClear) return;
    final next = venireRatingAtVertical(event.localPosition.dy, widget.height);
    if (next != _draft) {
      if (widget.hapticsEnabled) HapticFeedback.selectionClick();
      setState(() => _draft = next);
      _syncVisuals();
    }
  }

  void _onUp(PointerUpEvent event) {
    if (!_held) return;
    final cleared = _overClear || _hitsClear(event.position);
    final score = cleared
        ? null
        : venireRatingAtVertical(event.localPosition.dy, widget.height);
    setState(() {
      _held = false;
      _overClear = false;
      _draft = null;
    });
    if (cleared && widget.onClear != null) {
      if (widget.hapticsEnabled) HapticFeedback.mediumImpact();
      widget.onClear!();
    } else if (score != null && widget.onCommit != null) {
      if (widget.hapticsEnabled) HapticFeedback.lightImpact();
      widget.onCommit!(score);
    }
    _syncVisuals();
  }

  void _onCancel() {
    if (!_held) return;
    setState(() {
      _held = false;
      _overClear = false;
      _draft = null;
    });
    _syncVisuals();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textStyle =
        (Theme.of(context).textTheme.titleMedium ??
                const TextStyle(fontSize: 16))
            .copyWith(
              fontWeight: FontWeight.w700,
              fontFeatures: const [FontFeature.tabularFigures()],
            );
    final shown = _shownRating;
    final formatted = formatVenireRating(shown);
    final hasClearAction =
        widget.showClearSlot &&
        widget.onClear != null &&
        (widget.rating != null || _draft != null || widget.overClearPreview);
    final customActions =
        (hasClearAction && !widget.readOnlyPreview && widget.onClear != null)
        ? <CustomSemanticsAction, VoidCallback>{
            CustomSemanticsAction(label: widget.clearLabel): widget.onClear!,
          }
        : null;

    final bar = Semantics(
      container: true,
      slider: true,
      label: widget.semanticLabel,
      value: formatted ?? widget.unratedLabel,
      increasedValue: !widget.readOnlyPreview
          ? formatVenireRating(snapVenireRating((widget.rating ?? 0.0) + 0.5))
          : null,
      decreasedValue: !widget.readOnlyPreview
          ? formatVenireRating(snapVenireRating((widget.rating ?? 0.0) - 0.5))
          : null,
      onIncrease: widget.readOnlyPreview || widget.onCommit == null
          ? null
          : () => widget.onCommit!(
              snapVenireRating((widget.rating ?? 0.0) + 0.5),
            ),
      onDecrease: widget.readOnlyPreview || widget.onCommit == null
          ? null
          : () => widget.onCommit!(
              snapVenireRating((widget.rating ?? 0.0) - 0.5),
            ),
      customSemanticsActions: customActions,
      child: MouseRegion(
        cursor: widget.readOnlyPreview
            ? SystemMouseCursors.basic
            : SystemMouseCursors.click,
        child: SizedBox(
          width: widget.width,
          height: widget.height,
          child: AnimatedBuilder(
            animation: Listenable.merge([_fill, _labelAlpha]),
            builder: (context, _) => CustomPaint(
              key: const ValueKey('venire_vertical_rating_bar'),
              painter: VenireRatingBarPainter(
                fraction: _fill.value,
                vertical: true,
                trackColor: scheme.surfaceContainerHighest,
                fillColor: scheme.primary,
                label: _lastLabel,
                labelAlpha: _labelAlpha.value,
                labelStyle: textStyle,
                trackLabelColor: scheme.onSurfaceVariant,
                fillLabelColor: scheme.onPrimary,
                textDirection: Directionality.of(context),
                textScaler: MediaQuery.textScalerOf(context)
                    .clamp(maxScaleFactor: 1.15),
              ),
              child: const SizedBox.expand(),
            ),
          ),
        ),
      ),
    );

    final interactiveBar = widget.readOnlyPreview
        ? bar
        : RawGestureDetector(
            excludeFromSemantics: true,
            behavior: HitTestBehavior.opaque,
            gestures: {
              _RatingBarPointerRecognizer:
                  GestureRecognizerFactoryWithHandlers<
                    _RatingBarPointerRecognizer
                  >(
                    _RatingBarPointerRecognizer.new,
                    (r) => r
                      ..onDown = _onDown
                      ..onMove = _onMove
                      ..onUp = _onUp
                      ..onCancel = _onCancel,
                  ),
            },
            child: Semantics(
              slider: true,
              label: widget.semanticLabel,
              value: formatted ?? widget.unratedLabel,
              customSemanticsActions: customActions,
              child: bar,
            ),
          );

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        interactiveBar,
        if (hasClearAction) ...[
          SizedBox(height: widget.clearGap),
          SizedBox.square(
            key: _clearKey,
            dimension: widget.clearSize,
            child: VenireRatingClearBadge(
              over: _effectiveOverClear,
              size: widget.clearSize,
              tooltip: widget.clearLabel,
              onTap: widget.readOnlyPreview ? null : widget.onClear,
            ),
          ),
        ],
      ],
    );
  }
}

/// Horizontal Yoin-style rating bar (`0.0`–`10.0`, step `0.1`) for sheets/pickers.
class VenireHorizontalRatingBar extends StatefulWidget {
  const VenireHorizontalRatingBar({
    super.key,
    required this.rating,
    required this.onCommit,
    this.onClear,
    this.height = 42.0,
    this.hapticsEnabled = true,
    this.label = 'Rating',
    this.clearLabel = 'Clear rating',
    this.unratedLabel = 'Unrated',
  });

  final double? rating;
  final ValueChanged<double> onCommit;
  final VoidCallback? onClear;
  final double height;
  final bool hapticsEnabled;
  final String label;
  final String clearLabel;
  final String unratedLabel;

  @override
  State<VenireHorizontalRatingBar> createState() =>
      _VenireHorizontalRatingBarState();
}

class _VenireHorizontalRatingBarState extends State<VenireHorizontalRatingBar>
    with TickerProviderStateMixin {
  late final AnimationController _fill = AnimationController.unbounded(
    vsync: this,
    value: (widget.rating ?? 0.0).clamp(0.0, 10.0) / 10.0,
  );
  late final AnimationController _labelAlpha = AnimationController(
    vsync: this,
    duration: VenireMotion.fastEffects,
    value: widget.rating == null ? 0.0 : 1.0,
  );
  String _lastLabel = '';
  double? _draft;
  bool _held = false;
  bool _reduced = false;
  double _barWidth = 1.0;

  @override
  void initState() {
    super.initState();
    final initial = formatVenireRating(widget.rating);
    if (initial != null) _lastLabel = initial;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = _isReducedMotion(context);
  }

  @override
  void didUpdateWidget(covariant VenireHorizontalRatingBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!_held && oldWidget.rating != widget.rating) {
      _syncVisuals();
    }
  }

  @override
  void dispose() {
    _fill.dispose();
    _labelAlpha.dispose();
    super.dispose();
  }

  void _syncVisuals() {
    final shown = _draft ?? widget.rating;
    final formatted = formatVenireRating(shown);
    if (formatted != null) _lastLabel = formatted;
    final targetFill = (shown ?? 0.0).clamp(0.0, 10.0) / 10.0;
    final targetAlpha = shown == null ? 0.0 : 1.0;
    if (_reduced) {
      _fill.value = targetFill;
      _labelAlpha.value = targetAlpha;
    } else {
      _fill.animateWith(
        SpringSimulation(
          VenireMotion.defaultSpatial,
          _fill.value,
          targetFill,
          _fill.velocity,
        ),
      );
      _labelAlpha.animateTo(targetAlpha, curve: Curves.easeOut);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textStyle =
        (Theme.of(context).textTheme.titleMedium ??
                const TextStyle(fontSize: 15))
            .copyWith(
              fontWeight: FontWeight.w700,
              fontFeatures: const [FontFeature.tabularFigures()],
            );
    final shown = _draft ?? widget.rating;
    final formatted = formatVenireRating(shown);

    return Row(
      children: [
        Expanded(
          child: LayoutBuilder(
            builder: (context, constraints) {
              _barWidth = math.max(1.0, constraints.maxWidth);
              return Semantics(
                slider: true,
                label: widget.label,
                value: formatted ?? widget.unratedLabel,
                increasedValue: formatVenireRating(
                  snapVenireRating((widget.rating ?? 0.0) + 0.5),
                ),
                decreasedValue: formatVenireRating(
                  snapVenireRating((widget.rating ?? 0.0) - 0.5),
                ),
                onIncrease: () => widget.onCommit(
                  snapVenireRating((widget.rating ?? 0.0) + 0.5),
                ),
                onDecrease: () => widget.onCommit(
                  snapVenireRating((widget.rating ?? 0.0) - 0.5),
                ),
                child: MouseRegion(
                  cursor: SystemMouseCursors.click,
                  child: RawGestureDetector(
                    behavior: HitTestBehavior.opaque,
                    gestures: {
                      _RatingBarPointerRecognizer:
                          GestureRecognizerFactoryWithHandlers<
                            _RatingBarPointerRecognizer
                          >(
                            _RatingBarPointerRecognizer.new,
                            (r) => r
                              ..onDown = (e) {
                                _held = true;
                                final next = venireRatingAtHorizontal(
                                  e.localPosition.dx,
                                  _barWidth,
                                );
                                if (widget.hapticsEnabled) {
                                  HapticFeedback.selectionClick();
                                }
                                setState(() => _draft = next);
                                _syncVisuals();
                              }
                              ..onMove = (e) {
                                if (!_held) return;
                                final next = venireRatingAtHorizontal(
                                  e.localPosition.dx,
                                  _barWidth,
                                );
                                if (next != _draft) {
                                  if (widget.hapticsEnabled) {
                                    HapticFeedback.selectionClick();
                                  }
                                  setState(() => _draft = next);
                                  _syncVisuals();
                                }
                              }
                              ..onUp = (e) {
                                if (!_held) return;
                                final finalScore = venireRatingAtHorizontal(
                                  e.localPosition.dx,
                                  _barWidth,
                                );
                                setState(() {
                                  _held = false;
                                  _draft = null;
                                });
                                if (widget.hapticsEnabled) {
                                  HapticFeedback.lightImpact();
                                }
                                widget.onCommit(finalScore);
                                _syncVisuals();
                              }
                              ..onCancel = () {
                                if (!_held) return;
                                setState(() {
                                  _held = false;
                                  _draft = null;
                                });
                                _syncVisuals();
                              },
                          ),
                    },
                    child: SizedBox(
                      height: widget.height,
                      child: AnimatedBuilder(
                        animation: Listenable.merge([_fill, _labelAlpha]),
                        builder: (context, _) => CustomPaint(
                          key: const ValueKey('venire_horizontal_rating_bar'),
                          painter: VenireRatingBarPainter(
                            fraction: _fill.value,
                            vertical: false,
                            trackColor: scheme.surfaceContainerHighest,
                            fillColor: scheme.primary,
                            label: _lastLabel,
                            labelAlpha: _labelAlpha.value,
                            labelStyle: textStyle,
                            trackLabelColor: scheme.onSurfaceVariant,
                            fillLabelColor: scheme.onPrimary,
                            textDirection: Directionality.of(context),
                            textScaler: MediaQuery.textScalerOf(context)
                                .clamp(maxScaleFactor: 1.15),
                          ),
                          child: const SizedBox.expand(),
                        ),
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
        if (widget.onClear != null && widget.rating != null) ...[
          const SizedBox(width: 8),
          VenireRatingClearBadge(
            over: false,
            size: widget.height,
            tooltip: widget.clearLabel,
            onTap: widget.onClear,
          ),
        ],
      ],
    );
  }
}

/// `Cookie12Sided` score seal following `venire.DESIGN` `entity_shapes.honorScoreSelected`.
class VenireScoreCookieBadge extends StatelessWidget {
  const VenireScoreCookieBadge({
    super.key,
    required this.rating,
    this.size = 24.0,
    this.showUnratedPlaceholder = false,
    this.tooltip,
    this.onTap,
  });

  final double? rating;
  final double size;
  final bool showUnratedPlaceholder;
  final String? tooltip;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final formatted = formatVenireRating(rating);
    if (formatted == null && !showUnratedPlaceholder) {
      return const SizedBox.shrink();
    }
    final scheme = Theme.of(context).colorScheme;
    final isRated = formatted != null;
    final shape = VenireEntityShape.honorScoreSelected.toShapeBorder(
      side: isRated
          ? BorderSide.none
          : BorderSide(color: scheme.outlineVariant, width: 1.25),
    );
    final bg = isRated ? scheme.primaryContainer : scheme.surfaceContainerHigh;
    final fg = isRated ? scheme.onPrimaryContainer : scheme.onSurfaceVariant;
    final fontSize = (size * 0.36).clamp(8.5, 13.0);

    final badge = Material(
      key: isRated
          ? const ValueKey('venire_score_cookie_badge_rated')
          : const ValueKey('venire_score_cookie_badge_unrated'),
      color: bg,
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox.square(
          dimension: size,
          child: Center(
            child: isRated
                ? Text(
                    formatted,
                    maxLines: 1,
                    textScaler: MediaQuery.textScalerOf(context)
                        .clamp(maxScaleFactor: 1.05),
                    style: TextStyle(
                      color: fg,
                      fontSize: fontSize,
                      fontWeight: FontWeight.w800,
                      height: 1.0,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  )
                : Icon(
                    Icons.star_outline_rounded,
                    size: (size * 0.52).clamp(12.0, 18.0),
                    color: fg,
                  ),
          ),
        ),
      ),
    );

    if (tooltip == null || tooltip!.trim().isEmpty) return badge;
    return Tooltip(message: tooltip!, child: badge);
  }
}
