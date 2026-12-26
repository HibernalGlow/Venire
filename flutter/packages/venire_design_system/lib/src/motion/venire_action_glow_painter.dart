import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

import 'venire_action_glow_models.dart';

/// Bucketed round-point dot batcher (1:1 port of Yoin `DotLayers`).
class VenireDotLayers {
  VenireDotLayers(this.layers)
    : _xy = List.generate(layers * _buckets, (_) => Float32List(256)),
      _counts = Int32List(layers * _buckets);

  final int layers;
  final List<Float32List> _xy;
  final Int32List _counts;
  final Paint _paint = Paint()
    ..isAntiAlias = true
    ..strokeCap = StrokeCap.round;

  void reset() => _counts.fillRange(0, _counts.length, 0);

  /// Total queued dots (used by tests).
  int get count => _counts.fold(0, (a, b) => a + b);

  void add(int layer, double x, double y, double r, double rMax) {
    final b = ((r / rMax) * _buckets).floor().clamp(0, _buckets - 1);
    final i = layer * _buckets + b;
    final n = _counts[i];
    if (n * 2 + 2 > _xy[i].length) {
      final grown = Float32List(_xy[i].length * 2)..setAll(0, _xy[i]);
      _xy[i] = grown;
    }
    _xy[i][n * 2] = x;
    _xy[i][n * 2 + 1] = y;
    _counts[i] = n + 1;
  }

  void draw(Canvas canvas, double rMax, Color Function(int layer) colorOf) {
    for (var layer = 0; layer < layers; layer++) {
      var any = false;
      for (var b = 0; b < _buckets; b++) {
        if (_counts[layer * _buckets + b] > 0) any = true;
      }
      if (!any) continue;
      _paint.color = colorOf(layer);
      for (var b = 0; b < _buckets; b++) {
        final i = layer * _buckets + b;
        final n = _counts[i];
        if (n == 0) continue;
        _paint.strokeWidth = 2 * rMax * (b + 0.5) / _buckets;
        canvas.drawRawPoints(
          ui.PointMode.points,
          Float32List.sublistView(_xy[i], 0, n * 2),
          _paint,
        );
      }
    }
  }

  static const int _buckets = 8;
}

/// Draws [glow] at [tMs] into its life on a [size] canvas whose global origin
/// is [origin] (1:1 port of Yoin `paintActionGlow` + Android `TranslationWave`).
void paintVenireActionGlow(
  Canvas canvas,
  Size size,
  VenireActionGlow glow,
  double tMs,
  Offset origin,
  VenireGlowPalette pal,
  BlendMode blend, {
  bool enableParticles = true,
}) {
  final d = glow.durationMs.toDouble();
  if (tMs < 0 || tMs > d) return;
  final u = tMs / d;
  final since = glow.bornUptimeMs + tMs - glow.retiredUptimeMs;
  final k =
      pal.cap *
      (since > 0
          ? 1 - (since / VenireActionGlowMetrics.handOverMs).clamp(0.0, 1.0)
          : 1);
  final a = glow.anchorRoot.shift(-origin);
  final c = a.center;
  final w = size.width;
  final h = size.height;
  final inward = c.dx > w / 2 ? -1.0 : 1.0;
  switch (glow.kind) {
    case VenireActionGlowKind.favoriteOn:
      final beat = math.max(_bell(tMs / 260), 0.75 * _bell((tMs - 300) / 300));
      _bloom(
        canvas,
        c,
        70 + 50 * u,
        pal.t,
        k * 1.5 * beat + k * 0.5 * _bell(u),
        blend,
      );
      _bloom(
        canvas,
        Offset(c.dx + inward * 40, c.dy - 30),
        170 * _easeOut(math.min(1, tMs / 700)),
        pal.p,
        k * 0.6 * _bell(u),
        blend,
      );
      if (enableParticles && tMs > 120) {
        final r = 30 + 110 * _easeOut(math.min(1, (tMs - 120) / 900));
        for (var i = 0; i < 14; i++) {
          final ang = i / 14 * _tau + 0.2;
          _dot(
            canvas,
            Offset(c.dx + math.cos(ang) * r, c.dy + math.sin(ang) * r * 0.9),
            2.2 * (1 - u) + 0.4,
            pal.dotColor(i % 3 == 0 ? pal.p : pal.t, (1 - u) * 0.9),
          );
        }
      }
    case VenireActionGlowKind.favoriteOff:
      _bloom(
        canvas,
        c,
        110 * (1 - _easeOut(u)) + 10,
        pal.s,
        k * 0.8 * _bell(u),
        blend,
      );
    case VenireActionGlowKind.gatherInto:
      final g = math.min(1.0, tMs / 700);
      if (enableParticles && g < 1) {
        final r = 140 * (1 - _easeOut(g)) + 6;
        for (var i = 0; i < 18; i++) {
          final ang = i / 18 * _tau;
          _dot(
            canvas,
            Offset(c.dx + math.cos(ang) * r, c.dy + math.sin(ang) * r),
            1.8,
            pal.dotColor(i.isEven ? pal.p : pal.t, 0.85),
          );
        }
      }
      if (tMs > 650) {
        final v = (tMs - 650) / 650;
        _bloom(canvas, c, 60 + 60 * _easeOut(v), pal.p, k * 1.4 * _bell(v), blend);
      }
    case VenireActionGlowKind.ratingCommit:
      final str =
          0.35 +
          0.65 *
              (glow.value / VenireActionGlowMetrics.fullRatingScale).clamp(
                0.0,
                1.0,
              );
      _ellipse(
        canvas,
        Offset(c.dx + inward * 160 * _easeOut(u), c.dy),
        140 + 260 * _easeOut(u),
        60 + 40 * u,
        pal.p,
        k * 1.6 * str * _bell(u),
        blend,
      );
      _bloom(
        canvas,
        c,
        50 + 40 * u,
        pal.t,
        k * 1.2 * str * _bell(u * 1.4),
        blend,
      );
      if (enableParticles &&
          glow.value >= VenireActionGlowMetrics.fullRating) {
        for (var i = 0; i < 26; i++) {
          final sx = c.dx + inward * (i / 26) * 300 * _easeOut(u);
          final sy = c.dy + math.sin(i * 1.7 + tMs * 0.006) * 18 * u;
          _dot(
            canvas,
            Offset(sx, sy),
            1.8 * (1 - u) + 0.3,
            pal.dotColor(i.isEven ? pal.p : pal.t, 1 - u),
          );
        }
      }
    case VenireActionGlowKind.ratingClear:
      final bottom = a.height > a.width ? a.bottom : c.dy;
      final y = c.dy + (bottom - c.dy) * _easeOut(u);
      _ellipse(canvas, Offset(c.dx, y), 70, 40, pal.s, k * 0.9 * (1 - u), blend);
    case VenireActionGlowKind.shuffleOn ||
        VenireActionGlowKind.repeatAll ||
        VenireActionGlowKind.repeatOne:
      _bloom(
        canvas,
        c,
        56 + 34 * _easeOut(u),
        pal.p,
        k * 0.75 * _swell(u),
        blend,
      );
    case VenireActionGlowKind.shuffleOff || VenireActionGlowKind.repeatOff:
      _bloom(
        canvas,
        c,
        72 - 28 * _easeOut(u),
        pal.s,
        k * 0.45 * _swell(u),
        blend,
      );
    case VenireActionGlowKind.seekRelease:
      _bloom(canvas, c, 40 + 50 * u, pal.p, k * 1.3 * _bell(u), blend);
      _ellipse(canvas, c, 120 + 120 * u, 30, pal.p, k * 0.6 * _bell(u), blend);
    case VenireActionGlowKind.noteSave:
      final ly = glow.targetY.isNaN ? h * 0.55 : glow.targetY - origin.dy;
      final q = _easeOut(math.min(1, tMs / 650));
      final toX = w * 0.2;
      if (tMs < 800) {
        final fade = tMs < 650 ? 1.0 : 1 - (tMs - 650) / 150;
        _bloom(
          canvas,
          Offset(c.dx + (toX - c.dx) * q, c.dy + (ly - c.dy) * q),
          50,
          pal.t,
          k * 1.4 * fade,
          blend,
        );
      }
      if (tMs > 500) {
        final v = (tMs - 500) / 1200;
        _ellipse(
          canvas,
          Offset(w / 2, ly),
          w * 0.9,
          36,
          pal.t,
          k * 1.3 * _bell(v),
          blend,
        );
        if (enableParticles) {
          _dotRow(
            canvas,
            ly + 18,
            w * 0.06,
            w * 0.94,
            pal.dotColor(pal.t, 0.7 * _bell(v)),
            tMs,
          );
        }
      }
    case VenireActionGlowKind.noteDelete:
      final ly = glow.targetY.isNaN ? h * 0.55 : glow.targetY - origin.dy;
      _ellipse(
        canvas,
        Offset(w * 0.17 + w * 0.33 * u, ly),
        w * 0.55 * (1 - u) + 20,
        28,
        pal.s,
        k * 0.8 * (1 - u),
        blend,
      );
    case VenireActionGlowKind.lyricsReveal:
      final area =
          glow.areaRoot?.shift(-origin) ??
          Rect.fromLTRB(0, h * 0.45, w, h * 0.75);
      const step = 34.0;
      var i = 0;
      var y = area.top + step * 0.6;
      while (y < area.bottom && i < 12) {
        final v = (tMs - i * 90) / 700;
        if (v >= 0 && v <= 1) {
          _ellipse(
            canvas,
            Offset(area.center.dx, y),
            area.width * 0.95,
            24,
            pal.p,
            k * 0.9 * _bell(v),
            blend,
          );
        }
        y += step;
        i++;
      }
    case VenireActionGlowKind.translationWave:
      const step = VenireActionGlowMetrics.translationWaveBandDp;
      if (h > 0) {
        final opening = glow.value >= 0.5;
        final shifted = glow.areaRoot?.shift(-origin);
        final area = shifted != null && !shifted.isEmpty ? shifted : null;
        final top = (area?.top ?? h * 0.3).clamp(0.0, h);
        final from = (glow.targetY.isNaN ? top : glow.targetY - origin.dy)
            .clamp(top, h);
        final color = opening ? pal.p : pal.s;
        final strength = opening ? 0.62 : 0.4;
        var y = top + step * 0.5;
        while (y < h + step) {
          final delay =
              (y - from).abs() * VenireActionGlowMetrics.translationWaveMsPerDp;
          final v =
              (tMs - delay) / VenireActionGlowMetrics.translationWaveBandLifeMs;
          if (v > 0 && v < 1) {
            _ellipse(
              canvas,
              Offset(w / 2, y),
              w * 0.9,
              step * 1.1,
              color,
              k * strength * _softBell(v),
              blend,
            );
          }
          y += step;
        }
      }
    case VenireActionGlowKind.deviceHandoff:
      if (tMs < 1100) {
        final v = tMs / 1100;
        final y = c.dy + 140 * _easeOut(v);
        _bloom(
          canvas,
          Offset(c.dx, y),
          90 - 30 * v,
          pal.p,
          k * 1.4 * _bell(v),
          blend,
        );
        if (enableParticles) {
          _dotRow(
            canvas,
            y + 10,
            c.dx - 50,
            c.dx + 50,
            pal.dotColor(pal.p, 0.7 * (1 - v)),
            tMs,
          );
        }
      }
      if (tMs > 900) {
        final v = (tMs - 900) / 1200;
        _ring(
          canvas,
          Offset(w / 2, h + 20),
          120 + 520 * _easeOut(v),
          pal.p,
          k * 1.1 * _bell(v),
          blend,
          width: 0.1,
        );
      }
    case VenireActionGlowKind.roomLift:
      final color = pal.dark
          ? pal.p.withValues(alpha: 0.14 * _bell(u))
          : const Color(0xFFFFFFFF).withValues(alpha: 0.5 * _bell(u));
      canvas.drawRect(
        Offset.zero & size,
        Paint()
          ..color = color
          ..blendMode = blend,
      );
    case VenireActionGlowKind.coverHold:
      _ring(
        canvas,
        c,
        math.max(a.width, a.height) * 0.72 - 40 * _easeOut(u),
        pal.p,
        k * 1.1 * _bell(u),
        blend,
        width: 0.1,
      );
    case VenireActionGlowKind.lineGlow:
      final ly = glow.targetY.isNaN ? c.dy : glow.targetY - origin.dy;
      _ellipse(
        canvas,
        Offset(w / 2, ly),
        w,
        40,
        pal.p,
        k * 1.1 * _bell(u),
        blend,
      );
  }
}

/// Draws the stadium-SDF hex-lattice dot ring emitted on transport key taps
/// (1:1 port of Yoin `paintTapDots`).
void paintVenireTapDots(
  Canvas canvas,
  VenireDotLayers dots,
  Rect key,
  int lean,
  double t,
  Color color,
) {
  if (t <= 0 || t >= 1 || key.isEmpty) return;
  const pitch = VenireActionGlowMetrics.tapPitch;
  const rowStep = pitch * 0.866;
  final ring = VenireActionGlowMetrics.tapReach * (1 - math.pow(1 - t, 3));
  final width = 9 + 16 * t;
  final amp = math.pow(1 - t, 1.4).toDouble();
  const rMax = VenireActionGlowMetrics.tapDotRadius;
  final radius = math.min(key.width, key.height) / 2;
  final cx = key.center.dx;
  final cy = key.center.dy;
  final halfStraight = math.max(0.0, key.width / 2 - radius);
  final halfStraightY = math.max(0.0, key.height / 2 - radius);
  final reach = VenireActionGlowMetrics.tapReach * 1.75 + width * 2 + 4;
  final left = key.left - reach;
  final top = key.top - reach;
  final right = key.right + reach;
  final bottom = key.bottom + reach;
  dots.reset();
  var j = (top / rowStep).floor();
  while (j * rowStep <= bottom) {
    final y = j * rowStep;
    final off = j.isOdd ? pitch / 2 : 0.0;
    var i = ((left - off) / pitch).floor();
    while (i * pitch + off <= right) {
      final x = i * pitch + off;
      i++;
      final qx = math.max(0.0, (x - cx).abs() - halfStraight);
      final qy = math.max(0.0, (y - cy).abs() - halfStraightY);
      final sd = math.sqrt(qx * qx + qy * qy) - radius;
      if (sd <= 0) continue;
      final ang = math.atan2(y - cy, x - cx);
      final leanBy = lean != 0
          ? math.max(0.2, 1 + 0.75 * lean * math.cos(ang))
          : 1.0;
      final rr = ring * leanBy + 3 * math.sin(5 * ang + 9 * t);
      final g = (sd - rr) / width;
      final d = amp * math.exp(-g * g);
      final r = rMax * d;
      if (r >= 0.25) dots.add(0, x, y, r, rMax);
    }
    j++;
  }
  dots.draw(canvas, rMax, (_) => color);
}

/// Draws the anticipation gather bloom converging onto PLAY while held.
void paintVenirePlayGather(
  Canvas canvas,
  Size size,
  Offset focal,
  double gather,
  bool isPlaying,
  VenireGlowPalette pal,
  BlendMode blend,
) {
  if (gather <= 0.001) return;
  final radius = size.width * (0.55 - 0.25 * gather);
  final alpha = pal.pulseCap * 1.1 * gather;
  _softPlainBloom(
    canvas,
    focal,
    radius,
    isPlaying ? pal.pauseTint : pal.playTint,
    alpha,
    blend,
  );
}

/// Draws the play dual rising rings or pause contracting sink bloom
/// (1:1 port of Yoin `now_playing_background.dart`).
void paintVenireTransportBurst(
  Canvas canvas,
  Size size,
  Offset focal,
  double sweep, {
  required bool isPlay,
  required VenireGlowPalette pal,
  required BlendMode blend,
}) {
  if (sweep <= 0.0 || sweep >= 1.0) return;
  final h = size.height;
  final cap = pal.pulseCap;
  final env = math.sin(math.pi * sweep);
  if (isPlay) {
    final center = Offset(focal.dx, focal.dy - h * 0.05 * sweep);
    for (var r = 0; r < 2; r++) {
      final radius = h * (0.1 + 0.5 * sweep + 0.13 * r);
      final ring = pal.playTint.withValues(
        alpha: (cap * 1.2 * env * (1 - 0.35 * r)).clamp(0.0, 1.0),
      );
      canvas.drawCircle(
        center,
        radius,
        Paint()
          ..blendMode = blend
          ..shader = ui.Gradient.radial(
            center,
            radius,
            [
              const Color(0x00000000),
              const Color(0x00000000),
              ring,
              ring.withValues(alpha: 0),
            ],
            const [0, 0.72, 0.88, 1],
          ),
      );
    }
  } else {
    _softPlainBloom(
      canvas,
      Offset(focal.dx, focal.dy + h * 0.05 * sweep),
      h * (0.42 - 0.22 * sweep),
      pal.pauseTint,
      cap * 1.1 * env,
      blend,
    );
  }
}

/// Draws the held finger light for rating bars and scrub bars.
void paintVenireGlowHold(
  Canvas canvas,
  VenireGlowHold hold,
  Offset origin,
  double strength,
  VenireGlowPalette pal,
  BlendMode blend,
) {
  if (strength <= 0.001) return;
  final k = pal.cap * strength;
  final p = hold.pointRoot - origin;
  switch (hold.kind) {
    case VenireGlowHoldKind.rating:
      final str =
          0.3 +
          0.7 *
              (hold.value / VenireActionGlowMetrics.fullRatingScale).clamp(
                0.0,
                1.0,
              );
      final bar = hold.barRoot.shift(-origin);
      _bloom(canvas, p, 70, pal.p, k * 1.3 * str, blend);
      if (bar.height > bar.width) {
        _ellipse(
          canvas,
          Offset(p.dx, (p.dy + bar.bottom) / 2),
          45,
          (bar.bottom - p.dy) / 2 + 30,
          pal.p,
          k * 0.7 * str,
          blend,
        );
      }
    case VenireGlowHoldKind.scrub:
      _bloom(canvas, p, 46, pal.p, k * 1.1, blend);
  }
}

/// Draws a slow sweeping wait light across [areaRoot].
void paintVenireGlowWait(
  Canvas canvas,
  Size size,
  Rect? areaRoot,
  Offset origin,
  double tMs,
  double strength,
  VenireGlowPalette pal,
  BlendMode blend, {
  bool enableParticles = true,
}) {
  if (strength <= 0.001) return;
  final w = size.width;
  final shifted = areaRoot?.shift(-origin);
  final area = shifted != null && !shifted.isEmpty
      ? shifted
      : Rect.fromLTRB(0, size.height * 0.45, w, size.height * 0.75);
  final y = area.top + 40;
  final x = area.left - 80 + ((tMs / 1400) % 1) * (area.width + 160);
  _ellipse(
    canvas,
    Offset(x, y),
    160,
    70,
    pal.p,
    pal.cap * 0.9 * strength,
    blend,
  );
  if (enableParticles) {
    _dotRow(
      canvas,
      y + 60,
      math.max(area.left, x - 60),
      math.min(area.right, x + 60),
      pal.dotColor(pal.p, 0.55 * strength),
      tMs,
    );
  }
}

/// Draws two wide, faint ellipses at the tapped line height [y].
void paintVenireLineBand(
  Canvas canvas,
  Size size,
  double y,
  double b,
  VenireGlowPalette pal,
  BlendMode blend,
) {
  if (b <= 0.001 || b >= 1.0) return;
  final w = size.width;
  final env = math.pow(math.sin(math.pi * b), 1.5).toDouble();
  final grow = 0.85 + 0.15 * (1 - math.pow(1 - b, 3));
  final a = (pal.dark ? 0.42 : 0.34) * env;
  final radius = w * 0.36 * grow;
  final k1 = _lift(pal.p, pal.dark);
  final k3 = _lift(pal.t, pal.dark);
  for (final (color, offset, m) in [(k1, -0.18, 1.0), (k3, 0.22, 0.8)]) {
    final center = Offset(w * (0.5 + offset), y);
    canvas
      ..save()
      ..translate(center.dx, center.dy)
      ..scale(2.6 * grow, 1)
      ..drawCircle(
        Offset.zero,
        radius,
        Paint()
          ..blendMode = blend
          ..shader = ui.Gradient.radial(
            Offset.zero,
            radius,
            [
              color.withValues(alpha: (a * m).clamp(0.0, 1.0)),
              color.withValues(alpha: (a * m * 0.45).clamp(0.0, 1.0)),
              color.withValues(alpha: 0),
            ],
            const [0, 0.55, 1],
          ),
      )
      ..restore();
  }
}

/// Draws a sideways wash sweeping in from the tapped next/previous side.
void paintVenireSideFlow(
  Canvas canvas,
  Size size,
  double u, {
  required bool fromEnd,
  required VenireGlowPalette pal,
  required BlendMode blend,
  bool enableParticles = true,
}) {
  if (u <= 0 || u >= 1) return;
  final w = size.width;
  final h = size.height;
  final dir = fromEnd ? 1.0 : -1.0;
  final e = _easeOut(u);
  final travel = w * 0.9;
  final center = Offset(w / 2 + dir * travel * (1 - e), h / 2);
  final a =
      pal.cap *
      1.25 *
      math.min(1, u * 2.2) *
      (1 - _smoothstep((u - 0.55) / 0.45));
  _bloom(canvas, center, math.max(w * 0.62, 200), pal.p, a, blend);
  if (enableParticles && pal.cap > 0) {
    _dotRow(
      canvas,
      center.dy + 120,
      center.dx - 70,
      center.dx + 70,
      pal.dotColor(pal.p, 0.6 * a / pal.cap),
      u * VenireActionGlowMetrics.sideFlowMs,
    );
  }
}

/// Draws a vertical flow light travelling with item/lyric transitions.
void paintVenireFlowLight(
  Canvas canvas,
  Size size,
  Rect? areaRoot,
  Offset origin,
  double u, {
  required bool forward,
  required VenireGlowPalette pal,
  required BlendMode blend,
}) {
  if (u <= 0 || u >= 1) return;
  final w = size.width;
  final h = size.height;
  final shifted = areaRoot?.shift(-origin);
  final area = shifted ?? Rect.fromLTWH(0, h * 0.35, w, h * 0.45);
  final start = forward ? area.bottom + h * 0.25 : area.top - h * 0.25;
  final end = area.top + area.height * 0.3;
  final move = _easeOut(math.min(1, u / 0.85));
  final y = start + (end - start) * move;
  final rise = _easeOut(math.min(1, u / 0.2));
  final fall = u < 0.85 ? 1.0 : 1 - _smoothstep((u - 0.85) / 0.15);
  final ry = h * (0.25 - 0.16 * move);
  final clipped = shifted != null && area.width < w * 0.8;
  if (clipped) {
    canvas
      ..save()
      ..clipRect(area);
  }
  _ellipse(
    canvas,
    Offset(area.center.dx, y),
    w * 0.62,
    ry,
    pal.p,
    pal.cap * 1.3 * rise * fall,
    blend,
  );
  if (clipped) canvas.restore();
}

void _softPlainBloom(
  Canvas canvas,
  Offset center,
  double radius,
  Color color,
  double alpha,
  BlendMode blend,
) {
  if (radius <= 0 || alpha <= 0.001) return;
  canvas.drawCircle(
    center,
    radius,
    Paint()
      ..blendMode = blend
      ..shader = ui.Gradient.radial(center, radius, [
        color.withValues(alpha: alpha.clamp(0.0, 1.0)),
        color.withValues(alpha: 0),
      ]),
  );
}

void _bloom(
  Canvas canvas,
  Offset center,
  double radius,
  Color color,
  double alpha,
  BlendMode blend,
) {
  if (radius <= 1 || alpha <= 0.002) return;
  final a = alpha.clamp(0.0, 1.0);
  canvas.drawCircle(
    center,
    radius,
    Paint()
      ..blendMode = blend
      ..shader = ui.Gradient.radial(
        center,
        radius,
        [
          color.withValues(alpha: a),
          color.withValues(alpha: a * 0.45),
          color.withValues(alpha: 0),
        ],
        const [0, 0.5, 1],
      ),
  );
}

void _ellipse(
  Canvas canvas,
  Offset center,
  double rx,
  double ry,
  Color color,
  double alpha,
  BlendMode blend,
) {
  if (rx <= 1 || ry <= 1 || alpha <= 0.002) return;
  final a = alpha.clamp(0.0, 1.0);
  canvas
    ..save()
    ..translate(center.dx, center.dy)
    ..scale(rx / ry, 1)
    ..drawCircle(
      Offset.zero,
      ry,
      Paint()
        ..blendMode = blend
        ..shader = ui.Gradient.radial(
          Offset.zero,
          ry,
          [
            color.withValues(alpha: a),
            color.withValues(alpha: a * 0.35),
            color.withValues(alpha: 0),
          ],
          const [0, 0.55, 1],
        ),
    )
    ..restore();
}

void _ring(
  Canvas canvas,
  Offset center,
  double radius,
  Color color,
  double alpha,
  BlendMode blend, {
  double width = 0.16,
}) {
  if (radius <= 1 || alpha <= 0.002) return;
  final a = alpha.clamp(0.0, 1.0);
  canvas.drawCircle(
    center,
    radius,
    Paint()
      ..blendMode = blend
      ..shader = ui.Gradient.radial(
        center,
        radius,
        [
          const Color(0x00000000),
          color.withValues(alpha: 0),
          color.withValues(alpha: a),
          color.withValues(alpha: 0),
        ],
        [0, math.max(0.0, 1 - width * 2), 1 - width, 1],
      ),
  );
}

void _dot(Canvas canvas, Offset center, double radius, Color color) {
  if (radius <= 0.15 || color.a <= 0.01) return;
  canvas.drawCircle(center, radius, Paint()..color = color);
}

void _dotRow(
  Canvas canvas,
  double y,
  double x0,
  double x1,
  Color color,
  double tMs,
) {
  if (color.a <= 0.01) return;
  var x = x0;
  while (x <= x1) {
    final n = 0.5 + 0.5 * math.sin(x * 0.05 + tMs * 0.004);
    _dot(canvas, Offset(x, y), 1.3 * (0.4 + 0.6 * n), color);
    x += 6;
  }
}

Color _lift(Color c, bool dark) {
  double ch(double v) => dark ? math.min(1, v * 1.15 + 25 / 255) : v * 0.55 + 0.45;
  return Color.from(alpha: 1, red: ch(c.r), green: ch(c.g), blue: ch(c.b));
}

double _bell(double t) => math.sin(math.pi * t.clamp(0.0, 1.0));

double _softBell(double t) {
  final x = t.clamp(0.0, 1.0);
  return x < 0.3
      ? math.sin(math.pi / 2 * (x / 0.3))
      : 0.5 + 0.5 * math.cos(math.pi * (x - 0.3) / 0.7);
}

double _swell(double t) {
  final u = t.clamp(0.0, 1.0);
  const peak = VenireActionGlowMetrics.swellPeak;
  if (u < peak) return math.sin(math.pi / 2 * u / peak);
  final v = (u - peak) / (1 - peak);
  return 1 - v * v * (3 - 2 * v);
}

double _easeOut(double t) => 1 - math.pow(1 - t.clamp(0.0, 1.0), 3).toDouble();

double _smoothstep(double x) {
  final c = x.clamp(0.0, 1.0);
  return c * c * (3 - 2 * c);
}

const double _tau = 2 * math.pi;
