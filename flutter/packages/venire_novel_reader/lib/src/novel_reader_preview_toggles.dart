import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'novel_typography.dart';

/// 排版开关的「实时预览舞台 + 可视化选项卡」版本，替代纯开关列表。
/// 复用 `VenirePreviewStage` / `VenireVisualOptionCard`，颜色全部走
/// `surfaceContainer*` 令牌，深色主题下不会出现浅色卡片。
class NovelTypographyToggleStage extends StatelessWidget {
  const NovelTypographyToggleStage({super.key, required this.preferences});

  final NovelReaderTypographyPreferences preferences;

  static const _sampleTitle = '第一章 归处';
  static const _sampleBody =
      '家里的女人们向来都是坚持等他回来后才吃晚饭，无非是吃得简单一点。'
      '可今天大概是因为事关重大，他竟把这事儿忘了。';

  @override
  Widget build(BuildContext context) {
    final prefs = preferences;
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final paper = prefs.resolvePaper(scheme);
    final ink = prefs.resolveInk(scheme);

    final stage = ColoredBox(
      color: paper,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: prefs.titleCenter
              ? CrossAxisAlignment.center
              : CrossAxisAlignment.start,
          children: [
            AnimatedDefaultTextStyle(
              duration: const Duration(milliseconds: 180),
              style: (tt.titleMedium ?? const TextStyle()).copyWith(
                color: ink,
                fontWeight: prefs.titleBold ? FontWeight.w800 : FontWeight.w400,
              ),
              child: const Text(_sampleTitle),
            ),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: AnimatedDefaultTextStyle(
                duration: const Duration(milliseconds: 180),
                style: (tt.bodyMedium ?? const TextStyle()).copyWith(
                  color: ink,
                  height: prefs.lineHeight.clamp(1.2, 2.2),
                  letterSpacing: prefs.letterSpacing,
                  fontWeight: prefs.bodyBold
                      ? FontWeight.w700
                      : FontWeight.w400,
                ),
                child: Text(
                  '${'　' * prefs.indentChars}$_sampleBody',
                  textAlign: prefs.justifyText
                      ? TextAlign.justify
                      : TextAlign.start,
                ),
              ),
            ),
          ],
        ),
      ),
    );

    return VenirePreviewStage(
      title: '正文与标题样式',
      subtitle: '点选下方卡片，预览即时反映',
      icon: Icons.text_fields_rounded,
      stagePadding: EdgeInsets.zero,
      showTestHint: false,
      stage: stage,
      controls: Column(
        children: [
          _pair(
            selected: prefs.justifyText,
            onSelected: prefs.setJustifyText,
            off: ('左对齐', (c) => _lines(c, justify: false)),
            on: ('两端对齐', (c) => _lines(c, justify: true)),
          ),
          const SizedBox(height: 8),
          _pair(
            selected: prefs.bodyBold,
            onSelected: prefs.setBodyBold,
            off: ('正文常规', (c) => _glyph(c, '文', bold: false)),
            on: ('正文加粗', (c) => _glyph(c, '文', bold: true)),
          ),
          const SizedBox(height: 8),
          _pair(
            selected: prefs.titleBold,
            onSelected: prefs.setTitleBold,
            off: ('标题常规', (c) => _glyph(c, '题', bold: false)),
            on: ('标题加粗', (c) => _glyph(c, '题', bold: true)),
          ),
          const SizedBox(height: 8),
          _pair(
            selected: prefs.titleCenter,
            onSelected: prefs.setTitleCenter,
            off: ('标题居左', (c) => _titleBar(c, center: false)),
            on: ('标题居中', (c) => _titleBar(c, center: true)),
          ),
        ],
      ),
    );
  }

  Widget _pair({
    required bool selected,
    required ValueChanged<bool> onSelected,
    required (String, WidgetBuilder) off,
    required (String, WidgetBuilder) on,
  }) {
    return Row(
      children: [
        VenireVisualOptionCard<bool>(
          value: false,
          selectedValue: selected,
          label: off.$1,
          onSelected: onSelected,
          preview: off.$2,
        ),
        const SizedBox(width: 8),
        VenireVisualOptionCard<bool>(
          value: true,
          selectedValue: selected,
          label: on.$1,
          onSelected: onSelected,
          preview: on.$2,
        ),
      ],
    );
  }

  static Widget _bar(BuildContext c, double widthFactor) =>
      FractionallySizedBox(
        widthFactor: widthFactor,
        child: Container(
          height: 4,
          decoration: BoxDecoration(
            color: Theme.of(c).colorScheme.onSurfaceVariant,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
      );

  static Widget _lines(BuildContext c, {required bool justify}) => Column(
    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      _bar(c, 1),
      _bar(c, justify ? 1 : 0.78),
      _bar(c, justify ? 1 : 0.9),
      _bar(c, 0.5),
    ],
  );

  static Widget _glyph(BuildContext c, String g, {required bool bold}) =>
      Center(
        child: Text(
          g,
          style: Theme.of(c).textTheme.titleMedium?.copyWith(
            fontWeight: bold ? FontWeight.w900 : FontWeight.w300,
            color: Theme.of(c).colorScheme.onSurface,
          ),
        ),
      );

  static Widget _titleBar(BuildContext c, {required bool center}) => Column(
    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
    crossAxisAlignment: center
        ? CrossAxisAlignment.center
        : CrossAxisAlignment.start,
    children: [
      SizedBox(width: 40, child: _bar(c, 1)),
      _bar(c, 1),
      _bar(c, 1),
    ],
  );
}
