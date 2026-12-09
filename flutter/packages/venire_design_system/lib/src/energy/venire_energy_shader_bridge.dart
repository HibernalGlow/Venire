import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';

import 'venire_energy_state.dart';

/// Loads, caches, and warms up Flutter Runtime Effect `.frag` adapters with
/// graceful fallback when running on unsupported Web renderers or low-power mode.
final class VenireEnergyShaderBridge {
  VenireEnergyShaderBridge._();

  static final VenireEnergyShaderBridge I = VenireEnergyShaderBridge._();

  static const String _pkg =
      'packages/venire_design_system/shaders/adapters/flutter';

  static const Map<VenireEnergyScene, String> _assetMap = {
    VenireEnergyScene.spectrumShiftRibbon: '$_pkg/energy_ribbon.frag',
    VenireEnergyScene.concentratedBlueHorizon: '$_pkg/energy_ribbon.frag',
    VenireEnergyScene.radialVoiceBeacon: '$_pkg/radial_voice_beacon.frag',
    VenireEnergyScene.borealisNavyDome: '$_pkg/borealis_dome.frag',
    VenireEnergyScene.thinkingMorphPolygons: '$_pkg/thinking_morph.frag',
  };

  /// Component-level one-shot sweep (button / progress leading edge).
  static const String sweepAsset = '$_pkg/energy_sweep.frag';

  final Map<String, ui.FragmentProgram> _programs = {};
  final Set<String> _failedAssets = {};
  bool _warmedUp = false;

  bool get isWarmedUp => _warmedUp;

  Future<void> warmUp() async {
    if (_warmedUp) return;
    final uniqueAssets = _assetMap.values.toSet()..add(sweepAsset);
    for (final asset in uniqueAssets) {
      if (_programs.containsKey(asset) || _failedAssets.contains(asset)) {
        continue;
      }
      try {
        _programs[asset] = await ui.FragmentProgram.fromAsset(asset);
      } catch (err) {
        _failedAssets.add(asset);
        debugPrint('[VenireEnergyShaderBridge] Fallback for $asset: $err');
      }
    }
    _warmedUp = true;
  }

  ui.FragmentProgram? programFor(VenireEnergyScene scene) {
    final asset = _assetMap[scene];
    if (asset == null) return null;
    return _programs[asset];
  }

  bool hasShaderFor(VenireEnergyScene scene) => programFor(scene) != null;

  /// Sweep program, or null when unavailable (callers fall back to gradients).
  ui.FragmentProgram? get sweepProgram => _programs[sweepAsset];
}
