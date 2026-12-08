import 'package:flutter/foundation.dart';

/// Semantic AI states driven by Rust FRB streams (Rust never pushes frame ticks).
enum VenireEnergyState {
  idle,
  listening,
  thinking,
  generating,
  completed,
  error,
}

/// Mode A: Utility-First (Rossi / Ptilo — content is king, zero idle glow)
/// Mode B: Dialogue-First (Venire Assistant — muted grayscale canvas + energy)
enum VenireEnergyMode {
  utilityAmbient,
  dialogueImmersive,
}

/// Visual scenes grounded 1:1 in Google Design original assets & video keyframes.
enum VenireEnergyScene {
  spectrumShiftRibbon,
  concentratedBlueHorizon,
  radialVoiceBeacon,
  borealisNavyDome,
  thinkingMorphPolygons,
  recededRest,
}

/// Semantic event contract emitted by Rust FRB backend.
@immutable
final class VenireEnergyEvent {
  const VenireEnergyEvent({
    required this.state,
    this.intensity = 0.72,
    this.progress,
    this.targetRegionId,
  });

  final VenireEnergyState state;
  final double intensity;
  final double? progress;
  final String? targetRegionId;

  VenireEnergyScene get defaultScene => switch (state) {
    VenireEnergyState.idle => VenireEnergyScene.concentratedBlueHorizon,
    VenireEnergyState.listening => VenireEnergyScene.radialVoiceBeacon,
    VenireEnergyState.thinking => VenireEnergyScene.thinkingMorphPolygons,
    VenireEnergyState.generating => VenireEnergyScene.spectrumShiftRibbon,
    VenireEnergyState.completed => VenireEnergyScene.recededRest,
    VenireEnergyState.error => VenireEnergyScene.concentratedBlueHorizon,
  };
}
