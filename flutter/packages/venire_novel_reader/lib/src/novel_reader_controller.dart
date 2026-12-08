import 'dart:convert';

import 'rust/frb_api.dart' as rust;

/// 宿主测量回调：按 `MeasureRequest` 返回 `{lineBreaks, lineHeights, height}`。
/// Flutter 侧实现用 `night_reader_kernel`；测试可注入确定性假测量器。
typedef NovelMeasurer = Map<String, Object?> Function(
  Map<String, Object?> request,
);

/// 小说阅读状态桥（ADR-0025 §2.4）：handle 持有 Rust 文档，
/// 解析/分页/搜索/朗读均经 FRB 异步入口在 Rust 线程池执行。
class NovelReaderController {
  NovelReaderController._(this._handle);

  BigInt? _handle;

  static Future<NovelReaderController> open(
    String source, {
    bool localTxt = false,
  }) async {
    final h = await rust.parseDocument(source: source, localTxt: localTxt);
    return NovelReaderController._(h);
  }

  BigInt get _h {
    final h = _handle;
    if (h == null) throw StateError('NovelReaderController disposed');
    return h;
  }

  bool get isDisposed => _handle == null;

  Future<Map<String, Object?>> info() async =>
      _obj(await rust.documentInfo(handle: _h));

  /// 两步增量测量：只测缓存缺失的块，再交由 Rust 分页。
  Future<List<Map<String, Object?>>> paginate({
    required double width,
    required double height,
    required int styleKey,
    required NovelMeasurer measure,
  }) async {
    final key = BigInt.from(styleKey);
    final reqs = _list(
      await rust.layoutMeasureRequests(
        handle: _h,
        width: width,
        styleKey: key,
      ),
    );
    final results = <String, Object?>{
      for (final r in reqs)
        '${r['block_index']}': _toWire(measure(r)),
    };
    return _list(
      await rust.paginate(
        handle: _h,
        width: width,
        height: height,
        styleKey: key,
        resultsJson: jsonEncode(results),
      ),
    );
  }

  /// 各块显示文本（键为 block_index），供宿主测量器使用。
  Future<Map<int, String>> blockTexts() async {
    final m = _obj(await rust.blockTexts(handle: _h));
    return {for (final e in m.entries) int.parse(e.key): '${e.value}'};
  }

  Future<Map<String, Object?>> search(
    String query, {
    bool regex = false,
    bool caseSensitive = false,
  }) async =>
      _obj(
        await rust.search(
          handle: _h,
          query: query,
          regex: regex,
          caseSensitive: caseSensitive,
        ),
      );

  /// 句级朗读切分（ADR-0025 §2.1）：从 [offset] 起切分朗读句子。
  Future<List<Map<String, Object?>>> speechFrom(
    int offset, {
    int limit = 1800,
  }) async =>
      _list(
        await rust.speechFrom(
          handle: _h,
          offset: offset < 0 ? 0 : offset,
          limit: limit,
        ),
      );

  Future<String> anchorAt(int offset) =>
      rust.anchorAt(handle: _h, offset: offset);

  Future<int> resolveAnchor(String anchorJson) async =>
      (await rust.anchorResolve(handle: _h, anchorJson: anchorJson)).toInt();

  void dispose() {
    final h = _handle;
    if (h == null) return;
    _handle = null;
    rust.disposeDocument(handle: h);
  }

  static Map<String, Object?> _toWire(Map<String, Object?> m) => {
        'line_breaks': m['lineBreaks'] ?? const <int>[],
        'line_heights': m['lineHeights'] ?? const <double>[],
        'height': m['height'] ?? 0.0,
      };

  static Map<String, Object?> _obj(String raw) {
    final d = jsonDecode(raw);
    return d is Map ? Map<String, Object?>.from(d) : <String, Object?>{};
  }

  static List<Map<String, Object?>> _list(String raw) {
    final d = jsonDecode(raw);
    return d is List
        ? [for (final e in d) if (e is Map) Map<String, Object?>.from(e)]
        : const [];
  }
}
