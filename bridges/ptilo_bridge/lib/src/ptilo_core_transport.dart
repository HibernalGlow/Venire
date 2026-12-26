import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'ptilo_bridge_models.dart';

part 'ptilo_loopback_transport.dart';
part 'ptilo_loopback_artist_identity.dart';
part 'ptilo_loopback_dictionary.dart';
part 'ptilo_loopback_dictionary_entries.dart';
part 'ptilo_loopback_reactions.dart';
part 'ptilo_loopback_reaction_ratings.dart';
part 'ptilo_loopback_collection_filter.dart';
part 'ptilo_loopback_download_history.dart';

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

