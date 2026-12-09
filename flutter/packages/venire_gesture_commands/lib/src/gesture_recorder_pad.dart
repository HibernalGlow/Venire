import 'package:flutter/material.dart';

import 'gesture_backend.dart';
import 'gesture_command_host.dart';
import 'gesture_command_store.dart';
import 'gesture_models.dart';

/// 可复用的手势测试与自定义手势录制画板（1:1 复刻 CMP `GestureRecorderPad`）。
///
/// - 测试模式：绘制单笔轨迹并在下方实时显示命中的模板符号、名称、置信度与方向链；
/// - 录制模式：抬笔后通过 [onStrokeCaptured] 回调原始 [VenireGestureStroke] 供宿主保存为自定义模板；
/// - 轨迹采样通过 `CustomPainter(repaint: _strokeVersion)` 直接重绘，零 `setState` 卡顿。
class VenireGestureRecorderPad extends StatefulWidget {
  const VenireGestureRecorderPad({
    super.key,
    required this.store,
    this.height = 210,
    this.placeholderText,
    this.onStrokeCaptured,
    this.strings,
  });

  final VenireGestureCommandStore store;
  final double height;
  final String? placeholderText;
  final void Function(
    VenireGestureStroke stroke,
    VenireGestureRecognitionResult result,
  )?
  onStrokeCaptured;
  final VenireGestureStrings? strings;

  @override
  State<VenireGestureRecorderPad> createState() =>
      _VenireGestureRecorderPadState();
}

class _VenireGestureRecorderPadState extends State<VenireGestureRecorderPad> {
  final List<Offset> _points = <Offset>[];
  final List<VenireGesturePoint> _raw = <VenireGesturePoint>[];
  final ValueNotifier<int> _strokeVersion = ValueNotifier<int>(0);
  VenireGestureRecognitionResult? _lastResult;
  int? _activePointer;
  bool _hasStroke = false;

  @override
  void dispose() {
    _strokeVersion.dispose();
    super.dispose();
  }

  void _onPointerDown(PointerDownEvent event) {
    if (_activePointer != null) return;
    _activePointer = event.pointer;
    _points
      ..clear()
      ..add(event.localPosition);
    _raw
      ..clear()
      ..add(
        VenireGesturePoint(
          x: event.localPosition.dx,
          y: event.localPosition.dy,
          timestampMs: event.timeStamp.inMilliseconds,
        ),
      );
    _strokeVersion.value++;
    if (!_hasStroke) {
      setState(() => _hasStroke = true);
    }
  }

  void _onPointerMove(PointerMoveEvent event) {
    if (_activePointer != event.pointer) return;
    final pos = event.localPosition;
    final prev = _points.isNotEmpty ? _points.last : null;
    if (prev == null || (pos - prev).distance >= 3.0) {
      _points.add(pos);
      _raw.add(
        VenireGesturePoint(
          x: pos.dx,
          y: pos.dy,
          timestampMs: event.timeStamp.inMilliseconds,
        ),
      );
      _strokeVersion.value++;
    }
  }

  Future<void> _onPointerUp(PointerUpEvent event) async {
    if (_activePointer != event.pointer) return;
    _activePointer = null;
    final stroke = VenireGestureStroke(List<VenireGesturePoint>.of(_raw));
    final preview = await widget.store.previewStroke(stroke);
    if (!mounted) return;
    setState(() => _lastResult = preview.recognition);
    widget.onStrokeCaptured?.call(stroke, preview.recognition);
  }

  void _onPointerCancel(PointerCancelEvent event) {
    if (_activePointer != event.pointer) return;
    _activePointer = null;
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final strings =
        widget.strings ??
        VenireGestureStrings.forLocale(Localizations.maybeLocaleOf(context));
    final res = _lastResult;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          key: const ValueKey('venire_gesture_recorder_pad'),
          height: widget.height,
          decoration: BoxDecoration(
            color: scheme.surfaceContainerLow,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: scheme.outlineVariant),
          ),
          clipBehavior: Clip.antiAlias,
          child: Listener(
            behavior: HitTestBehavior.opaque,
            onPointerDown: _onPointerDown,
            onPointerMove: _onPointerMove,
            onPointerUp: _onPointerUp,
            onPointerCancel: _onPointerCancel,
            child: Stack(
              fit: StackFit.expand,
              children: [
                if (!_hasStroke)
                  Center(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Text(
                        widget.placeholderText ?? strings.testPlaceholder,
                        textAlign: TextAlign.center,
                        style: tt.bodyMedium?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ),
                ExcludeSemantics(
                  child: RepaintBoundary(
                    child: CustomPaint(
                      painter: _RecorderPadTrailPainter(
                        points: _points,
                        repaint: _strokeVersion,
                        strokeColor: scheme.primary,
                        glowColor: scheme.primary.withValues(alpha: 0.25),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        if (res != null) ...[
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Flexible(
                  child: res.isMatched
                      ? Text(
                          '${res.symbol ?? ''} ${res.displayName ?? ''} (${(res.score * 100).round()}%)',
                          style: tt.labelLarge?.copyWith(
                            fontWeight: FontWeight.w600,
                            color: scheme.primary,
                          ),
                          overflow: TextOverflow.ellipsis,
                        )
                      : Text(
                          '${strings.noMatchPrefix} (${res.rejectionReason ?? ''}, ${(res.bestScore * 100).round()}%)',
                          style: tt.labelMedium?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                          overflow: TextOverflow.ellipsis,
                        ),
                ),
                if (res.directionSymbols.isNotEmpty) ...[
                  const SizedBox(width: 8),
                  Text(
                    res.directionSymbols,
                    style: tt.labelMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ],
    );
  }
}

class _RecorderPadTrailPainter extends CustomPainter {
  const _RecorderPadTrailPainter({
    required this.points,
    required Listenable repaint,
    required this.strokeColor,
    required this.glowColor,
  }) : super(repaint: repaint);

  final List<Offset> points;
  final Color strokeColor;
  final Color glowColor;

  @override
  void paint(Canvas canvas, Size size) {
    if (points.length < 2) return;
    VenireGestureTrailPainter(
      points: points,
      strokeColor: strokeColor,
      glowColor: glowColor,
      strokeWidth: 4.0,
      glowWidth: 12.0,
    ).paint(canvas, size);
  }

  @override
  bool shouldRepaint(covariant _RecorderPadTrailPainter oldDelegate) {
    return oldDelegate.strokeColor != strokeColor ||
        oldDelegate.glowColor != glowColor;
  }
}
