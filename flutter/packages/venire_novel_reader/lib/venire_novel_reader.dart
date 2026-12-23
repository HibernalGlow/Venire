/// Venire 领域无关小说阅读器（ADR-0025）：直接嵌入 Night Reader 原版 ReaderPage，
/// 适配层仅负责 Pixiv 正文、插图、断点与宿主交互，排版/字体/翻页交互完全交还 Night Reader。
library;

export 'src/rust_novel_native.dart'
    show ensureVenireNovelRustInitialized, isVenireNovelRustAvailable;
export 'src/novel_reader_controller.dart';
export 'src/novel_reader_models.dart';
export 'src/novel_reader_overlays.dart';
export 'src/novel_reader_panels.dart';
export 'src/novel_reader_progress_bar.dart';
export 'src/novel_reader_translation.dart';
export 'src/novel_reader_chrome.dart';
export 'src/paragraph_measurer.dart';
export 'src/novel_typography.dart';
export 'src/novel_reader_view.dart';
export 'src/kernel_measurer.dart';
