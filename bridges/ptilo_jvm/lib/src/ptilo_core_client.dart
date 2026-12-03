import 'ptilo_bridge_models.dart';
import 'ptilo_core_transport.dart';

/// Ptilo 纯血 Kotlin 后端强类型薄客户端（ADR-0011）。
/// 统一封装 Keep、稍后再看、屏蔽、多账号、按需标签池、手势识别与能力探测，
/// 保持故障隔离：单个通道报错时返回明确错误或降级空集合，绝不拖垮主界面。
final class PtiloCoreClient {
  PtiloCoreClient({PtiloCoreTransport? transport})
    : transport = transport ?? LoopbackPtiloTransport();

  final PtiloCoreTransport transport;

  Future<void> connect() => transport.connect();
  Future<void> disconnect() => transport.disconnect();

  Future<PtiloCapabilities> getCapabilities() async {
    final resp = await transport.invoke('system.capabilities');
    _ensureOk(resp);
    return PtiloCapabilities.fromJson(resp.result! as Map<String, Object?>);
  }

  Future<List<PtiloAccountSummary>> listAccounts() async {
    final resp = await transport.invoke('auth.list');
    _ensureOk(resp);
    final envelope = resp.result as Map<String, Object?>?;
    final list = envelope?['data'] as List<Object?>? ?? const [];
    return list
        .whereType<Map<String, Object?>>()
        .map(PtiloAccountSummary.fromJson)
        .toList(growable: false);
  }

  Future<void> switchAccount(int userId) async {
    final resp = await transport.invoke('auth.switch', {'userId': userId});
    _ensureOk(resp);
  }

  Future<Set<int>> listKeptIds() async {
    final resp = await transport.invoke('keep.list');
    _ensureOk(resp);
    final envelope = resp.result as Map<String, Object?>?;
    final data = envelope?['data'] as Map<String, Object?>?;
    final items = data?['items'] as List<Object?>? ?? const [];
    return {
      for (final item in items.whereType<Map<String, Object?>>())
        if (item['artworkId'] is num) (item['artworkId']! as num).toInt(),
    };
  }

  Future<PtiloKeepStatus> toggleKeep(int artworkId) async {
    final resp = await transport.invoke('keep.toggle', {
      'artworkId': artworkId,
    });
    _ensureOk(resp);
    final envelope = resp.result as Map<String, Object?>?;
    final data = envelope?['data'] as Map<String, Object?>? ?? const {};
    return PtiloKeepStatus.fromJson(data);
  }

  Future<List<PtiloWatchLaterItem>> listWatchLater() async {
    final resp = await transport.invoke('watch_later.list');
    _ensureOk(resp);
    final envelope = resp.result as Map<String, Object?>?;
    final list = envelope?['data'] as List<Object?>? ?? const [];
    return list
        .whereType<Map<String, Object?>>()
        .map(PtiloWatchLaterItem.fromJson)
        .toList(growable: false);
  }

  Future<void> addWatchLater({
    required int workId,
    required String title,
    required String authorName,
    String workType = 'illust',
  }) async {
    final resp = await transport.invoke('watch_later.add', {
      'workId': workId,
      'workType': workType,
      'title': title,
      'authorName': authorName,
    });
    _ensureOk(resp);
  }

  Future<void> removeWatchLater(int workId, {String workType = 'illust'}) async {
    final resp = await transport.invoke('watch_later.remove', {
      'workId': workId,
      'workType': workType,
    });
    _ensureOk(resp);
  }

  Future<PtiloMuteSnapshot> getMutes() async {
    final resp = await transport.invoke('mute.list');
    _ensureOk(resp);
    final map = resp.result as Map<String, Object?>? ?? const {};
    final tagItems =
        (map['tags'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    final userItems =
        (map['users'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    final workItems =
        (map['works'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    return PtiloMuteSnapshot(
      tags: [
        for (final t in tagItems.whereType<Map<String, Object?>>())
          if (t['tagName'] is String) t['tagName']! as String,
      ],
      userIds: [
        for (final u in userItems.whereType<Map<String, Object?>>())
          if (u['userId'] is num) (u['userId']! as num).toInt(),
      ],
      workIds: [
        for (final w in workItems.whereType<Map<String, Object?>>())
          if (w['workId'] is num) (w['workId']! as num).toInt(),
      ],
    );
  }

  Future<void> addMuteTag(String tag) async {
    final resp = await transport.invoke('mute.tag.add', {'tag': tag});
    _ensureOk(resp);
  }

  Future<void> removeMuteTag(String tag) async {
    final resp = await transport.invoke('mute.tag.remove', {'tag': tag});
    _ensureOk(resp);
  }

  Future<List<PtiloLocalPoolSummary>> listLocalPools({String? sourceId}) async {
    final resp = await transport.invoke('pool.list', {
      if (sourceId != null) 'sourceId': sourceId,
    });
    _ensureOk(resp);
    final envelope = resp.result as Map<String, Object?>?;
    final list = envelope?['data'] as List<Object?>? ?? const [];
    return list
        .whereType<Map<String, Object?>>()
        .map(PtiloLocalPoolSummary.fromJson)
        .toList(growable: false);
  }

  Future<PtiloLocalPoolSummary> createLocalPool({
    required String sourceId,
    required String seedQuery,
    required String name,
  }) async {
    final resp = await transport.invoke('pool.create', {
      'sourceId': sourceId,
      'seedQuery': seedQuery,
      'name': name,
    });
    _ensureOk(resp);
    return PtiloLocalPoolSummary.fromJson(
      resp.result! as Map<String, Object?>,
    );
  }

  Future<void> deleteLocalPool(String poolId) async {
    final resp = await transport.invoke('pool.delete', {'poolId': poolId});
    _ensureOk(resp);
  }

  Future<List<PtiloGestureTemplate>> listGestureTemplates() async {
    final resp = await transport.invoke('gesture.templates');
    _ensureOk(resp);
    final list = resp.result as List<Object?>? ?? const [];
    return list
        .whereType<Map<String, Object?>>()
        .map(PtiloGestureTemplate.fromJson)
        .toList(growable: false);
  }

  Future<PtiloGestureRecognition> recognizeGesture(
    List<({double x, double y})> points, {
    bool preview = false,
  }) async {
    final resp = await transport.invoke('gesture.recognize', {
      'preview': preview,
      'points': [
        for (final p in points) {'x': p.x, 'y': p.y, 'timestampMs': 0},
      ],
    });
    _ensureOk(resp);
    return PtiloGestureRecognition.fromJson(
      resp.result! as Map<String, Object?>,
    );
  }

  void _ensureOk(PtiloBridgeResponse response) {
    if (!response.ok) {
      throw response.error ??
          const PtiloBridgeError(code: 'BRIDGE_ERROR', message: '桥接调用失败');
    }
  }
}
