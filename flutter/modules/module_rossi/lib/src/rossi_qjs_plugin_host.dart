import 'dart:convert';
import 'dart:typed_data';

import 'package:venire_source_contracts/venire_source_contracts.dart';
import 'package:zephyr/network/http/wind_http.dart';
import 'package:zephyr/src/rust/api/qjs.dart';
import 'package:zephyr/src/rust/api/simple.dart';
import 'package:zephyr/src/rust/qjs/frb_types.dart';

/// 将 Rossi 唯一的 `rquickjs` 运行时暴露为 [VenireQjsPluginUpdateHost]：
/// Ptilo 与 Rossi 共享同一份 QuickJS 引擎、全局代理/DoH/ECH/TLS 策略、
/// Brotli 解压器与一次性 `getInfo()` 元数据探测通道。
final class RossiQjsPluginHost implements VenireQjsPluginUpdateHost {
  RossiQjsPluginHost({this.ensureRuntimeReady});

  /// 惰性确保 Rossi Rust (`windcore`) 与网络策略已初始化（幂等）。
  final Future<void> Function()? ensureRuntimeReady;

  @override
  String get hostName => 'rossi_rquickjs';

  @override
  bool get isAvailable => true;

  @override
  Future<VenireQjsBundleInstallResult> ensureBundle({
    required String runtimeName,
    required String bundleName,
    required String bundleJs,
    Uint8List? bytecode,
    bool forceReplace = false,
  }) async {
    await ensureRuntimeReady?.call();
    if (!forceReplace && await isQjsRuntimeInitialized(name: runtimeName)) {
      try {
        final raw = await qjsCurrentBundle(runtimeName: runtimeName);
        final decoded = jsonDecode(raw);
        if (decoded is String && decoded == bundleName) {
          return const VenireQjsBundleInstallResult(usedBytecode: false);
        }
      } catch (_) {
        // 读取当前 bundle 失败时继续走安装路径。
      }
    }

    final result = await buildQjsRuntime(
      request: QjsRuntimeBuildRequest(
        runtimeName: runtimeName,
        injectFilesystem: false,
        bundle: QjsRuntimeBundleBuild(
          bundleName: bundleName,
          bundleJs: bundleJs,
          bytecode: bytecode,
        ),
      ),
    );
    return VenireQjsBundleInstallResult(
      usedBytecode: result.usedBytecode,
      bytecodeError: result.bytecodeError,
    );
  }

  @override
  Future<Map<String, Object?>> callJson({
    required String runtimeName,
    required String sourceId,
    required String fnPath,
    required Map<String, Object?> args,
    Map<String, Object?> extern = const {},
    Map<String, Object?>? siteNetworkProfile,
    String taskGroupKey = '',
  }) async {
    await ensureRuntimeReady?.call();
    final payload = <String, Object?>{
      ...args,
      'extern': extern,
      if (siteNetworkProfile != null)
        '__ptiloSiteNetworkProfile': siteNetworkProfile,
    };
    final QjsCallResult result;
    try {
      result = await qjsTaskCall(
        runtimeName: runtimeName,
        source: sourceId,
        taskGroupKey: taskGroupKey,
        isOnce: false,
        fnPath: fnPath,
        argsJson: jsonEncode(payload),
      );
    } on QjsCallFailure catch (e) {
      // The native error envelope contains the serialized call, including
      // account arguments. Only expose a status code from the script failure.
      final status = RegExp(r'\bHTTP ([1-5]\d\d)\b').firstMatch(e.message);
      throw StateError(
        'RossiQjsPluginHost($runtimeName/$fnPath) [$sourceId] '
        '${status?.group(0) ?? 'script call failed'}',
      );
    }
    final rawText = utf8.decode(result.bytes, allowMalformed: true).trim();
    if (rawText.isEmpty) return const <String, Object?>{};
    final Object? decoded;
    try {
      decoded = jsonDecode(rawText);
    } on FormatException {
      throw FormatException('Invalid QuickJS response ($runtimeName/$fnPath)');
    }
    if (decoded is Map) {
      return decoded.cast<String, Object?>();
    }
    return <String, Object?>{'data': decoded};
  }

  @override
  Future<Map<String, Object?>> inspectBundleInfo(String bundleJs) async {
    await ensureRuntimeReady?.call();
    const globalRuntimeName = 'global';
    if (!await isQjsRuntimeInitialized(name: globalRuntimeName)) {
      await buildQjsRuntime(
        request: const QjsRuntimeBuildRequest(
          runtimeName: globalRuntimeName,
          injectFilesystem: false,
        ),
      );
    }
    final QjsCallResult result;
    try {
      result = await qjsTaskCall(
        runtimeName: globalRuntimeName,
        source: globalRuntimeName,
        taskGroupKey: '',
        isOnce: true,
        bundleJs: bundleJs,
        fnPath: 'getInfo',
        argsJson: '{}',
      );
    } on QjsCallFailure catch (e) {
      throw StateError('getInfo 调用失败: ${e.message}');
    }
    final rawText = utf8.decode(result.bytes, allowMalformed: true).trim();
    if (rawText.isEmpty) {
      throw const FormatException('getInfo 返回为空');
    }
    final decoded = jsonDecode(rawText);
    if (decoded is! Map) {
      throw const FormatException('getInfo 返回格式错误');
    }
    return decoded.cast<String, Object?>();
  }

  @override
  Future<Uint8List> decompressBrotli(List<int> bytes) async {
    await ensureRuntimeReady?.call();
    return decompressExtreme(data: bytes);
  }

  @override
  Future<VenireQjsRemoteFetchResponse> fetchRemoteBytes(
    String url, {
    Map<String, String> headers = const {},
    Duration connectTimeout = const Duration(seconds: 12),
    Duration receiveTimeout = const Duration(seconds: 30),
  }) async {
    await ensureRuntimeReady?.call();
    final client = WindHttp(
      connectTimeout: connectTimeout,
      receiveTimeout: receiveTimeout,
      followRedirects: true,
    );
    try {
      final response = await client.fetch(url, headers: headers);
      return VenireQjsRemoteFetchResponse(
        status: response.status,
        url: response.url.isNotEmpty ? response.url : url,
        body: response.body,
        headers: response.headers,
      );
    } finally {
      client.close();
    }
  }

  @override
  Future<void> cancelTaskGroup({
    required String runtimeName,
    required String taskGroupKey,
  }) async {
    await qjsCancelTasksByGroup(
      runtimeName: runtimeName,
      taskGroupKey: taskGroupKey,
    );
  }

  @override
  Future<bool> dropRuntime(String runtimeName) =>
      qjsDropRuntime(runtimeName: runtimeName);
}
