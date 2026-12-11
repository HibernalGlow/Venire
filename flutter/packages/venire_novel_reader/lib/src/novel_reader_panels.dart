import 'package:flutter/material.dart';
import 'package:night_reader/core/fonts/app_font.dart';
import 'package:night_reader/features/reader/features/settings/reader_page_turn_speed.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

import 'package:night_reader/features/reader/features/settings/reader_settings_controller.dart';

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
                        child: GlyphIcon(AppGlyphs.close, size: 18, color: scheme.onSecondaryContainer),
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

/// M3E 分段胶囊切换条（接入项目统一 `ConnectedButtonGroup.singleSelect`）。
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
    return ConnectedButtonGroup.singleSelect<int>(
      equalWidth: true,
      size: ConnectedButtonSize.s,
      style: ConnectedButtonStyle.tonal,
      displayMode: displayMode,
      selected: selectedIndex,
      onChanged: onSelect,
      options: [
        for (var i = 0; i < labels.length; i++)
          ConnectedButtonOption<int>(
            value: i,
            icon: glyphs != null && i < glyphs!.length
                ? GlyphIcon(glyphs![i], size: 16)
                : null,
            label: Text(
              labels[i],
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
      ],
    );
  }
}

/// CMP 原版 3 分页 Material 3 Expressive 排版与主题面板（外观主题 / 排版参数 / 朗读与辅助），
/// 全面接入 `venire_design_system` 统一组件与 Night Reader 原版阅读设置。
class NovelTypographySettingsPanel extends StatefulWidget {
  const NovelTypographySettingsPanel({
    super.key,
    required this.preferences,
    this.initialSection = 0,
    this.compact = false,
    this.nightSettings,
    this.onOpenFullSettings,
  });

  /// 内嵌 Night Reader 会话的设置 controller；有它时显示「进阶」分区。
  final ReaderSettingsController? nightSettings;
  final VoidCallback? onOpenFullSettings;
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

  List<String> get _labels => [
    '外观主题',
    '排版参数',
    '朗读与辅助',
    if (widget.nightSettings != null) '进阶',
  ];

  List<Glyph> get _glyphs => [
    AppGlyphs.palette,
    AppGlyphs.textShort,
    AppGlyphs.volume,
    if (widget.nightSettings != null) AppGlyphs.sliders,
  ];

  @override
  void initState() {
    super.initState();
    _section = widget.initialSection.clamp(0, 3);
  }

  @override
  void didUpdateWidget(covariant NovelTypographySettingsPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialSection != widget.initialSection) {
      _section = widget.initialSection.clamp(0, 3);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.preferences,
      builder: (context, _) {
        final content = switch (_section) {
          0 => _buildAppearanceSection(context),
          1 => _buildTypographySection(context),
          2 => _buildAssistSection(context),
          _ =>
            widget.nightSettings == null
                ? _buildAssistSection(context)
                : NovelAdvancedReaderSettings(
                    settings: widget.nightSettings!,
                    onOpenFullSettings: widget.onOpenFullSettings,
                  ),
        };
        if (widget.compact) {
          return Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NovelExpressiveSegmentedTabs(
                labels: _labels,
                glyphs: _glyphs,
                selectedIndex: _section,
                onSelect: (i) => setState(() => _section = i),
              ),
              const SizedBox(height: 12),
              content,
            ],
          );
        }
        return Column(
          children: [
            NovelExpressiveSegmentedTabs(
              labels: _labels,
              glyphs: _glyphs,
              selectedIndex: _section,
              onSelect: (i) => setState(() => _section = i),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.only(bottom: 12),
                child: content,
              ),
            ),
          ],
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

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        M3ECard(
          variant: M3ECardVariant.filled,
          color: scheme.surfaceContainer,
          borderRadius: BorderRadius.circular(VenireShapeTokens.large),
          elevation: 0,
          padding: const EdgeInsets.fromLTRB(14, 12, 14, 10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '纸张与夜间主题',
                style: Theme.of(context).textTheme.labelLarge
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 10),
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
            ],
          ),
        ),
        const SizedBox(height: 10),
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
        const SizedBox(height: 10),
        NovelExpressiveSliderCard(
          label: '夜间压暗',
          valueText: '${(prefs.dimLevel * 100).round()}%',
          value: prefs.dimLevel,
          min: 0,
          max: 0.65,
          onChanged: prefs.setDimLevel,
        ),
        const SizedBox(height: 10),
        VenireSettingsToggleList(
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
      ],
    );
  }

  Widget _buildTypographySection(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;

    return Column(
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
                    style: Theme.of(context).textTheme.labelLarge
                        ?.copyWith(fontWeight: FontWeight.w600),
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
                        onPressed: () => prefs.setFontSize(prefs.fontSize - 1),
                      ),
                      ConnectedButtonItem(
                        icon: const GlyphIcon(AppGlyphs.textShort, size: 15),
                        label: Text('${prefs.fontSize.round()} sp'),
                        tooltip: '恢复默认字号',
                        selected: true,
                        onPressed: () => prefs.setFontSize(18.0),
                      ),
                      ConnectedButtonItem(
                        icon: const GlyphIcon(AppGlyphs.add, size: 15),
                        label: const Text('A+'),
                        tooltip: '增大字号',
                        onPressed: () => prefs.setFontSize(prefs.fontSize + 1),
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
        const SizedBox(height: 10),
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
        const SizedBox(height: 10),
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
              prefs.lineChars >= NovelReaderTypographyPreferences.maxLineChars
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
    );
  }

  Widget _buildAssistSection(BuildContext context) {
    final prefs = widget.preferences;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NovelTapActionGridCard(preferences: prefs),
        const SizedBox(height: 10),
        NovelExpressiveOptionCard<ReaderPageTurnSpeed>(
          label: '翻页动画速度',
          selected: prefs.pageTurnSpeed,
          options: [
            for (final s in ReaderPageTurnSpeed.values) (s, _turnSpeedLabel(s)),
          ],
          optionIconBuilder: (_) => const GlyphIcon(AppGlyphs.speed, size: 16),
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
        const SizedBox(height: 10),
        NovelExpressiveSliderCard(
          label: '朗读语速',
          valueText: '${prefs.ttsSpeed.toStringAsFixed(2)}x',
          value: prefs.ttsSpeed,
          min: 0.5,
          max: 2.5,
          onChanged: prefs.setTtsSpeed,
        ),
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
                style: Theme.of(context).textTheme.titleSmall
                    ?.copyWith(color: inkColor, fontWeight: FontWeight.w700),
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
