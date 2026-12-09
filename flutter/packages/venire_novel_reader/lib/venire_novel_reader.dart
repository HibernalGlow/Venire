/// Venire 领域无关小说阅读器（ADR-0025）：直接复用 Night Reader 内核 + Rust Core + 功能超集。
library;

export 'src/rust_novel_native.dart'
    show ensureVenireNovelRustInitialized, isVenireNovelRustAvailable;
export 'src/novel_reader_controller.dart';
export 'src/novel_reader_models.dart';
export 'src/novel_reader_overlays.dart';
export 'src/novel_reader_panels.dart';
export 'src/novel_reader_progress_bar.dart';
export 'src/novel_reader_chrome.dart';
export 'src/novel_scroll_surface.dart';
export 'src/novel_paginated_surface.dart';
export 'src/paragraph_measurer.dart';
export 'src/novel_typography.dart';
export 'src/novel_reader_view.dart';
export 'src/kernel_measurer.dart';
