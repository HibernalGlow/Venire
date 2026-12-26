import 'dart:math' as math;

import 'package:flutter/material.dart' show Brightness, ColorScheme;
import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

/// Canonical constants for the reactive action-light and transport-pulse
/// system (1:1 port of Yoin `ActionGlow.kt`, `EdgeDotBand.kt`,
/// `NowPlayingAuroraBackground.kt`, and `TransportPulse.kt`).
abstract final class VenireActionGlowMetrics {
  static const int playBurstMs = 1900;
  static const int pauseBurstMs = 2200;
  static const int tapDotsMs = 1050;
  static const int lineBandMs = 1400;
  static const int sideFlowMs = 900;
  static const int flowLightMs = 1100;
  static const int playModeOnMs = 800;
  static const int playModeOffMs = 550;
  static const int translationWaveMs = 1900;
  static const double translationWaveBandDp = 40.0;
  static const double translationWaveMsPerDp = 0.55;
  static const double translationWaveBandLifeMs = 1100.0;

  static const int maxRunningGlows = 6;
  static const int maxPendingGlows = 6;
  static const int handOverMs = 160;
  static const int transportTapValidityMs = 3000;
  static const int playSettleDipWindowMs = 600;
  static const int previousRestartJumpMs = 1000;
  static const int lineTapFingerValidityMs = 1500;
  static const int unknownTapPositionMs = -1;

  static const double fullRatingScale = 10.0;
  static const double fullRating = 9.5;
  static const double swellPeak = 0.28;

  static const double pulseAlphaDark = 0.42;
  static const double pulseAlphaLight = 0.34;
  static const double glowCapDark = 0.42;
  static const double glowCapLight = 0.40;

  static const double tapPitch = 4.6;
  static const double tapReach = 72.0;
  static const double tapDotRadius = 1.7;
  static const double tapDotAlphaDark = 0.75;
  static const double tapDotAlphaLight = 0.60;
}

/// All 19 action-light kinds ported 1:1 from Yoin `ActionGlowKind`.
enum VenireActionGlowKind {
  /// Filled heart: two beats, then a ring of dots flies out.
  favoriteOn(1400),

  /// Emptied heart: a dim bloom drawn back into it.
  favoriteOff(700),

  /// Added somewhere: dots pour in, then a bloom.
  gatherInto(1300),

  /// Rating landed ([VenireActionGlow.value] 0.1-10): band leaves bar; full marks spray dots.
  ratingCommit(1300),

  /// Rating cleared: light drains down the bar.
  ratingClear(800),

  /// Shuffle enabled: quiet cover-colored swell.
  shuffleOn(VenireActionGlowMetrics.playModeOnMs),

  /// Shuffle disabled: dimmer glow drawn back in.
  shuffleOff(VenireActionGlowMetrics.playModeOffMs),

  /// Repeat all enabled: quiet cover-colored swell.
  repeatAll(VenireActionGlowMetrics.playModeOnMs),

  /// Repeat one enabled: quiet cover-colored swell.
  repeatOne(VenireActionGlowMetrics.playModeOnMs),

  /// Repeat off: dimmer glow drawn back in.
  repeatOff(VenireActionGlowMetrics.playModeOffMs),

  /// Seek released: flash where the playhead landed.
  seekRelease(650),

  /// Note saved: ink rises from anchor to target line, which glows.
  noteSave(1700),

  /// Note deleted: line light shrinks back.
  noteDelete(700),

  /// New lyrics or translation arrived: lines light top to bottom.
  lyricsReveal(1300),

  /// Translation shown (value >= 0.5) or hidden (value < 0.5): wave from current line.
  translationWave(VenireActionGlowMetrics.translationWaveMs),

  /// Playback moved to another device: light drops down, ring returns from bottom.
  deviceHandoff(2100),

  /// Keep screen on / pin: whole surface brightens briefly.
  roomLift(900),

  /// Cover / control hold menu opened: ring closes in on the anchor.
  coverHold(700),

  /// Line copied or shared: horizontal band at [VenireActionGlow.targetY].
  lineGlow(1400);

  const VenireActionGlowKind(this.durationMs);

  final int durationMs;

  bool get isPlayMode =>
      this == shuffleOn ||
      this == shuffleOff ||
      this == repeatAll ||
      this == repeatOne ||
      this == repeatOff;

  bool get isTranslationWave => this == translationWave;

  int durationFor(double value) =>
      this == ratingCommit && value >= VenireActionGlowMetrics.fullRating
      ? 1700
      : durationMs;

  bool get anchorless =>
      this == roomLift || this == lyricsReveal || this == translationWave;
}

const int _notRetired = 1 << 62;

/// One fired action light.
@immutable
final class VenireActionGlow {
  const VenireActionGlow({
    required this.kind,
    required this.anchorRoot,
    required this.bornUptimeMs,
    this.value = 0,
    this.targetY = double.nan,
    this.areaRoot,
    this.retiredUptimeMs = _notRetired,
  });

  final VenireActionGlowKind kind;
  final Rect anchorRoot;
  final int bornUptimeMs;
  final double value;
  final double targetY;
  final Rect? areaRoot;
  final int retiredUptimeMs;

  bool get retired => retiredUptimeMs != _notRetired;

  int get durationMs => kind.durationFor(value);

  bool isDone(int nowMs) =>
      nowMs - bornUptimeMs > durationMs ||
      nowMs - retiredUptimeMs > VenireActionGlowMetrics.handOverMs;

  VenireActionGlow retire(int atMs) => VenireActionGlow(
    kind: kind,
    anchorRoot: anchorRoot,
    bornUptimeMs: bornUptimeMs,
    value: value,
    targetY: targetY,
    areaRoot: areaRoot,
    retiredUptimeMs: atMs,
  );
}

/// Appends [incoming] to [glows], retiring any active glow in the same family
/// (play-mode or translation-wave) so rapid toggles hand over cleanly.
void addVenireActionGlowHandingOver(
  List<VenireActionGlow> glows,
  VenireActionGlow incoming,
) {
  if (incoming.kind.isPlayMode || incoming.kind.isTranslationWave) {
    for (var i = 0; i < glows.length; i++) {
      final g = glows[i];
      final sameFamily = incoming.kind.isPlayMode
          ? g.kind.isPlayMode
          : g.kind == incoming.kind;
      if (sameFamily && !g.retired) {
        glows[i] = g.retire(incoming.bornUptimeMs);
      }
    }
  }
  glows.add(incoming);
}

enum VenireGlowHoldKind { rating, scrub }

/// Active finger hold on a rating column or scrub bar.
@immutable
final class VenireGlowHold {
  const VenireGlowHold({
    required this.kind,
    required this.pointRoot,
    required this.barRoot,
    this.value = 0,
  });

  final VenireGlowHoldKind kind;
  final Offset pointRoot;
  final Rect barRoot;
  final double value;
}

/// Returns the anchor point for [value] (0-10) on a rating bar.
Offset venireRatingGlowPoint(
  Rect bar,
  double value, {
  required bool vertical,
  required bool rtl,
}) {
  final f = (value / VenireActionGlowMetrics.fullRatingScale).clamp(0.0, 1.0);
  if (vertical) return Offset(bar.center.dx, bar.bottom - bar.height * f);
  final x = rtl ? bar.right - bar.width * f : bar.left + bar.width * f;
  return Offset(x, bar.center.dy);
}

/// Returns [VenireActionGlowKind.ratingClear] for cleared ratings, else commit.
VenireActionGlowKind venireRatingGlowKind(double? value) =>
    value == null || value <= 0
    ? VenireActionGlowKind.ratingClear
    : VenireActionGlowKind.ratingCommit;

/// Recorded transport key press used for hex-lattice stadium tap dots.
@immutable
final class VenireTapDots {
  const VenireTapDots({
    required this.boundsRoot,
    required this.lean,
    required this.atUptimeMs,
  });

  final Rect boundsRoot;
  final int lean;
  final int atUptimeMs;
}

/// Imperative play/pause burst command for hosts without a [VenireTransportPulseKey].
@immutable
final class VenireDirectBurst {
  const VenireDirectBurst({
    required this.isPlay,
    required this.atUptimeMs,
    this.focalRoot,
  });

  final bool isPlay;
  final int atUptimeMs;
  final Offset? focalRoot;
}

/// Directional sweep command for item skips.
@immutable
final class VenireDirectSideFlow {
  const VenireDirectSideFlow({
    required this.fromEnd,
    required this.atUptimeMs,
  });

  final bool fromEnd;
  final int atUptimeMs;
}

/// Vertical sweep command for stream/lyric transitions.
@immutable
final class VenireDirectFlowLight {
  const VenireDirectFlowLight({
    required this.forward,
    required this.atUptimeMs,
    this.areaRoot,
  });

  final bool forward;
  final int atUptimeMs;
  final Rect? areaRoot;
}

/// Exact HSL conversion matching Yoin `focus_field.dart` `argbToHsl`.
(double, double, double) venireArgbToHsl(int color) {
  final r = ((color >> 16) & 0xFF) / 255;
  final g = ((color >> 8) & 0xFF) / 255;
  final b = (color & 0xFF) / 255;
  final mx = math.max(r, math.max(g, b));
  final mn = math.min(r, math.min(g, b));
  final l = (mx + mn) / 2;
  var h = 0.0;
  var s = 0.0;
  if (mx != mn) {
    final d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx == r) {
      h = (g - b) / d + (g < b ? 6 : 0);
    } else if (mx == g) {
      h = (b - r) / d + 2;
    } else {
      h = (r - g) / d + 4;
    }
    h *= 60;
  }
  return (h, s, l);
}

/// Glow color palette derived 1:1 from theme primary / secondary / tertiary.
@immutable
final class VenireGlowPalette {
  factory VenireGlowPalette(
    Color primary,
    Color secondary,
    Color tertiary, {
    required bool dark,
  }) => VenireGlowPalette._(
    dark: dark,
    p: _tint(primary, 1.0, dark),
    s: _tint(secondary, 0.5, dark),
    t: _tint(tertiary, 1.0, dark),
    playTint: HSLColor.fromAHSL(
      1,
      venireArgbToHsl(primary.toARGB32()).$1,
      dark ? 0.75 : 0.85,
      dark ? 0.6 : 0.62,
    ).toColor(),
    pauseTint: HSLColor.fromAHSL(
      1,
      venireArgbToHsl(tertiary.toARGB32()).$1,
      dark ? 0.6 : 0.7,
      dark ? 0.6 : 0.62,
    ).toColor(),
    tapDotColor: primary.withValues(
      alpha: dark
          ? VenireActionGlowMetrics.tapDotAlphaDark
          : VenireActionGlowMetrics.tapDotAlphaLight,
    ),
  );

  const VenireGlowPalette._({
    required this.dark,
    required this.p,
    required this.s,
    required this.t,
    required this.playTint,
    required this.pauseTint,
    required this.tapDotColor,
  });

  factory VenireGlowPalette.fromColorScheme(ColorScheme scheme) =>
      VenireGlowPalette(
        scheme.primary,
        scheme.secondary,
        scheme.tertiary,
        dark: scheme.brightness == Brightness.dark,
      );

  final bool dark;
  final Color p;
  final Color s;
  final Color t;
  final Color playTint;
  final Color pauseTint;
  final Color tapDotColor;

  double get cap => dark
      ? VenireActionGlowMetrics.glowCapDark
      : VenireActionGlowMetrics.glowCapLight;

  double get pulseCap => dark
      ? VenireActionGlowMetrics.pulseAlphaDark
      : VenireActionGlowMetrics.pulseAlphaLight;

  static Color _tint(Color color, double satScale, bool dark) {
    final (h, _, _) = venireArgbToHsl(color.toARGB32());
    return HSLColor.fromAHSL(
      1,
      ((h % 360) + 360) % 360,
      (dark ? 0.75 : 0.85) * satScale,
      0.62,
    ).toColor();
  }

  /// Dots read lighter on dark surfaces and darker on light surfaces.
  Color dotColor(Color c, double alpha) {
    final (h, s, l) = venireArgbToHsl(c.toARGB32());
    final light = dark ? math.min(0.8, l + 0.1) : math.max(0.4, l - 0.2);
    return HSLColor.fromAHSL(alpha.clamp(0.0, 1.0), h, s, light).toColor();
  }

  @override
  bool operator ==(Object other) =>
      other is VenireGlowPalette &&
      other.dark == dark &&
      other.p == p &&
      other.s == s &&
      other.t == t &&
      other.playTint == playTint &&
      other.pauseTint == pauseTint &&
      other.tapDotColor == tapDotColor;

  @override
  int get hashCode =>
      Object.hash(dark, p, s, t, playTint, pauseTint, tapDotColor);
}

// ── Transport pulse state machine (1:1 port of TransportPulse.kt) ──

sealed class VenireTransportPulse {
  const VenireTransportPulse();
}

final class VenirePulseNone extends VenireTransportPulse {
  const VenirePulseNone();

  @override
  bool operator ==(Object other) => other is VenirePulseNone;

  @override
  int get hashCode => 0;
}

final class VenirePulseBurst extends VenireTransportPulse {
  const VenirePulseBurst({required this.isPlay, this.focalRoot});

  final bool isPlay;
  final Offset? focalRoot;

  @override
  bool operator ==(Object other) =>
      other is VenirePulseBurst &&
      other.isPlay == isPlay &&
      other.focalRoot == focalRoot;

  @override
  int get hashCode => Object.hash(isPlay, focalRoot);
}

final class VenirePulseFlowLight extends VenireTransportPulse {
  const VenirePulseFlowLight({required this.forward});

  final bool forward;

  @override
  bool operator ==(Object other) =>
      other is VenirePulseFlowLight && other.forward == forward;

  @override
  int get hashCode => forward.hashCode;
}

final class VenirePulseSideFlow extends VenireTransportPulse {
  const VenirePulseSideFlow({required this.fromEnd});

  final bool fromEnd;

  @override
  bool operator ==(Object other) =>
      other is VenirePulseSideFlow && other.fromEnd == fromEnd;

  @override
  int get hashCode => fromEnd.hashCode;
}

@immutable
final class VenireTransportPulseKey {
  const VenireTransportPulseKey({
    required this.songId,
    required this.isPlaying,
    required this.queueIndex,
  });

  final Object songId;
  final bool isPlaying;
  final int queueIndex;

  @override
  bool operator ==(Object other) =>
      other is VenireTransportPulseKey &&
      other.songId == songId &&
      other.isPlaying == isPlaying &&
      other.queueIndex == queueIndex;

  @override
  int get hashCode => Object.hash(songId, isPlaying, queueIndex);
}

enum VenireTransportTapKind { playPause, skipNext, skipPrevious }

@immutable
final class VenireTransportTap {
  const VenireTransportTap({
    required this.centerRoot,
    required this.uptimeMs,
    required this.kind,
    this.songId,
    this.positionMs = VenireActionGlowMetrics.unknownTapPositionMs,
  });

  final Offset centerRoot;
  final int uptimeMs;
  final VenireTransportTapKind kind;
  final Object? songId;
  final int positionMs;

  bool restartedInPlace(Object? songId, int positionMs) =>
      kind == VenireTransportTapKind.skipPrevious &&
      this.songId != null &&
      this.songId == songId &&
      this.positionMs != VenireActionGlowMetrics.unknownTapPositionMs &&
      positionMs <=
          this.positionMs - VenireActionGlowMetrics.previousRestartJumpMs;
}

@immutable
final class VenireLyricsHandover {
  const VenireLyricsHandover({required this.fromSongId, required this.toSongId});

  final Object fromSongId;
  final Object toSongId;
}

@immutable
final class VenirePlaySettle {
  const VenirePlaySettle({
    required this.songId,
    required this.resumeUntilUptimeMs,
    required this.dipUntilUptimeMs,
  });

  factory VenirePlaySettle.after(
    Object songId,
    int nowUptimeMs, {
    int? resumeUntilUptimeMs,
  }) => VenirePlaySettle(
    songId: songId,
    resumeUntilUptimeMs:
        resumeUntilUptimeMs ??
        nowUptimeMs + VenireActionGlowMetrics.transportTapValidityMs,
    dipUntilUptimeMs:
        nowUptimeMs + VenireActionGlowMetrics.playSettleDipWindowMs,
  );

  final Object songId;
  final int resumeUntilUptimeMs;
  final int dipUntilUptimeMs;

  bool absorbs(Object songId, bool isPlaying, int nowUptimeMs) =>
      this.songId == songId &&
      nowUptimeMs <= (isPlaying ? resumeUntilUptimeMs : dipUntilUptimeMs);

  @override
  bool operator ==(Object other) =>
      other is VenirePlaySettle &&
      other.songId == songId &&
      other.resumeUntilUptimeMs == resumeUntilUptimeMs &&
      other.dipUntilUptimeMs == dipUntilUptimeMs;

  @override
  int get hashCode =>
      Object.hash(songId, resumeUntilUptimeMs, dipUntilUptimeMs);
}

VenirePlaySettle? venireSeekPlaySettle(
  Object? songId, {
  required bool playing,
  required int nowUptimeMs,
}) =>
    songId != null && playing
        ? VenirePlaySettle.after(songId, nowUptimeMs)
        : null;

@immutable
final class VenireTransportPulseDecision {
  const VenireTransportPulseDecision(
    this.pulse, {
    required this.tapUsed,
    this.settle,
  });

  final VenireTransportPulse pulse;
  final bool tapUsed;
  final VenirePlaySettle? settle;
}

VenireTransportPulseDecision resolveVenireTransportPulse({
  required VenireTransportPulseKey? previous,
  required VenireTransportPulseKey? current,
  required VenireTransportTap? tap,
  required int nowUptimeMs,
  required bool lyricsPrimary,
  required VenireLyricsHandover? handover,
  VenirePlaySettle? settle,
}) {
  if (previous == null || current == null || previous == current) {
    return VenireTransportPulseDecision(
      const VenirePulseNone(),
      tapUsed: false,
      settle: settle,
    );
  }
  final age = tap == null ? -1 : nowUptimeMs - tap.uptimeMs;
  final freshTap =
      tap != null &&
          age >= 0 &&
          age <= VenireActionGlowMetrics.transportTapValidityMs
      ? tap
      : null;
  final skipTap =
      freshTap != null && freshTap.kind != VenireTransportTapKind.playPause
      ? freshTap
      : null;
  if (previous.songId != current.songId) {
    final VenireTransportPulse pulse;
    if (lyricsPrimary &&
        handover?.fromSongId == previous.songId &&
        handover?.toSongId == current.songId) {
      pulse = const VenirePulseNone();
    } else if (lyricsPrimary) {
      pulse = VenirePulseFlowLight(
        forward: current.queueIndex >= previous.queueIndex,
      );
    } else if (skipTap != null) {
      pulse = VenirePulseSideFlow(
        fromEnd: skipTap.kind == VenireTransportTapKind.skipNext,
      );
    } else {
      pulse = const VenirePulseNone();
    }
    return VenireTransportPulseDecision(
      pulse,
      tapUsed: skipTap != null,
      settle: previous.isPlaying
          ? VenirePlaySettle.after(current.songId, nowUptimeMs)
          : null,
    );
  }
  if (previous.isPlaying == current.isPlaying) {
    return VenireTransportPulseDecision(
      const VenirePulseNone(),
      tapUsed: false,
      settle: settle,
    );
  }
  if (skipTap != null) {
    return VenireTransportPulseDecision(
      const VenirePulseNone(),
      tapUsed: false,
      settle: settle,
    );
  }
  final playTap =
      freshTap != null && freshTap.kind == VenireTransportTapKind.playPause
      ? freshTap
      : null;
  if (playTap == null &&
      settle != null &&
      settle.absorbs(current.songId, current.isPlaying, nowUptimeMs)) {
    return VenireTransportPulseDecision(
      const VenirePulseNone(),
      tapUsed: false,
      settle: current.isPlaying ? null : settle,
    );
  }
  return VenireTransportPulseDecision(
    VenirePulseBurst(isPlay: current.isPlaying, focalRoot: playTap?.centerRoot),
    tapUsed: playTap != null,
  );
}

// ── Bounds probe & zero-rebuild shared signal ──

final Stopwatch _venireGlowUptime = Stopwatch()..start();

int venireGlowUptimeMs() => _venireGlowUptime.elapsedMilliseconds;

/// Lazy global-rect reader attached by [VenireReportGlowBounds].
class VenireGlowRectProbe {
  RenderBox? _box;

  Rect? get rect {
    final box = _box;
    if (box == null || !box.attached || !box.hasSize) return null;
    final r = MatrixUtils.transformRect(
      box.getTransformTo(null),
      Offset.zero & box.size,
    );
    return r.isEmpty ? null : r;
  }
}

/// Internal render-object helper used by [VenireReportGlowBounds].
class RenderVenireGlowBounds extends RenderProxyBox {
  RenderVenireGlowBounds(this._probe);

  VenireGlowRectProbe _probe;

  set probe(VenireGlowRectProbe value) {
    if (identical(value, _probe)) return;
    if (identical(_probe._box, this)) _probe._box = null;
    _probe = value;
    if (attached) _probe._box = this;
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _probe._box = this;
  }

  @override
  void detach() {
    if (identical(_probe._box, this)) _probe._box = null;
    super.detach();
  }
}

/// Zero-rebuild signal connecting controls to a [VenireActionGlowLayer].
class VenireActionGlowSignal {
  VenireActionGlowSignal({int Function()? clock})
    : _now = clock ?? venireGlowUptimeMs;

  final int Function() _now;

  int get nowMs => _now();

  final ValueNotifier<bool> playHeld = ValueNotifier(false);
  final VenireGlowRectProbe playKey = VenireGlowRectProbe();
  final ValueNotifier<VenireTapDots?> tapDots = ValueNotifier(null);
  final List<VenireActionGlow> pendingGlows = [];
  final ValueNotifier<int> glowFires = ValueNotifier(0);
  final ValueNotifier<VenireGlowHold?> glowHold = ValueNotifier(null);
  final ValueNotifier<bool> waiting = ValueNotifier(false);
  final ValueNotifier<int> lineTaps = ValueNotifier(0);
  final ValueNotifier<VenireDirectBurst?> directBurst = ValueNotifier(null);
  final ValueNotifier<VenireDirectSideFlow?> sideFlow = ValueNotifier(null);
  final ValueNotifier<VenireDirectFlowLight?> flowLight = ValueNotifier(null);

  double lineTapY = 0;
  Offset? _pointerDown;
  int _pointerDownMs = 0;

  VenireTransportTap? _lastTap;
  VenireTransportTap? get lastTap => _lastTap;

  Object? committedSongId;
  bool committedPlaying = false;
  VenirePlaySettle? playSettle;
  VenireLyricsHandover? lyricsHandover;
  Rect? waitAreaRoot;

  void recordTapDots(Rect? boundsRoot, {required int lean}) {
    if (boundsRoot == null || boundsRoot.isEmpty) return;
    tapDots.value = VenireTapDots(
      boundsRoot: boundsRoot,
      lean: lean,
      atUptimeMs: _now(),
    );
  }

  void fireGlow(
    VenireActionGlowKind kind,
    Rect? anchorRoot, {
    double value = 0,
    double targetY = double.nan,
    Rect? areaRoot,
  }) {
    final Rect anchor;
    if (anchorRoot != null && !anchorRoot.isEmpty) {
      anchor = anchorRoot;
    } else if (kind.anchorless) {
      anchor = Rect.zero;
    } else {
      return;
    }
    if (pendingGlows.length >= VenireActionGlowMetrics.maxPendingGlows) {
      pendingGlows.removeAt(0);
    }
    pendingGlows.add(
      VenireActionGlow(
        kind: kind,
        anchorRoot: anchor,
        bornUptimeMs: _now(),
        value: value,
        targetY: targetY,
        areaRoot: areaRoot,
      ),
    );
    glowFires.value++;
  }

  void firePlayPauseBurst({required bool isPlay, Offset? focalRoot}) {
    directBurst.value = VenireDirectBurst(
      isPlay: isPlay,
      atUptimeMs: _now(),
      focalRoot: focalRoot,
    );
  }

  void fireSideFlow({required bool fromEnd}) {
    sideFlow.value = VenireDirectSideFlow(fromEnd: fromEnd, atUptimeMs: _now());
  }

  void fireFlowLight({required bool forward, Rect? areaRoot}) {
    flowLight.value = VenireDirectFlowLight(
      forward: forward,
      atUptimeMs: _now(),
      areaRoot: areaRoot,
    );
  }

  void recordPointerDown(Offset global) {
    _pointerDown = global;
    _pointerDownMs = _now();
  }

  void recordLineTap({double? fallbackY}) {
    final at = _pointerDown;
    if (at != null &&
        _now() - _pointerDownMs <=
            VenireActionGlowMetrics.lineTapFingerValidityMs) {
      lineTapY = at.dy;
      lineTaps.value++;
      return;
    }
    if (fallbackY != null) {
      lineTapY = fallbackY;
      lineTaps.value++;
    }
  }

  void recordSeek() {
    final settle = venireSeekPlaySettle(
      committedSongId,
      playing: committedPlaying,
      nowUptimeMs: _now(),
    );
    if (settle != null) playSettle = settle;
  }

  void recordTap(
    Offset centerRoot,
    VenireTransportTapKind kind, {
    int positionMs = VenireActionGlowMetrics.unknownTapPositionMs,
  }) {
    _lastTap = VenireTransportTap(
      centerRoot: centerRoot,
      uptimeMs: _now(),
      kind: kind,
      songId: committedSongId,
      positionMs: positionMs,
    );
  }

  void spendTap() => _lastTap = null;

  void observePlayhead(int positionMs) {
    final tap = _lastTap;
    if (tap == null || !tap.restartedInPlace(committedSongId, positionMs)) {
      return;
    }
    _lastTap = null;
    final songId = tap.songId;
    if (songId != null) {
      playSettle = VenirePlaySettle.after(
        songId,
        _now(),
        resumeUntilUptimeMs:
            tap.uptimeMs + VenireActionGlowMetrics.transportTapValidityMs,
      );
    }
  }

  void dispose() {
    playHeld.dispose();
    tapDots.dispose();
    glowFires.dispose();
    glowHold.dispose();
    waiting.dispose();
    lineTaps.dispose();
    directBurst.dispose();
    sideFlow.dispose();
    flowLight.dispose();
  }
}
