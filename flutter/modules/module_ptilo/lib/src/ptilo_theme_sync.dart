import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_masonry_grid.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 启动时从 Rust SQLite 设置表读取的已保存外观状态。
typedef PtiloSavedAppearance = ({
  VenirePalettePreset preset,
  ThemeMode themeMode,
  bool amoledBlack,
  VenireMotionTier motionTier,
});

const PtiloSavedAppearance defaultPtiloAppearance = (
  preset: VenirePalettePreset.system,
  themeMode: ThemeMode.dark,
  amoledBlack: false,
  motionTier: VenireMotionTier.rich,
);

/// 将持久化存储的预设 ID（兼容 `VenirePalettePreset.name` 与主题面板 spec ID）映射为 [VenirePalettePreset]。
VenirePalettePreset resolveVenirePalettePreset(
  String? rawId, {
  VenirePalettePreset fallback = VenirePalettePreset.system,
}) => _readPreset(rawId) ?? fallback;

VenirePalettePreset? _readPreset(String? rawId) {
  final id = rawId?.trim() ?? '';
  if (id.isEmpty) return null;
  for (final preset in VenirePalettePreset.values) {
    if (preset.name.toLowerCase() == id.toLowerCase()) {
      return preset;
    }
  }
  return switch (id.toLowerCase().replaceFirst(RegExp(r'^preset_'), '')) {
    'ptilo_sage' => VenirePalettePreset.ptiloSage,
    'lavender' || 'midnight' || 'amoled' => VenirePalettePreset.indigoNight,
    'sakura' => VenirePalettePreset.sakuraClay,
    'matcha' => VenirePalettePreset.emeraldMist,
    'sky' || 'graphite' || 'monochrome' => VenirePalettePreset.fuyunjian,
    'amber' => VenirePalettePreset.rossiCrimson,
    _ => null,
  };
}

/// 将持久化存储的主题模式字符串映射为 [ThemeMode]。
ThemeMode resolveVenireThemeMode(
  String? rawTheme, {
  ThemeMode fallback = ThemeMode.dark,
}) {
  return switch (rawTheme?.trim().toLowerCase()) {
    'light' => ThemeMode.light,
    'dark' => ThemeMode.dark,
    'system' || 'auto' => ThemeMode.system,
    _ => fallback,
  };
}

String serializeVenireThemeMode(ThemeMode mode) => switch (mode) {
  ThemeMode.light => 'light',
  ThemeMode.dark => 'dark',
  ThemeMode.system => 'auto',
};

/// 启动 `runApp` 前读取 Rust SQLite 中保存的主题色板、明暗模式与纯黑开关，消除冷启动闪回默认色。
Future<PtiloSavedAppearance> loadSavedPtiloAppearance({
  required PtiloCoreClient client,
  VenirePalettePreset fallbackPreset = VenirePalettePreset.system,
  ThemeMode fallbackThemeMode = ThemeMode.dark,
}) async {
  try {
    await client.connect();
    Future<String?> read(String key) async {
      try {
        return await client.getSetting(key);
      } catch (e) {
        debugPrint('Ptilo appearance read failed ($key): $e');
        return null;
      }
    }

    final presetRaw = await read('appearance.activeThemePresetId');
    final modeRaw = await read('ui.theme') ?? await read('appearance.appTheme');
    final blackRaw = await read('appearance.blackTheme');
    final tierRaw = await read('appearance.motionTier');
    final reducedRaw = await read('appearance.reducedMotion');
    // Rust has direct KV access. A Room-only host exports these fields under
    // ptiloExtensions because its settings.get whitelist is narrower.
    Map? appearance;
    Map? extensions;
    if (presetRaw == null ||
        modeRaw == null ||
        blackRaw == null ||
        (tierRaw == null && reducedRaw == null)) {
      try {
        final snapshot = jsonDecode(await client.exportSettingsJson());
        if (snapshot is Map) {
          final grouped = snapshot['appearance'];
          final legacy = snapshot['ptiloExtensions'];
          appearance = grouped is Map ? grouped : null;
          extensions = legacy is Map ? legacy : null;
        }
      } catch (e) {
        debugPrint('Ptilo appearance export failed: $e');
      }
    }
    String? fromSnapshot(String field) =>
        (appearance?[field] ?? extensions?[field])?.toString();
    final legacyReduced =
        (reducedRaw ?? fromSnapshot('reducedMotion'))?.trim().toLowerCase() ==
        'true';
    return (
      preset: resolveVenirePalettePreset(
        presetRaw ?? fromSnapshot('activeThemePresetId'),
        fallback: fallbackPreset,
      ),
      themeMode: resolveVenireThemeMode(
        modeRaw ?? fromSnapshot('appTheme'),
        fallback: fallbackThemeMode,
      ),
      amoledBlack:
          (blackRaw ?? fromSnapshot('blackTheme'))?.trim().toLowerCase() ==
          'true',
      motionTier: VenireMotionTier.resolveFromSettings(
        rawTier: tierRaw ?? fromSnapshot('motionTier'),
        legacyReducedMotion: legacyReduced,
      ),
    );
  } catch (e) {
    debugPrint('Ptilo appearance load failed: $e');
    return (
      preset: fallbackPreset,
      themeMode: fallbackThemeMode,
      amoledBlack: false,
      motionTier: VenireMotionTier.rich,
    );
  }
}

extension PtiloAppearanceSettings on PtiloSettingsStore {
  /// Queue one write for a settings gesture before reflecting it in the shell.
  /// The shell callbacks see the updated cache and don't enqueue a second write.
  Future<bool> updateAppearance({
    VenireShellController? shell,
    VenirePalettePreset? preset,
    String? presetId,
    ThemeMode? mode,
    bool? amoledBlack,
    VenireMotionTier? motionTier,
  }) {
    final serialized = mode == null ? null : serializeVenireThemeMode(mode);
    final write = setValues({
      if (preset != null)
        'appearance.activeThemePresetId': presetId ?? preset.name,
      if (serialized != null) ...{
        'ui.theme': serialized,
        'appearance.appTheme': serialized,
      },
      if (amoledBlack != null) 'appearance.blackTheme': amoledBlack,
      if (motionTier != null) ...{
        'appearance.motionTier': motionTier.name,
        'appearance.reducedMotion': motionTier.isReducedOrOff,
      },
    });
    if (preset != null) shell?.setPreset(preset);
    if (mode != null) shell?.setThemeMode(mode);
    if (amoledBlack != null) shell?.setAmoledBlack(amoledBlack);
    if (motionTier != null) shell?.setMotionTier(motionTier);
    return write;
  }

  void persistShellPreset(VenirePalettePreset preset) {
    if (_readPreset(stringValue('appearance.activeThemePresetId', '')) !=
        preset) {
      updateAppearance(preset: preset);
    }
  }

  void persistShellThemeMode(ThemeMode mode) {
    final serialized = serializeVenireThemeMode(mode);
    if (stringValue('ui.theme', '') != serialized) {
      updateAppearance(mode: mode);
    }
  }

  void persistShellAmoledBlack(bool enabled) {
    if (stringValue('appearance.blackTheme', '') != enabled.toString()) {
      updateAppearance(amoledBlack: enabled);
    }
  }

  void persistShellMotionTier(VenireMotionTier tier) {
    final current = VenireMotionTier.resolveFromSettings(
      rawTier: stringValue('appearance.motionTier', ''),
      legacyReducedMotion: boolValue('appearance.reducedMotion', false),
    );
    if (current != tier ||
        stringValue('appearance.motionTier', '') != tier.name) {
      updateAppearance(motionTier: tier);
    }
  }
}

/// The host appearance is loaded before runApp. Workspace hydration only
/// applies workspace preferences and cannot overwrite a newer shell choice.
void applyHydratedSettingsToController({
  required PtiloSettingsStore settingsStore,
  required PtiloWorkspaceController controller,
}) {
  if (settingsStore.hasKey('cards.cardAspectMode')) {
    final rawAspect = settingsStore
        .stringValue('cards.cardAspectMode', '')
        .toLowerCase();
    for (final mode in PtiloCardAspectMode.values) {
      if (mode.name.toLowerCase() == rawAspect) {
        controller.setCardAspectMode(mode);
        break;
      }
    }
  }
  if (settingsStore.hasKey('cards.cardInfoStyle')) {
    final rawStyle = settingsStore
        .stringValue('cards.cardInfoStyle', '')
        .toLowerCase();
    for (final style in PtiloCardInfoStyle.values) {
      if (style.name.toLowerCase() == rawStyle) {
        controller.setCardInfoStyle(style);
        break;
      }
    }
  }
  if (settingsStore.hasKey('danmaku.spamFilterEnabled')) {
    controller.toggleDanmakuSpamFilter(
      settingsStore.boolValue('danmaku.spamFilterEnabled', true),
    );
  }
  controller.setRestoreBubblesOnStartup(
    settingsStore.boolValue('navigation.restoreBubblesOnStartup', true),
  );
}
