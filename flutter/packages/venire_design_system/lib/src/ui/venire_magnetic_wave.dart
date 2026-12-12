import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// 磁力引力波浪场在单个邻近卡片上的采样结果。
@immutable
class VenireMagneticWaveSample {
  const VenireMagneticWaveSample({
    required this.displacement,
    required this.scale,
    required this.tiltX,
    required this.tiltY,
    required this.intensity,
  });

  static const identity = VenireMagneticWaveSample(
    displacement: Offset.zero,
    scale: 1.0,
    tiltX: 0.0,
    tiltY: 0.0,
    intensity: 0.0,
  );

  final Offset displacement;
  final double scale;
  final double tiltX;
  final double tiltY;
  final double intensity;
}

/// 计算引力波浪场对邻近卡片的径向推开、波峰波谷缩放与轻微 3D 倾角。
///
/// - 紧邻焦点卡片的区域形成轻度下沉与向外排开，为放大镜留出呼吸通道；
/// - 外环形成轻微波峰抬升，随距离按升余弦平滑衰减至 0。
VenireMagneticWaveSample computeVenireMagneticWave({
  required Offset itemCenter,
  required Offset focalCenter,
  double influenceRadius = 380.0,
  double maxRepulsion = 16.0,
}) {
  if (influenceRadius <= 0) return VenireMagneticWaveSample.identity;
  final delta = itemCenter - focalCenter;
  final dist = delta.distance;
  if (dist <= 0.5 || dist >= influenceRadius) {
    return VenireMagneticWaveSample.identity;
  }
  final u = (dist / influenceRadius).clamp(0.0, 1.0);
  final envelope = 0.5 * (1.0 + math.cos(math.pi * u));
  final waveSin = math.sin(math.pi * u);
  final push = maxRepulsion * waveSin * math.pow(envelope, 0.55).toDouble();
  final unit = delta / dist;
  final displacement = unit * push;

  final trough = math.exp(-math.pow((u - 0.24) / 0.18, 2));
  final crest = math.exp(-math.pow((u - 0.60) / 0.22, 2));
  final scale = (1.0 - 0.042 * trough + 0.024 * crest).clamp(0.92, 1.06);

  final tiltStrength = 0.036 * waveSin * envelope;
  return VenireMagneticWaveSample(
    displacement: displacement,
    scale: scale,
    tiltX: unit.dy * tiltStrength,
    tiltY: -unit.dx * tiltStrength,
    intensity: envelope,
  );
}
