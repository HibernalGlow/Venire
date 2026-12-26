import 'package:flutter/widgets.dart';

/// 公共包内置 UI 文案（纯 Dart，默认英文）。
///
/// `venire_design_system` 是领域无关公共包，按 AGENTS.md §5 各模块自带 slang
/// 翻译表、不做跨模块共享生成包，因此这里**不提供中文默认值**，也**不使用
/// `context.t`**。宿主模块通过 [VenireUiStringsScope] 注入自身翻译表。
@immutable
class VenireUiStrings {
  const VenireUiStrings({
    this.back = 'Back',
    this.expandAll = 'Expand all',
    this.collapse = 'Collapse',
    this.confirm = 'Confirm',
    this.cancel = 'Cancel',
    this.selectAll = 'Select all',
    this.deselectAll = 'Deselect all',
    this.selectedCount = '{count} selected',
    this.selectedRatio = '{selected} / {total} selected',
    this.retry = 'Retry',
    this.refreshRetry = 'Refresh and retry',
    this.loadingMore = 'Loading more…',
    this.loadFailed = 'Failed to load',
    this.noMore = 'No more items',
    this.quickActions = 'Quick actions',
    this.triStateInclude = 'Include',
    this.triStateExclude = 'Exclude',
    this.triStateIgnore = 'Ignore',
    this.testHint = 'Tap the stage to test',
    this.liveBadge = 'Live',
    this.calmSeedSky = 'Sky',
    this.calmSeedMint = 'Mint',
    this.calmSeedCoral = 'Coral',
    this.calmSeedTangerine = 'Tangerine',
    this.calmSeedIris = 'Iris',
    this.calmSeedSakura = 'Sakura',
    this.calmDensityCompact = 'Compact',
    this.calmDensityComfortable = 'Comfortable',
    this.palettePtiloSage = 'Sage',
    this.paletteFuyunjian = 'Cloud Blue',
    this.paletteRossiCrimson = 'Crimson',
    this.paletteEmeraldMist = 'Emerald',
    this.paletteSakuraClay = 'Sakura Clay',
    this.paletteIndigoNight = 'Indigo Night',
    this.paletteEnergy = 'Venire Energy',
    this.paletteSystem = 'Follow system',
    this.dragToResize = 'Drag to resize',
    this.dragTitleToReorder = 'Drag title to reorder',
    this.motionTierOff = 'Off',
    this.motionTierReduced = 'Reduced',
    this.motionTierStandard = 'Standard',
    this.motionTierRich = 'Rich',
    this.motionTierOffDesc =
        'Disable motion controllers and shaders to save CPU & memory',
    this.motionTierReducedDesc =
        'Essential transitions only, without elastic bounce or shaders',
    this.motionTierStandardDesc =
        'Spatial springs, draggable controls, and soft action lights without particles or GPU shaders',
    this.motionTierRichDesc =
        'Full FlClash spring physics, elastic press, action lights with dot rings, sparkle shader, and theme cross-fade',
  });

  final String back;
  final String expandAll;
  final String collapse;
  final String confirm;
  final String cancel;
  final String selectAll;
  final String deselectAll;

  /// `{count}` 占位符由调用方替换。
  final String selectedCount;

  /// `{selected}` / `{total}` 占位符由调用方替换。
  final String selectedRatio;

  final String retry;
  final String refreshRetry;
  final String loadingMore;
  final String loadFailed;
  final String noMore;
  final String quickActions;
  final String triStateInclude;
  final String triStateExclude;
  final String triStateIgnore;
  final String testHint;
  final String liveBadge;

  final String calmSeedSky;
  final String calmSeedMint;
  final String calmSeedCoral;
  final String calmSeedTangerine;
  final String calmSeedIris;
  final String calmSeedSakura;
  final String calmDensityCompact;
  final String calmDensityComfortable;

  final String palettePtiloSage;
  final String paletteFuyunjian;
  final String paletteRossiCrimson;
  final String paletteEmeraldMist;
  final String paletteSakuraClay;
  final String paletteIndigoNight;
  final String paletteEnergy;
  final String paletteSystem;
  final String dragToResize;
  final String dragTitleToReorder;

  final String motionTierOff;
  final String motionTierReduced;
  final String motionTierStandard;
  final String motionTierRich;
  final String motionTierOffDesc;
  final String motionTierReducedDesc;
  final String motionTierStandardDesc;
  final String motionTierRichDesc;

  static const VenireUiStrings fallback = VenireUiStrings();

  /// 把 `{name}` 占位符替换为 [values] 里的对应值。
  static String format(String template, Map<String, Object> values) {
    var result = template;
    for (final entry in values.entries) {
      result = result.replaceAll('{${entry.key}}', '${entry.value}');
    }
    return result;
  }
}

/// 向子树注入宿主模块的 UI 文案表。
class VenireUiStringsScope extends InheritedWidget {
  const VenireUiStringsScope({
    super.key,
    required this.strings,
    required super.child,
  });

  final VenireUiStrings strings;

  static VenireUiStrings of(BuildContext context) =>
      context
          .dependOnInheritedWidgetOfExactType<VenireUiStringsScope>()
          ?.strings ??
      VenireUiStrings.fallback;

  @override
  bool updateShouldNotify(covariant VenireUiStringsScope oldWidget) =>
      oldWidget.strings != strings;
}
