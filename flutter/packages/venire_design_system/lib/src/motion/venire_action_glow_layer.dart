import 'package:flutter/gestures.dart' show kTouchSlop, kPrimaryButton;
import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/scheduler.dart';

import '../venire_motion_tier.dart';
import 'venire_action_glow_models.dart';
import 'venire_action_glow_painter.dart';

/// Placement of the reactive action-light canvas relative to [VenireActionGlowLayer.child].
enum VenireActionGlowPlacement { background, foreground }

/// Shares a [VenireActionGlowSignal] with descendant controls without causing rebuilds.
class VenireActionGlowScope extends InheritedWidget {
  const VenireActionGlowScope({
    super.key,
    required this.signal,
    required super.child,
  });

  final VenireActionGlowSignal? signal;

  static VenireActionGlowSignal? maybeOf(BuildContext context) =>
      context.getInheritedWidgetOfExactType<VenireActionGlowScope>()?.signal;

  @override
  bool updateShouldNotify(VenireActionGlowScope oldWidget) =>
      !identical(signal, oldWidget.signal);
}

/// Convenience helpers to read or fire glows from any descendant [BuildContext].
extension VenireActionGlowContextX on BuildContext {
  VenireActionGlowSignal? get venireActionGlow =>
      VenireActionGlowScope.maybeOf(this);

  void fireVenireActionGlow(
    VenireActionGlowKind kind, {
    Rect? anchorRoot,
    double value = 0,
    double targetY = double.nan,
    Rect? areaRoot,
  }) => VenireActionGlowScope.maybeOf(this)?.fireGlow(
    kind,
    anchorRoot,
    value: value,
    targetY: targetY,
    areaRoot: areaRoot,
  );
}

/// Publishes [child]'s on-screen global bounds into [probe] without layout rebuilds.
class VenireReportGlowBounds extends SingleChildRenderObjectWidget {
  const VenireReportGlowBounds({super.key, required this.probe, super.child});

  final VenireGlowRectProbe probe;

  @override
  RenderObject createRenderObject(BuildContext context) =>
      RenderVenireGlowBounds(probe);

  @override
  void updateRenderObject(
    BuildContext context,
    RenderVenireGlowBounds renderObject,
  ) => renderObject.probe = probe;
}

/// Motion-tier-gated reactive action-light surface (1:1 Yoin port).
///
/// - On [VenireMotionTier.off] and [VenireMotionTier.reduced], mounts ZERO
///   `Ticker`, `AnimationController`, `CustomPaint`, or `VenireDotLayers`.
/// - On [VenireMotionTier.standard], mounts soft radial blooms/bursts/swells
///   without particles, press gather, wait sweeps, or directional sweeps.
/// - On [VenireMotionTier.rich], mounts the full 1:1 Yoin system including
///   hex-lattice stadium-SDF tap dots, halftone dot rows, hold gather, wait
///   sweep, and directional side/flow sweeps.
class VenireActionGlowLayer extends StatefulWidget {
  const VenireActionGlowLayer({
    super.key,
    this.signal,
    this.pulseKey,
    this.isPlaying = false,
    this.placement = VenireActionGlowPlacement.background,
    this.enabled = true,
    this.paletteOverride,
    this.neutralFocalFraction = const Offset(0.5, 0.62),
    required this.child,
  });

  final VenireActionGlowSignal? signal;
  final VenireTransportPulseKey? pulseKey;
  final bool isPlaying;
  final VenireActionGlowPlacement placement;
  final bool enabled;
  final VenireGlowPalette? paletteOverride;
  final Offset neutralFocalFraction;
  final Widget child;

  @override
  State<VenireActionGlowLayer> createState() => _VenireActionGlowLayerState();
}

class _VenireActionGlowLayerState extends State<VenireActionGlowLayer> {
  VenireActionGlowSignal? _ownedSignal;

  VenireActionGlowSignal get _signal =>
      widget.signal ?? (_ownedSignal ??= VenireActionGlowSignal());

  @override
  void didUpdateWidget(VenireActionGlowLayer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.signal != null && _ownedSignal != null) {
      _ownedSignal!.dispose();
      _ownedSignal = null;
    }
  }

  @override
  void dispose() {
    _ownedSignal?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final tier = VenireMotionScope.of(context);
    final active = widget.enabled && tier.enableActionGlow;
    final signal = active ? _signal : null;
    // Keep the content at the same depth when motion preferences change.
    // A disabled scope also shields its controls from any outer glow layer.
    final paintLayer = signal == null
        ? null
        : Positioned.fill(
            child: IgnorePointer(
              child: RepaintBoundary(
                child: _VenireActionGlowEngine(
                  key: ObjectKey(signal),
                  signal: signal,
                  pulseKey: widget.pulseKey,
                  isPlaying: widget.isPlaying,
                  paletteOverride: widget.paletteOverride,
                  neutralFocalFraction: widget.neutralFocalFraction,
                  enableParticles: tier.enableActionGlowParticles,
                  enableAmbient: tier.enableActionGlowAmbient,
                ),
              ),
            ),
          );
    return VenireActionGlowScope(
      signal: signal,
      child: Listener(
        onPointerDown: signal == null
            ? null
            : (e) => signal.recordPointerDown(e.position),
        child: Stack(
          fit: StackFit.passthrough,
          children: [
            if (widget.placement == VenireActionGlowPlacement.background)
              ?paintLayer,
            widget.child,
            if (widget.placement == VenireActionGlowPlacement.foreground)
              ?paintLayer,
          ],
        ),
      ),
    );
  }
}

/// Critically-damped spring scalar matching Yoin's `SpringValue` (zero overshoot).
class _CriticallyDampedValue {
  _CriticallyDampedValue({required this.spring, double initial = 0})
    : _value = initial,
      _target = initial;

  final SpringDescription spring;
  double _value;
  double _target;
  SpringSimulation? _sim;
  double _elapsedS = 0;

  double get value => _value;
  bool get isMoving => _sim != null;

  void animateTo(double target) {
    if ((target - _target).abs() <= 1e-6 && _sim == null) return;
    final velocity = _sim?.dx(_elapsedS) ?? 0.0;
    _target = target;
    if ((target - _value).abs() <= 1e-4 && velocity.abs() <= 1e-4) {
      _value = target;
      _sim = null;
      return;
    }
    _sim = SpringSimulation(spring, _value, target, velocity);
    _elapsedS = 0;
  }

  void snapTo(double value) {
    _value = value;
    _target = value;
    _sim = null;
    _elapsedS = 0;
  }

  void step(double dtS) {
    final sim = _sim;
    if (sim == null) return;
    _elapsedS += dtS;
    if (sim.isDone(_elapsedS)) {
      _value = _target;
      _sim = null;
    } else {
      _value = sim.x(_elapsedS).clamp(0.0, 1.0);
    }
  }
}

class _TimedRun {
  _TimedRun(this.durationMs, [this.curve = Curves.linear]);

  int durationMs;
  final Curve curve;
  int startMs = -(1 << 40);

  void start(int now) => startMs = now;
  void stop() => startMs = -(1 << 40);
  bool running(int now) => now - startMs < durationMs;
  double raw(int now) => ((now - startMs) / durationMs).clamp(0.0, 1.0);
  double value(int now) => curve.transform(raw(now));
}

const SpringDescription _defaultEffectsSpring = SpringDescription(
  mass: 1.0,
  stiffness: 1600.0,
  damping: 80.0, // critically damped: 2 * sqrt(1600) = 80.0
);

const SpringDescription _slowEffectsSpring = SpringDescription(
  mass: 1.0,
  stiffness: 800.0,
  damping: 56.6, // critically damped: 2 * sqrt(800) = 56.5685
);

class _RepaintPing extends ChangeNotifier {
  void ping() => notifyListeners();
}

class _VenireActionGlowEngine extends StatefulWidget {
  const _VenireActionGlowEngine({
    required this.signal,
    required this.pulseKey,
    required this.isPlaying,
    super.key,
    required this.paletteOverride,
    required this.neutralFocalFraction,
    required this.enableParticles,
    required this.enableAmbient,
  });

  final VenireActionGlowSignal signal;
  final VenireTransportPulseKey? pulseKey;
  final bool isPlaying;
  final VenireGlowPalette? paletteOverride;
  final Offset neutralFocalFraction;
  final bool enableParticles;
  final bool enableAmbient;

  @override
  State<_VenireActionGlowEngine> createState() =>
      _VenireActionGlowEngineState();
}

class _VenireActionGlowEngineState extends State<_VenireActionGlowEngine>
    with SingleTickerProviderStateMixin {
  final _repaint = _RepaintPing();
  Ticker? _ticker;
  Duration _lastTick = Duration.zero;
  int _t = 0;
  int _tBase = 0;

  final _gather = _CriticallyDampedValue(spring: _defaultEffectsSpring);
  final _holdFade = _CriticallyDampedValue(spring: _defaultEffectsSpring);
  final _waitFade = _CriticallyDampedValue(spring: _slowEffectsSpring);

  final _burstRun = _TimedRun(
    VenireActionGlowMetrics.playBurstMs,
    Curves.fastOutSlowIn,
  );
  bool _burstIsPlay = true;
  Offset? _burstFocal;
  Offset? _gatherFocal;

  final _tapDotsRun = _TimedRun(VenireActionGlowMetrics.tapDotsMs);
  VenireTapDots? _tapShown;
  VenireDotLayers? _tapLayer;

  final _lineBandRun = _TimedRun(VenireActionGlowMetrics.lineBandMs);
  double _lineBandY = 0;

  final _sideFlowRun = _TimedRun(VenireActionGlowMetrics.sideFlowMs);
  bool _sideFlowFromEnd = true;

  final _flowLightRun = _TimedRun(VenireActionGlowMetrics.flowLightMs);
  bool _flowLightForward = true;
  Rect? _flowLightArea;

  final List<VenireActionGlow> _glows = [];
  VenireGlowHold? _lastHold;
  VenireActionGlowSignal get _signal => widget.signal;

  VenireDotLayers? _ensureTapLayer() {
    if (!widget.enableParticles) return null;
    return _tapLayer ??= VenireDotLayers(1);
  }

  @override
  void initState() {
    super.initState();
    // ObjectKey(signal) gives each signal its own listener lifetime.
    final signal = widget.signal;
    signal.playHeld.addListener(_onPlayHeld);
    signal.tapDots.addListener(_onTapDots);
    signal.glowFires.addListener(_onGlows);
    signal.glowHold.addListener(_onHold);
    signal.waiting.addListener(_onWaiting);
    signal.lineTaps.addListener(_onLineTap);
    signal.directBurst.addListener(_onDirectBurst);
    signal.sideFlow.addListener(_onSideFlow);
    signal.flowLight.addListener(_onFlowLight);
    // A control used while animations were disabled must not flash on enable.
    signal.pendingGlows.clear();
    signal.spendTap();
    signal.playSettle = null;
    signal.playHeld.value = false;
    signal.glowHold.value = null;
    if (signal.waiting.value) _onWaiting();
  }

  @override
  void didUpdateWidget(_VenireActionGlowEngine oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.enableAmbient != widget.enableAmbient ||
        oldWidget.enableParticles != widget.enableParticles) {
      _repaint.ping();
    }
    if (!widget.enableParticles) {
      _tapDotsRun.stop();
      _tapShown = null;
      _tapLayer = null;
    }
    if (!widget.enableAmbient) {
      _sideFlowRun.stop();
      _flowLightRun.stop();
      _lastHold = null;
      _holdFade.snapTo(0);
      _gather.snapTo(0);
      _waitFade.snapTo(0);
    } else if (!oldWidget.enableAmbient && _signal.waiting.value) {
      _onWaiting();
    }
    if (oldWidget.pulseKey != widget.pulseKey) {
      _handlePulse(oldWidget.pulseKey, widget.pulseKey);
    }
  }

  @override
  void dispose() {
    _signal.playHeld.removeListener(_onPlayHeld);
    _signal.tapDots.removeListener(_onTapDots);
    _signal.glowFires.removeListener(_onGlows);
    _signal.glowHold.removeListener(_onHold);
    _signal.waiting.removeListener(_onWaiting);
    _signal.lineTaps.removeListener(_onLineTap);
    _signal.directBurst.removeListener(_onDirectBurst);
    _signal.sideFlow.removeListener(_onSideFlow);
    _signal.flowLight.removeListener(_onFlowLight);
    _ticker?.dispose();
    _repaint.dispose();
    super.dispose();
  }

  void _handlePulse(
    VenireTransportPulseKey? previous,
    VenireTransportPulseKey? current,
  ) {
    final signal = _signal;
    final decision = resolveVenireTransportPulse(
      previous: previous,
      current: current,
      tap: signal.lastTap,
      nowUptimeMs: signal.nowMs,
      lyricsPrimary: false,
      handover: signal.lyricsHandover,
      settle: signal.playSettle,
    );
    if (decision.tapUsed) signal.spendTap();
    signal.playSettle = decision.settle;
    switch (decision.pulse) {
      case VenirePulseNone():
        return;
      case VenirePulseBurst(:final isPlay, :final focalRoot):
        _startBurst(isPlay: isPlay, focalRoot: focalRoot);
      case VenirePulseSideFlow(:final fromEnd):
        if (!widget.enableAmbient) return;
        _sideFlowFromEnd = fromEnd;
        _sideFlowRun.start(_t);
        _wake();
      case VenirePulseFlowLight(:final forward):
        if (!widget.enableAmbient) return;
        _flowLightForward = forward;
        _flowLightArea = null;
        _flowLightRun.start(_t);
        _wake();
    }
  }

  void _startBurst({required bool isPlay, Offset? focalRoot}) {
    _burstIsPlay = isPlay;
    _burstFocal = focalRoot;
    _burstRun
      ..durationMs = isPlay
          ? VenireActionGlowMetrics.playBurstMs
          : VenireActionGlowMetrics.pauseBurstMs
      ..start(_t);
    _wake();
  }

  void _onPlayHeld() {
    if (!widget.enableAmbient) return;
    final held = _signal.playHeld.value;
    if (held) _gatherFocal = _signal.playKey.rect?.center;
    _gather.animateTo(held ? 1 : 0);
    _wake();
  }

  void _onTapDots() {
    if (!widget.enableParticles) return;
    final tap = _signal.tapDots.value;
    if (tap == null) return;
    _tapShown = tap;
    _tapDotsRun.start(_t);
    _wake();
  }

  void _onGlows() {
    final signal = _signal;
    if (signal.pendingGlows.isEmpty) return;
    for (final g in signal.pendingGlows) {
      addVenireActionGlowHandingOver(
        _glows,
        VenireActionGlow(
          kind: g.kind,
          anchorRoot: g.anchorRoot,
          bornUptimeMs: _t,
          value: g.value,
          targetY: g.targetY,
          areaRoot: g.areaRoot,
        ),
      );
    }
    while (_glows.length > VenireActionGlowMetrics.maxRunningGlows) {
      _glows.removeAt(0);
    }
    signal.pendingGlows.clear();
    _wake();
  }

  void _onHold() {
    if (!widget.enableAmbient) return;
    final hold = _signal.glowHold.value;
    if (hold != null) _lastHold = hold;
    _holdFade.animateTo(hold != null ? 1 : 0);
    _wake();
  }

  void _onWaiting() {
    if (!widget.enableAmbient) return;
    _waitFade.animateTo(_signal.waiting.value == true ? 1 : 0);
    _wake();
  }

  void _onLineTap() {
    final signal = _signal;
    _lineBandY = signal.lineTapY;
    _lineBandRun.start(_t);
    _wake();
  }

  void _onDirectBurst() {
    final burst = _signal.directBurst.value;
    if (burst == null) return;
    _startBurst(isPlay: burst.isPlay, focalRoot: burst.focalRoot);
  }

  void _onSideFlow() {
    if (!widget.enableAmbient) return;
    final flow = _signal.sideFlow.value;
    if (flow == null) return;
    _sideFlowFromEnd = flow.fromEnd;
    _sideFlowRun.start(_t);
    _wake();
  }

  void _onFlowLight() {
    if (!widget.enableAmbient) return;
    final flow = _signal.flowLight.value;
    if (flow == null) return;
    _flowLightForward = flow.forward;
    _flowLightArea = flow.areaRoot;
    _flowLightRun.start(_t);
    _wake();
  }

  bool _isLive(int now) =>
      _burstRun.running(now) ||
      (widget.enableParticles && _tapDotsRun.running(now)) ||
      _lineBandRun.running(now) ||
      (widget.enableAmbient &&
          (_sideFlowRun.running(now) || _flowLightRun.running(now))) ||
      _glows.isNotEmpty ||
      _gather.isMoving ||
      _holdFade.isMoving ||
      _waitFade.isMoving ||
      _waitFade.value > 0.001;

  void _wake() {
    if (!mounted) return;
    if (_isLive(_t) && _ticker?.isActive != true) {
      _lastTick = Duration.zero;
      _tBase = _t;
      (_ticker ??= createTicker(_onTick)).start();
    }
    _repaint.ping();
  }

  void _onTick(Duration elapsed) {
    final dtS = (elapsed - _lastTick).inMicroseconds / 1e6;
    _lastTick = elapsed;
    _t = _tBase + elapsed.inMilliseconds;
    final clampedDt = dtS.clamp(0.0, 0.25);
    _gather.step(clampedDt);
    _holdFade.step(clampedDt);
    _waitFade.step(clampedDt);
    _glows.removeWhere((g) => g.isDone(_t));
    if (!_isLive(_t)) {
      _ticker?.stop();
    }
    _repaint.ping();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final palette =
        widget.paletteOverride ?? VenireGlowPalette.fromColorScheme(scheme);
    final signal = widget.signal;
    signal.committedSongId = widget.pulseKey?.songId;
    signal.committedPlaying = widget.pulseKey?.isPlaying == true;

    return CustomPaint(
      painter: _VenireActionGlowPainter(
        state: this,
        palette: palette,
        repaint: _repaint,
      ),
    );
  }
}

class _VenireActionGlowPainter extends CustomPainter {
  _VenireActionGlowPainter({
    required this.state,
    required this.palette,
    required Listenable repaint,
  }) : super(repaint: repaint);

  final _VenireActionGlowEngineState state;
  final VenireGlowPalette palette;

  @override
  void paint(Canvas canvas, Size size) {
    final s = state;
    if (!s.mounted || size.width <= 0 || size.height <= 0) return;
    final box = s.context.findRenderObject() as RenderBox?;
    final origin = box != null && box.attached && box.hasSize
        ? box.localToGlobal(Offset.zero)
        : Offset.zero;
    final blend = palette.dark ? BlendMode.screen : BlendMode.srcOver;
    final now = s._t;
    final enableParticles = s.widget.enableParticles;
    final enableAmbient = s.widget.enableAmbient;

    if (enableAmbient && s._sideFlowRun.running(now)) {
      paintVenireSideFlow(
        canvas,
        size,
        s._sideFlowRun.raw(now),
        fromEnd: s._sideFlowFromEnd,
        pal: palette,
        blend: blend,
        enableParticles: enableParticles,
      );
    }

    if (enableAmbient && s._flowLightRun.running(now)) {
      paintVenireFlowLight(
        canvas,
        size,
        s._flowLightArea,
        origin,
        s._flowLightRun.raw(now),
        forward: s._flowLightForward,
        pal: palette,
        blend: blend,
      );
    }

    if (s._lineBandRun.running(now)) {
      paintVenireLineBand(
        canvas,
        size,
        s._lineBandY - origin.dy,
        s._lineBandRun.raw(now),
        palette,
        blend,
      );
    }

    final fallback = Offset(
      size.width * s.widget.neutralFocalFraction.dx,
      size.height * s.widget.neutralFocalFraction.dy,
    );

    if (enableAmbient && s._gather.value > 0.001) {
      final focal = s._gatherFocal != null
          ? s._gatherFocal! - origin
          : fallback;
      paintVenirePlayGather(
        canvas,
        size,
        focal,
        s._gather.value.clamp(0.0, 1.0),
        s.widget.isPlaying,
        palette,
        blend,
      );
    }

    if (s._burstRun.running(now)) {
      final focal = s._burstFocal != null ? s._burstFocal! - origin : fallback;
      paintVenireTransportBurst(
        canvas,
        size,
        focal,
        s._burstRun.value(now),
        isPlay: s._burstIsPlay,
        pal: palette,
        blend: blend,
      );
    }

    final tapped = s._tapShown;
    if (enableParticles && tapped != null && s._tapDotsRun.running(now)) {
      final layer = s._ensureTapLayer();
      if (layer != null) {
        paintVenireTapDots(
          canvas,
          layer,
          tapped.boundsRoot.shift(-origin),
          tapped.lean,
          s._tapDotsRun.raw(now),
          palette.tapDotColor,
        );
      }
    }

    final held = s._lastHold;
    if (held != null && s._holdFade.value > 0.001) {
      paintVenireGlowHold(
        canvas,
        held,
        origin,
        s._holdFade.value.clamp(0.0, 1.0),
        palette,
        blend,
      );
    }

    if (enableAmbient && s._waitFade.value > 0.001) {
      paintVenireGlowWait(
        canvas,
        size,
        s.widget.signal.waitAreaRoot,
        origin,
        now.toDouble(),
        s._waitFade.value.clamp(0.0, 1.0),
        palette,
        blend,
        enableParticles: enableParticles,
      );
    }

    for (final glow in s._glows) {
      paintVenireActionGlow(
        canvas,
        size,
        glow,
        (now - glow.bornUptimeMs).toDouble(),
        origin,
        palette,
        blend,
        enableParticles: enableParticles,
      );
    }
  }

  @override
  bool shouldRepaint(_VenireActionGlowPainter old) =>
      old.palette != palette || !identical(old.state, state);
}

/// Reusable transparent trigger wrapper that attaches a glow anchor and fires
/// reactive action lights / tap dots on pointer events without blocking child gestures.
class VenireActionGlowTrigger extends StatefulWidget {
  const VenireActionGlowTrigger({
    super.key,
    this.enabled = true,
    this.glowKind,
    this.glowValue = 0,
    this.tapDotsLean,
    this.transportTapKind,
    this.isPlayHoldKey = false,
    this.probe,
    required this.child,
  });

  final bool enabled;
  final VenireActionGlowKind? glowKind;
  final double glowValue;
  final int? tapDotsLean;
  final VenireTransportTapKind? transportTapKind;
  final bool isPlayHoldKey;
  final VenireGlowRectProbe? probe;
  final Widget child;

  @override
  State<VenireActionGlowTrigger> createState() =>
      _VenireActionGlowTriggerState();
}

class _VenireActionGlowTriggerState extends State<VenireActionGlowTrigger> {
  final VenireGlowRectProbe _localProbe = VenireGlowRectProbe();

  VenireGlowRectProbe get _probe => widget.probe ?? _localProbe;

  int? _pointer;
  Offset? _down;
  VenireActionGlowSignal? _pressed;

  void _onDown(PointerDownEvent event) {
    if (!widget.enabled ||
        _pointer != null ||
        event.buttons != kPrimaryButton) {
      return;
    }
    final signal = VenireActionGlowScope.maybeOf(context);
    if (signal == null) return;
    _pointer = event.pointer;
    _down = event.position;
    _pressed = signal;
    if (widget.isPlayHoldKey) signal.playHeld.value = true;
  }

  void _release(int pointer) {
    if (_pointer != pointer) return;
    _pointer = null;
    _down = null;
    if (widget.isPlayHoldKey) _pressed?.playHeld.value = false;
    _pressed = null;
  }

  void _onUp(PointerUpEvent event) {
    if (_pointer != event.pointer) return;
    final signal = _pressed;
    _release(event.pointer);
    if (!widget.enabled ||
        signal == null ||
        signal != VenireActionGlowScope.maybeOf(context)) {
      return;
    }
    final rect = widget.isPlayHoldKey ? signal.playKey.rect : _probe.rect;
    if (rect == null || !rect.contains(event.position)) return;
    final transportKind = widget.transportTapKind;
    if (transportKind != null) {
      signal.recordTap(rect.center, transportKind);
    }
    final lean = widget.tapDotsLean;
    if (lean != null) {
      signal.recordTapDots(rect, lean: lean);
    }
    final kind = widget.glowKind;
    if (kind != null) {
      signal.fireGlow(kind, rect, value: widget.glowValue);
    }
  }

  @override
  void dispose() {
    if (_pointer != null) _release(_pointer!);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final signal = context
        .dependOnInheritedWidgetOfExactType<VenireActionGlowScope>()
        ?.signal;
    final effectiveProbe = widget.isPlayHoldKey && signal != null
        ? signal.playKey
        : _probe;
    return VenireReportGlowBounds(
      probe: effectiveProbe,
      child: Listener(
        behavior: HitTestBehavior.translucent,
        onPointerDown: _onDown,
        onPointerUp: _onUp,
        onPointerMove: (event) {
          if (_pointer == event.pointer &&
              (event.position - _down!).distance > kTouchSlop) {
            _release(event.pointer);
          }
        },
        onPointerCancel: (event) => _release(event.pointer),
        child: widget.child,
      ),
    );
  }
}
