import 'package:flutter/material.dart';
import 'package:night_reader/features/reader/features/brightness/reader_brightness.dart';
import 'package:night_reader/features/reader/features/settings/reader_highlight_style.dart';
import 'package:night_reader/features/reader/features/settings/reader_info_item.dart';
import 'package:night_reader/features/reader/features/settings/reader_orientation.dart';
import 'package:night_reader/features/reader/features/settings/reader_prefs_repository.dart';
import 'package:night_reader/features/reader/features/settings/reader_settings_controller.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';

import 'novel_reader_settings_widgets.dart';

/// 原版 Night Reader「阅读偏好」里 Venire 面板此前缺失的字段。
/// 字段与原版一一对应、直接写同一个内核 controller；界面用 Venire 组件重写。
class NovelAdvancedReaderSettings extends StatelessWidget {
  const NovelAdvancedReaderSettings({
    super.key,
    required this.settings,
    this.onOpenFullSettings,
  });

  final ReaderSettingsController settings;

  /// 打开 Night Reader 原版「阅读偏好」完整设置页。
  final VoidCallback? onOpenFullSettings;

  static String infoLabel(ReaderInfoItem item) => switch (item) {
    ReaderInfoItem.none => '不显示',
    ReaderInfoItem.time => '时间',
    ReaderInfoItem.bookName => '书名',
    ReaderInfoItem.chapterTitle => '章节名',
    ReaderInfoItem.chapterIndex => '章节序号',
    ReaderInfoItem.chapterProgress => '本章进度',
    ReaderInfoItem.bookProgress => '全书进度',
    ReaderInfoItem.battery => '电量',
    ReaderInfoItem.batteryIcon => '电量图标',
    ReaderInfoItem.batteryWithIcon => '电量+图标',
    ReaderInfoItem.batteryInside => '电池内数字',
  };

  static String _sample(ReaderInfoItem item) => switch (item) {
    ReaderInfoItem.none => '',
    ReaderInfoItem.time => '12:51',
    ReaderInfoItem.bookName => '归处',
    ReaderInfoItem.chapterTitle => '第一章',
    ReaderInfoItem.chapterIndex => '1/24',
    ReaderInfoItem.chapterProgress => '38%',
    ReaderInfoItem.bookProgress => '4.2%',
    _ => '🔋 50',
  };

  static String _orientationLabel(ReaderOrientation o) => switch (o) {
    ReaderOrientation.system => '跟随系统',
    ReaderOrientation.portrait => '竖屏',
    ReaderOrientation.landscape => '横屏',
  };

  static String _highlightLabel(ReaderHighlightColor c) => switch (c) {
    ReaderHighlightColor.theme => '跟随主题',
    ReaderHighlightColor.amber => '琥珀',
    ReaderHighlightColor.blue => '蓝',
    ReaderHighlightColor.green => '绿',
    ReaderHighlightColor.pink => '粉',
    ReaderHighlightColor.gray => '灰',
  };

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: settings,
      builder: (context, _) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (onOpenFullSettings != null) ...[
            VenireSurfaceCard(
              margin: EdgeInsets.zero,
              padding: EdgeInsets.zero,
              child: ListTile(
                key: const ValueKey('novel_reader_full_settings_entry'),
                leading: const GlyphIcon(AppGlyphs.sliders),
                title: const Text('完整阅读偏好'),
                subtitle: const Text('Night Reader 原版设置页'),
                trailing: const GlyphIcon(AppGlyphs.chevronForward),
                onTap: onOpenFullSettings,
              ),
            ),
            const SizedBox(height: 10),
          ],
          VenireSettingsFocusAccordion(
            initialExpandedId: 'header_footer',
            sections: [
              VenireFocusAccordionSection(
                id: 'header_footer',
                title: '页首与页尾',
                icon: Icons.web_asset_rounded,
                summary:
                    '字号 ${settings.infoFontSize.round()}sp · 渐隐 ${settings.edgeFade.round()}dp',
                builder: (ctx) => Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _infoBarStage(ctx),
                    const SizedBox(height: 10),
                    NovelExpressiveSliderCard(
                      label: '上下缘渐隐',
                      valueText: '${settings.edgeFade.round()} dp',
                      value: settings.edgeFade,
                      min: ReaderPrefsRepository.minEdgeFade,
                      max: ReaderPrefsRepository.maxEdgeFade,
                      onChanged: (v) => settings.setEdgeFade(v.roundToDouble()),
                    ),
                    const SizedBox(height: 10),
                    NovelExpressiveSliderCard(
                      label: '页尾位置',
                      valueText: '${settings.footerOffset.round()} dp',
                      value: settings.footerOffset,
                      min: ReaderSettingsController.minPagePadding,
                      max: ReaderSettingsController.maxPagePadding,
                      onChanged: (v) =>
                          settings.setFooterOffset(v.roundToDouble()),
                    ),
                  ],
                ),
              ),
              VenireFocusAccordionSection(
                id: 'screen',
                title: '屏幕与系统栏',
                icon: Icons.smartphone_rounded,
                summary:
                    '${_orientationLabel(settings.orientation)} · ${settings.keepScreenOn ? '常亮' : '自动休眠'}',
                builder: _screenStage,
              ),
              VenireFocusAccordionSection(
                id: 'tts_highlight',
                title: '朗读高亮与跟随',
                icon: Icons.graphic_eq_rounded,
                summary:
                    '${_highlightLabel(settings.highlightColor)} · ${settings.ttsFollow ? '跟随滚动' : '不跟随'}',
                builder: (ctx) => Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _highlightStage(ctx),
                    const SizedBox(height: 10),
                    VenireSettingsToggleList(
                      toggles: [
                        VenireSettingToggle(
                          title: '画面跟随朗读滚动',
                          value: settings.ttsFollow,
                          onChanged: settings.setTtsFollow,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// 页首页尾：上方是一页纸的迷你预览，四个角实时显示所选信息。
  Widget _infoBarStage(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final h = settings.headerInfo;
    final f = settings.footerInfo;
    final infoStyle = tt.labelSmall?.copyWith(
      fontSize: settings.infoFontSize,
      color: scheme.onSurfaceVariant,
    );
    Widget bar(ReaderInfoSlots s) => Row(
      children: [
        Text(_sample(s.left), style: infoStyle),
        const Spacer(),
        Text(_sample(s.right), style: infoStyle),
      ],
    );
    Widget body() => Column(
      children: [
        for (final w in const [1.0, 1.0, 0.92, 1.0, 0.6])
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 3),
            child: FractionallySizedBox(
              widthFactor: w,
              child: Container(
                height: 5,
                decoration: BoxDecoration(
                  color: scheme.onSurface.withValues(alpha: 0.28),
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
            ),
          ),
      ],
    );

    Widget slot(String label, bool footer, bool right) {
      final slots = footer ? f : h;
      final current = right ? slots.right : slots.left;
      return Expanded(
        child: M3EButton(
          style: current == ReaderInfoItem.none
              ? M3EButtonStyle.outlined
              : M3EButtonStyle.tonal,
          onPressed: () async {
            final picked = await showVenireDialog<ReaderInfoItem>(
              context: context,
              title: label,
              icon: Icons.view_agenda_rounded,
              builder: (ctx) => Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final item in ReaderInfoItem.values)
                    ChoiceChip(
                      label: Text(infoLabel(item)),
                      selected: item == current,
                      onSelected: (_) => Navigator.of(ctx).pop(item),
                    ),
                ],
              ),
            );
            if (picked == null) return;
            final next = right
                ? slots.copyWith(right: picked)
                : slots.copyWith(left: picked);
            footer
                ? settings.setFooterInfo(next)
                : settings.setHeaderInfo(next);
          },
          child: Text(
            '$label · ${infoLabel(current)}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      );
    }

    return VenirePreviewStage(
      title: '页首与页尾',
      subtitle: '点四个角选择显示内容',
      icon: Icons.web_asset_rounded,
      showTestHint: false,
      stage: Column(
        children: [
          bar(h),
          const SizedBox(height: 8),
          body(),
          const SizedBox(height: 8),
          bar(f),
        ],
      ),
      controls: Column(
        children: [
          Row(
            children: [
              slot('页首左', false, false),
              const SizedBox(width: 8),
              slot('页首右', false, true),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              slot('页尾左', true, false),
              const SizedBox(width: 8),
              slot('页尾右', true, true),
            ],
          ),
          const SizedBox(height: 10),
          NovelExpressiveSliderCard(
            label: '信息字号',
            valueText: '${settings.infoFontSize.round()} sp',
            value: settings.infoFontSize,
            min: ReaderPrefsRepository.minInfoFontSize,
            max: ReaderPrefsRepository.maxInfoFontSize,
            onChanged: (v) => settings.setInfoFontSize(v.roundToDouble()),
          ),
          const SizedBox(height: 10),
          NovelExpressiveOptionCard<bool>(
            label: '时间格式',
            selected: settings.use24HourClock,
            options: const [(true, '24 小时制'), (false, '12 小时制')],
            optionIconBuilder: (_) => const GlyphIcon(AppGlyphs.clock, size: 16),
            onSelected: settings.setUse24HourClock,
          ),
        ],
      ),
    );
  }

  /// 屏幕：状态栏/导航栏用迷你手机线框表达，常亮/方向/最暗程度同卡。
  Widget _screenStage(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    Widget phone(
      BuildContext c, {
      required bool status,
      required bool nav,
    }) => Column(
      children: [
        if (status)
          Container(height: 5, color: scheme.primary.withValues(alpha: 0.6)),
        Expanded(child: ColoredBox(color: scheme.surfaceContainerHighest)),
        if (nav)
          Container(height: 5, color: scheme.primary.withValues(alpha: 0.6)),
      ],
    );
    final mode = !settings.hideStatusBar
        ? 0
        : (settings.hideNavigationBar ? 2 : 1);
    void setMode(int m) {
      settings.setHideStatusBar(m != 0);
      settings.setHideNavigationBar(m == 2);
    }

    return VenirePreviewStage(
      title: '屏幕',
      subtitle: '系统栏、常亮与方向',
      icon: Icons.smartphone_rounded,
      showTestHint: false,
      stageMinHeight: 0,
      stage: Row(
        children: [
          VenireVisualOptionCard<int>(
            value: 0,
            selectedValue: mode,
            label: '显示系统栏',
            onSelected: setMode,
            preview: (c) => phone(c, status: true, nav: true),
          ),
          const SizedBox(width: 8),
          VenireVisualOptionCard<int>(
            value: 1,
            selectedValue: mode,
            label: '隐藏状态栏',
            onSelected: setMode,
            preview: (c) => phone(c, status: false, nav: true),
          ),
          const SizedBox(width: 8),
          VenireVisualOptionCard<int>(
            value: 2,
            selectedValue: mode,
            label: '全屏沉浸',
            onSelected: setMode,
            preview: (c) => phone(c, status: false, nav: false),
          ),
        ],
      ),
      controls: Column(
        children: [
          NovelExpressiveOptionCard<ReaderOrientation>(
            label: '屏幕方向',
            selected: settings.orientation,
            options: [
              for (final o in ReaderOrientation.values)
                (o, _orientationLabel(o)),
            ],
            optionIconBuilder: (o) => GlyphIcon(
              switch (o) {
                ReaderOrientation.system => AppGlyphs.devices,
                ReaderOrientation.portrait => AppGlyphs.cropPortrait,
                ReaderOrientation.landscape => AppGlyphs.panorama,
              },
              size: 16,
            ),
            onSelected: settings.setOrientation,
          ),
          const SizedBox(height: 10),
          NovelExpressiveSliderCard(
            label: '最暗程度',
            valueText: '${(settings.maxDim * 100).round()}%',
            value: settings.maxDim,
            min: ReaderBrightness.minMaxDim,
            max: ReaderBrightness.maxMaxDim,
            onChanged: settings.setMaxDim,
          ),
          const SizedBox(height: 10),
          VenireSettingsToggleList(
            toggles: [
              VenireSettingToggle(
                title: '屏幕常亮',
                value: settings.keepScreenOn,
                onChanged: settings.setKeepScreenOn,
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// 朗读高亮：色块直接选，下方样例句实时显示颜色与深浅。
  Widget _highlightStage(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    Color colorOf(ReaderHighlightColor c) => switch (c) {
      ReaderHighlightColor.theme => scheme.primary,
      ReaderHighlightColor.amber => const Color(0xFFFFC857),
      ReaderHighlightColor.blue => const Color(0xFF5AA9FF),
      ReaderHighlightColor.green => const Color(0xFF6CCB7A),
      ReaderHighlightColor.pink => const Color(0xFFFF7FAF),
      ReaderHighlightColor.gray => const Color(0xFF9E9E9E),
    };
    final active = colorOf(settings.highlightColor);
    return VenirePreviewStage(
      title: '朗读高亮',
      subtitle: '正在朗读的句子会这样标出',
      icon: Icons.graphic_eq_rounded,
      showTestHint: false,
      stageMinHeight: 0,
      stage: Text.rich(
        TextSpan(
          style: tt.bodyMedium?.copyWith(color: scheme.onSurface, height: 1.7),
          children: [
            const TextSpan(text: '他推开门，'),
            TextSpan(
              text: '桌上摆着几样简单但可口的小菜，',
              style: TextStyle(
                backgroundColor: active.withValues(
                  alpha: settings.highlightStrength,
                ),
              ),
            ),
            const TextSpan(text: '才后知后觉地想起来。'),
          ],
        ),
      ),
      controls: Column(
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final c in ReaderHighlightColor.values)
                ChoiceChip(
                  avatar: CircleAvatar(backgroundColor: colorOf(c), radius: 7),
                  label: Text(_highlightLabel(c)),
                  selected: settings.highlightColor == c,
                  onSelected: (_) => settings.setHighlightColor(c),
                ),
            ],
          ),
          const SizedBox(height: 10),
          NovelExpressiveSliderCard(
            label: '高亮深浅',
            valueText: '${(settings.highlightStrength * 100).round()}%',
            value: settings.highlightStrength,
            min: ReaderHighlightStrength.min,
            max: ReaderHighlightStrength.max,
            onChanged: settings.setHighlightStrength,
          ),
        ],
      ),
    );
  }
}
