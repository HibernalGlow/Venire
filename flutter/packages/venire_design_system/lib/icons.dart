// 跨模块共享的 FlClash 自绘图标（Glyph）体系出口。
//
// 核心渲染引擎（Glyph / GlyphShape / GlyphPainter / GlyphIcon / AnimatedGlyph）
// 复用自 `prism_ui`，完整词汇表（AppGlyphs）及状态驱动件（AnimatedGlyphIcon /
// MorphingGlyph）提炼自 Rossi（`vendor/rossi/lib/icons/`），供 Rossi、Ptilo、
// Fushi、Prisma 及 Venire 壳层统一消费，并原生支持「未选中描边 ↔ 选中填充」双态过渡。

export 'package:prism_ui/icons/icons.dart'
    show
        AnimatedGlyph,
        Glyph,
        GlyphArc,
        GlyphBox,
        GlyphCircle,
        GlyphIcon,
        GlyphLink,
        GlyphOval,
        GlyphPainter,
        GlyphPath,
        GlyphPolyline,
        GlyphRole,
        GlyphShape,
        GlyphVertex;

export 'src/icons/animated_glyph_icon.dart';
export 'src/icons/app_glyphs.dart';
export 'src/icons/morphing_glyph.dart';
export 'src/icons/venire_glyph_resolver.dart';
