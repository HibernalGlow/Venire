import 'package:flutter/material.dart';
import 'package:night_reader/core/fonts/app_font.dart';
import 'package:night_reader/features/reader/features/settings/reader_page_turn_speed.dart';
import 'package:night_reader/features/reader/features/settings/reader_settings_controller.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';
import 'package:venire_shapes/venire_shapes.dart';

import 'novel_reader_advanced_settings.dart';
import 'novel_reader_preview_toggles.dart';
import 'novel_reader_settings_widgets.dart';
import 'novel_typography.dart';

/// 自适应 Material 3 Expressive 面板容器（1:1 对齐 CMP 原版 `ReaderExpressiveSheet`）：
/// - 宽屏（>= 720dp）：右侧悬浮大圆角侧卡（实时预览左侧正文排版与纸张变化，不遮挡阅读区）；
/// - 窄屏（< 720dp）：底部 32dp 圆顶抽屉 + 顶部拖拽胶囊。
class NovelExpressiveSheet extends StatelessWidget {
  const NovelExpressiveSheet({
    super.key,
    required this.title,
    required this.isWide,
    required this.onClose,
    required this.child,
  });

  final String title;
  final bool isWide;
  final VoidCallback onClose;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final media = MediaQuery.of(context);

    final cardShape = isWide
        ? VenireShapeTokens.all(
            VenireShapeTokens.extraLargeIncreased,
            side: BorderSide(
              color: scheme.outlineVariant.withValues(alpha: 0.30),
            ),
          )
        : VenireShapeTokens.verticalTop(VenireShapeTokens.sheetTop);

    final card = Material(
      color: scheme.surfaceContainerLow,
      elevation: 16,
      shadowColor: Colors.black.withValues(alpha: 0.28),
      shape: cardShape,
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          14,
          20,
          isWide ? 16 : media.padding.bottom + 16,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (!isWide) ...[
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: scheme.onSurfaceVariant.withValues(alpha: 0.34),
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            Row(
              children: [
                Expanded(
                  child: Text(
                    title,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: scheme.onSurface,
                    ),
                  ),
                ),
                Tooltip(
                  message: '关闭',
                  child: Material(
                    color: scheme.secondaryContainer,
                    shape: const CircleBorder(),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      key: const ValueKey('novel_reader_sheet_close_btn'),
                      onTap: onClose,
                      child: SizedBox(
                        width: 34,
                        height: 34,
                        child: GlyphIcon(
                          AppGlyphs.close,
                          size: 18,
                          color: scheme.onSecondaryContainer,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Expanded(child: child),
          ],
        ),
      ),
    );

    return Stack(
      children: [
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onClose,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            color: Colors.black.withValues(alpha: isWide ? 0.22 : 0.45),
          ),
        ),
        Align(
          alignment: isWide ? Alignment.centerRight : Alignment.bottomCenter,
          child: Padding(
            padding: isWide
                ? EdgeInsets.fromLTRB(
                    18,
                    media.padding.top + 18,
                    18,
                    media.padding.bottom + 18,
                  )
                : EdgeInsets.only(bottom: media.viewInsets.bottom),
            child: ConstrainedBox(
              constraints: BoxConstraints(
                maxWidth: isWide ? 380 : 680,
                maxHeight: isWide
                    ? media.size.height * 0.88
                    : media.size.height * 0.72,
              ),
              child: SizedBox(
                width: isWide ? 380 : double.infinity,
                height: isWide
                    ? media.size.height * 0.88
                    : media.size.height * 0.68,
                child: card,
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// M3E 分段胶囊切换条（委托至 `venire_settings_kit` 的 [VenireSettingSegmentedTabs]）。
class NovelExpressiveSegmentedTabs extends StatelessWidget {
  const NovelExpressiveSegmentedTabs({
    super.key,
    required this.labels,
    required this.selectedIndex,
    required this.onSelect,
    this.glyphs,
    this.displayMode = ConnectedButtonDisplayMode.expanded,
  });

  final List<String> labels;
  final int selectedIndex;
  final ValueChanged<int> onSelect;
  final List<Glyph>? glyphs;
  final ConnectedButtonDisplayMode displayMode;

  @override
  Widget build(BuildContext context) {
    return VenireSettingSegmentedTabs(
      labels: labels,
      glyphs: glyphs,
      selectedIndex: selectedIndex,
      onSelect: onSelect,
      displayMode: displayMode,
    );
  }
}

/// CMP 原版 3/4 分页 Material 3 Expressive 排版与主题面板（外观主题 / 排版参数 / 朗读与辅助 / 进阶）。
///
/// 顶层通过 [VenireSettingsHorizontalPager] 支持横向胶囊点击与左右滑动切换并保活；
/// 各页内部通过 [VenireSettingsFocusAccordion] 聚焦展开当前组、自动折叠其他组，避免超长设置瀑布。
class NovelTypographySettingsPanel extends StatefulWidget {
  const NovelTypographySettingsPanel({
    super.key,
    required this.preferences,
    this.initialSection = 0,
    this.compact = false,
    this.nightSettings,
    this.onOpenFullSettings,
    this.onOpenTtsPanel,
  });

  /// 内嵌 Night Reader 会话的设置 controller；有它时显示「进阶」分区。
  final ReaderSettingsController? nightSettings;
  final VoidCallback? onOpenFullSettings;
  final VoidCallback? onOpenTtsPanel;
  final NovelReaderTypographyPreferences preferences;
  final int initialSection;
  final bool compact;

  @override
  State<NovelTypographySettingsPanel> createState() =>
      _NovelTypographySettingsPanelState();
}

class _NovelTypographySettingsPanelState
    extends State<NovelTypographySettingsPanel> {
  late int _section;

  int get _pageCount => widget.nightSettings != null ? 4 : 3;

  @override
  void initState() {
    super.initState();
    _section = widget.initialSection.clamp(0, _pageCount - 1);
  }

  @override
  void didUpdateWidget(covariant NovelTypographySettingsPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialSection != widget.initialSection) {
      _section = widget.initialSection.clamp(0, _pageCount - 1);
    } else if (_section >= _pageCount) {
      _section = _pageCount - 1;
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.preferences,
      builder: (context, _) {
        final pages = <VenireSettingPageItem>[
          VenireSettingPageItem(
            id: 'appearance',
            title: '外观主题',
            icon: Icons.palette_rounded,
            builder: _buildAppearanceSection,
          ),
          VenireSettingPageItem(
            id: 'typography',
            title: '排版参数',
            icon: Icons.text_fields_rounded,
            builder: _buildTypographySection,
          ),
          VenireSettingPageItem(
            id: 'assist',
            title: '朗读与辅助',
            icon: Icons.volume_up_rounded,
            builder: _buildAssistSection,
          ),
          if (widget.nightSettings != null)
            VenireSettingPageItem(
              id: 'advanced',
              title: '进阶',
              icon: Icons.tune_rounded,
              builder: (_) => NovelAdvancedReaderSettings(
                settings: widget.nightSettings!,
                onOpenFullSettings: widget.onOpenFullSettings,
              ),
            ),
        ];

        return VenireSettingsHorizontalPager(
          pages: pages,
          activeIndex: _section,
          onPageChanged: (i) => setState(() => _section = i),
          expand: !widget.compact,
          scrollablePages: !widget.compact,
          showIndexBadge: false,
          headerPadding: const EdgeInsets.only(bottom: 10),
          pagePadding: const EdgeInsets.only(bottom: 12),
        );
      },
    );
  }

  String _fontLabel(AppFont font) => switch (font) {
    AppFont.system => '系统字体',
    AppFont.notoSerifTc => '思源宋体',
    AppFont.wenkaiTc => '霞鹜文楷',
  };

  String _turnSpeedLabel(ReaderPageTurnSpeed speed) => switch (speed) {
    ReaderPageTurnSpeed.fast => '快',
    ReaderPageTurnSpeed.normal => '标准',
    ReaderPageTurnSpeed.slow => '慢',
  };

  Widget _buildAppearanceSection(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;

    return VenireSettingsFocusAccordion(
      initialExpandedId: 'theme',
      sections: [
        VenireFocusAccordionSection(
          id: 'theme',
          title: '纸张与夜间主题',
          icon: Icons.palette_rounded,
          summary: '${prefs.themePreset.label} · 压暗 ${(prefs.dimLevel * 100).round()}%',
          builder: (ctx) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final preset in NovelPaperPreset.values)
                    _PaperThemeSwatch(
                      preset: preset,
                      selected: prefs.themePreset == preset,
                      paperColor: preset.resolvePaper(scheme),
                      inkColor: preset.resolveInk(scheme),
                      onTap: () => prefs.setThemePreset(preset),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '夜间压暗',
                valueText: '${(prefs.dimLevel * 100).round()}%',
                value: prefs.dimLevel,
                min: 0,
                max: 0.65,
                onChanged: prefs.setDimLevel,
              ),
            ],
          ),
        ),
        VenireFocusAccordionSection(
          id: 'layout',
          title: '版面、字体与繁简',
          icon: Icons.menu_book_rounded,
          summary: '${prefs.readingMode.label} · ${_fontLabel(prefs.readerFont)}',
          builder: (_) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NovelExpressiveOptionCard<NovelReadingMode>(
                label: '翻页与版面模式',
                selected: prefs.readingMode,
                options: [for (final m in NovelReadingMode.values) (m, m.label)],
                optionIconBuilder: (m) => GlyphIcon(
                  switch (m) {
                    NovelReadingMode.scroll => AppGlyphs.viewAgenda,
                    NovelReadingMode.paginated => AppGlyphs.openBook,
                    NovelReadingMode.dualPage => AppGlyphs.columnsTwo,
                  },
                  size: 16,
                ),
                onSelected: prefs.setReadingMode,
              ),
              const SizedBox(height: 10),
              NovelExpressiveOptionCard<AppFont>(
                label: '正文字体',
                selected: prefs.readerFont,
                options: [for (final f in AppFont.values) (f, _fontLabel(f))],
                optionIconBuilder: (f) => GlyphIcon(
                  switch (f) {
                    AppFont.system => AppGlyphs.devices,
                    AppFont.notoSerifTc => AppGlyphs.book,
                    AppFont.wenkaiTc => AppGlyphs.textShort,
                  },
                  size: 16,
                ),
                onSelected: prefs.setReaderFont,
              ),
              const SizedBox(height: 10),
              NovelExpressiveOptionCard<int>(
                label: '繁简转换',
                selected: prefs.chineseConvert,
                options: const [(0, '原文'), (1, '简转繁'), (2, '繁转简')],
                optionIconBuilder: (v) => GlyphIcon(
                  v == 0 ? AppGlyphs.textShort : AppGlyphs.translate,
                  size: 16,
                ),
                onSelected: prefs.setChineseConvert,
              ),
            ],
          ),
        ),
        VenireFocusAccordionSection(
          id: 'display',
          title: '插图与译文',
          icon: Icons.image_rounded,
          summary:
              '${prefs.showIllustrations ? '显插图' : '隐插图'} · ${prefs.tapToTranslateEnabled ? '双击翻译' : '纯阅读'}',
          builder: (_) => VenireSettingsToggleList(
            toggles: [
              VenireSettingToggle(
                title: '显示章节插图',
                description: '关闭后隐藏正文中的内嵌插图，仅保留文字',
                value: prefs.showIllustrations,
                onChanged: prefs.setShowIllustrations,
              ),
              VenireSettingToggle(
                title: '双击段落弹出原文/翻译',
                value: prefs.tapToTranslateEnabled,
                onChanged: prefs.setTapToTranslateEnabled,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildTypographySection(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;

    return VenireSettingsFocusAccordion(
      initialExpandedId: 'font',
      sections: [
        VenireFocusAccordionSection(
          id: 'font',
          title: '字号与标题',
          icon: Icons.text_fields_rounded,
          summary:
              '正文 ${prefs.fontSize.round()}sp · 标题 ${prefs.titleFontSize.round()}sp',
          builder: (ctx) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              M3ECard(
                variant: M3ECardVariant.filled,
                color: scheme.surfaceContainer,
                borderRadius: BorderRadius.circular(VenireShapeTokens.large),
                elevation: 0,
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 6),
                child: Column(
                  children: [
                    Row(
                      children: [
                        Text(
                          '字号',
                          style: Theme.of(ctx).textTheme.labelLarge?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const Spacer(),
                        ConnectedButtonGroup(
                          size: ConnectedButtonSize.xs,
                          style: ConnectedButtonStyle.tonal,
                          items: [
                            ConnectedButtonItem(
                              icon: const GlyphIcon(AppGlyphs.remove, size: 15),
                              label: const Text('A-'),
                              tooltip: '减小字号',
                              onPressed: () =>
                                  prefs.setFontSize(prefs.fontSize - 1),
                            ),
                            ConnectedButtonItem(
                              icon: const GlyphIcon(
                                AppGlyphs.textShort,
                                size: 15,
                              ),
                              label: Text('${prefs.fontSize.round()} sp'),
                              tooltip: '恢复默认字号',
                              selected: true,
                              onPressed: () => prefs.setFontSize(18.0),
                            ),
                            ConnectedButtonItem(
                              icon: const GlyphIcon(AppGlyphs.add, size: 15),
                              label: const Text('A+'),
                              tooltip: '增大字号',
                              onPressed: () =>
                                  prefs.setFontSize(prefs.fontSize + 1),
                            ),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    VenireSlider(
                      value: prefs.fontSize.clamp(12, 40).toDouble(),
                      min: 12,
                      max: 40,
                      onChanged: (v) => prefs.setFontSize(v.roundToDouble()),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '标题字号',
                valueText: '${prefs.titleFontSize.round()} sp',
                value: prefs.titleFontSize,
                min: 14,
                max: 48,
                onChanged: (v) => prefs.setTitleFontSize(v.roundToDouble()),
              ),
            ],
          ),
        ),
        VenireFocusAccordionSection(
          id: 'spacing',
          title: '行段与字距',
          icon: Icons.format_line_spacing_rounded,
          summary:
              '行距 ${prefs.lineHeight.toStringAsFixed(2)}x · 段距 ${prefs.paragraphSpacing.toStringAsFixed(1)}',
          builder: (_) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NovelExpressiveSliderCard(
                label: '行距',
                valueText: '${prefs.lineHeight.toStringAsFixed(2)}x',
                value: prefs.lineHeight,
                min: NovelReaderTypographyPreferences.minLineHeight,
                max: NovelReaderTypographyPreferences.maxLineHeight,
                onChanged: prefs.setLineHeight,
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '段距',
                valueText: prefs.paragraphSpacing.toStringAsFixed(2),
                value: prefs.paragraphSpacing,
                min: 0,
                max: 2.0,
                onChanged: prefs.setParagraphSpacing,
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '字距',
                valueText: '${prefs.letterSpacing.toStringAsFixed(1)} sp',
                value: prefs.letterSpacing,
                min: -1,
                max: 4,
                onChanged: prefs.setLetterSpacing,
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '标题下距',
                valueText: '${prefs.titleSpacing.toStringAsFixed(1)} 行',
                value: prefs.titleSpacing,
                min: NovelReaderTypographyPreferences.minTitleSpacing,
                max: NovelReaderTypographyPreferences.maxTitleSpacing,
                divisions: 30,
                onChanged: prefs.setTitleSpacing,
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '章节间距',
                valueText: '${prefs.chapterSpacing.toStringAsFixed(1)} 行',
                value: prefs.chapterSpacing,
                min: NovelReaderTypographyPreferences.minChapterSpacing,
                max: NovelReaderTypographyPreferences.maxChapterSpacing,
                divisions: 50,
                onChanged: prefs.setChapterSpacing,
              ),
            ],
          ),
        ),
        VenireFocusAccordionSection(
          id: 'margins',
          title: '版心、缩进与标点',
          icon: Icons.margin_rounded,
          summary:
              '缩进 ${prefs.indentChars}字 · 边距 ${prefs.horizontalPadding.round()}dp',
          builder: (_) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NovelExpressiveSliderCard(
                label: '首行缩进',
                valueText: '${prefs.indentChars} 字',
                value: prefs.indentChars.toDouble(),
                min: 0,
                max: 4,
                divisions: 4,
                onChanged: (v) => prefs.setIndentChars(v.round()),
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '每行字数上限',
                valueText:
                    prefs.lineChars >=
                        NovelReaderTypographyPreferences.maxLineChars
                    ? '不限'
                    : '${prefs.lineChars} 字',
                value: prefs.lineChars.toDouble(),
                min: NovelReaderTypographyPreferences.minLineChars.toDouble(),
                max: NovelReaderTypographyPreferences.maxLineChars.toDouble(),
                divisions:
                    NovelReaderTypographyPreferences.maxLineChars -
                    NovelReaderTypographyPreferences.minLineChars,
                onChanged: (v) => prefs.setLineChars(v.round()),
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '左右边距',
                valueText: '${prefs.horizontalPadding.round()} dp',
                value: prefs.horizontalPadding,
                min: 0,
                max: 96,
                onChanged: prefs.setHorizontalPadding,
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '正文最大宽度',
                valueText: '${prefs.maxContentWidth.round()} dp',
                value: prefs.maxContentWidth,
                min: 420,
                max: 1200,
                onChanged: prefs.setMaxContentWidth,
              ),
              const SizedBox(height: 10),
              NovelTypographyToggleStage(preferences: prefs),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildAssistSection(BuildContext context) {
    final prefs = widget.preferences;
    return VenireSettingsFocusAccordion(
      initialExpandedId: 'gestures',
      sections: [
        VenireFocusAccordionSection(
          id: 'gestures',
          title: '手势与翻页',
          icon: Icons.touch_app_rounded,
          summary:
              '${_turnSpeedLabel(prefs.pageTurnSpeed)} · ${prefs.volumeKeyPage ? '音量键开' : '音量键关'}',
          builder: (_) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NovelTapActionGridCard(preferences: prefs),
              const SizedBox(height: 10),
              NovelExpressiveOptionCard<ReaderPageTurnSpeed>(
                label: '翻页动画速度',
                selected: prefs.pageTurnSpeed,
                options: [
                  for (final s in ReaderPageTurnSpeed.values)
                    (s, _turnSpeedLabel(s)),
                ],
                optionIconBuilder: (_) =>
                    const GlyphIcon(AppGlyphs.speed, size: 16),
                onSelected: prefs.setPageTurnSpeed,
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '翻页保留行数',
                valueText: '${prefs.pageTurnOverlap} 行',
                value: prefs.pageTurnOverlap.toDouble(),
                min: 0,
                max: 3,
                divisions: 3,
                onChanged: (v) => prefs.setPageTurnOverlap(v.round()),
              ),
              const SizedBox(height: 10),
              VenireSettingsToggleList(
                toggles: [
                  VenireSettingToggle(
                    title: '音量键翻页',
                    description: '阅读时使用实体音量键上下翻页',
                    value: prefs.volumeKeyPage,
                    onChanged: prefs.setVolumeKeyPage,
                  ),
                  VenireSettingToggle(
                    title: '反转音量键方向',
                    description: '音量上改为下一页、音量下改为上一页',
                    value: prefs.volumeKeyReversed,
                    onChanged: prefs.volumeKeyPage
                        ? prefs.setVolumeKeyReversed
                        : null,
                  ),
                ],
              ),
            ],
          ),
        ),
        VenireFocusAccordionSection(
          id: 'tts_auto',
          title: '朗读、自动滚动与护眼',
          icon: Icons.record_voice_over_rounded,
          summary:
              '语速 ${prefs.ttsSpeed.toStringAsFixed(1)}x · ${prefs.eyeCareMinutes == 0 ? '护眼关' : '护眼${prefs.eyeCareMinutes}分'}',
          builder: (_) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NovelExpressiveSliderCard(
                label: '朗读语速',
                valueText: '${prefs.ttsSpeed.toStringAsFixed(2)}x',
                value: prefs.ttsSpeed,
                min: 0.5,
                max: 2.5,
                onChanged: prefs.setTtsSpeed,
              ),
              if (widget.onOpenTtsPanel != null) ...[
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerLeft,
                  child: M3EButton(
                    style: M3EButtonStyle.tonal,
                    onPressed: widget.onOpenTtsPanel,
                    icon: const GlyphIcon(AppGlyphs.volume, size: 16),
                    child: const Text('语音引擎、音色与定时'),
                  ),
                ),
              ],
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '自动滚动速度',
                valueText: '${prefs.autoScrollSpeed.round()} dp/s',
                value: prefs.autoScrollSpeed,
                min: 16,
                max: 180,
                onChanged: prefs.setAutoScrollSpeed,
              ),
              const SizedBox(height: 10),
              NovelExpressiveSliderCard(
                label: '护眼休息提醒',
                valueText: prefs.eyeCareMinutes == 0
                    ? '已关闭'
                    : '${prefs.eyeCareMinutes} 分钟',
                value: prefs.eyeCareMinutes.toDouble(),
                min: 0,
                max: 120,
                divisions: 12,
                onChanged: (v) => prefs.setEyeCareMinutes(v.round()),
              ),
              const SizedBox(height: 14),
              Align(
                alignment: Alignment.centerRight,
                child: M3EButton(
                  style: M3EButtonStyle.outlined,
                  onPressed: prefs.resetDefaults,
                  child: const Text('恢复默认阅读设置'),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _PaperThemeSwatch extends StatelessWidget {
  const _PaperThemeSwatch({
    required this.preset,
    required this.selected,
    required this.paperColor,
    required this.inkColor,
    required this.onTap,
  });

  final NovelPaperPreset preset;
  final bool selected;
  final Color paperColor;
  final Color inkColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.all(4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: paperColor,
                shape: BoxShape.circle,
                border: Border.all(
                  width: selected ? 2.5 : 1.0,
                  color: selected ? scheme.primary : scheme.outlineVariant,
                ),
              ),
              alignment: Alignment.center,
              child: Text(
                selected ? '✓' : '文',
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                  color: inkColor,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              preset.label,
              maxLines: 1,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: selected ? scheme.primary : scheme.onSurfaceVariant,
                fontWeight: selected ? FontWeight.w700 : null,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Night Reader 原生阅读器设置的 Expressive 紧凑委派卡：
/// - 替代在外部设置页直接平铺 3 分页手风琴瀑布；
/// - 展示实时纸张/墨色样张、紧凑纸张色点直选，并一键呼出 Night 原版 [NovelExpressiveSheet] 完整排版与朗读设置抽屉。
class NovelReaderSettingsLauncherCard extends StatelessWidget {
  const NovelReaderSettingsLauncherCard({
    super.key,
    required this.preferences,
  });

  final NovelReaderTypographyPreferences preferences;

  void _openOriginalSheet(BuildContext context, {int initialSection = 0}) {
    final isWide = MediaQuery.sizeOf(context).width >= 720;
    showGeneralDialog<void>(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Night Reader 设置',
      barrierColor: Colors.transparent,
      transitionDuration: const Duration(milliseconds: 220),
      pageBuilder: (dialogCtx, _, _) => Material(
        type: MaterialType.transparency,
        child: NovelExpressiveSheet(
          title: 'Night 小说阅读器设置',
          isWide: isWide,
          onClose: () => Navigator.of(dialogCtx).pop(),
          child: NovelTypographySettingsPanel(
            preferences: preferences,
            initialSection: initialSection,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;

    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) {
        final paper = preferences.themePreset.resolvePaper(scheme);
        final ink = preferences.themePreset.resolveInk(scheme);
        return VenireSurfaceCard(
          margin: EdgeInsets.zero,
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 30,
                    height: 30,
                    decoration: BoxDecoration(
                      color: paper,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: scheme.outlineVariant.withValues(alpha: 0.65),
                      ),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      '文',
                      style: tt.labelMedium?.copyWith(
                        color: ink,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Night 电子书阅读器',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: tt.titleSmall?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          '${preferences.themePreset.label} · ${preferences.readingMode.label} · ${preferences.fontSize.round()}sp · ${preferences.lineHeight.toStringAsFixed(1)}x',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: tt.labelSmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 9,
                ),
                decoration: BoxDecoration(
                  color: paper,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: scheme.outlineVariant.withValues(alpha: 0.45),
                  ),
                ),
                child: Text(
                  '夜风拂过画廊长廊，纸页质感与字距实时同步至 Night 阅读器。',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: tt.bodySmall?.copyWith(
                    color: ink,
                    fontSize: (preferences.fontSize * 0.72).clamp(11, 16),
                    height: preferences.lineHeight.clamp(1.25, 2.0),
                  ),
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final preset in NovelPaperPreset.values)
                    InkWell(
                      borderRadius: BorderRadius.circular(999),
                      onTap: () => preferences.setThemePreset(preset),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 160),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 7,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: preferences.themePreset == preset
                              ? scheme.primary.withValues(alpha: 0.18)
                              : scheme.surfaceContainerHighest.withValues(
                                  alpha: 0.45,
                                ),
                          borderRadius: BorderRadius.circular(
                            preferences.themePreset == preset ? 12 : 999,
                          ),
                          border: Border.all(
                            color: preferences.themePreset == preset
                                ? scheme.primary.withValues(alpha: 0.78)
                                : scheme.outlineVariant.withValues(alpha: 0.4),
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 11,
                              height: 11,
                              decoration: BoxDecoration(
                                color: preset.resolvePaper(scheme),
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: scheme.outline.withValues(alpha: 0.5),
                                  width: 0.8,
                                ),
                              ),
                            ),
                            const SizedBox(width: 4),
                            Text(
                              preset.label,
                              style: tt.labelSmall?.copyWith(
                                fontWeight: preferences.themePreset == preset
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilledButton.tonalIcon(
                    key: const ValueKey('night_embedded_open_reader_settings'),
                    style: FilledButton.styleFrom(
                      visualDensity: VisualDensity.compact,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 8,
                      ),
                    ),
                    onPressed: () =>
                        _openOriginalSheet(context, initialSection: 0),
                    icon: const GlyphIcon(AppGlyphs.sliders, size: 16),
                    label: const Text('打开 Night 阅读器设置'),
                  ),
                  OutlinedButton.icon(
                    key: const ValueKey('night_embedded_open_tts_settings'),
                    style: OutlinedButton.styleFrom(
                      visualDensity: VisualDensity.compact,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 8,
                      ),
                    ),
                    onPressed: () =>
                        _openOriginalSheet(context, initialSection: 2),
                    icon: const GlyphIcon(AppGlyphs.volume, size: 15),
                    label: const Text('朗读与翻页手势'),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}
