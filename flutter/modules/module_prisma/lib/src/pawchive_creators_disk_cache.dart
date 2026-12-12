import 'dart:convert';
import 'dart:io';
import 'dart:isolate';

import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

/// Pawchive 全量创作者列表的磁盘快照：冷启动先展示上次数据，后台再刷新。
///
/// 独立落盘至独立缓存文件（不再塞入 SharedPreferences / prefs.json，避免每次偏好
/// 写入都全量编解码 ~30MB JSON），编解码在后台 isolate 中执行，避免阻塞 UI 帧。
class PawchiveCreatorsDiskCache {
  PawchiveCreatorsDiskCache({
    this.key = 'prisma.pawchive.creators_v1',
    File? cacheFile,
  }) : _explicitFile = cacheFile;

  final String key;
  final File? _explicitFile;
  static int _writeSeq = 0;

  File _resolveCacheFile() {
    if (_explicitFile != null) return _explicitFile;
    final safeName = key.replaceAll(RegExp(r'[^a-zA-Z0-9._-]'), '_');
    final freyaRoot = Platform.environment['FREYA_ROOT']?.trim();
    if (freyaRoot != null && freyaRoot.isNotEmpty) {
      return File(
        '$freyaRoot${Platform.pathSeparator}projects${Platform.pathSeparator}'
        'prisma${Platform.pathSeparator}cache${Platform.pathSeparator}$safeName.json',
      );
    }
    final home =
        Platform.environment['HOME']?.trim() ??
        Platform.environment['USERPROFILE']?.trim();
    if (home != null && home.isNotEmpty) {
      return File(
        '$home${Platform.pathSeparator}.freya${Platform.pathSeparator}'
        'projects${Platform.pathSeparator}prisma${Platform.pathSeparator}'
        'cache${Platform.pathSeparator}$safeName.json',
      );
    }
    return File(
      '${Directory.systemTemp.path}${Platform.pathSeparator}'
      'venire_prisma_cache${Platform.pathSeparator}$safeName.json',
    );
  }

  Future<void> _writeAtomically(File target, String raw) async {
    await target.parent.create(recursive: true);
    final tmp = File('${target.path}.tmp.$pid.${++_writeSeq}');
    try {
      await tmp.writeAsString(raw, flush: true);
      await tmp.rename(target.path);
    } catch (_) {
      try {
        if (await tmp.exists()) await tmp.delete();
      } catch (_) {}
      rethrow;
    }
  }

  Future<void> _purgeLegacyPrefsEntry() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (prefs.containsKey(key)) {
        await prefs.remove(key);
      }
    } catch (_) {
      // 清理旧键失败不影响主流程。
    }
  }

  Future<List<SourceCreatorProfile>?> read() async {
    try {
      final file = _resolveCacheFile();
      if (await file.exists()) {
        final raw = await file.readAsString();
        if (raw.isNotEmpty) {
          return await Isolate.run(() => _decode(raw));
        }
      }
      // 兼容迁移：若独立缓存尚不存在但旧版 prefs.json 里仍有残留，迁移后删除旧键。
      final prefs = await SharedPreferences.getInstance();
      final legacyRaw = prefs.getString(key);
      if (legacyRaw == null || legacyRaw.isEmpty) return null;
      final decoded = await Isolate.run(() => _decode(legacyRaw));
      try {
        await _writeAtomically(file, legacyRaw);
        await prefs.remove(key);
      } catch (_) {
        // 迁移写盘失败时仍返回已解码数据，下次写入再清理。
      }
      return decoded;
    } catch (_) {
      return null;
    }
  }

  Future<void> write(List<SourceCreatorProfile> creators) async {
    try {
      final snapshot = List<SourceCreatorProfile>.of(creators);
      final raw = await Isolate.run(() => _encode(snapshot));
      final file = _resolveCacheFile();
      await _writeAtomically(file, raw);
      await _purgeLegacyPrefsEntry();
    } catch (_) {
      // 缓存写入失败不影响主流程。
    }
  }

  static String _encode(List<SourceCreatorProfile> list) => jsonEncode([
    for (final c in list)
      {
        'id': c.id,
        'src': c.sourceId,
        'svc': c.service,
        'n': c.name,
        'dn': c.displayName,
        'u': c.url,
        'a': c.avatarUrl,
        'b': c.bannerUrl,
        if (c.updatedAt != null) 'up': c.updatedAt!.millisecondsSinceEpoch,
        if (c.postCount != null) 'pc': c.postCount,
      },
  ]);

  static List<SourceCreatorProfile> _decode(String raw) {
    final data = jsonDecode(raw);
    if (data is! List) return const [];
    return [
      for (final m in data.whereType<Map>())
        SourceCreatorProfile(
          id: '${m['id'] ?? ''}',
          sourceId: '${m['src'] ?? ''}',
          service: '${m['svc'] ?? ''}',
          name: '${m['n'] ?? ''}',
          displayName: '${m['dn'] ?? ''}',
          url: '${m['u'] ?? ''}',
          avatarUrl: '${m['a'] ?? ''}',
          bannerUrl: '${m['b'] ?? ''}',
          updatedAt: m['up'] is int
              ? DateTime.fromMillisecondsSinceEpoch(m['up'] as int)
              : null,
          postCount: (m['pc'] as num?)?.toInt(),
        ),
    ];
  }
}
