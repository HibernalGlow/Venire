import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

import '../venire_energy_shader_bridge.dart';
import '../venire_energy_state.dart';
import '../venire_energy_tokens.dart';

/// 60/120 FPS RepaintBoundary-isolated Energy Stage.
/// Renders via Flutter `.frag` Runtime Effect adapters with automatic
/// CustomPainter fallback if shaders are unavailable or lowPowerMode is active.
///
/// Motion contract (ENERGY_DESIGN §6 / FLUTTER_ENERGY_UI_SPEC §4):
/// entering [VenireEnergyScene.recededRest] converges within 480ms using
/// emphasizedDecelerate, then the Ticker stops — no idle repaint loop.
class VenireEnergyCanvasStage extends StatefulWidget {
  const VenireEnergyCanvasStage({
    super.key,
    required this.scene,
    this.intensity = 0.85,
    this.lowPowerMode = false,
    this.height = 320,
    this.borderRadius = const BorderRadius.all(Radius.circular(28)),
    this.overlay,
  });

  final VenireEnergyScene scene;
  final double intensity;
  final bool lowPowerMode;
  final double height;
  final BorderRadius borderRadius;
  final Widget? overlay;

  @override
  State<VenireEnergyCanvasStage> createState() =>
      _VenireEnergyCanvasStageState();
}

class _VenireEnergyCanvasStageState extends State<VenireEnergyCanvasStage>
    with SingleTickerProviderStateMixin {
  static const Duration _recedeDuration = Duration(milliseconds: 480);
  static const Curve _emphasizedDecelerate = Cubic(0.05, 0.7, 0.1, 1.0);

  late final Ticker _ticker;
  double _elapsedSec = 0;
  double _recede = 0;
  double _recedeFrom = 0;
  double _recedeTo = 0;
  double _recedeProgress = 1;
  bool _shadersReady = false;
  int _fps = 60;
  int _frameSamples = 0;
  Duration _lastFpsStamp = Duration.zero;
  Duration _lastTick = Duration.zero;

  ui.FragmentProgram? _cachedProgram;
  ui.FragmentShader? _cachedShader;

  bool get _isReceded => widget.scene == VenireEnergyScene.recededRest;

  @override
  void initState() {
    super.initState();
    _recede = _isReceded ? 1.0 : 0.0;
    _recedeTo = _recede;
    _ticker = createTicker(_onTick);
    _syncTicker();
    _initShaders();
  }

  Future<void> _initShaders() async {
    await VenireEnergyShaderBridge.I.warmUp();
    if (mounted) {
      setState(() => _shadersReady = true);
    }
  }

  @override
  void didUpdateWidget(covariant VenireEnergyCanvasStage oldWidget) {
    super.didUpdateWidget(oldWidget);
    final target = _isReceded ? 1.0 : 0.0;
    if (target != _recedeTo) {
      _recedeFrom = _recede;
      _recedeTo = target;
      _recedeProgress = 0;
    }
    _syncTicker();
  }

  /// Ticker runs only while there is motion to show.
  bool get _needsTicker {
    if (_recedeProgress < 1) return true;
    if (_isReceded) return false;
    return !widget.lowPowerMode;
  }

  void _syncTicker() {
    if (_needsTicker) {
      if (!_ticker.isActive) {
        _lastTick = Duration.zero;
        _lastFpsStamp = Duration.zero;
        _frameSamples = 0;
        _ticker.start();
      }
    } else if (_ticker.isActive) {
      _ticker.stop();
    }
  }

  void _onTick(Duration elapsed) {
    final dt = _lastTick == Duration.zero
        ? 0.016
        : ((elapsed - _lastTick).inMicroseconds / 1e6).clamp(0.0, 0.05);
    _lastTick = elapsed;

    _frameSamples++;
    if ((elapsed - _lastFpsStamp).inMilliseconds >= 500) {
      final secs = (elapsed - _lastFpsStamp).inMicroseconds / 1e6;
      _fps = secs > 0 ? (_frameSamples / secs).round() : 60;
      _frameSamples = 0;
      _lastFpsStamp = elapsed;
    }

    if (_recedeProgress < 1) {
      _recedeProgress = (_recedeProgress +
              dt * 1e6 / _recedeDuration.inMicroseconds)
          .clamp(0.0, 1.0);
      _recede = _recedeFrom +
          (_recedeTo - _recedeFrom) *
              _emphasizedDecelerate.transform(_recedeProgress);
    }

    if (!widget.lowPowerMode) {
      _elapsedSec += dt;
    }
    setState(() {});
    _syncTicker();
  }

  ui.FragmentShader? _shaderFor(ui.FragmentProgram? program) {
    if (program == null) return null;
    if (!identical(program, _cachedProgram)) {
      _cachedShader?.dispose();
      _cachedProgram = program;
      _cachedShader = program.fragmentShader();
    }
    return _cachedShader;
  }

  @override
  void dispose() {
    _ticker.dispose();
    _cachedShader?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final program = (!widget.lowPowerMode && _shadersReady)
        ? VenireEnergyShaderBridge.I.programFor(widget.scene)
        : null;
    final shader = _shaderFor(program);

    return RepaintBoundary(
      child: ClipRRect(
        borderRadius: widget.borderRadius,
        child: SizedBox(
          height: widget.height,
          width: double.infinity,
          child: Stack(
            fit: StackFit.expand,
            children: [
              CustomPaint(
                painter: _EnergyStagePainter(
                  shader: shader,
                  scene: widget.scene,
                  time: _elapsedSec,
                  intensity: widget.intensity,
                  recede: _recede,
                ),
              ),
              Positioned(
                top: 14,
                right: 16,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.62),
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.14),
                    ),
                  ),
                  child: Text(
                    _ticker.isActive
                        ? (shader != null
                            ? 'GLSL .frag · $_fps fps'
                            : 'Canvas Fallback · $_fps fps')
                        : (shader != null
                            ? 'GLSL .frag · idle'
                            : 'Canvas Fallback · idle'),
                    style: const TextStyle(
                      color: Color(0xFFF2F3F5),
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      fontFeatures: [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
              ),
              if (widget.overlay != null) widget.overlay!,
            ],
          ),
        ),
      ),
    );
  }
}

class _EnergyStagePainter extends CustomPainter {
  const _EnergyStagePainter({
    required this.shader,
    required this.scene,
    required this.time,
    required this.intensity,
    required this.recede,
  });

  final ui.FragmentShader? shader;
  final VenireEnergyScene scene;
  final double time;
  final double intensity;
  final double recede;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final s = shader;
    if (s != null && scene != VenireEnergyScene.recededRest) {
      s
        ..setFloat(0, size.width)
        ..setFloat(1, size.height)
        ..setFloat(2, time)
        ..setFloat(3, intensity)
        ..setFloat(4, recede);
      if (scene == VenireEnergyScene.spectrumShiftRibbon ||
          scene == VenireEnergyScene.concentratedBlueHorizon) {
        s.setFloat(
          5,
          scene == VenireEnergyScene.concentratedBlueHorizon ? 1.0 : 0.0,
        );
      }
      canvas.drawRect(rect, Paint()..shader = s);
      return;
    }

    // Graceful Canvas 2D Fallback (for Low Power / Web HTML renderer / Receded)
    canvas.drawRect(rect, Paint()..color = const Color(0xFF000000));
    final alpha = (1.0 - recede).clamp(0.0, 1.0);
    if (alpha <= 0.01) return;

    final grad = LinearGradient(
      begin: Alignment.bottomCenter,
      end: Alignment.topCenter,
      colors: [
        VenireEnergyTokens.blueBase.withValues(alpha: 0.85 * alpha),
        VenireEnergyTokens.blueHighlight.withValues(alpha: 0.35 * alpha),
        Colors.transparent,
      ],
    );
    canvas.drawRect(rect, Paint()..shader = grad.createShader(rect));
  }

  @override
  bool shouldRepaint(covariant _EnergyStagePainter oldDelegate) =>
      oldDelegate.time != time ||
      oldDelegate.scene != scene ||
      oldDelegate.intensity != intensity ||
      oldDelegate.recede != recede ||
      !identical(oldDelegate.shader, shader);
}
