import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';

import 'venire_entry.dart';

/// 外部文件中的启动入口记录。`modifiedAt` 取自文件 mtime，用于和应用内
/// 保存值比较新旧，避免旧的配置文件盖掉用户刚在设置里做的选择。
@immutable
class StartupEntryRecord {
  const StartupEntryRecord({required this.entry, required this.modifiedAt});

  final VenireEntry entry;
  final DateTime modifiedAt;
}

/// 默认启动入口的外部可编辑配置。
///
/// 路径固定为 `<freyaRoot>/system/startup.json`：
/// - macOS / Linux：`~/.freya/system/startup.json`
/// - Windows：`%USERPROFILE%\.freya\system\startup.json`
/// - Android：`/storage/emulated/0/.freya/system/startup.json`
///
/// 环境变量 `VENIRE_STARTUP_CONFIG` 可指向任意路径（测试与救援用）。
///
/// 文件内容：
/// ```json
/// {"entry": "rossi"}
/// ```
/// 应用写入时还会附一行 `hint` 说明，解析时忽略。也接受纯文本 `ptilo`。文件缺失、不可读或内容非法时返回 null，
/// 调用方回退到应用内保存值，绝不让文件问题阻塞启动。
class StartupConfigFile {
  StartupConfigFile(this.path);

  factory StartupConfigFile.defaults({Map<String, String>? environment}) {
    final env = environment ?? Platform.environment;
    final override = env[_overrideKey]?.trim();
    if (override != null && override.isNotEmpty) {
      return StartupConfigFile(override);
    }
    return StartupConfigFile(_defaultPath(env));
  }

  static const _overrideKey = 'VENIRE_STARTUP_CONFIG';
  static const _relativePath = 'system/startup.json';
  static const _hint =
      'entry 可选 rossi / ptilo。手动修改保存后，下次启动即以本文件为准；'
      '应用内切换入口也会回写这里。entry: rossi | ptilo. '
      'Edit and save; this file wins on next launch.';

  final String path;

  /// 读取并解析外部文件；任何异常都退化为 null。
  Future<StartupEntryRecord?> read() async {
    try {
      final file = File(path);
      if (!await file.exists()) return null;
      final entry = parseStartupConfig(await file.readAsString());
      if (entry == null) {
        debugPrint('Venire startup config ignored (invalid): $path');
        return null;
      }
      return StartupEntryRecord(
        entry: entry,
        modifiedAt: await file.lastModified(),
      );
    } catch (error, stackTrace) {
      debugPrint(
        'Venire startup config read failed ($path): $error\n$stackTrace',
      );
      return null;
    }
  }

  /// 原子写入外部文件；失败返回 false（调用方仍保留应用内设置）。
  Future<bool> write(VenireEntry entry) async {
    final contents =
        '${const JsonEncoder.withIndent('  ').convert({'entry': entry.name, 'hint': _hint})}\n';
    try {
      final file = File(path);
      await file.parent.create(recursive: true);
      final temporary = File('$path.tmp');
      await temporary.writeAsString(contents, flush: true);
      try {
        await temporary.rename(path);
      } on FileSystemException {
        // Windows 上 rename 不能覆盖已存在文件，退回直接写入。
        await file.writeAsString(contents, flush: true);
        await temporary.delete();
      }
      return true;
    } catch (error, stackTrace) {
      debugPrint(
        'Venire startup config write failed ($path): $error\n$stackTrace',
      );
      return false;
    }
  }

  static VenireEntry? parseStartupConfig(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return null;
    try {
      final decoded = jsonDecode(trimmed);
      if (decoded is Map) return parseVenireEntry(decoded['entry']?.toString());
      if (decoded is String) return parseVenireEntry(decoded);
      return null;
    } on FormatException {
      return parseVenireEntry(trimmed);
    }
  }

  static String _defaultPath(Map<String, String> environment) {
    if (Platform.isAndroid) return '/storage/emulated/0/.freya/$_relativePath';
    final home = (environment['HOME'] ?? environment['USERPROFILE'] ?? '')
        .trim();
    if (home.isEmpty) return '.freya/$_relativePath';
    return '$home/.freya/$_relativePath';
  }
}
