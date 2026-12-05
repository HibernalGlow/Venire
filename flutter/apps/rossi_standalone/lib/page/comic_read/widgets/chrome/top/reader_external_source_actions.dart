import 'package:material_ui/material_ui.dart';
import 'package:zephyr/service/reader/external_reader_media.dart';

/// 阅读器顶栏外部源动作槽（ADR-0015）：
/// 当 Rossi `ComicReadPage` 打开来自 Ptilo 等外部源的媒体时，不写入 Rossi 本地漫画收藏，
/// 而是通过 `ExternalReaderMediaEntry` 携带的回调直接渲染源专属「收藏 / Keep / 画师」按钮。
class ReaderExternalSourceActions extends StatefulWidget {
  const ReaderExternalSourceActions({
    super.key,
    required this.source,
    required this.comicId,
  });

  final String source;
  final String comicId;

  @override
  State<ReaderExternalSourceActions> createState() =>
      _ReaderExternalSourceActionsState();
}

class _ReaderExternalSourceActionsState
    extends State<ReaderExternalSourceActions> {
  bool _bookmarked = false;
  bool _kept = false;
  bool _busyBookmark = false;
  bool _busyKeep = false;

  ExternalReaderMediaEntry? get _entry =>
      ExternalReaderMediaRegistry.instance.lookup(
        widget.source,
        widget.comicId,
      );

  @override
  void initState() {
    super.initState();
    _syncFromEntry();
  }

  @override
  void didUpdateWidget(covariant ReaderExternalSourceActions oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.source != widget.source ||
        oldWidget.comicId != widget.comicId) {
      _syncFromEntry();
    }
  }

  void _syncFromEntry() {
    final entry = _entry;
    _bookmarked = entry?.initialBookmarked ?? false;
    _kept = entry?.initialKept ?? false;
  }

  Future<void> _handleBookmark() async {
    final cb = _entry?.onToggleBookmark;
    if (cb == null || _busyBookmark) return;
    setState(() => _busyBookmark = true);
    try {
      final next = await cb();
      if (mounted) setState(() => _bookmarked = next);
    } finally {
      if (mounted) setState(() => _busyBookmark = false);
    }
  }

  Future<void> _handleKeep() async {
    final cb = _entry?.onToggleKeep;
    if (cb == null || _busyKeep) return;
    setState(() => _busyKeep = true);
    try {
      final next = await cb();
      if (mounted) setState(() => _kept = next);
    } finally {
      if (mounted) setState(() => _busyKeep = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final entry = _entry;
    if (entry == null) return const SizedBox.shrink();
    final hasBookmark = entry.onToggleBookmark != null;
    final hasKeep = entry.onToggleKeep != null;
    final hasAuthor = entry.onOpenAuthor != null;
    if (!hasBookmark && !hasKeep && !hasAuthor) {
      return const SizedBox.shrink();
    }

    final scheme = Theme.of(context).colorScheme;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (hasBookmark)
          IconButton(
            key: const ValueKey('reader_external_bookmark_btn'),
            tooltip: _bookmarked ? '取消收藏' : '收藏到来源',
            visualDensity: VisualDensity.compact,
            onPressed: _busyBookmark ? null : _handleBookmark,
            icon: Icon(
              _bookmarked
                  ? Icons.favorite_rounded
                  : Icons.favorite_border_rounded,
              size: 20,
              color: _bookmarked ? scheme.primary : scheme.onSurfaceVariant,
            ),
          ),
        if (hasKeep)
          IconButton(
            key: const ValueKey('reader_external_keep_btn'),
            tooltip: _kept ? '已留存 Keep' : '留存 Keep',
            visualDensity: VisualDensity.compact,
            onPressed: _busyKeep ? null : _handleKeep,
            icon: Icon(
              _kept
                  ? Icons.bookmark_added_rounded
                  : Icons.bookmark_add_outlined,
              size: 20,
              color: _kept ? scheme.tertiary : scheme.onSurfaceVariant,
            ),
          ),
        if (hasAuthor)
          IconButton(
            key: const ValueKey('reader_external_author_btn'),
            tooltip: '打开画师工作区',
            visualDensity: VisualDensity.compact,
            onPressed: entry.onOpenAuthor,
            icon: Icon(
              Icons.person_outline_rounded,
              size: 20,
              color: scheme.onSurfaceVariant,
            ),
          ),
      ],
    );
  }
}
