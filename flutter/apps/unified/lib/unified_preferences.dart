import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'startup_config.dart';
import 'venire_entry.dart';

export 'venire_entry.dart';

/// Local device preferences. They apply before any workspace/backend starts.
///
/// 启动入口有两个落点：应用内 SharedPreferences 和外部可编辑文件
/// （见 [StartupConfigFile]）。两者都带修改时间，加载时较新的一个生效：
/// 用户在应用内切换记为最新；手动编辑外部文件同样以文件 mtime 参与比较，
/// 因此应用无法启动时（例如某个工作区崩溃）仍可改文件换入口。
class UnifiedPreferences extends ChangeNotifier {
  UnifiedPreferences(this._storage, {this.startupConfig});

  static const entryKey = 'venire.host.startupEntry';
  static const entryUpdatedAtKey = 'venire.host.startupEntryUpdatedAt';

  /// Android 外置存储的 mtime 常被截断到秒级；在这个容差内仍以文件为准，
  /// 避免“刚在设置里改完，随即手动编辑文件”被误判为过期。
  static const _fileMtimeTolerance = Duration(seconds: 2);

  final SharedPreferencesAsync _storage;

  /// 外部可编辑配置文件；为 null 时只使用应用内设置（测试与旧宿主）。
  final StartupConfigFile? startupConfig;
  VenireEntry? _entry;
  bool _saving = false;

  VenireEntry? get entry => _entry;
  bool get saving => _saving;

  /// 外部配置文件路径；未接入文件时为 null。
  String? get startupConfigPath => startupConfig?.path;

  /// 读取入口设置。永不抛出：单个来源损坏时回退另一个来源。
  Future<void> load() async {
    final file = await _readFile();
    final stored = await _readStored();
    final chosen = _choose(file, stored);
    if (chosen == null) return;
    _entry = chosen.entry;
    await _mirror(file: file, stored: stored, entry: chosen.entry);
  }

  Future<void> setEntry(VenireEntry value) async {
    if (_saving || value == _entry) return;
    _saving = true;
    notifyListeners();
    Object? failure;
    try {
      try {
        await _storage.setString(entryKey, value.name);
        await _storage.setString(
          entryUpdatedAtKey,
          '${DateTime.now().millisecondsSinceEpoch}',
        );
      } catch (error, stackTrace) {
        failure = error;
        debugPrint(
          'Venire startup preference save failed: $error\n$stackTrace',
        );
      }
      // 先落应用内时间戳再写文件：即使文件写入失败（只读盘、Android
      // 尚未授权），旧文件也不会靠 mtime 盖过这次选择。
      final fileWritten = await startupConfig?.write(value) ?? false;
      // 任一落点保存成功即可生效；两个都失败才向界面报错。
      if (failure != null && !fileWritten) throw failure;
      _entry = value;
    } finally {
      _saving = false;
      notifyListeners();
    }
  }

  Future<_EntryChoice?> _readFile() async {
    final record = await startupConfig?.read();
    if (record == null) return null;
    return _EntryChoice(entry: record.entry, updatedAt: record.modifiedAt);
  }

  Future<_EntryChoice?> _readStored() async {
    try {
      final entry = parseVenireEntry(
        await _storage.getString(entryKey).timeout(const Duration(seconds: 2)),
      );
      if (entry == null) return null;
      DateTime? updatedAt;
      try {
        final raw = await _storage
            .getString(entryUpdatedAtKey)
            .timeout(const Duration(seconds: 2));
        final millis = int.tryParse(raw ?? '');
        if (millis != null) {
          updatedAt = DateTime.fromMillisecondsSinceEpoch(millis);
        }
      } catch (error) {
        debugPrint('Venire startup preference timestamp unavailable: $error');
      }
      return _EntryChoice(entry: entry, updatedAt: updatedAt);
    } catch (error, stackTrace) {
      debugPrint('Venire startup preference read failed: $error\n$stackTrace');
      return null;
    }
  }

  /// 文件与设置值不同时取更新的那个；同一时刻以外部文件为准。
  /// 旧版本设置没有时间戳，视为最旧，让用户可直接靠文件救援。
  _EntryChoice? _choose(_EntryChoice? file, _EntryChoice? stored) {
    if (file == null) return stored;
    if (stored == null) return file;
    if (file.entry == stored.entry) return file;
    final fileAt = file.updatedAt;
    final storedAt = stored.updatedAt;
    if (fileAt == null) return stored;
    if (storedAt == null) return file;
    if (storedAt.isAfter(fileAt.add(_fileMtimeTolerance))) return stored;
    return file;
  }

  /// 把生效值补写到落后的那一侧，使下次启动与设置界面保持一致。
  Future<void> _mirror({
    required _EntryChoice? file,
    required _EntryChoice? stored,
    required VenireEntry entry,
  }) async {
    if (stored?.entry != entry || stored?.updatedAt == null) {
      try {
        await _storage.setString(entryKey, entry.name);
        await _storage.setString(
          entryUpdatedAtKey,
          '${DateTime.now().millisecondsSinceEpoch}',
        );
      } catch (error, stackTrace) {
        debugPrint(
          'Venire startup preference mirror failed: $error\n$stackTrace',
        );
      }
    }
    if (file?.entry != entry) {
      await startupConfig?.write(entry);
    }
  }
}

@immutable
class _EntryChoice {
  const _EntryChoice({required this.entry, required this.updatedAt});

  final VenireEntry entry;
  final DateTime? updatedAt;
}
