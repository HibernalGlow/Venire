/// Venire 领域无关小说阅读器（ADR-0025）。
library;

export 'src/rust_novel_native.dart'
    show ensureVenireNovelRustInitialized, isVenireNovelRustAvailable;
export 'src/novel_reader_controller.dart';
export 'src/paragraph_measurer.dart';
export 'src/novel_typography.dart';
export 'src/novel_reader_view.dart';
export 'src/kernel_measurer.dart';
