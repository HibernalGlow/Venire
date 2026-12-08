import 'dart:async';

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'gesture_backend.dart';
import 'gesture_command_store.dart';
import 'gesture_models.dart';

/// 通用无冲突手势命令宿主容器（1:1 复刻 CMP `GestureCommandHost`）。
///
/// 直接包裹任意页面或工作区：
/// - 桌面鼠标：右键拖拽（短按放行右键菜单）或 Alt/Option + 左键拖拽；
/// - 移动触屏：长按 220ms 震动反馈后不抬手直接绘制，不干扰正常滚动；
/// - 绘制期间渲染平滑二次贝塞尔发光轨迹 + 顶部实时 HUD 胶囊；
/// - 抬笔后调用 Rust 识别引擎并按 [activeScopes] 优先级分发业务动作。
class VenireGestureCommandHost extends StatefulWidget {
  const VenireGestureCommandHost({
    super.key,
    required this.store,
    required this.onDispatchAction,
    required this.child,
    this.enabled,
    this.activeScopes = const [kVenireGestureScopeGlobal],
    this.activationMode,
    this.style = const VenireGestureOverlayStyle(),
    this.onDispatchResult,
    this.hudBuilder,
    this.strings,
  });

  final VenireGestureCommandStore store;
  final FutureOr<bool> Function(
    String actionId,
    VenireGestureCommandBinding binding,
  )
  onDispatchAction;
  final Widget child;
  final bool? enabled;
  final List<String> activeScopes;
  final VenireGestureActivationMode? activationMode;
  final VenireGestureOverlayStyle style;
  final ValueChanged<VenireGestureDispatchResult>? onDispatchResult;
  final Widget Function(
    BuildContext context,
    VenireGestureHudSnapshot snapshot,
  )?
  hudBuilder;
  final VenireGestureStrings? strings;

  @override
  State<VenireGestureCommandHost> createState() =>
      _VenireGestureCommandHostState();
}

class _VenireGestureCommandHostState extends State<VenireGestureCommandHost>
    with SingleTickerProviderStateMixin {
  final List<Offset> _livePoints = <Offset>[];
  final List<VenireGesturePoint> _rawPoints = <VenireGesturePoint>[];

  late final AnimationController _trailFadeCtrl;

  int? _trackingPointer;
  Offset? _downPosition;
  int _downTimestampMs = 0;
  VenireGestureActivationMode? _pendingMode;
  Timer? _longPressTimer;
  Timer? _resultHoldTimer;

  bool _isDrawing = false;
  int _previewCounter = 0;
  int _previewGeneration = 0;
  VenireGestureHudSnapshot? _hudSnapshot;

  bool get _effectiveEnabled => widget.enabled ?? widget.store.enabled;
  bool get _effectiveShowLiveHud =>
      widget.style.showLiveHud && widget.store.showLiveHud;
  VenireGestureActivationMode get _effectiveMode =>
      widget.activationMode ?? widget.store.activationPreset.toActivationMode();

  @override
  void initState() {
    super.initState();
    _trailFadeCtrl = AnimationController(
      vsync: this,
      duration: widget.style.trailFadeDuration,
      value: 0.0,
    );
  }

  @override
  void didUpdateWidget(covariant VenireGestureCommandHost oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.style.trailFadeDuration != widget.style.trailFadeDuration) {
      _trailFadeCtrl.duration = widget.style.trailFadeDuration;
    }
    if (!_effectiveEnabled && (_isDrawing || _trackingPointer != null)) {
      _cancelTracking();
    }
  }

  @override
  void dispose() {
    _longPressTimer?.cancel();
    _resultHoldTimer?.cancel();
    _trailFadeCtrl.dispose();
    super.dispose();
  }

  VenireGestureActivationMode? _resolveTriggerMode(
    VenireGestureActivationMode mode,
    PointerDownEvent event,
  ) {
    return switch (mode) {
      CombinedGestureActivation(:final modes) => () {
        for (final m in modes) {
          final matched = _resolveTriggerMode(m, event);
          if (matched != null) return matched;
        }
        return null;
      }(),
      SecondaryMouseDragActivation() =>
        (event.buttons & kSecondaryMouseButton) != 0 ? mode : null,
      TertiaryMouseDragActivation() =>
        (event.buttons & kTertiaryButton) != 0 ? mode : null,
      AltPrimaryDragActivation() =>
        (event.buttons & kPrimaryMouseButton) != 0 &&
                HardwareKeyboard.instance.isAltPressed
            ? mode
            : null,
      PrimaryDragActivation() =>
        event.kind == PointerDeviceKind.touch ||
                (event.buttons & kPrimaryMouseButton) != 0
            ? mode
            : null,
      LongPressThenDragActivation() =>
        event.kind == PointerDeviceKind.touch ? mode : null,
    };
  }

  void _handlePointerDown(PointerDownEvent event) {
    if (!_effectiveEnabled || _trackingPointer != null) return;
    final matched = _resolveTriggerMode(_effectiveMode, event);
    if (matched == null) return;

    _trackingPointer = event.pointer;
    _downPosition = event.localPosition;
    _downTimestampMs = event.timeStamp.inMilliseconds;
    _pendingMode = matched;

    if (matched is LongPressThenDragActivation) {
      _longPressTimer?.cancel();
      _longPressTimer = Timer(matched.holdTimeout, () {
        if (!mounted ||
            _trackingPointer != event.pointer ||
            _isDrawing ||
            _downPosition == null) {
          return;
        }
        HapticFeedback.mediumImpact();
        _beginDrawing(_downPosition!, _downPosition!, _downTimestampMs);
      });
    }
  }

  void _handlePointerMove(PointerMoveEvent event) {
    if (_trackingPointer != event.pointer || _downPosition == null) return;
    final pos = event.localPosition;
    final ts = event.timeStamp.inMilliseconds;

    if (!_isDrawing) {
      final dist = (pos - _downPosition!).distance;
      if (_pendingMode is LongPressThenDragActivation) {
        if (dist > kTouchSlop) {
          // 触屏未满长按阈值即移动 → 放行给正常滚动
          _cancelTracking();
        }
        return;
      }
      if (dist >= kTouchSlop) {
        _beginDrawing(_downPosition!, pos, ts);
      }
      return;
    }

    final last = _livePoints.isNotEmpty ? _livePoints.last : null;
    if (last == null || (pos - last).distance >= 4.0) {
      setState(() {
        _livePoints.add(pos);
      });
      _rawPoints.add(VenireGesturePoint(x: pos.dx, y: pos.dy, timestampMs: ts));
      _previewCounter++;
      if (_effectiveShowLiveHud && _previewCounter % 4 == 0) {
        _requestLivePreview();
      }
    }
  }

  void _handlePointerUp(PointerUpEvent event) {
    if (_trackingPointer != event.pointer) return;
    _longPressTimer?.cancel();
    _trackingPointer = null;
    _pendingMode = null;
    _downPosition = null;

    if (!_isDrawing) return;

    final captured = List<VenireGesturePoint>.of(_rawPoints);
    setState(() {
      _isDrawing = false;
    });
    _trailFadeCtrl.reverse();
    unawaited(_finishStroke(VenireGestureStroke(captured)));
  }

  void _handlePointerCancel(PointerCancelEvent event) {
    if (_trackingPointer != event.pointer) return;
    _cancelTracking();
  }

  void _cancelTracking() {
    _longPressTimer?.cancel();
    _trackingPointer = null;
    _pendingMode = null;
    _downPosition = null;
    if (_isDrawing) {
      setState(() {
        _isDrawing = false;
        _hudSnapshot = null;
      });
      _trailFadeCtrl.reverse();
    }
  }

  void _beginDrawing(Offset startPos, Offset currentPos, int timestampMs) {
    _resultHoldTimer?.cancel();
    _rawPoints
      ..clear()
      ..add(
        VenireGesturePoint(
          x: startPos.dx,
          y: startPos.dy,
          timestampMs: _downTimestampMs,
        ),
      );
    _livePoints
      ..clear()
      ..add(startPos);
    if (currentPos != startPos) {
      _livePoints.add(currentPos);
      _rawPoints.add(
        VenireGesturePoint(
          x: currentPos.dx,
          y: currentPos.dy,
          timestampMs: timestampMs,
        ),
      );
    }
    _previewCounter = 0;
    _previewGeneration++;
    setState(() {
      _isDrawing = true;
    });
    _trailFadeCtrl.forward(from: 0.0);
  }

  Future<void> _requestLivePreview() async {
    final gen = ++_previewGeneration;
    final snapshotPoints = List<VenireGesturePoint>.of(_rawPoints);
    final res = await widget.store.previewStroke(
      VenireGestureStroke(snapshotPoints),
      activeScopes: widget.activeScopes,
    );
    if (!mounted || !_isDrawing || gen != _previewGeneration) return;
    final strings =
        widget.strings ??
        VenireGestureStrings.forLocale(Localizations.maybeLocaleOf(context));
    final hud = _buildPreviewHud(res, strings);
    if (hud != null) {
      setState(() => _hudSnapshot = hud);
    }
  }

  Future<void> _finishStroke(VenireGestureStroke stroke) async {
    _previewGeneration++;
    final result = await widget.store.recognizeAndDispatch(
      stroke,
      activeScopes: widget.activeScopes,
      onDispatchAction: widget.onDispatchAction,
    );
    if (!mounted) return;
    widget.onDispatchResult?.call(result);

    if (_effectiveShowLiveHud) {
      final strings =
          widget.strings ??
          VenireGestureStrings.forLocale(Localizations.maybeLocaleOf(context));
      final hud = _buildResultHud(result, strings);
      setState(() => _hudSnapshot = hud);
      _resultHoldTimer?.cancel();
      if (hud != null) {
        _resultHoldTimer = Timer(widget.style.resultHoldDuration, () {
          if (!mounted || _isDrawing) return;
          setState(() {
            _hudSnapshot = null;
            _livePoints.clear();
          });
        });
      } else {
        setState(() => _livePoints.clear());
      }
    } else {
      setState(() => _livePoints.clear());
    }
  }

  VenireGestureHudSnapshot? _buildPreviewHud(
    VenireGesturePreviewResult preview,
    VenireGestureStrings strings,
  ) {
    final rec = preview.recognition;
    final binding = preview.binding;
    if (rec.isMatched) {
      final actionTitle =
          (binding != null && binding.label.isNotEmpty)
              ? binding.label
              : (binding?.actionId ?? rec.displayName ?? '');
      return VenireGestureHudSnapshot(
        isDrawing: true,
        symbol: rec.symbol ?? '',
        title: actionTitle,
        subtitle: '${(rec.score * 100).round()}%',
        isRecognized: binding != null,
      );
    }
    if (widget.style.showDirectionChainOnUnbound &&
        rec.directionChain.isNotEmpty) {
      return VenireGestureHudSnapshot(
        isDrawing: true,
        symbol: rec.directionChain.map(gestureDirectionSymbol).join(),
        title: strings.drawingLabel,
        subtitle: '',
        isRecognized: false,
      );
    }
    return null;
  }

  VenireGestureHudSnapshot? _buildResultHud(
    VenireGestureDispatchResult result,
    VenireGestureStrings strings,
  ) {
    final rec = result.recognition;
    return switch (result.outcome) {
      VenireGestureDispatchOutcome.executed => VenireGestureHudSnapshot(
        isDrawing: false,
        symbol: rec.symbol ?? '',
        title: (result.binding?.label.isNotEmpty ?? false)
            ? result.binding!.label
            : (result.binding?.actionId ?? rec.displayName ?? ''),
        subtitle: '${(rec.score * 100).round()}%',
        isRecognized: true,
      ),
      VenireGestureDispatchOutcome.unboundGesture => VenireGestureHudSnapshot(
        isDrawing: false,
        symbol: rec.symbol ?? '',
        title: rec.displayName ?? '',
        subtitle: strings.unboundHudSubtitle,
        isRecognized: false,
      ),
      VenireGestureDispatchOutcome.notRecognized => null,
    };
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final strokeColor = widget.style.strokeColor ?? scheme.primary;
    final glowColor =
        widget.style.glowColor ?? scheme.primary.withValues(alpha: 0.28);

    return Listener(
      behavior: HitTestBehavior.translucent,
      onPointerDown: _handlePointerDown,
      onPointerMove: _handlePointerMove,
      onPointerUp: _handlePointerUp,
      onPointerCancel: _handlePointerCancel,
      child: Stack(
        fit: StackFit.passthrough,
        children: [
          AbsorbPointer(absorbing: _isDrawing, child: widget.child),
          Positioned.fill(
            child: IgnorePointer(
              child: AnimatedBuilder(
                animation: _trailFadeCtrl,
                builder: (context, _) {
                  final alpha = _trailFadeCtrl.value;
                  if (alpha <= 0.01 || _livePoints.length < 2) {
                    return const SizedBox.shrink();
                  }
                  return CustomPaint(
                    painter: VenireGestureTrailPainter(
                      points: List<Offset>.of(_livePoints, growable: false),
                      strokeColor: strokeColor.withValues(
                        alpha: strokeColor.a * alpha,
                      ),
                      glowColor: glowColor.withValues(
                        alpha: glowColor.a * alpha,
                      ),
                      strokeWidth: widget.style.strokeWidth,
                      glowWidth: widget.style.glowWidth,
                    ),
                  );
                },
              ),
            ),
          ),
          if (_effectiveShowLiveHud && _hudSnapshot != null)
            Positioned(
              top: 28,
              left: 16,
              right: 16,
              child: IgnorePointer(
                child: Align(
                  alignment: Alignment.topCenter,
                  child: widget.hudBuilder != null
                      ? widget.hudBuilder!(context, _hudSnapshot!)
                      : _DefaultGestureHud(snapshot: _hudSnapshot!),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _DefaultGestureHud extends StatelessWidget {
  const _DefaultGestureHud({required this.snapshot});

  final VenireGestureHudSnapshot snapshot;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 140),
      child: Material(
        key: const ValueKey('venire_gesture_hud_capsule'),
        elevation: 4,
        borderRadius: BorderRadius.circular(999),
        color: snapshot.isRecognized
            ? scheme.primaryContainer
            : scheme.surfaceContainerHigh,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (snapshot.symbol.isNotEmpty) ...[
                Text(
                  snapshot.symbol,
                  style: tt.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                    color: snapshot.isRecognized
                        ? scheme.onPrimaryContainer
                        : scheme.onSurface,
                  ),
                ),
                const SizedBox(width: 10),
              ],
              Text(
                snapshot.title,
                style: tt.labelLarge?.copyWith(
                  color: snapshot.isRecognized
                      ? scheme.onPrimaryContainer
                      : scheme.onSurfaceVariant,
                ),
              ),
              if (snapshot.subtitle.isNotEmpty) ...[
                const SizedBox(width: 10),
                Text(
                  snapshot.subtitle,
                  style: tt.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// 平滑二次贝塞尔发光手势轨迹画笔（同时供 `VenireGestureCommandHost` 与 `VenireGestureRecorderPad` 复用）。
class VenireGestureTrailPainter extends CustomPainter {
  const VenireGestureTrailPainter({
    required this.points,
    required this.strokeColor,
    required this.glowColor,
    this.strokeWidth = 4.0,
    this.glowWidth = 12.0,
  });

  final List<Offset> points;
  final Color strokeColor;
  final Color glowColor;
  final double strokeWidth;
  final double glowWidth;

  @override
  void paint(Canvas canvas, Size size) {
    if (points.length < 2) return;
    final path = Path()..moveTo(points.first.dx, points.first.dy);
    for (var i = 1; i < points.length; i++) {
      final prev = points[i - 1];
      final curr = points[i];
      path.quadraticBezierTo(
        prev.dx,
        prev.dy,
        (prev.dx + curr.dx) * 0.5,
        (prev.dy + curr.dy) * 0.5,
      );
    }
    path.lineTo(points.last.dx, points.last.dy);

    final glowPaint = Paint()
      ..color = glowColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = glowWidth
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final strokePaint = Paint()
      ..color = strokeColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    canvas.drawPath(path, glowPaint);
    canvas.drawPath(path, strokePaint);
  }

  @override
  bool shouldRepaint(covariant VenireGestureTrailPainter oldDelegate) {
    return oldDelegate.points != points ||
        oldDelegate.strokeColor != strokeColor ||
        oldDelegate.glowColor != glowColor ||
        oldDelegate.strokeWidth != strokeWidth ||
        oldDelegate.glowWidth != glowWidth;
  }
}
