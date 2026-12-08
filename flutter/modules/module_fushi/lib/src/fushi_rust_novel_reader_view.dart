import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';

/// `novelReader.engine = rust` 的阅读面（ADR-0025 N3）：
/// 宿主 `ui.Paragraph` 测量 → Rust 分页；锚点跨字号/尺寸恢复；搜索跳页。
class FushiRustNovelReaderView extends StatefulWidget {
  const FushiRustNovelReaderView({super.key, required this.request});

  final OpenNovelRequest request;

  @override
  State<FushiRustNovelReaderView> createState() =>
      _FushiRustNovelReaderViewState();
}

class _FushiRustNovelReaderViewState extends State<FushiRustNovelReaderView> {
  static const _padding = EdgeInsets.fromLTRB(24, 24, 24, 24);
  static const _fontSize = 18.0;
  static const _lineHeight = 1.6;

  NovelReaderController? _controller;
  Map<int, String> _texts = const {};
  List<Map<String, Object?>> _pages = const [];
  Size? _laidOutFor;
  String? _anchor;
  String? _error;
  int _hitCount = 0;
  final _pageController = PageController();

  @override
  void initState() {
    super.initState();
    _open();
  }

  Future<void> _open() async {
    final ok = await ensureVenireNovelRustInitialized();
    if (!ok) {
      if (mounted) setState(() => _error = 'Rust 小说核心未加载');
      return;
    }
    final c = await NovelReaderController.open(widget.request.contentText);
    if (!mounted) {
      c.dispose();
      return;
    }
    final texts = await c.blockTexts();
    if (!mounted) {
      c.dispose();
      return;
    }
    setState(() {
      _controller = c;
      _texts = texts;
    });
  }

  Future<void> _layout(Size size) async {
    final c = _controller;
    if (c == null || c.isDisposed || size == _laidOutFor) return;
    _laidOutFor = size;
    final width = size.width - _padding.horizontal;
    final height = size.height - _padding.vertical;
    if (width <= 0 || height <= 0) return;
    final pages = await c.paginate(
      width: width,
      height: height,
      styleKey: (_fontSize * 100).round() ^ (_lineHeight * 1000).round(),
      measure: paragraphMeasurer(
        texts: _texts,
        style: ui.TextStyle(fontSize: _fontSize, height: _lineHeight),
        paragraphStyle: ui.ParagraphStyle(
          fontSize: _fontSize,
          height: _lineHeight,
        ),
      ),
    );
    if (!mounted || c.isDisposed) return;
    var target = 0;
    final anchor = _anchor;
    if (anchor != null) {
      final offset = await c.resolveAnchor(anchor);
      target = _pageFor(pages, offset);
    }
    if (!mounted) return;
    setState(() => _pages = pages);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_pageController.hasClients) _pageController.jumpToPage(target);
    });
  }

  static int _pageFor(List<Map<String, Object?>> pages, int offset) {
    for (var i = 0; i < pages.length; i++) {
      final end = (pages[i]['end'] as num?)?.toInt() ?? 0;
      if (offset < end) return i;
    }
    return pages.isEmpty ? 0 : pages.length - 1;
  }

  Future<void> _onPageChanged(int index) async {
    final c = _controller;
    if (c == null || c.isDisposed || index >= _pages.length) return;
    final start = (_pages[index]['start'] as num?)?.toInt() ?? 0;
    _anchor = await c.anchorAt(start);
  }

  Future<void> _search(String query) async {
    final c = _controller;
    if (c == null || c.isDisposed || query.isEmpty) return;
    final r = await c.search(query);
    final hits = (r['hits'] as List?) ?? const [];
    if (!mounted) return;
    setState(() => _hitCount = hits.length);
    if (hits.isEmpty) return;
    final first = hits.first;
    final offset = first is Map
        ? ((first['start'] ?? first['offset']) as num?)?.toInt() ?? 0
        : 0;
    _pageController.jumpToPage(_pageFor(_pages, offset));
  }

  String _pageText(Map<String, Object?> page) {
    final src = widget.request.contentText;
    final start = ((page['start'] as num?)?.toInt() ?? 0).clamp(0, src.length);
    final end = ((page['end'] as num?)?.toInt() ?? 0).clamp(start, src.length);
    return src.substring(start, end).trim();
  }

  @override
  void dispose() {
    _pageController.dispose();
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final Widget body;
    if (_error != null) {
      body = Center(child: Text(_error!));
    } else if (_controller == null) {
      body = const Center(child: CircularProgressIndicator());
    } else {
      body = Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
            child: SearchBar(
              key: const ValueKey('fushi_rust_novel_search'),
              leading: const Icon(Icons.search),
              trailing: [if (_hitCount > 0) Text('$_hitCount')],
              onSubmitted: _search,
            ),
          ),
          Expanded(
            child: LayoutBuilder(
              builder: (context, constraints) {
                _layout(constraints.biggest);
                if (_pages.isEmpty) {
                  return const Center(child: CircularProgressIndicator());
                }
                return PageView.builder(
                  key: const ValueKey('fushi_rust_novel_pages'),
                  controller: _pageController,
                  itemCount: _pages.length,
                  onPageChanged: _onPageChanged,
                  itemBuilder: (context, i) => Padding(
                    padding: _padding,
                    child: Text(
                      _pageText(_pages[i]),
                      style: const TextStyle(
                        fontSize: _fontSize,
                        height: _lineHeight,
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      );
    }
    return KeyedSubtree(
      key: const ValueKey('fushi_rust_novel_reader_view'),
      child: body,
    );
  }
}
