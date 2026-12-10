import 'dart:convert';
import 'dart:isolate';

import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

/// Pawchive 全量创作者列表的磁盘快照：冷启动先展示上次数据，后台再刷新。
///
/// 编解码在后台 isolate 中执行，避免大 JSON 阻塞 UI 帧。
class PawchiveCreatorsDiskCache {
  PawchiveCreatorsDiskCache({this.key = 'prisma.pawchive.creators_v1'});

  final String key;

  Future<List<SourceCreatorProfile>?> read() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(key);
      if (raw == null || raw.isEmpty) return null;
      return await Isolate.run(() => _decode(raw));
    } catch (_) {
      return null;
    }
  }

  Future<void> write(List<SourceCreatorProfile> creators) async {
    try {
      final snapshot = List<SourceCreatorProfile>.of(creators);
      final raw = await Isolate.run(() => _encode(snapshot));
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(key, raw);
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
