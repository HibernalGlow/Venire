import 'package:flutter/material.dart';

import 'gesture_backend.dart';
import 'gesture_command_host.dart';
import 'gesture_command_store.dart';
import 'gesture_models.dart';

/// 可复用的手势测试与自定义手势录制画板（1:1 复刻 CMP `GestureRecorderPad`）。
///
/// - 测试模式：绘制单笔轨迹并在下方实时显示命中的模板符号、名称、置信度与方向链；
/// - 录制模式：抬笔后通过 [onStrokeCaptured] 回调原始 [VenireGestureStroke] 供宿主保存为自定义模板。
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
  VenireGestureRecognitionResult? _lastResult;
  int? _activePointer;

  void _onPointerDown(PointerDownEvent event) {
    if (_activePointer != null) return;
    _activePointer = event.pointer;
    setState(() {
      _points
        ..clear()
        ..add(event.localPosition);
    });
    _raw
      ..clear()
      ..add(
        VenireGesturePoint(
          x: event.localPosition.dx,
          y: event.localPosition.dy,
          timestampMs: event.timeStamp.inMilliseconds,
        ),
      );
  }

  void _onPointerMove(PointerMoveEvent event) {
    if (_activePointer != event.pointer) return;
    final pos = event.localPosition;
    final prev = _points.isNotEmpty ? _points.last : null;
    if (prev == null || (pos - prev).distance >= 3.0) {
      setState(() => _points.add(pos));
      _raw.add(
        VenireGesturePoint(
          x: pos.dx,
          y: pos.dy,
          timestampMs: event.timeStamp.inMilliseconds,
        ),
      );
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
                if (_points.isEmpty)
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
                if (_points.length >= 2)
                  CustomPaint(
                    painter: VenireGestureTrailPainter(
                      points: List<Offset>.of(_points, growable: false),
                      strokeColor: scheme.primary,
                      glowColor: scheme.primary.withValues(alpha: 0.25),
                      strokeWidth: 4.0,
                      glowWidth: 12.0,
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
