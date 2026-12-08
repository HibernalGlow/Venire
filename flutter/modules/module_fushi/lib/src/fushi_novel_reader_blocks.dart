part of 'fushi_novel_reader_view.dart';

extension _FushiNovelReaderBlocks on _FushiEmbeddedNovelReaderViewState {
  Widget _buildPageSlivers(
    BuildContext context,
    FushiNovelPage page,
    Color fg,
    ColorScheme scheme,
  ) {
    final req = widget.request;
    final delegate = req.sessionDelegate;
    final chapterTitle = page.chapterTitle;
    final lastPage = _currentPage == _pages.length - 1;
    return SliverMainAxisGroup(
      slivers: [
        if (_currentPage == 0 &&
            ((req.description ?? '').trim().isNotEmpty || req.tags.isNotEmpty))
          SliverToBoxAdapter(
            child: _buildIntroMetaCard(
              context,
              req: req,
              delegate: delegate,
              fg: fg,
              scheme: scheme,
            ),
          ),
        if (chapterTitle != null && chapterTitle.isNotEmpty)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: Text(
                chapterTitle,
                style: Theme.of(context).textTheme.titleLarge
                    ?.copyWith(color: fg, fontWeight: FontWeight.w800),
              ),
            ),
          ),
        SliverList.builder(
          key: ValueKey(_currentPage),
          itemCount: page.paragraphs.length,
          itemBuilder: (context, index) => _buildParagraphBlock(
            context,
            page.paragraphs[index],
            index: index,
            fg: fg,
            scheme: scheme,
          ),
        ),
        if (lastPage &&
            (req.onOpenPrevChapter != null || req.onOpenNextChapter != null))
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(top: 20),
              child: _buildChapterNavRow(context, req, scheme),
            ),
          ),
        if (lastPage && req.tags.isNotEmpty && delegate?.onOpenTag != null)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(top: 16),
              child: Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final tag in req.tags.take(12))
                    ActionChip(
                      label: Text('#$tag'),
                      onPressed: () => delegate!.onOpenTag!(tag),
                    ),
                ],
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildIntroMetaCard(
    BuildContext context, {
    required OpenNovelRequest req,
    required ReaderSessionDelegate? delegate,
    required Color fg,
    required ColorScheme scheme,
  }) {
    final desc = (req.description ?? '').trim();
    return Container(
      margin: const EdgeInsets.only(bottom: 18),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerLow.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (req.tags.isNotEmpty) ...[
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final tag in req.tags.take(10))
                  ActionChip(
                    visualDensity: VisualDensity.compact,
                    label: Text('#$tag'),
                    onPressed: delegate?.onOpenTag == null
                        ? null
                        : () => delegate!.onOpenTag!(tag),
                  ),
              ],
            ),
            if (desc.isNotEmpty) const SizedBox(height: 10),
          ],
          if (desc.isNotEmpty)
            InkWell(
              borderRadius: BorderRadius.circular(8),
              onTap: _toggleIntroExpanded,
              child: Text(
                desc,
                maxLines: _introExpanded ? null : 3,
                overflow: _introExpanded
                    ? TextOverflow.visible
                    : TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.bodySmall
                    ?.copyWith(color: fg.withValues(alpha: 0.78), height: 1.55),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildChapterNavRow(
    BuildContext context,
    OpenNovelRequest req,
    ColorScheme scheme,
  ) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHigh.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          if (req.onOpenPrevChapter != null)
            Expanded(
              child: OutlinedButton.icon(
                key: const ValueKey('fushi_novel_prev_chapter_btn'),
                onPressed: req.onOpenPrevChapter,
                icon: const Icon(Icons.chevron_left_rounded, size: 18),
                label: Text(
                  (req.prevChapterTitle ?? '').isNotEmpty
                      ? req.prevChapterTitle!
                      : '上一章',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
          if (req.onOpenPrevChapter != null && req.onOpenNextChapter != null)
            const SizedBox(width: 10),
          if (req.onOpenNextChapter != null)
            Expanded(
              child: FilledButton.tonalIcon(
                key: const ValueKey('fushi_novel_next_chapter_btn'),
                onPressed: req.onOpenNextChapter,
                icon: const Icon(Icons.chevron_right_rounded, size: 18),
                label: Text(
                  (req.nextChapterTitle ?? '').isNotEmpty
                      ? req.nextChapterTitle!
                      : '下一章',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildResolvedEmbeddedImage(
    BuildContext context, {
    required String keyId,
    required String url,
    required ColorScheme scheme,
  }) {
    final resolver = widget.request.imageFileResolver;
    Widget buildNetworkFallback() => Image.network(
      url,
      headers: widget.request.headers.isEmpty ? null : widget.request.headers,
      fit: BoxFit.contain,
      errorBuilder: (_, _, _) => Container(
        padding: const EdgeInsets.all(14),
        color: scheme.surfaceContainerHigh,
        child: Text(
          '插图加载失败 ($keyId)',
          style: TextStyle(color: scheme.onSurfaceVariant),
        ),
      ),
    );

    if (resolver == null) return buildNetworkFallback();
    final future = _imagePathFutures.putIfAbsent(url, () => resolver(url));
    return FutureBuilder<String?>(
      future: future,
      builder: (context, snapshot) {
        final localPath = snapshot.data;
        if (localPath != null && localPath.isNotEmpty) {
          return Image.file(
            File(localPath),
            fit: BoxFit.contain,
            errorBuilder: (_, _, _) => buildNetworkFallback(),
          );
        }
        if (snapshot.connectionState == ConnectionState.waiting) {
          return Container(
            height: 180,
            alignment: Alignment.center,
            color: scheme.surfaceContainerLow,
            child: const CircularProgressIndicator(strokeWidth: 2),
          );
        }
        return buildNetworkFallback();
      },
    );
  }

  TextSpan _buildInlineStyledSpan(
    String text, {
    required TextStyle baseStyle,
    required ColorScheme scheme,
  }) {
    if (!_FushiEmbeddedNovelReaderViewState._inlineMarkupRe.hasMatch(text)) {
      return TextSpan(text: text, style: baseStyle);
    }
    final spans = <InlineSpan>[];
    var cursor = 0;
    for (final m
        in _FushiEmbeddedNovelReaderViewState._inlineMarkupRe.allMatches(
          text,
        )) {
      if (m.start > cursor) {
        spans.add(TextSpan(text: text.substring(cursor, m.start)));
      }
      final kind = (m.group(1) ?? '').toLowerCase();
      final primary = (m.group(2) ?? '').trim();
      final secondary = (m.group(3) ?? '').trim();
      if (kind == 'rb') {
        spans.add(TextSpan(text: primary));
        if (secondary.isNotEmpty) {
          spans.add(
            TextSpan(
              text: '（$secondary）',
              style: baseStyle.copyWith(
                fontSize: (baseStyle.fontSize ?? 17) * 0.78,
                color: scheme.primary,
              ),
            ),
          );
        }
      } else {
        spans.add(
          TextSpan(
            text: primary.isNotEmpty ? primary : secondary,
            style: baseStyle.copyWith(
              color: scheme.primary,
              decoration: TextDecoration.underline,
            ),
          ),
        );
      }
      cursor = m.end;
    }
    if (cursor < text.length) {
      spans.add(TextSpan(text: text.substring(cursor)));
    }
    return TextSpan(style: baseStyle, children: spans);
  }

  Widget _buildParagraphBlock(
    BuildContext context,
    String text, {
    required int index,
    required Color fg,
    required ColorScheme scheme,
  }) {
    final jumpMatch = _FushiEmbeddedNovelReaderViewState._jumpPageRe.firstMatch(
      text,
    );
    if (jumpMatch != null) {
      final pageNumber = int.tryParse(jumpMatch.group(1) ?? '') ?? 1;
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Align(
          alignment: Alignment.centerLeft,
          child: ActionChip(
            avatar: const Icon(
              Icons.subdirectory_arrow_right_rounded,
              size: 16,
            ),
            label: Text('跳转到第 $pageNumber 页'),
            onPressed: () => _goToPage(pageNumber - 1),
          ),
        ),
      );
    }

    final imgMatch = _FushiEmbeddedNovelReaderViewState._embeddedImgRe
        .firstMatch(text);
    if (imgMatch != null) {
      final key = imgMatch.group(2)?.trim() ?? '';
      final kind = imgMatch.group(1)!.toLowerCase();
      final urls = widget.request.embeddedImageUrls;
      final url = urls['$kind:$key'] ?? urls[key];
      if (url != null && url.isNotEmpty) {
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: _buildResolvedEmbeddedImage(
              context,
              keyId: key,
              url: url,
              scheme: scheme,
            ),
          ),
        );
      }
    }

    final isTtsHighlighted = _ttsActive && index == _ttsParagraphIndex;
    final baseStyle = TextStyle(
      color: fg,
      fontSize: widget.preferences.fontSize,
      height: widget.preferences.lineHeight,
    );
    return Container(
      margin: EdgeInsets.only(bottom: widget.preferences.paragraphSpacing),
      padding: isTtsHighlighted
          ? const EdgeInsets.symmetric(horizontal: 10, vertical: 6)
          : EdgeInsets.zero,
      decoration: isTtsHighlighted
          ? BoxDecoration(
              color: scheme.primaryContainer.withValues(alpha: 0.45),
              borderRadius: BorderRadius.circular(10),
            )
          : null,
      child: SelectableText.rich(
        _buildInlineStyledSpan(text, baseStyle: baseStyle, scheme: scheme),
        onTap: widget.preferences.tapToTranslateEnabled
            ? () => _openTranslatePopup(text)
            : null,
      ),
    );
  }
}
