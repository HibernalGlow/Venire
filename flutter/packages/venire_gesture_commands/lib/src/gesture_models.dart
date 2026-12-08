import 'package:flutter/material.dart';

/// 全局作用域标识（与 Rust `ptilo_gesture::SCOPE_GLOBAL` 对齐）。
const String kVenireGestureScopeGlobal = 'global';

/// 14 个内置模板 ID（与 Rust `ptilo_gesture::builtin` 及 CMP `BuiltInGestureTemplates` 1:1 对齐）。
abstract final class VenireBuiltInGestureIds {
  static const String circleCw = 'gesture.circle_cw';
  static const String circleCcw = 'gesture.circle_ccw';
  static const String chevronRight = 'gesture.chevron_right';
  static const String chevronLeft = 'gesture.chevron_left';
  static const String caretUp = 'gesture.caret_up';
  static const String vDown = 'gesture.v_down';
  static const String check = 'gesture.check';
  static const String swipeLeft = 'gesture.swipe_left';
  static const String swipeRight = 'gesture.swipe_right';
  static const String swipeUp = 'gesture.swipe_up';
  static const String swipeDown = 'gesture.swipe_down';
  static const String lDownRight = 'gesture.l_down_right';
  static const String lUpRight = 'gesture.l_up_right';
  static const String zShape = 'gesture.z_shape';
}

/// 将 Rust/Kotlin 8 方向名称映射为可视化方向箭头。
String gestureDirectionSymbol(String directionName) {
  return switch (directionName) {
    'Right' || 'RIGHT' => '→',
    'DownRight' || 'DOWN_RIGHT' => '↘',
    'Down' || 'DOWN' => '↓',
    'DownLeft' || 'DOWN_LEFT' => '↙',
    'Left' || 'LEFT' => '←',
    'UpLeft' || 'UP_LEFT' => '↖',
    'Up' || 'UP' => '↑',
    'UpRight' || 'UP_RIGHT' => '↗',
    _ => directionName,
  };
}

/// 单点轨迹采样（与 Rust `GesturePoint` JSON 字段 1:1 对齐）。
@immutable
final class VenireGesturePoint {
  const VenireGesturePoint({
    required this.x,
    required this.y,
    this.timestampMs = 0,
  });

  factory VenireGesturePoint.fromJson(Map<String, Object?> json) =>
      VenireGesturePoint(
        x: (json['x'] as num?)?.toDouble() ?? 0.0,
        y: (json['y'] as num?)?.toDouble() ?? 0.0,
        timestampMs: (json['timestampMs'] as num?)?.toInt() ?? 0,
      );

  final double x;
  final double y;
  final int timestampMs;

  Offset toOffset() => Offset(x, y);

  Map<String, Object?> toJson() => {
    'x': x,
    'y': y,
    'timestampMs': timestampMs,
  };
}

/// 单笔连续轨迹（与 Rust `GestureStroke` 对齐）。
@immutable
final class VenireGestureStroke {
  const VenireGestureStroke(this.points);

  factory VenireGestureStroke.fromJson(Map<String, Object?> json) {
    final raw = json['points'] as List<Object?>? ?? const [];
    return VenireGestureStroke([
      for (final p in raw)
        if (p is Map) VenireGesturePoint.fromJson(p.cast<String, Object?>()),
    ]);
  }

  final List<VenireGesturePoint> points;

  int get length => points.length;
  bool get isEmpty => points.isEmpty;

  Map<String, Object?> toJson() => {
    'points': [for (final p in points) p.toJson()],
  };
}

/// 旋转敏感度模式（与 Rust `OrientationMode` 对齐）。
@immutable
final class VenireGestureOrientationMode {
  const VenireGestureOrientationMode.sensitive({this.maxAngleDegrees = 30.0})
    : isInvariant = false;

  const VenireGestureOrientationMode.invariant()
    : isInvariant = true,
      maxAngleDegrees = 180.0;

  factory VenireGestureOrientationMode.fromJson(Object? raw) {
    if (raw is Map) {
      final type = raw['type']?.toString();
      if (type == 'invariant') {
        return const VenireGestureOrientationMode.invariant();
      }
      final maxAngle = (raw['maxAngleDegrees'] as num?)?.toDouble() ?? 30.0;
      return VenireGestureOrientationMode.sensitive(maxAngleDegrees: maxAngle);
    }
    return const VenireGestureOrientationMode.sensitive();
  }

  final bool isInvariant;
  final double maxAngleDegrees;

  Map<String, Object?> toJson() => isInvariant
      ? const {'type': 'invariant'}
      : {'type': 'sensitive', 'maxAngleDegrees': maxAngleDegrees};
}

/// 闭合度约束（与 Rust `ClosureRequirement` 对齐）。
enum VenireGestureClosureRequirement {
  any('any'),
  closedOnly('closed'),
  openOnly('open');

  const VenireGestureClosureRequirement(this.wireValue);
  final String wireValue;

  static VenireGestureClosureRequirement fromWire(String? raw) {
    return switch (raw) {
      'closed' => VenireGestureClosureRequirement.closedOnly,
      'open' => VenireGestureClosureRequirement.openOnly,
      _ => VenireGestureClosureRequirement.any,
    };
  }
}

/// 手势模板（内置或用户自定义录制，与 Rust `GestureTemplate` 对齐）。
@immutable
final class VenireGestureTemplate {
  const VenireGestureTemplate({
    required this.id,
    required this.displayName,
    required this.symbol,
    this.stroke = const VenireGestureStroke([]),
    this.orientationMode = const VenireGestureOrientationMode.sensitive(),
    this.closureRequirement = VenireGestureClosureRequirement.any,
    this.isBuiltIn = true,
  });

  factory VenireGestureTemplate.fromJson(Map<String, Object?> json) {
    final strokeMap = json['stroke'];
    return VenireGestureTemplate(
      id: (json['id'] as String?) ?? '',
      displayName: (json['displayName'] as String?) ?? '',
      symbol: (json['symbol'] as String?) ?? '',
      stroke: strokeMap is Map
          ? VenireGestureStroke.fromJson(strokeMap.cast<String, Object?>())
          : const VenireGestureStroke([]),
      orientationMode: VenireGestureOrientationMode.fromJson(
        json['orientationMode'],
      ),
      closureRequirement: VenireGestureClosureRequirement.fromWire(
        json['closureRequirement'] as String?,
      ),
      isBuiltIn: (json['isBuiltIn'] as bool?) ?? true,
    );
  }

  final String id;
  final String displayName;
  final String symbol;
  final VenireGestureStroke stroke;
  final VenireGestureOrientationMode orientationMode;
  final VenireGestureClosureRequirement closureRequirement;
  final bool isBuiltIn;

  Map<String, Object?> toJson() => {
    'id': id,
    'displayName': displayName,
    'symbol': symbol,
    'stroke': stroke.toJson(),
    'orientationMode': orientationMode.toJson(),
    'closureRequirement': closureRequirement.wireValue,
    'isBuiltIn': isBuiltIn,
  };
}

/// 手势 → 业务动作绑定（与 Rust `GestureCommandBinding` 对齐）。
@immutable
final class VenireGestureCommandBinding {
  const VenireGestureCommandBinding({
    required this.id,
    required this.gestureId,
    required this.actionId,
    this.scope = kVenireGestureScopeGlobal,
    this.label = '',
    this.enabled = true,
  });

  factory VenireGestureCommandBinding.fromJson(Map<String, Object?> json) =>
      VenireGestureCommandBinding(
        id: (json['id'] as String?) ?? '',
        gestureId: (json['gestureId'] as String?) ?? '',
        actionId: (json['actionId'] as String?) ?? '',
        scope: (json['scope'] as String?) ?? kVenireGestureScopeGlobal,
        label: (json['label'] as String?) ?? '',
        enabled: (json['enabled'] as bool?) ?? true,
      );

  final String id;
  final String gestureId;
  final String actionId;
  final String scope;
  final String label;
  final bool enabled;

  Map<String, Object?> toJson() => {
    'id': id,
    'gestureId': gestureId,
    'actionId': actionId,
    'scope': scope,
    'label': label,
    'enabled': enabled,
  };
}

/// 手势引擎配置（与 Rust `GestureEngineConfig` 1:1 对齐）。
@immutable
final class VenireGestureEngineConfig {
  const VenireGestureEngineConfig({
    this.formatVersion = 1,
    this.customTemplates = const [],
    this.bindings = const [],
    this.minScoreThreshold = 0.78,
  });

  factory VenireGestureEngineConfig.fromJson(Map<String, Object?> json) {
    final rawTemplates = json['customTemplates'] as List<Object?>? ?? const [];
    final rawBindings = json['bindings'] as List<Object?>? ?? const [];
    return VenireGestureEngineConfig(
      formatVersion: (json['formatVersion'] as num?)?.toInt() ?? 1,
      customTemplates: [
        for (final t in rawTemplates)
          if (t is Map)
            VenireGestureTemplate.fromJson(t.cast<String, Object?>()),
      ],
      bindings: [
        for (final b in rawBindings)
          if (b is Map)
            VenireGestureCommandBinding.fromJson(b.cast<String, Object?>()),
      ],
      minScoreThreshold:
          (json['minScoreThreshold'] as num?)?.toDouble() ?? 0.78,
    );
  }

  final int formatVersion;
  final List<VenireGestureTemplate> customTemplates;
  final List<VenireGestureCommandBinding> bindings;
  final double minScoreThreshold;

  VenireGestureEngineConfig copyWith({
    int? formatVersion,
    List<VenireGestureTemplate>? customTemplates,
    List<VenireGestureCommandBinding>? bindings,
    double? minScoreThreshold,
  }) => VenireGestureEngineConfig(
    formatVersion: formatVersion ?? this.formatVersion,
    customTemplates: customTemplates ?? this.customTemplates,
    bindings: bindings ?? this.bindings,
    minScoreThreshold: minScoreThreshold ?? this.minScoreThreshold,
  );

  Map<String, Object?> toJson() => {
    'formatVersion': formatVersion,
    'customTemplates': [for (final t in customTemplates) t.toJson()],
    'bindings': [for (final b in bindings) b.toJson()],
    'minScoreThreshold': minScoreThreshold,
  };
}

/// 宿主应用注册的可绑定业务动作定义（通用化设计，Ptilo / Rossi 各自注册自己的动作表）。
@immutable
final class VenireGestureActionDef {
  const VenireGestureActionDef({
    required this.actionId,
    required this.label,
    required this.description,
    this.icon,
  });

  final String actionId;
  final String label;
  final String description;
  final IconData? icon;
}

/// 无冲突指针/触控激活模式（与 CMP `GestureActivationMode` 1:1 对齐）。
@immutable
sealed class VenireGestureActivationMode {
  const VenireGestureActivationMode();

  const factory VenireGestureActivationMode.secondaryMouseDrag() =
      SecondaryMouseDragActivation;

  const factory VenireGestureActivationMode.tertiaryMouseDrag() =
      TertiaryMouseDragActivation;

  const factory VenireGestureActivationMode.altPrimaryDrag() =
      AltPrimaryDragActivation;

  const factory VenireGestureActivationMode.primaryDrag() = PrimaryDragActivation;

  const factory VenireGestureActivationMode.longPressThenDrag({
    Duration holdTimeout,
  }) = LongPressThenDragActivation;

  const factory VenireGestureActivationMode.combined(
    List<VenireGestureActivationMode> modes,
  ) = CombinedGestureActivation;

  /// 跨平台推荐默认：鼠标右键拖拽 OR Alt+左键拖拽 OR 触屏长按 220ms 后绘制。
  static const VenireGestureActivationMode crossPlatformDefault =
      CombinedGestureActivation([
        SecondaryMouseDragActivation(),
        AltPrimaryDragActivation(),
        LongPressThenDragActivation(holdTimeout: Duration(milliseconds: 220)),
      ]);
}

final class SecondaryMouseDragActivation extends VenireGestureActivationMode {
  const SecondaryMouseDragActivation();
}

final class TertiaryMouseDragActivation extends VenireGestureActivationMode {
  const TertiaryMouseDragActivation();
}

final class AltPrimaryDragActivation extends VenireGestureActivationMode {
  const AltPrimaryDragActivation();
}

final class PrimaryDragActivation extends VenireGestureActivationMode {
  const PrimaryDragActivation();
}

final class LongPressThenDragActivation extends VenireGestureActivationMode {
  const LongPressThenDragActivation({
    this.holdTimeout = const Duration(milliseconds: 220),
  });

  final Duration holdTimeout;
}

final class CombinedGestureActivation extends VenireGestureActivationMode {
  const CombinedGestureActivation(this.modes);

  final List<VenireGestureActivationMode> modes;
}

/// 用户可选激活预设（与 CMP `PtiloGestureActivationPreset` 1:1 对齐）。
enum VenireGestureActivationPreset {
  crossPlatformDefault('CROSS_PLATFORM_DEFAULT'),
  secondaryMouseOnly('SECONDARY_MOUSE_ONLY'),
  altLeftDrag('ALT_LEFT_DRAG'),
  longPressDrag('LONG_PRESS_DRAG');

  const VenireGestureActivationPreset(this.wireName);
  final String wireName;

  VenireGestureActivationMode toActivationMode() => switch (this) {
    VenireGestureActivationPreset.crossPlatformDefault =>
      VenireGestureActivationMode.crossPlatformDefault,
    VenireGestureActivationPreset.secondaryMouseOnly =>
      const SecondaryMouseDragActivation(),
    VenireGestureActivationPreset.altLeftDrag =>
      const AltPrimaryDragActivation(),
    VenireGestureActivationPreset.longPressDrag =>
      const LongPressThenDragActivation(
        holdTimeout: Duration(milliseconds: 220),
      ),
  };

  static VenireGestureActivationPreset fromWire(String? raw) {
    for (final preset in values) {
      if (preset.wireName == raw || preset.name == raw) return preset;
    }
    return VenireGestureActivationPreset.crossPlatformDefault;
  }
}

/// 完整用户手势偏好（兼容 CMP `gesture_commands.json` 格式）。
@immutable
final class VenireGesturePreferences {
  const VenireGesturePreferences({
    this.enabled = true,
    this.showLiveHud = true,
    this.activationPreset = VenireGestureActivationPreset.crossPlatformDefault,
    this.engineConfig = const VenireGestureEngineConfig(),
  });

  factory VenireGesturePreferences.fromJson(Map<String, Object?> json) {
    final rawEngine = json['engineConfig'];
    return VenireGesturePreferences(
      enabled: (json['enabled'] as bool?) ?? true,
      showLiveHud: (json['showLiveHud'] as bool?) ?? true,
      activationPreset: VenireGestureActivationPreset.fromWire(
        json['activationPreset'] as String?,
      ),
      engineConfig: rawEngine is Map
          ? VenireGestureEngineConfig.fromJson(
              rawEngine.cast<String, Object?>(),
            )
          : const VenireGestureEngineConfig(),
    );
  }

  final bool enabled;
  final bool showLiveHud;
  final VenireGestureActivationPreset activationPreset;
  final VenireGestureEngineConfig engineConfig;

  VenireGesturePreferences copyWith({
    bool? enabled,
    bool? showLiveHud,
    VenireGestureActivationPreset? activationPreset,
    VenireGestureEngineConfig? engineConfig,
  }) => VenireGesturePreferences(
    enabled: enabled ?? this.enabled,
    showLiveHud: showLiveHud ?? this.showLiveHud,
    activationPreset: activationPreset ?? this.activationPreset,
    engineConfig: engineConfig ?? this.engineConfig,
  );

  Map<String, Object?> toJson() => {
    'enabled': enabled,
    'showLiveHud': showLiveHud,
    'activationPreset': activationPreset.wireName,
    'engineConfig': engineConfig.toJson(),
  };
}

/// 手势识别结果（对应 Rust `GestureRecognitionResult`）。
@immutable
final class VenireGestureRecognitionResult {
  const VenireGestureRecognitionResult.matched({
    required this.templateId,
    required this.displayName,
    required this.symbol,
    required this.score,
    this.channel = 'Protractor',
    this.directionChain = const [],
    this.runnerUpScore = 0.0,
  }) : isMatched = true,
       rejectionReason = null,
       bestScore = score,
       bestCandidateId = templateId;

  const VenireGestureRecognitionResult.noMatch({
    required this.rejectionReason,
    this.bestScore = 0.0,
    this.bestCandidateId,
    this.directionChain = const [],
  }) : isMatched = false,
       templateId = null,
       displayName = null,
       symbol = null,
       score = bestScore,
       channel = null,
       runnerUpScore = 0.0;

  factory VenireGestureRecognitionResult.fromJson(Map<String, Object?> json) {
    final status = json['status'] as String?;
    final matched = status == 'matched' || (json['matched'] as bool?) == true;
    final chain = (json['directionChain'] as List<Object?>? ?? const [])
        .map((e) => '$e')
        .toList(growable: false);
    if (matched) {
      return VenireGestureRecognitionResult.matched(
        templateId: (json['templateId'] as String?) ?? '',
        displayName: (json['displayName'] as String?) ?? '',
        symbol: (json['symbol'] as String?) ?? '',
        score: (json['score'] as num?)?.toDouble() ?? 0.0,
        channel: (json['channel'] as String?) ?? 'Protractor',
        directionChain: chain,
        runnerUpScore: (json['runnerUpScore'] as num?)?.toDouble() ?? 0.0,
      );
    }
    return VenireGestureRecognitionResult.noMatch(
      rejectionReason:
          (json['reason'] ?? json['rejectionReason']) as String? ??
          'BelowThreshold',
      bestScore:
          (json['bestScore'] as num?)?.toDouble() ??
          (json['score'] as num?)?.toDouble() ??
          0.0,
      bestCandidateId: json['bestCandidateId'] as String?,
      directionChain: chain,
    );
  }

  final bool isMatched;
  final String? templateId;
  final String? displayName;
  final String? symbol;
  final double score;
  final String? channel;
  final String? rejectionReason;
  final double bestScore;
  final String? bestCandidateId;
  final List<String> directionChain;
  final double runnerUpScore;

  String get directionSymbols =>
      directionChain.map(gestureDirectionSymbol).join(' ');
}

/// 预览结果（识别结果 + 当前作用域匹配到的绑定）。
@immutable
final class VenireGesturePreviewResult {
  const VenireGesturePreviewResult({
    required this.recognition,
    this.binding,
  });

  factory VenireGesturePreviewResult.fromJson(Map<String, Object?> json) {
    final recMap = json['recognition'];
    final bindMap = json['binding'];
    return VenireGesturePreviewResult(
      recognition: recMap is Map
          ? VenireGestureRecognitionResult.fromJson(
              recMap.cast<String, Object?>(),
            )
          : VenireGestureRecognitionResult.fromJson(json),
      binding: bindMap is Map
          ? VenireGestureCommandBinding.fromJson(
              bindMap.cast<String, Object?>(),
            )
          : null,
    );
  }

  final VenireGestureRecognitionResult recognition;
  final VenireGestureCommandBinding? binding;
}

/// 分发结果类型。
enum VenireGestureDispatchOutcome { executed, unboundGesture, notRecognized }

/// 手势分发结果（对应 Rust `GestureDispatchResult`）。
@immutable
final class VenireGestureDispatchResult {
  const VenireGestureDispatchResult({
    required this.outcome,
    required this.recognition,
    this.binding,
    this.handled = false,
    this.activeScopes = const [kVenireGestureScopeGlobal],
  });

  factory VenireGestureDispatchResult.fromJson(Map<String, Object?> json) {
    final rawOutcome = json['outcome'] as String?;
    final recMap = json['recognition'];
    final bindMap = json['binding'];
    final recognition = recMap is Map
        ? VenireGestureRecognitionResult.fromJson(
            recMap.cast<String, Object?>(),
          )
        : VenireGestureRecognitionResult.fromJson(json);
    final binding = bindMap is Map
        ? VenireGestureCommandBinding.fromJson(bindMap.cast<String, Object?>())
        : null;
    final outcome = switch (rawOutcome) {
      'executed' => VenireGestureDispatchOutcome.executed,
      'unbound_gesture' => VenireGestureDispatchOutcome.unboundGesture,
      'not_recognized' => VenireGestureDispatchOutcome.notRecognized,
      _ => recognition.isMatched
          ? (binding != null
                ? VenireGestureDispatchOutcome.executed
                : VenireGestureDispatchOutcome.unboundGesture)
          : VenireGestureDispatchOutcome.notRecognized,
    };
    return VenireGestureDispatchResult(
      outcome: outcome,
      recognition: recognition,
      binding: binding,
      handled: (json['handled'] as bool?) ?? (binding != null),
      activeScopes: (json['activeScopes'] as List<Object?>? ?? const ['global'])
          .map((e) => '$e')
          .toList(growable: false),
    );
  }

  final VenireGestureDispatchOutcome outcome;
  final VenireGestureRecognitionResult recognition;
  final VenireGestureCommandBinding? binding;
  final bool handled;
  final List<String> activeScopes;
}

/// 实时浮动 HUD 胶囊状态快照（与 CMP `GestureHudSnapshot` 1:1 对齐）。
@immutable
final class VenireGestureHudSnapshot {
  const VenireGestureHudSnapshot({
    required this.isDrawing,
    required this.symbol,
    required this.title,
    required this.subtitle,
    required this.isRecognized,
  });

  final bool isDrawing;
  final String symbol;
  final String title;
  final String subtitle;
  final bool isRecognized;
}

/// 轨迹画笔与 HUD 外观样式（与 CMP `GestureOverlayStyle` 1:1 对齐）。
@immutable
final class VenireGestureOverlayStyle {
  const VenireGestureOverlayStyle({
    this.strokeColor,
    this.glowColor,
    this.strokeWidth = 4.0,
    this.glowWidth = 12.0,
    this.showLiveHud = true,
    this.showDirectionChainOnUnbound = true,
    this.trailFadeDuration = const Duration(milliseconds: 220),
    this.resultHoldDuration = const Duration(milliseconds: 650),
  });

  final Color? strokeColor;
  final Color? glowColor;
  final double strokeWidth;
  final double glowWidth;
  final bool showLiveHud;
  final bool showDirectionChainOnUnbound;
  final Duration trailFadeDuration;
  final Duration resultHoldDuration;
}
