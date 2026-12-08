import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';

/// `novelReader.engine = rust` 时的最小阅读面（ADR-0025 N3）：
/// 正文经 FRB 异步解析为 Rust 文档 handle；完整超集 UI 在 N4 交付。
class FushiRustNovelReaderView extends StatefulWidget {
  const FushiRustNovelReaderView({super.key, required this.request});

  final OpenNovelRequest request;

  @override
  State<FushiRustNovelReaderView> createState() =>
      _FushiRustNovelReaderViewState();
}

class _FushiRustNovelReaderViewState extends State<FushiRustNovelReaderView> {
  NovelReaderController? _controller;
  String? _error;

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
    setState(() => _controller = c);
  }

  @override
  void dispose() {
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
      body = SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: SelectableText(widget.request.contentText),
      );
    }
    return KeyedSubtree(
      key: const ValueKey('fushi_rust_novel_reader_view'),
      child: body,
    );
  }
}
