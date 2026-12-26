import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

// Captured from ref/Yoin/harmony at 4de5a6e9. Compare decoded RGBA pixels
// independently of PNG metadata and local reference directories.
const _fixture = 'test/fixtures/yoin_action_glow_rgba_sha256.json';
const _shotsDir = '../../../docs/parity/screenshots/action_glow';

const _size = Size(412, 732);
const _seed = Color(0xFF4F6D7A);

const _playRect = Rect.fromLTWH(130, 560, 152, 56);
const _nextRect = Rect.fromLTWH(290, 560, 56, 56);
const _heartRect = Rect.fromLTWH(332, 470, 48, 48);
const _ratingRect = Rect.fromLTWH(340, 160, 48, 220);
const _scrubRect = Rect.fromLTWH(66, 636, 280, 40);
const _lyricsRect = Rect.fromLTWH(24, 240, 364, 260);
const _devicesRect = Rect.fromLTWH(320, 620, 48, 48);
const _shuffleRect = Rect.fromLTWH(300, 560, 56, 56);
const _writeRect = Rect.fromLTWH(60, 610, 96, 40);

Future<Uint8List> _renderFrameBytes(
  bool dark,
  void Function(Canvas canvas, ColorScheme scheme, BlendMode blend) draw,
) async {
  final scheme = ColorScheme.fromSeed(
    seedColor: _seed,
    brightness: dark ? Brightness.dark : Brightness.light,
  );
  final bg = dark ? const Color(0xFF141218) : const Color(0xFFFAF8FF);
  final blend = dark ? BlendMode.screen : BlendMode.srcOver;
  final recorder = ui.PictureRecorder();
  final canvas = Canvas(recorder);
  canvas.drawRect(Offset.zero & _size, Paint()..color = bg);
  draw(canvas, scheme, blend);
  final picture = recorder.endRecording();
  final image = await picture.toImage(
    _size.width.toInt(),
    _size.height.toInt(),
  );
  final byteData = await image.toByteData(format: ui.ImageByteFormat.rawRgba);
  picture.dispose();
  image.dispose();
  return byteData!.buffer.asUint8List();
}

void main() {
  test('Yoin reference matches all 222 rendered RGBA frames', () async {
    final reference =
        jsonDecode(File(_fixture).readAsStringSync()) as Map<String, dynamic>;
    final tapLayer = VenireDotLayers(1);
    final checked = <String, int>{};

    Future<void> recordAndCompare(
      String seq,
      int index,
      bool dark,
      void Function(Canvas canvas, ColorScheme scheme, BlendMode blend) draw,
    ) async {
      final rgba = await _renderFrameBytes(dark, draw);
      expect(index, checked[seq] ?? 0);
      expect(
        sha256.convert(rgba).toString(),
        reference[seq][index],
        reason: '$seq frame $index',
      );
      checked[seq] = index + 1;
    }

    for (final dark in [true, false]) {
      final suffix = dark ? 'dark' : 'light';

      for (var i = 0; i < 20; i++) {
        final tMs = i * 100.0;
        await recordAndCompare('play_burst_$suffix', i, dark, (
          canvas,
          scheme,
          blend,
        ) {
          final pal = VenireGlowPalette.fromColorScheme(scheme);
          final sweep = Curves.fastOutSlowIn.transform(
            (tMs / VenireActionGlowMetrics.playBurstMs).clamp(0.0, 1.0),
          );
          paintVenireTransportBurst(
            canvas,
            _size,
            _playRect.center,
            sweep,
            isPlay: true,
            pal: pal,
            blend: blend,
          );
          final td = tMs / VenireActionGlowMetrics.tapDotsMs;
          if (td > 0 && td < 1) {
            paintVenireTapDots(
              canvas,
              tapLayer,
              _playRect,
              0,
              td,
              pal.tapDotColor,
            );
          }
        });
      }

      for (var i = 0; i < 23; i++) {
        final tMs = i * 100.0;
        await recordAndCompare('pause_burst_$suffix', i, dark, (
          canvas,
          scheme,
          blend,
        ) {
          final pal = VenireGlowPalette.fromColorScheme(scheme);
          final sweep = Curves.fastOutSlowIn.transform(
            (tMs / VenireActionGlowMetrics.pauseBurstMs).clamp(0.0, 1.0),
          );
          paintVenireTransportBurst(
            canvas,
            _size,
            _playRect.center,
            sweep,
            isPlay: false,
            pal: pal,
            blend: blend,
          );
          final td = tMs / VenireActionGlowMetrics.tapDotsMs;
          if (td > 0 && td < 1) {
            paintVenireTapDots(
              canvas,
              tapLayer,
              _playRect,
              0,
              td,
              pal.tapDotColor,
            );
          }
        });
      }

      const favGlow = VenireActionGlow(
        kind: VenireActionGlowKind.favoriteOn,
        anchorRoot: _heartRect,
        bornUptimeMs: 0,
      );
      for (var i = 0; i < 15; i++) {
        final tMs = i * 100.0;
        await recordAndCompare('favorite_on_$suffix', i, dark, (
          canvas,
          scheme,
          blend,
        ) {
          final pal = VenireGlowPalette.fromColorScheme(scheme);
          paintVenireActionGlow(
            canvas,
            _size,
            favGlow,
            tMs,
            Offset.zero,
            pal,
            blend,
          );
        });
      }
    }

    for (var i = 0; i < 11; i++) {
      final tMs = i * 100.0;
      await recordAndCompare('skip_next_dark', i, true, (
        canvas,
        scheme,
        blend,
      ) {
        final pal = VenireGlowPalette.fromColorScheme(scheme);
        final td = tMs / VenireActionGlowMetrics.tapDotsMs;
        if (td > 0 && td < 1) {
          paintVenireTapDots(
            canvas,
            tapLayer,
            _nextRect,
            1,
            td,
            pal.tapDotColor,
          );
        }
      });
    }

    const gatherGlow = VenireActionGlow(
      kind: VenireActionGlowKind.gatherInto,
      anchorRoot: _heartRect,
      bornUptimeMs: 0,
    );
    for (var i = 0; i < 14; i++) {
      final tMs = i * 100.0;
      await recordAndCompare('gather_into_dark', i, true, (
        canvas,
        scheme,
        blend,
      ) {
        final pal = VenireGlowPalette.fromColorScheme(scheme);
        paintVenireActionGlow(
          canvas,
          _size,
          gatherGlow,
          tMs,
          Offset.zero,
          pal,
          blend,
        );
      });
    }

    final ratingPt = venireRatingGlowPoint(
      _ratingRect,
      10.0,
      vertical: true,
      rtl: false,
    );
    final ratingGlow = VenireActionGlow(
      kind: VenireActionGlowKind.ratingCommit,
      anchorRoot: Rect.fromCircle(center: ratingPt, radius: 1),
      bornUptimeMs: 0,
      value: 10.0,
    );
    for (var i = 0; i < 18; i++) {
      final tMs = i * 100.0;
      await recordAndCompare('rating_full_dark', i, true, (
        canvas,
        scheme,
        blend,
      ) {
        final pal = VenireGlowPalette.fromColorScheme(scheme);
        paintVenireActionGlow(
          canvas,
          _size,
          ratingGlow,
          tMs,
          Offset.zero,
          pal,
          blend,
        );
      });
    }

    final seekPt = Offset(
      _scrubRect.left + _scrubRect.width * 0.65,
      _scrubRect.center.dy,
    );
    final seekGlow = VenireActionGlow(
      kind: VenireActionGlowKind.seekRelease,
      anchorRoot: Rect.fromCircle(center: seekPt, radius: 1),
      bornUptimeMs: 0,
    );
    for (var i = 0; i < 14; i++) {
      final tMs = i * 50.0;
      await recordAndCompare('seek_release_dark', i, true, (
        canvas,
        scheme,
        blend,
      ) {
        final pal = VenireGlowPalette.fromColorScheme(scheme);
        paintVenireActionGlow(
          canvas,
          _size,
          seekGlow,
          tMs,
          Offset.zero,
          pal,
          blend,
        );
      });
    }

    const noteGlow = VenireActionGlow(
      kind: VenireActionGlowKind.noteSave,
      anchorRoot: _writeRect,
      bornUptimeMs: 0,
      targetY: 360,
      areaRoot: _lyricsRect,
    );
    for (var i = 0; i < 18; i++) {
      final tMs = i * 100.0;
      await recordAndCompare('note_save_dark', i, true, (
        canvas,
        scheme,
        blend,
      ) {
        final pal = VenireGlowPalette.fromColorScheme(scheme);
        paintVenireActionGlow(
          canvas,
          _size,
          noteGlow,
          tMs,
          Offset.zero,
          pal,
          blend,
        );
      });
    }

    const handoffGlow = VenireActionGlow(
      kind: VenireActionGlowKind.deviceHandoff,
      anchorRoot: _devicesRect,
      bornUptimeMs: 0,
    );
    for (var i = 0; i < 22; i++) {
      final tMs = i * 100.0;
      await recordAndCompare('device_handoff_dark', i, true, (
        canvas,
        scheme,
        blend,
      ) {
        final pal = VenireGlowPalette.fromColorScheme(scheme);
        paintVenireActionGlow(
          canvas,
          _size,
          handoffGlow,
          tMs,
          Offset.zero,
          pal,
          blend,
        );
      });
    }

    const shuffleGlow = VenireActionGlow(
      kind: VenireActionGlowKind.shuffleOn,
      anchorRoot: _shuffleRect,
      bornUptimeMs: 0,
    );
    for (var i = 0; i < 9; i++) {
      final tMs = i * 100.0;
      await recordAndCompare('shuffle_on_dark', i, true, (
        canvas,
        scheme,
        blend,
      ) {
        final pal = VenireGlowPalette.fromColorScheme(scheme);
        paintVenireActionGlow(
          canvas,
          _size,
          shuffleGlow,
          tMs,
          Offset.zero,
          pal,
          blend,
        );
      });
    }

    expect(
      checked,
      reference.map((name, frames) => MapEntry(name, (frames as List).length)),
    );
    expect(checked.length, 13);
    expect(checked.values.reduce((a, b) => a + b), 222);
  });

  // Generate presentation sheets only on explicit golden updates.
  if (!autoUpdateGoldenFiles) return;
  test('render the four motion tiers for the design guide', () async {
    final tapLayer = VenireDotLayers(1);
    final fontFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');
    if (fontFile.existsSync()) {
      final loader = FontLoader('VenireParityLabel')
        ..addFont(
          Future<ByteData>.value(
            ByteData.sublistView(fontFile.readAsBytesSync()),
          ),
        );
      await loader.load();
    }
    Directory(_shotsDir).createSync(recursive: true);
    for (final dark in [true, false]) {
      final suffix = dark ? 'dark' : 'light';
      final tiers = VenireMotionTier.values;
      const cellW = 412.0;
      const cellH = 732.0;
      const labelH = 56.0;
      final scheme = ColorScheme.fromSeed(
        seedColor: _seed,
        brightness: dark ? Brightness.dark : Brightness.light,
      );
      final bg = dark ? const Color(0xFF141218) : const Color(0xFFFAF8FF);
      final fg = dark ? Colors.white : const Color(0xFF1C1B1F);
      final blend = dark ? BlendMode.screen : BlendMode.srcOver;
      final pal = VenireGlowPalette.fromColorScheme(scheme);

      final recorder = ui.PictureRecorder();
      final canvas = Canvas(recorder);
      canvas.drawRect(
        Rect.fromLTWH(0, 0, cellW * tiers.length, cellH + labelH),
        Paint()
          ..color = dark ? const Color(0xFF0B0A0E) : const Color(0xFFECEAF2),
      );
      for (var i = 0; i < tiers.length; i++) {
        final tier = tiers[i];
        final x0 = i * cellW;
        canvas
          ..save()
          ..translate(x0, labelH)
          ..clipRect(Offset.zero & _size)
          ..drawRect(Offset.zero & _size, Paint()..color = bg);

        if (tier.enableActionGlow) {
          final sweep = Curves.fastOutSlowIn.transform(
            400.0 / VenireActionGlowMetrics.playBurstMs,
          );
          paintVenireTransportBurst(
            canvas,
            _size,
            _playRect.center,
            sweep,
            isPlay: true,
            pal: pal,
            blend: blend,
          );
          if (tier.enableActionGlowParticles) {
            paintVenireTapDots(
              canvas,
              tapLayer,
              _playRect,
              0,
              400.0 / VenireActionGlowMetrics.tapDotsMs,
              pal.tapDotColor,
            );
          }
          paintVenireActionGlow(
            canvas,
            _size,
            const VenireActionGlow(
              kind: VenireActionGlowKind.favoriteOn,
              anchorRoot: _heartRect,
              bornUptimeMs: 0,
            ),
            400,
            Offset.zero,
            pal,
            blend,
            enableParticles: tier.enableActionGlowParticles,
          );
          if (tier.enableActionGlowAmbient) {
            paintVenireGlowWait(
              canvas,
              _size,
              _lyricsRect,
              Offset.zero,
              400,
              1.0,
              pal,
              blend,
              enableParticles: true,
            );
          }
        }
        // Subtle button anchor guides so viewers can inspect alignment across tiers.
        final outline = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.5
          ..color = scheme.outlineVariant.withValues(alpha: 0.7);
        canvas
          ..drawRRect(
            RRect.fromRectAndRadius(_playRect, const Radius.circular(28)),
            outline,
          )
          ..drawRRect(
            RRect.fromRectAndRadius(_heartRect, const Radius.circular(24)),
            outline,
          )
          ..restore();

        final label = switch (tier) {
          VenireMotionTier.off => 'OFF (0 ticker / 0 paint)',
          VenireMotionTier.reduced => 'REDUCED (0 glow / <=150ms)',
          VenireMotionTier.standard => 'STANDARD (soft glow / 0 dots)',
          VenireMotionTier.rich => 'RICH (full Yoin + dots + wait)',
        };
        final tp = TextPainter(
          text: TextSpan(
            text: label,
            style: TextStyle(
              color: fg,
              fontSize: 16,
              fontWeight: FontWeight.w700,
              fontFamily: 'VenireParityLabel',
            ),
          ),
          textDirection: TextDirection.ltr,
        )..layout(maxWidth: cellW - 24);
        tp.paint(
          canvas,
          Offset(x0 + (cellW - tp.width) / 2, (labelH - tp.height) / 2),
        );
        tp.dispose();
      }
      final picture = recorder.endRecording();
      final img = await picture.toImage(
        (cellW * tiers.length).toInt(),
        (cellH + labelH).toInt(),
      );
      final png = await img.toByteData(format: ui.ImageByteFormat.png);
      picture.dispose();
      img.dispose();
      File('$_shotsDir/motion_tiers_comparison_$suffix.png')
          .writeAsBytesSync(png!.buffer.asUint8List());
    }
  });
}
