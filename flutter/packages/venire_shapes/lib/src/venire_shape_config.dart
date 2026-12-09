import 'dart:async';

import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

/// 全局几何形状系统的 5 类 UI 表面作用域（对齐 Ptilo / CMP `appearance.shapeApply*`）。
enum VenireShapeSurface {
  avatar,
  hero,
  emptyState,
  badge,
  mediaAccent,
}

/// 全局几何形状随机/轮换触发策略（对齐 `appearance.shapeRandomTrigger`）。
enum VenireShapeRandomTrigger {
  onLaunch('ON_LAUNCH'),
  periodic('PERIODIC'),
  fixed('FIXED');

  const VenireShapeRandomTrigger(this.id);

  final String id;

  static VenireShapeRandomTrigger fromId(String? raw) {
    final normalized = raw?.trim().toUpperCase() ?? '';
    for (final value in values) {
      if (value.id == normalized) return value;
    }
    return VenireShapeRandomTrigger.onLaunch;
  }
}

/// 全局 Expressive 几何形状预设（与 `M3EShapeKind` 一一映射）。
enum VenireShapePreset {
  cookie12Sided('COOKIE_12_SIDED', '十二瓣饼干', '12-Sided', M3EShapeKind.cookie12Sided),
  cookie9Sided('COOKIE_9_SIDED', '九瓣饼干', '9-Sided', M3EShapeKind.cookie9Sided),
  clover4Leaf('CLOVER_4_LEAF', '四叶草', 'Clover', M3EShapeKind.clover4Leaf),
  sunny('SUNNY', '暖阳', 'Sunny', M3EShapeKind.sunny),
  flower('FLOWER', '花簇', 'Flower', M3EShapeKind.flower),
  softBurst('SOFT_BURST', '柔星', 'Soft Burst', M3EShapeKind.softBurst);

  const VenireShapePreset(this.id, this.zhLabel, this.enLabel, this.kind);

  final String id;
  final String zhLabel;
  final String enLabel;
  final M3EShapeKind kind;

  static VenireShapePreset fromId(String? raw) {
    final normalized = raw?.trim().toUpperCase() ?? '';
    for (final value in values) {
      if (value.id == normalized) return value;
    }
    return VenireShapePreset.cookie12Sided;
  }
}

/// Venire 全局形状系统配置（同时支持 [VenireShapeScope] 与 [ThemeExtension] 两种注入方式）。
@immutable
class VenireShapeConfig extends ThemeExtension<VenireShapeConfig> {
  const VenireShapeConfig({
    this.morphEnabled = true,
    this.randomTrigger = VenireShapeRandomTrigger.onLaunch,
    this.randomIntervalSeconds = 30,
    this.fixedHeroPreset = VenireShapePreset.cookie12Sided,
    this.applyAvatars = true,
    this.applyHero = true,
    this.applyEmptyStates = true,
    this.applyBadges = true,
    this.applyMediaAccents = true,
    this.launchSeed = 0,
    this.periodicTick = 0,
  });

  static const VenireShapeConfig defaults = VenireShapeConfig();

  final bool morphEnabled;
  final VenireShapeRandomTrigger randomTrigger;
  final int randomIntervalSeconds;
  final VenireShapePreset fixedHeroPreset;
  final bool applyAvatars;
  final bool applyHero;
  final bool applyEmptyStates;
  final bool applyBadges;
  final bool applyMediaAccents;
  final int launchSeed;
  final int periodicTick;

  /// 从键值设置存储构造全局形状配置（适配 Ptilo / Rossi / Unified 设置表）。
  factory VenireShapeConfig.fromKeyValues({
    required bool Function(String key, bool fallback) readBool,
    required String Function(String key, String fallback) readString,
    required int Function(String key, int fallback) readInt,
    int launchSeed = 0,
    int periodicTick = 0,
  }) {
    return VenireShapeConfig(
      morphEnabled: readBool('appearance.shapeMorphEnabled', true),
      randomTrigger: VenireShapeRandomTrigger.fromId(
        readString('appearance.shapeRandomTrigger', 'ON_LAUNCH'),
      ),
      randomIntervalSeconds: readInt(
        'appearance.shapeRandomIntervalSeconds',
        30,
      ).clamp(5, 300),
      fixedHeroPreset: VenireShapePreset.fromId(
        readString('appearance.shapeFixedHeroPreset', 'COOKIE_12_SIDED'),
      ),
      applyAvatars: readBool('appearance.shapeApplyAvatars', true),
      applyHero: readBool('appearance.shapeApplyHero', true),
      applyEmptyStates: readBool('appearance.shapeApplyEmptyStates', true),
      applyBadges: readBool('appearance.shapeApplyBadges', true),
      applyMediaAccents: readBool('appearance.shapeApplyMediaAccents', true),
      launchSeed: launchSeed,
      periodicTick: periodicTick,
    );
  }

  /// 读取当前上下文生效的全局形状配置：优先 [VenireShapeScope]，其次 [ThemeExtension]，最后默认配置。
  static VenireShapeConfig of(BuildContext context) {
    final scoped = context
        .dependOnInheritedWidgetOfExactType<_VenireShapeInherited>()
        ?.config;
    if (scoped != null) return scoped;
    return Theme.of(context).extension<VenireShapeConfig>() ?? defaults;
  }

  static VenireShapeConfig? maybeOf(BuildContext context) {
    final scoped = context
        .dependOnInheritedWidgetOfExactType<_VenireShapeInherited>()
        ?.config;
    if (scoped != null) return scoped;
    return Theme.of(context).extension<VenireShapeConfig>();
  }

  bool isSurfaceEnabled(VenireShapeSurface surface) {
    if (!morphEnabled) return false;
    return switch (surface) {
      VenireShapeSurface.avatar => applyAvatars,
      VenireShapeSurface.hero => applyHero,
      VenireShapeSurface.emptyState => applyEmptyStates,
      VenireShapeSurface.badge => applyBadges,
      VenireShapeSurface.mediaAccent => applyMediaAccents,
    };
  }

  /// 解析指定 UI 表面当前应渲染的 Expressive 几何形状；未开启形变或表面被禁用时返回 `null`。
  M3EShapeKind? resolveKind(
    VenireShapeSurface surface, {
    int salt = 0,
    M3EShapeKind? overrideKind,
  }) {
    if (!isSurfaceEnabled(surface)) return null;
    if (overrideKind != null) return overrideKind;
    const pool = VenireShapePreset.values;
    final baseIndex = fixedHeroPreset.index;
    final index = switch (randomTrigger) {
      VenireShapeRandomTrigger.fixed => (baseIndex + salt) % pool.length,
      VenireShapeRandomTrigger.onLaunch =>
        (baseIndex + launchSeed + salt) % pool.length,
      VenireShapeRandomTrigger.periodic =>
        (baseIndex + launchSeed + periodicTick + salt) % pool.length,
    };
    return pool[index.abs() % pool.length].kind;
  }

  @override
  VenireShapeConfig copyWith({
    bool? morphEnabled,
    VenireShapeRandomTrigger? randomTrigger,
    int? randomIntervalSeconds,
    VenireShapePreset? fixedHeroPreset,
    bool? applyAvatars,
    bool? applyHero,
    bool? applyEmptyStates,
    bool? applyBadges,
    bool? applyMediaAccents,
    int? launchSeed,
    int? periodicTick,
  }) {
    return VenireShapeConfig(
      morphEnabled: morphEnabled ?? this.morphEnabled,
      randomTrigger: randomTrigger ?? this.randomTrigger,
      randomIntervalSeconds:
          randomIntervalSeconds ?? this.randomIntervalSeconds,
      fixedHeroPreset: fixedHeroPreset ?? this.fixedHeroPreset,
      applyAvatars: applyAvatars ?? this.applyAvatars,
      applyHero: applyHero ?? this.applyHero,
      applyEmptyStates: applyEmptyStates ?? this.applyEmptyStates,
      applyBadges: applyBadges ?? this.applyBadges,
      applyMediaAccents: applyMediaAccents ?? this.applyMediaAccents,
      launchSeed: launchSeed ?? this.launchSeed,
      periodicTick: periodicTick ?? this.periodicTick,
    );
  }

  @override
  VenireShapeConfig lerp(ThemeExtension<VenireShapeConfig>? other, double t) {
    if (other is! VenireShapeConfig) return this;
    return t < 0.5 ? this : other;
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is VenireShapeConfig &&
        other.morphEnabled == morphEnabled &&
        other.randomTrigger == randomTrigger &&
        other.randomIntervalSeconds == randomIntervalSeconds &&
        other.fixedHeroPreset == fixedHeroPreset &&
        other.applyAvatars == applyAvatars &&
        other.applyHero == applyHero &&
        other.applyEmptyStates == applyEmptyStates &&
        other.applyBadges == applyBadges &&
        other.applyMediaAccents == applyMediaAccents &&
        other.launchSeed == launchSeed &&
        other.periodicTick == periodicTick;
  }

  @override
  int get hashCode => Object.hash(
    morphEnabled,
    randomTrigger,
    randomIntervalSeconds,
    fixedHeroPreset,
    applyAvatars,
    applyHero,
    applyEmptyStates,
    applyBadges,
    applyMediaAccents,
    launchSeed,
    periodicTick,
  );
}

/// 全局形状系统作用域：自动托管 `PERIODIC` 轮换定时器并向下游全部模块广播 [VenireShapeConfig]。
class VenireShapeScope extends StatefulWidget {
  const VenireShapeScope({
    super.key,
    required this.config,
    required this.child,
  });

  final VenireShapeConfig config;
  final Widget child;

  @override
  State<VenireShapeScope> createState() => _VenireShapeScopeState();
}

class _VenireShapeScopeState extends State<VenireShapeScope> {
  Timer? _timer;
  int _tick = 0;

  @override
  void initState() {
    super.initState();
    _syncTimer();
  }

  @override
  void didUpdateWidget(covariant VenireShapeScope oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.config.morphEnabled != widget.config.morphEnabled ||
        oldWidget.config.randomTrigger != widget.config.randomTrigger ||
        oldWidget.config.randomIntervalSeconds !=
            widget.config.randomIntervalSeconds) {
      _syncTimer();
    }
  }

  void _syncTimer() {
    _timer?.cancel();
    _timer = null;
    if (!widget.config.morphEnabled ||
        widget.config.randomTrigger != VenireShapeRandomTrigger.periodic) {
      return;
    }
    final seconds = widget.config.randomIntervalSeconds.clamp(5, 300);
    _timer = Timer.periodic(Duration(seconds: seconds), (_) {
      if (mounted) setState(() => _tick++);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final effective = _tick == 0
        ? widget.config
        : widget.config.copyWith(periodicTick: widget.config.periodicTick + _tick);
    return _VenireShapeInherited(config: effective, child: widget.child);
  }
}

class _VenireShapeInherited extends InheritedWidget {
  const _VenireShapeInherited({required this.config, required super.child});

  final VenireShapeConfig config;

  @override
  bool updateShouldNotify(covariant _VenireShapeInherited oldWidget) =>
      oldWidget.config != config;
}
