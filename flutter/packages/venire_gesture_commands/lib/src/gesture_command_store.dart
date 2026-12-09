import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'gesture_backend.dart';
import 'gesture_models.dart';

/// 通用响应式手势命令 Store（与 CMP `PtiloGestureCommandStore` 能力 1:1 对齐，领域无关）。
///
/// 任何宿主应用（Ptilo / Rossi / Unified）只需传入：
/// - [backend]: 对接 Rust `ptilo-gesture` 的后端实现；
/// - [actions]: 本应用支持的业务动作表；
/// - [defaultEngineConfig]: 本应用的默认绑定配置。
final class VenireGestureCommandStore extends ChangeNotifier {
  VenireGestureCommandStore({
    required this.backend,
    required List<VenireGestureActionDef> actions,
    VenireGestureEngineConfig? defaultEngineConfig,
    VenireGesturePreferences? initialPreferences,
  }) : actions = List.unmodifiable(actions),
       _defaultEngineConfig =
           defaultEngineConfig ?? const VenireGestureEngineConfig(),
       _preferences =
           initialPreferences ??
           VenireGesturePreferences(
             engineConfig:
                 defaultEngineConfig ?? const VenireGestureEngineConfig(),
           );

  final VenireGestureBackend backend;
  final List<VenireGestureActionDef> actions;
  final VenireGestureEngineConfig _defaultEngineConfig;

  VenireGesturePreferences _preferences;
  List<VenireGestureTemplate> _builtInTemplates = const [];
  VenireGestureRecognitionResult? _lastRecognition;
  final ValueNotifier<VenireGestureRecognitionResult?> lastRecognitionNotifier =
      ValueNotifier<VenireGestureRecognitionResult?>(null);
  bool _hydrated = false;

  VenireGesturePreferences get preferences => _preferences;
  bool get enabled => _preferences.enabled;
  bool get showLiveHud => _preferences.showLiveHud;
  VenireGestureActivationPreset get activationPreset =>
      _preferences.activationPreset;
  VenireGestureEngineConfig get engineConfig => _preferences.engineConfig;
  VenireGestureRecognitionResult? get lastRecognition => _lastRecognition;
  bool get hydrated => _hydrated;

  /// 内置模板 + 自定义模板去重列表（与 CMP `previewEngine.allTemplates().distinctBy { it.id }` 对齐）。
  List<VenireGestureTemplate> get allTemplates {
    final seen = <String>{};
    final out = <VenireGestureTemplate>[];
    for (final t in _builtInTemplates) {
      if (t.isBuiltIn && seen.add(t.id)) out.add(t);
    }
    for (final t in _preferences.engineConfig.customTemplates) {
      if (seen.add(t.id)) out.add(t);
    }
    return List.unmodifiable(out);
  }

  /// 按 `actionId` 查找宿主注册的动作定义。
  VenireGestureActionDef? actionById(String actionId) {
    for (final a in actions) {
      if (a.actionId == actionId) return a;
    }
    return null;
  }

  /// 按 `gestureId` 查找指定作用域下的当前绑定。
  VenireGestureCommandBinding? bindingFor(
    String gestureId, {
    String scope = kVenireGestureScopeGlobal,
  }) {
    for (final b in _preferences.engineConfig.bindings) {
      if (b.enabled && b.gestureId == gestureId && b.scope == scope) {
        return b;
      }
    }
    return null;
  }

  /// 符号 → 动作文案摘要（供设置 Bento 磁贴徽标与概览使用）。
  Map<String, String> get bindingSummaryBySymbol {
    final byId = {for (final t in allTemplates) t.id: t};
    final out = <String, String>{};
    for (final b in _preferences.engineConfig.bindings) {
      if (!b.enabled || b.scope != kVenireGestureScopeGlobal) continue;
      final tpl = byId[b.gestureId];
      final sym = (tpl != null && tpl.symbol.isNotEmpty)
          ? tpl.symbol
          : b.gestureId;
      final label = actionById(b.actionId)?.label ??
          (b.label.isNotEmpty ? b.label : b.actionId);
      out[sym] = label;
    }
    return out;
  }

  /// 从后端加载内置模板与持久化偏好，并把有效引擎配置同步到 Rust `ptilo-gesture`。
  Future<void> hydrate() async {
    try {
      final loadedPrefs = await backend.loadPreferences();
      if (loadedPrefs != null) {
        _preferences = loadedPrefs;
      } else {
        await backend.savePreferences(_preferences);
      }
      final templates = await backend.listTemplates();
      if (templates.isNotEmpty) {
        _builtInTemplates = [
          for (final t in templates)
            if (t.isBuiltIn) t,
        ];
      }
      _hydrated = true;
      notifyListeners();
    } catch (_) {
      // 保留当前内存默认值，确保离线或回环桩模式仍可用。
    }
  }

  Future<void> setEnabled(bool value) =>
      _update((cur) => cur.copyWith(enabled: value));

  Future<void> setShowLiveHud(bool value) =>
      _update((cur) => cur.copyWith(showLiveHud: value));

  Future<void> setActivationPreset(VenireGestureActivationPreset preset) =>
      _update((cur) => cur.copyWith(activationPreset: preset));

  Future<void> rebindGesture(
    String gestureId,
    VenireGestureActionDef? action, {
    String scope = kVenireGestureScopeGlobal,
  }) {
    return _update((current) {
      final filtered = current.engineConfig.bindings
          .where((b) => !(b.gestureId == gestureId && b.scope == scope))
          .toList();
      if (action != null) {
        filtered.add(
          VenireGestureCommandBinding(
            id: 'bind_${gestureId}_${action.actionId}',
            gestureId: gestureId,
            actionId: action.actionId,
            scope: scope,
            label: action.label,
          ),
        );
      }
      return current.copyWith(
        engineConfig: current.engineConfig.copyWith(bindings: filtered),
      );
    });
  }

  Future<VenireGestureTemplate> saveCustomTemplate({
    required String name,
    required String symbol,
    required VenireGestureStroke stroke,
    required bool orientationSensitive,
    VenireGestureActionDef? bindAction,
    String defaultName = '自定义手势',
  }) async {
    final cleanName = name.trim().isEmpty ? defaultName : name.trim();
    final cleanSymbol = symbol.trim().isEmpty ? '✦' : symbol.trim();
    final id = 'custom.${DateTime.now().millisecondsSinceEpoch}';
    final template = VenireGestureTemplate(
      id: id,
      displayName: cleanName,
      symbol: cleanSymbol,
      stroke: stroke,
      orientationMode: orientationSensitive
          ? const VenireGestureOrientationMode.sensitive(maxAngleDegrees: 28.0)
          : const VenireGestureOrientationMode.invariant(),
      closureRequirement: VenireGestureClosureRequirement.any,
      isBuiltIn: false,
    );
    await _update((current) {
      final nextTemplates = [
        ...current.engineConfig.customTemplates,
        template,
      ];
      final nextBindings = [
        ...current.engineConfig.bindings,
        if (bindAction != null)
          VenireGestureCommandBinding(
            id: 'bind_${id}_${bindAction.actionId}',
            gestureId: id,
            actionId: bindAction.actionId,
            scope: kVenireGestureScopeGlobal,
            label: bindAction.label,
          ),
      ];
      return current.copyWith(
        engineConfig: current.engineConfig.copyWith(
          customTemplates: nextTemplates,
          bindings: nextBindings,
        ),
      );
    });
    return template;
  }

  Future<void> deleteCustomTemplate(String templateId) {
    return _update((current) {
      return current.copyWith(
        engineConfig: current.engineConfig.copyWith(
          customTemplates: current.engineConfig.customTemplates
              .where((t) => t.id != templateId)
              .toList(growable: false),
          bindings: current.engineConfig.bindings
              .where((b) => b.gestureId != templateId)
              .toList(growable: false),
        ),
      );
    });
  }

  Future<void> resetDefaults() {
    return _update(
      (current) => VenireGesturePreferences(
        enabled: current.enabled,
        showLiveHud: current.showLiveHud,
        activationPreset: current.activationPreset,
        engineConfig: _defaultEngineConfig,
      ),
    );
  }

  String exportJson() =>
      const JsonEncoder.withIndent('  ').convert(_preferences.toJson());

  Future<bool> importJson(String raw) async {
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map) return false;
      final parsed = VenireGesturePreferences.fromJson(
        decoded.cast<String, Object?>(),
      );
      _preferences = parsed;
      notifyListeners();
      await backend.savePreferences(parsed);
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<VenireGesturePreviewResult> previewStroke(
    VenireGestureStroke stroke, {
    List<String> activeScopes = const [kVenireGestureScopeGlobal],
  }) async {
    final res = await backend.preview(stroke, activeScopes: activeScopes);
    _lastRecognition = res.recognition;
    lastRecognitionNotifier.value = res.recognition;
    return res;
  }

  Future<VenireGestureDispatchResult> recognizeAndDispatch(
    VenireGestureStroke stroke, {
    List<String> activeScopes = const [kVenireGestureScopeGlobal],
    required FutureOr<bool> Function(
      String actionId,
      VenireGestureCommandBinding binding,
    )
    onDispatchAction,
  }) async {
    final result = await backend.recognize(stroke, activeScopes: activeScopes);
    _lastRecognition = result.recognition;
    lastRecognitionNotifier.value = result.recognition;
    if (result.outcome == VenireGestureDispatchOutcome.executed &&
        result.binding != null) {
      final handled = await onDispatchAction(
        result.binding!.actionId,
        result.binding!,
      );
      return VenireGestureDispatchResult(
        outcome: result.outcome,
        recognition: result.recognition,
        binding: result.binding,
        handled: handled,
        activeScopes: result.activeScopes,
      );
    }
    return result;
  }

  @override
  void dispose() {
    lastRecognitionNotifier.dispose();
    super.dispose();
  }

  Future<void> _update(
    VenireGesturePreferences Function(VenireGesturePreferences current)
    transform,
  ) async {
    _preferences = transform(_preferences);
    notifyListeners();
    await backend.savePreferences(_preferences);
  }
}
