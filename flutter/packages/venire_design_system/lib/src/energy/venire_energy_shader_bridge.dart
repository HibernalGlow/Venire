import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';

import 'venire_energy_state.dart';

/// Loads, caches, and warms up Flutter Runtime Effect `.frag` adapters with
/// graceful fallback when running on unsupported Web renderers or low-power mode.
final class VenireEnergyShaderBridge {
  VenireEnergyShaderBridge._();

  static final VenireEnergyShaderBridge I = VenireEnergyShaderBridge._();

  static const String _pkgPrefix = 'packages/venire_design_system/';
  static const String _relDir = 'shaders/adapters/flutter';
  static const String _pkg = '$_pkgPrefix$_relDir';

  static const Map<VenireEnergyScene, String> _assetMap = {
    VenireEnergyScene.spectrumShiftRibbon: '$_pkg/energy_ribbon.frag',
    VenireEnergyScene.concentratedBlueHorizon: '$_pkg/energy_ribbon.frag',
    VenireEnergyScene.radialVoiceBeacon: '$_pkg/radial_voice_beacon.frag',
    VenireEnergyScene.borealisNavyDome: '$_pkg/borealis_dome.frag',
    VenireEnergyScene.thinkingMorphPolygons: '$_pkg/thinking_morph.frag',
  };

  /// Component-level one-shot sweep (button / progress leading edge).
  static const String sweepAsset = '$_pkg/energy_sweep.frag';

  /// Floating dock active capsule (Obsidian Borealis / Light Silk optical glass).
  static const String dockPillAsset = '$_pkg/energy_dock_pill.frag';

  /// Floating dock outer chromatic contour + localized feathered under-glow.
  static const String dockAuraAsset = '$_pkg/energy_dock_aura.frag';

  final Map<String, ui.FragmentProgram> _programs = {};
  final Set<String> _failedAssets = {};
  bool _warmedUp = false;
  Future<void>? _warmingFuture;

  bool get isWarmedUp => _warmedUp;

  Future<void> warmUp() {
    if (_warmedUp) return Future<void>.value();
    return _warmingFuture ??= _warmUpInternal();
  }

  Future<ui.FragmentProgram> _loadWithPackageFallback(String asset) async {
    try {
      return await ui.FragmentProgram.fromAsset(asset);
    } catch (_) {
      // When running tests directly inside `venire_design_system`, Flutter
      // bundles root-package shaders without the `packages/<pkg>/` prefix.
      if (asset.startsWith(_pkgPrefix)) {
        final localAsset = asset.substring(_pkgPrefix.length);
        return await ui.FragmentProgram.fromAsset(localAsset);
      }
      rethrow;
    }
  }

  Future<void> _warmUpInternal() async {
    final uniqueAssets = _assetMap.values.toSet()
      ..add(sweepAsset)
      ..add(dockPillAsset)
      ..add(dockAuraAsset);
    for (final asset in uniqueAssets) {
      if (_programs.containsKey(asset) || _failedAssets.contains(asset)) {
        continue;
      }
      try {
        _programs[asset] = await _loadWithPackageFallback(asset);
      } catch (err) {
        _failedAssets.add(asset);
        debugPrint('[VenireEnergyShaderBridge] Fallback for $asset: $err');
      }
    }
    _warmedUp = true;
    _warmingFuture = null;
  }

  ui.FragmentProgram? programFor(VenireEnergyScene scene) {
    final asset = _assetMap[scene];
    if (asset == null) return null;
    return _programs[asset];
  }

  bool hasShaderFor(VenireEnergyScene scene) => programFor(scene) != null;

  /// Sweep program, or null when unavailable (callers fall back to gradients).
  ui.FragmentProgram? get sweepProgram => _programs[sweepAsset];

  /// Dock active pill program, or null when unavailable.
  ui.FragmentProgram? get dockPillProgram => _programs[dockPillAsset];

  /// Dock outer aura/contour program, or null when unavailable.
  ui.FragmentProgram? get dockAuraProgram => _programs[dockAuraAsset];
}
