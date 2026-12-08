import 'package:flutter/material.dart';

import 'novel_reader_controller.dart';
import 'novel_typography.dart';
import 'kernel_measurer.dart';
import 'rust_novel_native.dart';

/// Rust 分页阅读面（ADR-0025 §2.4）：宿主 `ui.Paragraph` 测量 → Rust 分页；
/// 排版偏好变化即重分页并按锚点恢复位置；搜索跳页。不依赖任何 module_*。
class NovelReaderView extends StatefulWidget {
  const NovelReaderView({
    super.key,
    required this.contentText,
    required this.preferences,
  });

  final String contentText;
  final NovelReaderTypographyPreferences preferences;

  @override
  State<NovelReaderView> createState() => _NovelReaderViewState();
}

class _NovelReaderViewState extends State<NovelReaderView> {
  static const _vertical = 24.0;

  NovelReaderController? _controller;
  Map<int, String> _texts = const {};
  List<Map<String, Object?>> _pages = const [];
  Size? _laidOutFor;
  int? _laidOutKey;
  String? _anchor;
  String? _error;
  int _hitCount = 0;
  final _pageController = PageController();

  EdgeInsets get _padding => EdgeInsets.symmetric(
    horizontal: widget.preferences.horizontalPadding,
    vertical: _vertical,
  );

  @override
  void initState() {
    super.initState();
    widget.preferences.addListener(_onPrefs);
    _open();
  }

  @override
  void didUpdateWidget(covariant NovelReaderView old) {
    super.didUpdateWidget(old);
    if (!identical(old.preferences, widget.preferences)) {
      old.preferences.removeListener(_onPrefs);
      widget.preferences.addListener(_onPrefs);
      _onPrefs();
    }
  }

  void _onPrefs() {
    if (mounted) setState(() => _laidOutFor = null);
  }

  Future<void> _open() async {
    final ok = await ensureVenireNovelRustInitialized();
    if (!ok) {
      if (mounted) setState(() => _error = 'Rust 小说核心未加载');
      return;
    }
    final c = await NovelReaderController.open(widget.contentText);
    if (!mounted) return c.dispose();
    final texts = await c.blockTexts();
    if (!mounted) return c.dispose();
    setState(() {
      _controller = c;
      _texts = texts;
    });
  }

  Future<void> _layout(Size size) async {
    final c = _controller;
    if (c == null || c.isDisposed) return;
    final typo = widget.preferences.typography;
    final padding = _padding;
    final key = Object.hash(typo.styleKey, padding.horizontal);
    if (size == _laidOutFor && key == _laidOutKey) return;
    _laidOutFor = size;
    _laidOutKey = key;
    final width = size.width - padding.horizontal;
    final height = size.height - padding.vertical;
    if (width <= 0 || height <= 0) return;
    final pages = await c.paginate(
      width: width,
      height: height,
      styleKey: typo.styleKey,
      measure: nightReaderMeasurer(texts: _texts, typography: typo),
    );
    if (!mounted || c.isDisposed || key != _laidOutKey) return;
    var target = 0;
    final anchor = _anchor;
    if (anchor != null) target = _pageFor(pages, await c.resolveAnchor(anchor));
    if (!mounted) return;
    setState(() => _pages = pages);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_pageController.hasClients) _pageController.jumpToPage(target);
    });
  }

  static int _pageFor(List<Map<String, Object?>> pages, int offset) {
    for (var i = 0; i < pages.length; i++) {
      if (offset < ((pages[i]['end'] as num?)?.toInt() ?? 0)) return i;
    }
    return pages.isEmpty ? 0 : pages.length - 1;
  }

  Future<void> _onPageChanged(int index) async {
    final c = _controller;
    if (c == null || c.isDisposed || index >= _pages.length) return;
    _anchor = await c.anchorAt((_pages[index]['start'] as num?)?.toInt() ?? 0);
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
    final src = widget.contentText;
    final start = ((page['start'] as num?)?.toInt() ?? 0).clamp(0, src.length);
    final end = ((page['end'] as num?)?.toInt() ?? 0).clamp(start, src.length);
    return src.substring(start, end).trim();
  }

  @override
  void dispose() {
    widget.preferences.removeListener(_onPrefs);
    _pageController.dispose();
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;
    final paper = prefs.paper ?? scheme.surface;
    final ink = prefs.ink ?? scheme.onSurface;
    final typo = prefs.typography;
    final padding = _padding;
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
              key: const ValueKey('novel_reader_search'),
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
                  key: const ValueKey('novel_reader_pages'),
                  controller: _pageController,
                  itemCount: _pages.length,
                  onPageChanged: _onPageChanged,
                  itemBuilder: (context, i) => Padding(
                    padding: padding,
                    child: Text(
                      _pageText(_pages[i]),
                      style: typo.textStyle(ink),
                      strutStyle: typo.strutStyle(),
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
      key: const ValueKey('novel_reader_view'),
      child: ColoredBox(color: paper, child: body),
    );
  }
}
