import 'dart:async';
import 'dart:math' as math;

import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:night_reader/core/database/app_database.dart';
import 'package:night_reader/core/database/dao/book_dao.dart';
import 'package:night_reader/core/database/dao/book_source_dao.dart';
import 'package:night_reader/core/database/dao/chapter_dao.dart';
import 'package:night_reader/features/reader/chapter/reader_chapter_repository.dart';
import 'package:night_reader/features/reader/features/tts/reader_tts_highlight.dart';
import 'package:night_reader/features/reader/layout/reader_style_preferences.dart';
import 'package:night_reader/features/reader/session/reader_progress_controller.dart';
import 'package:night_reader/features/reader/session/reader_runtime.dart';
import 'package:night_reader/features/reader/text_view/core/progress_snapshot.dart';
import 'package:night_reader/features/reader/text_view/reader_text_view.dart';
import 'package:night_reader/features/reader/viewport/reader_viewport_controller.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';

import 'night_reader_document.dart';
import 'novel_typography.dart';

final class NightReaderSurfaceController {
  _NightReaderSurfaceState? _state;

  Future<bool> turnPage({required bool forward}) async {
    final state = _state;
    if (state == null || !state._ready) return true;
    final viewport = state._viewport;
    return await (forward ? viewport.moveToNextPage : viewport.moveToPrevPage)
            ?.call() ??
        true;
  }

  void jumpToOffset(int offset) => _state?._jump(offset);

  Future<bool> scrollBy(double delta) async {
    final state = _state;
    if (state == null || !state._ready) return true;
    return await state._viewport.continuousScrollBy?.call(delta) ?? false;
  }
}

/// Hosts the original Night Reader body. Venire owns only its chrome, style
/// preferences and source commands. It never extracts pages to draw them again.
class NightReaderSurface extends StatefulWidget {
  const NightReaderSurface({
    super.key,
    required this.document,
    required this.preferences,
    required this.controller,
    required this.paper,
    required this.ink,
    required this.initialOffset,
    required this.onTapZone,
    required this.onTurnPage,
    required this.onProgress,
    this.highlight,
  });

  final NightReaderDocument document;
  final NovelReaderTypographyPreferences preferences;
  final NightReaderSurfaceController controller;
  final Color paper;
  final Color ink;
  final int initialOffset;
  final void Function(ReaderTapAction) onTapZone;
  final ValueChanged<bool> onTurnPage;
  final void Function(int offset, int section, int sections, double progress)
  onProgress;
  final ({int start, int end})? highlight;

  @override
  State<NightReaderSurface> createState() => _NightReaderSurfaceState();
}

class _NightReaderSurfaceState extends State<NightReaderSurface> {
  final _viewport = ReaderViewportController();
  final _progress = ValueNotifier<ProgressSnapshot?>(null);
  // ReaderRuntime needs DAO objects for its standalone mode; the host loader
  // and retired progress writer never open this executor or create a shelf.
  late final AppDatabase _database = AppDatabase.forTesting(
    NativeDatabase.memory(),
  );
  ReaderRuntime? _runtime;
  (ReaderStylePreferences, Size)? _measuredStyle;
  late ReaderLayoutSpec _layoutSpec;
  ReaderLayoutSpec? _pendingLayout;
  bool _layoutScheduled = false;
  int? _pendingOffset;
  bool _reportScheduled = false;

  bool get _ready => _progress.value != null;

  @override
  void initState() {
    super.initState();
    widget.controller._state = this;
    _progress.addListener(_publishProgress);
  }

  @override
  void didUpdateWidget(NightReaderSurface oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller._state = null;
      widget.controller._state = this;
    }
  }

  @override
  void dispose() {
    if (widget.controller._state == this) widget.controller._state = null;
    _progress.dispose();
    if (_runtime case final runtime?) {
      runtime.dispose();
      unawaited(_database.close());
    }
    super.dispose();
  }

  ReaderRuntime _bind(ReaderLayoutSpec spec) {
    final old = _runtime;
    if (old != null) {
      if (spec.presentationSignature != _pendingLayout?.presentationSignature &&
          spec.presentationSignature !=
              old.state.layoutSpec.presentationSignature) {
        _pendingLayout = spec;
        if (!_layoutScheduled) {
          _layoutScheduled = true;
          WidgetsBinding.instance.addPostFrameCallback((_) async {
            while (mounted && _pendingLayout != null) {
              final next = _pendingLayout!;
              await old.applyPresentation(spec: next);
              if (identical(_pendingLayout, next)) _pendingLayout = null;
            }
            _layoutScheduled = false;
          });
        }
      }
      return old;
    }
    final document = widget.document;
    final bookDao = BookDao(_database);
    final repository = ReaderChapterRepository(
      book: document.book,
      initialChapters: document.chapters,
      bookDao: bookDao,
      chapterDao: ChapterDao(_database),
      sourceDao: BookSourceDao(_database),
      embeddedContentLoader: document.load,
    );
    final progress = ReaderProgressController(
      book: document.book,
      repository: repository,
      bookDao: bookDao,
    )..retire();
    final runtime = ReaderRuntime(
      book: document.book,
      repository: repository,
      progressController: progress,
      initialLayoutSpec: spec,
      initialLocation: document.locationOf(widget.initialOffset),
    );
    _runtime = runtime;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) unawaited(runtime.openBook());
    });
    return runtime;
  }

  void _jump(int offset) {
    final runtime = _runtime;
    if (runtime == null || !_ready) {
      _pendingOffset = offset;
    } else {
      unawaited(runtime.jumpToLocation(widget.document.locationOf(offset)));
    }
  }

  void _publishProgress() {
    if (_reportScheduled) return;
    _reportScheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _reportScheduled = false;
      if (!mounted) return;
      final progress = _progress.value;
      final runtime = _runtime;
      if (progress == null || runtime == null) return;
      if (_pendingOffset case final offset?) {
        _pendingOffset = null;
        _jump(offset);
        return;
      }
      widget.onProgress(
        widget.document.offsetOf(runtime.state.visibleLocation),
        progress.chapterIndex,
        progress.chapterCount,
        progress.bookPercent / 100,
      );
    });
  }

  void _tap(TapUpDetails details, Size size) {
    final ratio = details.localPosition.dx / size.width;
    widget.onTapZone(switch (ratio) {
      < 0.28 => ReaderTapAction.prevPage,
      > 0.72 => ReaderTapAction.nextPage,
      _ => ReaderTapAction.menu,
    });
  }

  ReaderTtsHighlight? get _ttsHighlight {
    final highlight = widget.highlight;
    if (highlight == null) return null;
    final from = widget.document.locationOf(highlight.start);
    final to = widget.document.locationOf(highlight.end);
    if (from.chapterIndex != to.chapterIndex ||
        from.charOffset >= to.charOffset)
      return null;
    return ReaderTtsHighlight(
      chapterIndex: from.chapterIndex,
      sentenceStart: from.charOffset,
      sentenceEnd: to.charOffset,
    );
  }

  @override
  Widget build(BuildContext context) {
    final prefs = widget.preferences;
    final insets = MediaQuery.paddingOf(context);
    final pages = prefs.readingMode != NovelReadingMode.scroll;
    // Only place the body between the actual insets and the two ambient rows.
    // Expanded tools are overlays and must not change the page cuts.
    return Padding(
      padding: EdgeInsets.fromLTRB(
        insets.left,
        insets.top + 26,
        insets.right,
        insets.bottom + 24,
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final size = constraints.biggest;
          if (size.isEmpty) return const SizedBox.shrink();
          final side = math
              .max(
                prefs.horizontalPadding,
                (size.width - prefs.maxContentWidth) / 2,
              )
              .clamp(0.0, size.width / 3);
          final style = ReaderStylePreferences(
            fontSize: prefs.fontSize,
            lineHeight: prefs.lineHeight,
            letterSpacing: prefs.letterSpacing,
            paragraphSpacing: prefs.paragraphSpacing,
            paddingTop: 0,
            paddingBottom: 0,
            paddingLeft: side,
            paddingRight: side,
            textIndent: prefs.indentChars,
          );
          if (_measuredStyle != (style, size)) {
            _measuredStyle = (style, size);
            _layoutSpec = style.layoutSpecFor(size);
          }
          final runtime = _bind(_layoutSpec);
          return GestureDetector(
            key: const ValueKey('novel_night_reader_surface'),
            onHorizontalDragEnd: pages
                ? (details) {
                    final velocity = details.primaryVelocity ?? 0;
                    if (velocity != 0) widget.onTurnPage(velocity < 0);
                  }
                : null,
            child: ClipRect(
              child: ReaderTextView(
                runtime: runtime,
                backgroundColor: widget.paper,
                textColor: widget.ink,
                style: style,
                viewportController: _viewport,
                progressListenable: _progress,
                textSelectionEnabled: true,
                ttsHighlight: _ttsHighlight,
                enableDiskCache: false,
                onContentTapUp: (details) => _tap(details, size),
                scrollPhysics: pages
                    ? const NeverScrollableScrollPhysics()
                    : const ReaderScrollPhysics(),
                pageTurnOverlap: pages ? 0 : 1,
              ),
            ),
          );
        },
      ),
    );
  }
}
