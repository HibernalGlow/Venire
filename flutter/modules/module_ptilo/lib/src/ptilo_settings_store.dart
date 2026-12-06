import 'dart:async';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

/// 「我的 (Me)」小组件标准 ID（1:1 对齐原版 `PtiloMeWidgetCatalog.kt` 的 `MeWidgetIds`）。
abstract final class PtiloMeWidgetIds {
  static const String library = 'me_library';
  static const String downloads = 'me_downloads';
  static const String cardStyle = 'me_card_style';
  static const String appearance = 'me_appearance';
  static const String dockNav = 'me_dock_nav';
  static const String systemQuick = 'me_system_quick';
  static const String quickReview = 'me_quick_review';
  static const String statistics = 'me_statistics';
  static const String followingArtists = 'me_following_artists';

  static const List<String> all = [
    library,
    downloads,
    cardStyle,
    appearance,
    dockNav,
    systemQuick,
    quickReview,
    statistics,
    followingArtists,
  ];
}

/// 单个小组件在「我的」面板上的持久化布局项。
class PtiloMeWidgetPlacement {
  const PtiloMeWidgetPlacement({
    required this.id,
    required this.span,
    this.visible = true,
  });

  final String id;
  final WidgetSpan span;
  final bool visible;

  PtiloMeWidgetPlacement copyWith({WidgetSpan? span, bool? visible}) {
    return PtiloMeWidgetPlacement(
      id: id,
      span: span ?? this.span,
      visible: visible ?? this.visible,
    );
  }

  Map<String, Object?> toJson() => {
    'id': id,
    'cols': span.cols,
    'rows': span.rows,
    'visible': visible,
  };

  factory PtiloMeWidgetPlacement.fromJson(Map<String, Object?> json) {
    return PtiloMeWidgetPlacement(
      id: (json['id'] as String?) ?? '',
      span: WidgetSpan(
        cols: (json['cols'] as num?)?.toInt().clamp(1, 4) ?? 2,
        rows: (json['rows'] as num?)?.toInt().clamp(1, 2) ?? 1,
      ),
      visible: (json['visible'] as bool?) ?? true,
    );
  }
}

/// 1:1 对齐原版 `DEFAULT_ME_WIDGET_PLACEMENTS`（桌面 4 列 0 空隙紧密拼合）。
const List<PtiloMeWidgetPlacement> kDefaultMeWidgetPlacements = [
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.library,
    span: WidgetSpan.medium2x2,
  ),
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.downloads,
    span: WidgetSpan.wide2x1,
  ),
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.cardStyle,
    span: WidgetSpan.wide2x1,
  ),
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.appearance,
    span: WidgetSpan.medium2x2,
  ),
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.dockNav,
    span: WidgetSpan.wide2x1,
  ),
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.systemQuick,
    span: WidgetSpan.wide2x1,
  ),
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.quickReview,
    span: WidgetSpan.wide2x1,
  ),
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.statistics,
    span: WidgetSpan.compact1x1,
  ),
  PtiloMeWidgetPlacement(
    id: PtiloMeWidgetIds.followingArtists,
    span: WidgetSpan.compact1x1,
  ),
];

/// Ptilo 设置真源状态机：
/// 100% 读写纯血 Kotlin 后端的 `settings.export` / `settings.import` / `settings.set` / `settings.get`，
/// 禁止仅在 Dart 内存中维护假状态。
class PtiloSettingsStore extends ChangeNotifier {
  PtiloSettingsStore({required this.client});

  final PtiloCoreClient client;

  bool _hydrated = false;
  bool _loading = false;
  bool _disposed = false;
  String? _lastError;
  String? _lastDiagnosticsJson;
  bool _runningDiagnostics = false;

  void _safeNotify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  /// 与 Kotlin `PtiloSettings` 同构的强类型键值缓存（按 CLI key + JSON 快照双向同步）。
  final Map<String, Object?> _rawSnapshot = <String, Object?>{};
  final Map<String, String> _kvCache = <String, String>{};

  List<PtiloMeWidgetPlacement> _mePlacements = List.of(
    kDefaultMeWidgetPlacements,
  );

  bool get hydrated => _hydrated;
  bool get loading => _loading;
  String? get lastError => _lastError;
  String? get lastDiagnosticsJson => _lastDiagnosticsJson;
  bool get runningDiagnostics => _runningDiagnostics;
  List<PtiloMeWidgetPlacement> get mePlacements =>
      List.unmodifiable(_mePlacements);

  /// 便捷读取：先查 KV，再查 JSON 快照，最后回落默认值。
  String stringValue(String key, String fallback) {
    final kv = _kvCache[key];
    if (kv != null && kv.isNotEmpty) return kv;
    final fromJson = _readNested(key);
    if (fromJson is String && fromJson.isNotEmpty) return fromJson;
    if (fromJson != null) return fromJson.toString();
    return fallback;
  }

  bool boolValue(String key, bool fallback) {
    final kv = _kvCache[key];
    if (kv != null) {
      if (kv.toLowerCase() == 'true') return true;
      if (kv.toLowerCase() == 'false') return false;
    }
    final fromJson = _readNested(key);
    if (fromJson is bool) return fromJson;
    return fallback;
  }

  int intValue(String key, int fallback) {
    final kv = _kvCache[key];
    if (kv != null) {
      final parsed = int.tryParse(kv);
      if (parsed != null) return parsed;
    }
    final fromJson = _readNested(key);
    if (fromJson is num) return fromJson.toInt();
    return fallback;
  }

  double doubleValue(String key, double fallback) {
    final kv = _kvCache[key];
    if (kv != null) {
      final parsed = double.tryParse(kv);
      if (parsed != null) return parsed;
    }
    final fromJson = _readNested(key);
    if (fromJson is num) return fromJson.toDouble();
    return fallback;
  }

  Object? _readNested(String dottedKey) {
    final parts = dottedKey.split('.');
    Object? cur = _rawSnapshot;
    for (final p in parts) {
      if (cur is Map<String, Object?> && cur.containsKey(p)) {
        cur = cur[p];
      } else {
        return null;
      }
    }
    return cur;
  }

  void _writeNested(String dottedKey, Object? value) {
    final parts = dottedKey.split('.');
    if (parts.isEmpty) return;
    Map<String, Object?> cur = _rawSnapshot;
    for (var i = 0; i < parts.length - 1; i++) {
      final key = parts[i];
      final existing = cur[key];
      if (existing is Map<String, Object?>) {
        cur = existing;
      } else {
        final next = <String, Object?>{};
        cur[key] = next;
        cur = next;
      }
    }
    cur[parts.last] = value;
  }

  /// 启动或进入设置/我的页面时从 Kotlin 后端拉取完整 `PtiloSettings` JSON 快照。
  Future<void> hydrate() async {
    if (_loading) return;
    _loading = true;
    _lastError = null;
    scheduleMicrotask(_safeNotify);
    try {
      final exported = await client.exportSettingsJson();
      if (exported.trim().isNotEmpty) {
        final decoded = jsonDecode(exported);
        if (decoded is Map) {
          _rawSnapshot
            ..clear()
            ..addAll(decoded.cast<String, Object?>());
          _restoreMePlacementsFromSnapshot();
        }
      }
      // 同步常用 CLI 键（兼容旧版 SettingsKeyAccess）
      for (final key in const [
        'ui.theme',
        'ui.language',
        'network.direct_connect',
        'network.secure_dns',
        'network.image_host_mode',
        'download.concurrent',
        'download.dir',
      ]) {
        try {
          final v = await client.getSetting(key);
          if (v != null) _kvCache[key] = v;
        } catch (_) {
          // 单个 key 在回环模式下可能不存在，忽略继续
        }
      }
      _hydrated = true;
    } catch (e) {
      _lastError = e.toString();
    } finally {
      _loading = false;
      _safeNotify();
    }
  }

  /// 写入设置项并持久化到 Kotlin 后端（同时支持 `settings.set` 与快照回写）。
  Future<void> setValue(String key, Object value) async {
    final strVal = value.toString();
    _kvCache[key] = strVal;
    _writeNested(key, value);
    notifyListeners();
    try {
      await client.setSetting(key, strVal);
    } catch (_) {
      // 非 CLI 白名单扩展字段通过整包快照回写至 Kotlin
      await persistSnapshot();
    }
  }

  /// 将完整设置快照写回 Kotlin 后端。
  Future<bool> persistSnapshot() async {
    try {
      final raw = jsonEncode(_rawSnapshot);
      await client.importSettingsJson(raw);
      return true;
    } catch (e) {
      _lastError = e.toString();
      notifyListeners();
      return false;
    }
  }

  /// 导出完整 JSON 字符串（供备份与恢复分区使用）。
  Future<String> exportFullJson() async {
    try {
      final raw = await client.exportSettingsJson();
      if (raw.trim().isNotEmpty) return raw;
    } catch (_) {}
    return const JsonEncoder.withIndent('  ').convert(_rawSnapshot);
  }

  /// 导入完整 JSON 字符串至 Kotlin 后端并重新拉取（兼容原版 Ptilo / Shaft 完整导出快照）。
  Future<bool> importFullJson(String rawJson) async {
    final outcome = await importFullJsonDetailed(rawJson);
    return outcome.ok;
  }

  /// 导入完整 JSON 并返回结构化结果：
  /// - 完整设置（含顶层字段、`ptiloExtensions`、搜索预设、Booru 站点、WebDAV 配置与小组件布局）
  ///   交由纯血 Kotlin `settings.import`（`ShaftSettingsCompat`）解析持久化；
  /// - 若 JSON 中携带 `ptiloAccount.refreshToken`，单独提取返回给上层通过 `auth.login_refresh_token`
  ///   恢复 Pixiv 登录态，避免把账号凭据残留在普通设置快照内存里。
  Future<({bool ok, String? accountRefreshToken, String? error})>
  importFullJsonDetailed(String rawJson) async {
    try {
      final decoded = jsonDecode(rawJson);
      if (decoded is! Map) {
        return (
          ok: false,
          accountRefreshToken: null,
          error: t.ptilo.the_json_root_node_must_be_an_object_map,
        );
      }
      final map = decoded.cast<String, Object?>();
      String? refreshToken;
      final account = map['ptiloAccount'];
      if (account is Map) {
        final rawToken = account['refreshToken'];
        if (rawToken is String && rawToken.trim().isNotEmpty) {
          refreshToken = rawToken.trim();
        }
      }
      await client.importSettingsJson(rawJson);
      // 优先以 Kotlin 后端标准化后的快照覆盖本地缓存，确保字段清洗与默认值对齐。
      final normalized = await _tryExportSnapshot();
      _rawSnapshot
        ..clear()
        ..addAll(
          normalized ??
              (Map<String, Object?>.from(map)..remove('ptiloAccount')),
        );
      _restoreMePlacementsFromSnapshot();
      _lastError = null;
      _safeNotify();
      return (ok: true, accountRefreshToken: refreshToken, error: null);
    } catch (e) {
      _lastError = e.toString();
      _safeNotify();
      return (ok: false, accountRefreshToken: null, error: e.toString());
    }
  }

  Future<Map<String, Object?>?> _tryExportSnapshot() async {
    try {
      final exported = await client.exportSettingsJson();
      if (exported.trim().isEmpty) return null;
      final decoded = jsonDecode(exported);
      if (decoded is Map) return decoded.cast<String, Object?>();
    } catch (_) {}
    return null;
  }

  /// 运行 Kotlin 后端网络与系统诊断（`system.diagnostics`）。
  Future<void> runDiagnostics() async {
    if (_runningDiagnostics) return;
    _runningDiagnostics = true;
    notifyListeners();
    try {
      final resp = await client.transport.invoke('system.diagnostics');
      _lastDiagnosticsJson = const JsonEncoder.withIndent(
        '  ',
      ).convert(resp.result ?? {'ok': resp.ok, 'error': resp.error?.message});
    } catch (e) {
      _lastDiagnosticsJson = t.ptilo.diagnostic_call_failed_e(ph1: e);
    } finally {
      _runningDiagnostics = false;
      notifyListeners();
    }
  }

  /// 更新「我的」小组件布局并持久化到 Kotlin 后端。
  Future<void> updateMePlacements(List<PtiloMeWidgetPlacement> next) async {
    _mePlacements = List.of(next);
    _writeNested(
      'ptiloExtensions.widgetBoards.me.items',
      _mePlacements.map((e) => e.toJson()).toList(growable: false),
    );
    notifyListeners();
    await persistSnapshot();
  }

  Future<void> resetMePlacements() =>
      updateMePlacements(kDefaultMeWidgetPlacements);

  void _restoreMePlacementsFromSnapshot() {
    final raw = _readNested('ptiloExtensions.widgetBoards.me.items');
    if (raw is List && raw.isNotEmpty) {
      final parsed = <PtiloMeWidgetPlacement>[];
      final seen = <String>{};
      for (final entry in raw) {
        if (entry is Map) {
          final p = PtiloMeWidgetPlacement.fromJson(
            entry.cast<String, Object?>(),
          );
          if (PtiloMeWidgetIds.all.contains(p.id) && seen.add(p.id)) {
            parsed.add(p);
          }
        }
      }
      for (final def in kDefaultMeWidgetPlacements) {
        if (seen.add(def.id)) parsed.add(def);
      }
      if (parsed.isNotEmpty) {
        _mePlacements = parsed;
      }
    }
  }
}
