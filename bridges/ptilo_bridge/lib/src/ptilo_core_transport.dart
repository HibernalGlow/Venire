import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'ptilo_bridge_models.dart';

/// Shared Ptilo RPC contract for FRB, Kotlin compatibility and test transports.
abstract interface class PtiloCoreTransport {
  String get transportName;
  bool get isConnected;

  Future<void> connect();
  Future<void> disconnect();

  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]);
}

/// Desktop 按需懒启动纯血 Kotlin NDJSON Daemon 传输实现。
/// 首次 `invoke` 时才拉起 JVM 子进程，平时零内存驻留；`disconnect` 时关闭 stdin 触发优雅退出。
final class PtiloNdjsonDaemonTransport implements PtiloCoreTransport {
  PtiloNdjsonDaemonTransport({
    required this.executable,
    required this.arguments,
    this.workingDirectory,
    this.environment,
    this.requestTimeout = const Duration(seconds: 15),
  });

  final String executable;
  final List<String> arguments;
  final String? workingDirectory;
  final Map<String, String>? environment;
  final Duration requestTimeout;

  Process? _process;
  StreamSubscription<String>? _stdoutSub;
  final Map<String, Completer<PtiloBridgeResponse>> _pending = {};
  int _seq = 0;

  @override
  String get transportName => 'desktop-kotlin-ndjson-daemon';

  @override
  bool get isConnected => _process != null;

  @override
  Future<void> connect() async {
    if (_process != null) return;
    final proc = await Process.start(
      executable,
      arguments,
      workingDirectory: workingDirectory,
      environment: environment,
    );
    _process = proc;
    _stdoutSub = proc.stdout
        .transform(utf8.decoder)
        .transform(const LineSplitter())
        .listen(
          _onLine,
          onDone: _failAllPendingOnClose,
        );
  }

  void _onLine(String line) {
    final trimmed = line.trim();
    if (trimmed.isEmpty) return;
    try {
      final decoded = jsonDecode(trimmed);
      if (decoded is! Map<String, Object?>) return;
      final resp = PtiloBridgeResponse.fromJson(decoded);
      final completer = _pending.remove(resp.id);
      if (completer != null && !completer.isCompleted) {
        completer.complete(resp);
      }
    } catch (_) {
      // 忽略非 JSON-RPC 的 JVM 启动日志行
    }
  }

  void _failAllPendingOnClose() {
    for (final entry in _pending.entries) {
      if (!entry.value.isCompleted) {
        entry.value.complete(
          PtiloBridgeResponse(
            id: entry.key,
            ok: false,
            error: const PtiloBridgeError(
              code: 'DAEMON_CLOSED',
              message: 'Ptilo Kotlin 守护进程已关闭',
              retryable: true,
            ),
          ),
        );
      }
    }
    _pending.clear();
    _process = null;
  }

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    if (_process == null) {
      await connect();
    }
    final proc = _process!;
    final id = 'req_${++_seq}';
    final completer = Completer<PtiloBridgeResponse>();
    _pending[id] = completer;

    final payload = jsonEncode({
      'id': id,
      'method': method,
      'params': params,
    });
    proc.stdin.writeln(payload);
    await proc.stdin.flush();

    return completer.future.timeout(
      requestTimeout,
      onTimeout: () {
        _pending.remove(id);
        return PtiloBridgeResponse(
          id: id,
          ok: false,
          error: PtiloBridgeError(
            code: 'TIMEOUT',
            message: '调用 Ptilo Kotlin 后端超时: $method',
            retryable: true,
          ),
        );
      },
    );
  }

  @override
  Future<void> disconnect() async {
    final proc = _process;
    _process = null;
    await _stdoutSub?.cancel();
    _stdoutSub = null;
    if (proc != null) {
      await proc.stdin.close();
      proc.kill(ProcessSignal.sigterm);
    }
    _failAllPendingOnClose();
  }
}

/// 协议级回环测试/离线预览传输实现（完全遵守 NDJSON JSON-RPC 方法集与返回封包，供 Widget 测试与无 JVM 离线启动使用）。
final class LoopbackPtiloTransport implements PtiloCoreTransport {
  LoopbackPtiloTransport();

  bool _connected = false;
  int _seq = 0;

  final Map<int, Set<String>> _accountKeepKeys = {
    0: {'pixiv:120002'},
    9001001: {'pixiv:120002'},
  };
  final Map<int, List<Map<String, Object?>>> _accountWatchLater = {
    0: [
      {
        'workId': 120003,
        'workType': 'illust',
        'title': '海岸物语 第4话 漫画特辑',
        'authorName': '墨叶',
        'coverUrl': '',
        'addedAt': 1764700000000,
      },
    ],
    9001001: [
      {
        'workId': 120003,
        'workType': 'illust',
        'title': '海岸物语 第4话 漫画特辑',
        'authorName': '墨叶',
        'coverUrl': '',
        'addedAt': 1764700000000,
      },
    ],
  };
  final Map<String, String> _feedLayoutsByDest = {};
  final Map<String, String> _settingsKv = {};
  final List<Map<String, Object?>> _downloadTasks = [];
  final Set<String> _mutedTags = {'R-18G'};
  final Set<int> _mutedUsers = {};
  final Set<int> _mutedWorks = {};
  final List<Map<String, Object?>> _pools = [
    {
      'poolId': 'pool_ptilopsis_danbooru',
      'name': '白面鸮精选标签池',
      'sourceId': 'danbooru',
      'seedQuery': 'ptilopsis_(arknights)',
      'status': 'COMPLETED',
      'maxPagesPerRun': 20,
      'maxArtworks': 5000,
      'artworkCount': 128,
    },
  ];
  final Map<String, Object?> _syncConfig = {
    'provider': 'NONE',
    'webDavUrl': '',
    'webDavRemotePath': '/Ptilo/ptilo-sync.json',
    'webDavUsername': '',
    'hasWebDavPassword': false,
    'githubRepo': '',
    'githubBranch': 'main',
    'githubFilePath': 'ptilo-sync.json',
    'hasGithubToken': false,
    'conflictPolicy': 'MERGE_THREE_WAY',
    'autoEnabled': false,
    'intervalMinutes': 60,
    'includeDownloadsInZip': false,
    'includeAccount': false,
    'includeWidgetLayouts': true,
    'lastTimestamp': 0,
    'lastSummary': '',
    'widgetBoardCount': 1,
  };
  final List<Map<String, Object?>> _accounts = [
    {
      'userId': 9001001,
      'userName': '明澈 · Ptilo',
      'userAccount': 'hibernalglow',
      'isPremium': false,
      'isActive': true,
      'avatarUrl': '',
      'source': 'pixiv',
    },
    {
      'userId': 9002002,
      'userName': 'Danbooru Cookie 会话',
      'userAccount': 'danbooru_cookie',
      'isPremium': false,
      'isActive': false,
      'avatarUrl': '',
      'source': 'danbooru',
    },
  ];

  Map<String, Object?> _gestureConfig = {
    'formatVersion': 1,
    'customTemplates': <Object?>[],
    'bindings': <Object?>[],
    'minScoreThreshold': 0.78,
  };

  static const _builtInTemplates = [
    {'id': 'gesture.circle_cw', 'displayName': 'Circle (CW)', 'symbol': '○', 'isBuiltIn': true},
    {'id': 'gesture.circle_ccw', 'displayName': 'Circle (CCW)', 'symbol': '↺', 'isBuiltIn': true},
    {'id': 'gesture.chevron_right', 'displayName': 'Chevron Right', 'symbol': '>', 'isBuiltIn': true},
    {'id': 'gesture.chevron_left', 'displayName': 'Chevron Left', 'symbol': '<', 'isBuiltIn': true},
    {'id': 'gesture.caret_up', 'displayName': 'Caret Up', 'symbol': '^', 'isBuiltIn': true},
    {'id': 'gesture.v_down', 'displayName': 'V Shape', 'symbol': 'V', 'isBuiltIn': true},
    {'id': 'gesture.check', 'displayName': 'Check', 'symbol': '✓', 'isBuiltIn': true},
    {'id': 'gesture.swipe_left', 'displayName': 'Swipe Left', 'symbol': '←', 'isBuiltIn': true},
    {'id': 'gesture.swipe_right', 'displayName': 'Swipe Right', 'symbol': '→', 'isBuiltIn': true},
    {'id': 'gesture.swipe_up', 'displayName': 'Swipe Up', 'symbol': '↑', 'isBuiltIn': true},
    {'id': 'gesture.swipe_down', 'displayName': 'Swipe Down', 'symbol': '↓', 'isBuiltIn': true},
    {'id': 'gesture.l_down_right', 'displayName': 'Down then Right', 'symbol': '└', 'isBuiltIn': true},
    {'id': 'gesture.l_up_right', 'displayName': 'Up then Right', 'symbol': '┌', 'isBuiltIn': true},
    {'id': 'gesture.z_shape', 'displayName': 'Z Shape', 'symbol': 'Z', 'isBuiltIn': true},
  ];

  @override
  String get transportName => 'loopback-kotlin-contract';

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect() async {
    _connected = true;
  }

  @override
  Future<void> disconnect() async {
    _connected = false;
  }

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    _connected = true;
    final id = 'loop_${++_seq}';
    switch (method) {
      case 'system.ping':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'pong': 'true', 'engine': 'ptilo-pure-kotlin-cmp'},
        );
      case 'system.capabilities':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'protocolVersion': '1.0',
            'backendEngine': 'ptilo-pure-kotlin-cmp',
            'supportedMethods': const [
              'system.ping',
              'system.capabilities',
              'auth.status',
              'auth.list',
              'auth.switch',
              'keep.list',
              'keep.add',
              'keep.remove',
              'keep.toggle',
              'watch_later.list',
              'watch_later.add',
              'watch_later.remove',
              'mute.list',
              'mute.tag.add',
              'mute.tag.remove',
              'pool.list',
              'pool.create',
              'pool.delete',
              'pool.query',
              'gesture.templates',
              'gesture.recognize',
              'mcp.list_tools',
            ],
            'mcpToolCount': 31,
            'gestureTemplateCount': 14,
          },
        );
      case 'auth.list':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': _accounts},
        );
      case 'auth.switch':
        final uid = (params['userId'] as num?)?.toInt();
        for (final acc in _accounts) {
          acc['isActive'] = acc['userId'] == uid;
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': _accounts},
        );
      case 'keep.list':
        final aid = (params['accountId'] as num?)?.toInt() ?? 0;
        final srcFilter = params['sourceId'] as String?;
        final keys = _accountKeepKeys[aid] ?? const <String>{};
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'items': [
                for (final key in keys)
                  if (srcFilter == null || key.startsWith('$srcFilter:'))
                    {
                      'accountId': aid,
                      'sourceId': key.contains(':')
                          ? key.split(':').first
                          : 'pixiv',
                      'nativeId': key.contains(':')
                          ? key.substring(key.indexOf(':') + 1)
                          : key,
                      'canonicalKey': key,
                      if (int.tryParse(
                            key.contains(':')
                                ? key.substring(key.indexOf(':') + 1)
                                : key,
                          ) !=
                          null)
                        'artworkId': int.parse(
                          key.contains(':')
                              ? key.substring(key.indexOf(':') + 1)
                              : key,
                        ),
                      'createdAt': 1764700000000,
                    },
              ],
            },
          },
        );
      case 'keep.toggle':
        final aid = (params['accountId'] as num?)?.toInt() ?? 0;
        final sid = (params['sourceId'] as String?) ?? 'pixiv';
        final nid =
            (params['nativeId'] as String?) ??
            ((params['artworkId'] as num?)?.toInt().toString() ?? '0');
        final canonical = '$sid:$nid';
        final set = _accountKeepKeys.putIfAbsent(aid, () => <String>{});
        final kept = !set.contains(canonical);
        if (kept) {
          set.add(canonical);
        } else {
          set.remove(canonical);
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'accountId': aid,
              'sourceId': sid,
              'nativeId': nid,
              'artworkId': int.tryParse(nid) ?? 0,
              'kept': kept,
            },
          },
        );
      case 'keep.clear_account':
        final aid = (params['accountId'] as num?)?.toInt() ?? 0;
        final removed = _accountKeepKeys.remove(aid)?.length ?? 0;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'accountId': aid, 'cleared': removed},
          },
        );
      case 'watch_later.list':
        final aid = (params['accountId'] as num?)?.toInt() ?? 0;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': List<Map<String, Object?>>.from(
              _accountWatchLater[aid] ?? const [],
            ),
          },
        );
      case 'watch_later.add':
        final aid = (params['accountId'] as num?)?.toInt() ?? 0;
        final workId = (params['workId'] as num).toInt();
        final list = _accountWatchLater.putIfAbsent(aid, () => []);
        list.removeWhere((e) => e['workId'] == workId);
        list.insert(0, {
          'accountId': aid,
          'workId': workId,
          'workType': params['workType'] ?? 'illust',
          'title': params['title'] ?? '作品 #$workId',
          'authorName': params['authorName'] ?? '',
          'coverUrl': '',
          'addedAt': DateTime.now().millisecondsSinceEpoch,
        });
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'status': 'added'}},
        );
      case 'watch_later.remove':
        final aid = (params['accountId'] as num?)?.toInt() ?? 0;
        final workId = (params['workId'] as num).toInt();
        _accountWatchLater[aid]?.removeWhere((e) => e['workId'] == workId);
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'status': 'removed'}},
        );
      case 'watch_later.clear_account':
        final aid = (params['accountId'] as num?)?.toInt() ?? 0;
        final removed = _accountWatchLater.remove(aid)?.length ?? 0;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'accountId': aid, 'cleared': removed},
          },
        );
      case 'bookmark_state.clear_account':
        final aid = (params['accountId'] as num?)?.toInt() ?? 0;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'accountId': aid, 'cleared': 0},
          },
        );
      case 'mute.list':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'tags': {
              'data': [
                for (final t in _mutedTags) {'tagName': t},
              ],
            },
            'users': {
              'data': [
                for (final u in _mutedUsers) {'userId': u},
              ],
            },
            'works': {
              'data': [
                for (final w in _mutedWorks) {'workId': w},
              ],
            },
          },
        );
      case 'mute.tag.add':
        final tag = (params['tag'] as String).trim();
        if (tag.isNotEmpty) _mutedTags.add(tag);
        return PtiloBridgeResponse(id: id, ok: true, result: {'ok': true});
      case 'mute.tag.remove':
        _mutedTags.remove((params['tag'] as String).trim());
        return PtiloBridgeResponse(id: id, ok: true, result: {'ok': true});
      case 'mute.user.add':
        final uid = (params['userId'] as num?)?.toInt();
        if (uid != null && uid > 0) _mutedUsers.add(uid);
        return PtiloBridgeResponse(id: id, ok: true, result: {'ok': true});
      case 'mute.user.remove':
        final uid = (params['userId'] as num?)?.toInt();
        if (uid != null) _mutedUsers.remove(uid);
        return PtiloBridgeResponse(id: id, ok: true, result: {'ok': true});
      case 'mute.work.add':
        final wid = (params['workId'] as num?)?.toInt();
        if (wid != null && wid > 0) _mutedWorks.add(wid);
        return PtiloBridgeResponse(id: id, ok: true, result: {'ok': true});
      case 'mute.work.remove':
        final wid = (params['workId'] as num?)?.toInt();
        if (wid != null) _mutedWorks.remove(wid);
        return PtiloBridgeResponse(id: id, ok: true, result: {'ok': true});
      case 'feed.layout.get':
        final dest = (params['destination'] as String?) ?? 'discover';
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'destination': dest,
              'layoutMode': _feedLayoutsByDest[dest] ?? 'masonry',
            },
          },
        );
      case 'feed.layout.set':
        final dest = (params['destination'] as String?) ?? 'discover';
        final mode = (params['layoutMode'] as String?) ?? 'masonry';
        _feedLayoutsByDest[dest] = mode;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'destination': dest, 'layoutMode': mode},
          },
        );
      case 'pool.list':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': _pools},
        );
      case 'pool.create':
        final pool = {
          'poolId': params['poolId'] ?? 'pool_${_pools.length + 1}',
          'name': params['name'] ?? params['seedQuery'] ?? '新标签池',
          'sourceId': params['sourceId'] ?? 'danbooru',
          'seedQuery': params['seedQuery'] ?? '',
          'status': 'IDLE',
          'maxPagesPerRun': params['maxPagesPerRun'] ?? 20,
          'maxArtworks': params['maxArtworks'] ?? 5000,
          'artworkCount': 0,
        };
        _pools.add(pool);
        return PtiloBridgeResponse(id: id, ok: true, result: pool);
      case 'pool.delete':
        final pid = params['poolId'] as String?;
        _pools.removeWhere((p) => p['poolId'] == pid);
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'poolId': pid, 'deleted': 'true'},
        );
      case 'gesture.templates':
        final custom = (_gestureConfig['customTemplates'] as List<Object?>? ?? const [])
            .whereType<Map<String, Object?>>()
            .map((t) => {
              'id': t['id'],
              'displayName': t['displayName'],
              'symbol': t['symbol'],
              'isBuiltIn': false,
            });
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: [..._builtInTemplates, ...custom],
        );
      case 'gesture.config.get':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: Map<String, Object?>.from(_gestureConfig),
        );
      case 'gesture.config.set':
        final cfg = params['config'];
        if (cfg is Map) {
          _gestureConfig = cfg.cast<String, Object?>();
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: Map<String, Object?>.from(_gestureConfig),
        );
      case 'gesture.preview':
      case 'gesture.recognize':
        final pts = params['points'] as List<Object?>? ?? const [];
        final scopes = (params['activeScopes'] as List<Object?>? ?? const ['global'])
            .map((e) => '$e')
            .toList(growable: false);
        if (pts.length < 5) {
          final rec = {
            'status': 'no_match',
            'reason': 'TooFewPoints',
            'bestScore': 0.0,
            'bestCandidateId': null,
            'directionChain': const <String>[],
          };
          return PtiloBridgeResponse(
            id: id,
            ok: true,
            result: method == 'gesture.preview'
                ? {'recognition': rec, 'binding': null}
                : {'outcome': 'not_recognized', 'recognition': rec},
          );
        }
        final rec = {
          'status': 'matched',
          'templateId': 'gesture.circle_cw',
          'displayName': 'Circle (CW)',
          'symbol': '○',
          'score': 0.94,
          'channel': 'Protractor',
          'directionChain': ['Right', 'Down', 'Left', 'Up'],
          'runnerUpScore': 0.21,
        };
        Map<String, Object?>? binding;
        final bindings = (_gestureConfig['bindings'] as List<Object?>? ?? const [])
            .whereType<Map<String, Object?>>();
        for (final scope in [...scopes, if (!scopes.contains('global')) 'global']) {
          for (final b in bindings) {
            if ((b['enabled'] ?? true) == true &&
                b['gestureId'] == 'gesture.circle_cw' &&
                (b['scope'] ?? 'global') == scope) {
              binding = b;
              break;
            }
          }
          if (binding != null) break;
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: method == 'gesture.preview'
              ? {'recognition': rec, 'binding': binding}
              : binding != null
                  ? {'outcome': 'executed', 'recognition': rec, 'binding': binding, 'handled': true}
                  : {'outcome': 'unbound_gesture', 'recognition': rec, 'activeScopes': scopes},
        );
      case 'auth.status':
        final active = _accounts.firstWhere(
          (a) => a['isActive'] == true,
          orElse: () => _accounts.first,
        );
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'authenticated': true,
              'activeAccount': active,
              'totalAccounts': _accounts.length,
            },
          },
        );
      case 'auth.login_start':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'loginUrl': 'https://app-api.pixiv.net/web/v1/login',
              'codeVerifier': 'loopback_verifier',
            },
          },
        );
      case 'feed.home':
      case 'feed.new_illusts':
      case 'ranking.feed':
      case 'feed.following':
      case 'novel.following':
      case 'novel.recommended':
      case 'bookmark.list':
      case 'search.illustrations':
      case 'search.users':
      case 'search.novels':
      case 'illustration.related':
      case 'user.illustrations':
      case 'user.manga':
      case 'user.bookmarks':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'items': const <Object?>[], 'nextCursor': null},
          },
        );
      case 'search.trending_tags':
      case 'search.autocomplete':
      case 'illustration.comments':
      case 'history.list':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': const <Object?>[]},
        );
      case 'download.default_dir':
        final home = Platform.environment['HOME'] ?? '/tmp';
        final custom = _settingsKv['download.desktopDownloadDir'] ?? '';
        final freyaDef = '$home/.freya/projects/ptilo/downloads';
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'path': custom.isNotEmpty ? custom : freyaDef,
              'freyaDefaultDir': freyaDef,
              'customDir': custom,
            },
          },
        );
      case 'tasks.list':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': List<Map<String, Object?>>.from(_downloadTasks)},
        );
      case 'download.illust':
        final iid = (params['illustId'] as num?)?.toInt() ?? 0;
        final key = 'pixiv:$iid';
        final title = (params['title'] as String?) ?? '作品 #$iid';
        final baseDir = (params['outputDir'] as String?) ??
            '${Platform.environment['HOME'] ?? '/tmp'}/.freya/projects/ptilo/downloads';
        final outPath = '$baseDir/pixiv/$iid/${iid}_p0.png';
        final now = DateTime.now().millisecondsSinceEpoch;
        _downloadTasks.removeWhere((t) => t['taskId'] == key);
        _downloadTasks.insert(0, {
          'taskId': key,
          'canonicalKey': key,
          'sourceId': 'pixiv',
          'sourceDisplayName': 'Pixiv',
          'nativeId': '$iid',
          'workId': iid,
          'title': title,
          'status': 'completed',
          'state': 'COMPLETED',
          'outputPath': outPath,
          'destFilePath': outPath,
          'downloadedBytes': 1024,
          'totalBytes': 1024,
          'progress': 1.0,
          'createdAt': now,
          'updatedAt': now,
        });
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'illustId': iid,
              'taskId': key,
              'outputPath': outPath,
              'files': [outPath],
            },
          },
        );
      case 'tasks.cancel':
        final tid = (params['taskId'] as String?) ?? '';
        for (final t in _downloadTasks) {
          if (t['taskId'] == tid) {
            t['status'] = 'cancelled';
            t['state'] = 'CANCELLED';
          }
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'taskId': tid, 'cancelled': true}},
        );
      case 'tasks.pause':
        final tid = (params['taskId'] as String?) ?? '';
        for (final t in _downloadTasks) {
          if (t['taskId'] == tid) {
            t['status'] = 'paused';
            t['state'] = 'PAUSED';
          }
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'taskId': tid, 'paused': true}},
        );
      case 'tasks.resume':
      case 'tasks.retry':
        final tid = (params['taskId'] as String?) ?? '';
        for (final t in _downloadTasks) {
          if (t['taskId'] == tid) {
            t['status'] = 'queued';
            t['state'] = 'QUEUED';
            t['errorMessage'] = null;
          }
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'taskId': tid, 'resumed': true}},
        );
      case 'tasks.retry_all':
        var cnt = 0;
        for (final t in _downloadTasks) {
          if (t['status'] == 'failed' || t['status'] == 'cancelled') {
            t['status'] = 'queued';
            t['state'] = 'QUEUED';
            t['errorMessage'] = null;
            cnt++;
          }
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'retriedCount': cnt}},
        );
      case 'tasks.delete':
        final tid = (params['taskId'] as String?) ?? '';
        _downloadTasks.removeWhere((t) => t['taskId'] == tid);
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'taskId': tid, 'deleted': true}},
        );
      case 'tasks.clear_completed':
        final before = _downloadTasks.length;
        _downloadTasks.removeWhere((t) => t['status'] == 'completed');
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'removedCount': before - _downloadTasks.length}},
        );
      case 'bookmark.add':
      case 'bookmark.remove':
      case 'user.follow':
      case 'user.unfollow':
      case 'illustration.comment.add':
      case 'history.clear':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'status': 'ok'}},
        );
      case 'illustration.detail':
        final iid = (params['illustId'] as num?)?.toInt() ?? 0;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'summary': {'id': iid, 'title': '作品 #$iid', 'authorId': 1, 'authorName': '画师'},
              'caption': '',
              'pageUrls': const <String>[],
            },
          },
        );
      case 'user.detail':
        final uid = (params['userId'] as num?)?.toInt() ?? 0;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'id': uid,
              'name': '画师 #$uid',
              'account': 'artist_$uid',
              'avatarUrl': '',
              'comment': '',
              'isFollowed': false,
            },
          },
        );
      case 'novel.read':
        final nid = (params['novelId'] as num?)?.toInt() ?? 0;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'id': nid,
              'title': '小说 #$nid',
              'authorName': '作者',
              'text': '连接真实 Kotlin 守护进程后将展示完整小说正文。',
            },
          },
        );
      case 'sync.status':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': Map<String, Object?>.from(_syncConfig)},
        );
      case 'sync.config.save':
        for (final key in const [
          'provider',
          'webDavUrl',
          'webDavRemotePath',
          'webDavUsername',
          'githubRepo',
          'githubBranch',
          'githubFilePath',
          'conflictPolicy',
          'autoEnabled',
          'intervalMinutes',
          'includeDownloadsInZip',
          'includeAccount',
          'includeWidgetLayouts',
        ]) {
          if (params.containsKey(key)) {
            _syncConfig[key] = params[key];
          }
        }
        if ((params['webDavPassword'] as String?)?.isNotEmpty == true) {
          _syncConfig['hasWebDavPassword'] = true;
        }
        if ((params['githubToken'] as String?)?.isNotEmpty == true) {
          _syncConfig['hasGithubToken'] = true;
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': Map<String, Object?>.from(_syncConfig)},
        );
      case 'sync.test':
        final provider = _syncConfig['provider'] as String? ?? 'NONE';
        final url = _syncConfig['webDavUrl'] as String? ?? '';
        final ok = provider == 'WEBDAV' ? url.isNotEmpty : provider == 'GITHUB';
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': ok,
            'data': {
              'ok': ok,
              'message': ok
                  ? '连接测试通过（$provider）'
                  : '请先配置有效的 WebDAV 服务器地址或 GitHub 仓库',
            },
          },
        );
      case 'sync.now':
        final now = DateTime.now().millisecondsSinceEpoch;
        final provider = _syncConfig['provider'] as String? ?? 'NONE';
        final ok = provider != 'NONE';
        final summary = ok ? '三路合并成功（$provider）' : '尚未启用云同步服务';
        if (ok) {
          _syncConfig['lastTimestamp'] = now;
          _syncConfig['lastSummary'] = summary;
        }
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': ok,
            'data': {
              'ok': ok,
              'direction': ok ? 'MERGE' : 'NO_OP',
              'message': summary,
              'timestamp': now,
              'lastTimestamp': _syncConfig['lastTimestamp'],
              'lastSummary': _syncConfig['lastSummary'],
            },
          },
        );
      case 'sync.github.create_repo':
        final repo = (params['repoName'] as String?)?.trim();
        final fullName = (repo == null || repo.isEmpty)
            ? 'user/ptilo-sync-backup'
            : (repo.contains('/') ? repo : 'user/$repo');
        _syncConfig['githubRepo'] = fullName;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'fullName': fullName, 'message': '已创建私有仓库：$fullName'},
          },
        );
      case 'sync.export_zip':
        final dest = (params['destPath'] as String?) ??
            '/tmp/ptilo-backup-loopback.zip';
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'path': dest, 'sizeBytes': 4096, 'widgetBoardCount': 1},
          },
        );
      case 'sync.import_zip':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'message': '已成功从 ZIP 恢复设置与元数据',
              'widgetBoardCount': 1,
            },
          },
        );
      case 'sync.widget_boards.export':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {
              'json': '{"widgetBoards":{}}',
              'path': (params['destPath'] as String?) ?? '',
              'widgetBoardCount': 1,
            },
          },
        );
      case 'sync.widget_boards.import':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'widgetBoardCount': 1, 'message': '已恢复 1 个小组件面板布局'},
          },
        );
      case 'settings.get':
        final key = (params['key'] as String?) ?? '';
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'key': key, 'value': _settingsKv[key]},
          },
        );
      case 'settings.set':
        final key = (params['key'] as String?) ?? '';
        final val = params['value']?.toString() ?? '';
        if (key.isNotEmpty) _settingsKv[key] = val;
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'key': key, 'value': val},
          },
        );
      case 'settings.export':
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {
            'ok': true,
            'data': {'json': jsonEncode(_settingsKv), 'count': _settingsKv.length},
          },
        );
      case 'settings.import':
        final raw = (params['json'] as String?) ?? '{}';
        try {
          final decoded = jsonDecode(raw);
          if (decoded is Map) {
            for (final e in decoded.entries) {
              if (e.value != null && e.value is! Map) {
                _settingsKv['${e.key}'] = '${e.value}';
              }
            }
          }
        } catch (_) {}
        return PtiloBridgeResponse(
          id: id,
          ok: true,
          result: {'ok': true, 'data': {'importedCount': _settingsKv.length}},
        );
      default:
        return PtiloBridgeResponse(
          id: id,
          ok: false,
          error: PtiloBridgeError(
            code: 'METHOD_NOT_FOUND',
            message: '未知方法: $method',
          ),
        );
    }
  }
}
