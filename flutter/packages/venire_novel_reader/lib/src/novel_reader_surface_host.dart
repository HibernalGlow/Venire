part of 'novel_reader_view.dart';

extension _NovelReaderSurfaceHost on _NovelReaderViewState {
  Widget _buildSurface(bool dual, Color paper, Color ink) {
    final prefs = widget.preferences;
    final req = widget.request;
    if (dual) {
      return NovelPaginatedSurface(
        sourceText: widget.contentText,
        blocks: _blocks,
        controller: _controller,
        blockTexts: _blockTexts,
        preferences: prefs,
        paperColor: paper,
        inkColor: ink,
        dualPage: true,
        surfaceController: _paginatedSurface,
        request: req,
        initialOffset: _currentOffset,
        onTapZone: _handleTapZone,
        onPageChanged: (offset, page, total) => _recordBodyProgress(
          offset,
          page,
          total,
          total <= 1 ? 1 : page / (total - 1),
          dual: true,
        ),
      );
    }
    final sentence = _ttsActive && _ttsIndex < _ttsSentences.length
        ? _ttsSentences[_ttsIndex]
        : null;
    return NightReaderSurface(
      key: ObjectKey(_nightDocument),
      document: _nightDocument,
      preferences: prefs,
      paper: paper,
      ink: ink,
      initialOffset: _currentOffset,
      controller: _nightReader,
      highlight: sentence == null
          ? null
          : (start: sentence.start, end: sentence.end),
      onTapZone: _handleTapZone,
      onTurnPage: (forward) => _turnPage(forward: forward),
      onProgress: _recordBodyProgress,
    );
  }

  void _sendHostProgress(
    void Function(int, int) callback,
    int page,
    int total,
  ) {
    if (_lastHostProgress == (page, total)) return;
    _lastHostProgress = (page, total);
    callback(page, total);
  }
}
