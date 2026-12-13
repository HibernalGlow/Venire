import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _goldenFontFamily = 'VenireGoldenCJK';
bool _fontsLoaded = false;

Future<void> _ensureFontsLoaded() async {
  if (_fontsLoaded) return;
  _fontsLoaded = true;

  final cjkFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');
  if (cjkFile.existsSync()) {
    final loader = FontLoader(_goldenFontFamily);
    final bytes = await cjkFile.readAsBytes();
    loader.addFont(Future.value(ByteData.sublistView(bytes)));
    await loader.load();
  }

  for (final path in const [
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    '/Users/glow/.local/share/mise/installs/flutter/latest/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  ]) {
    final iconsFile = File(path);
    if (iconsFile.existsSync()) {
      final iconLoader = FontLoader('MaterialIcons');
      final bytes = await iconsFile.readAsBytes();
      iconLoader.addFont(Future.value(ByteData.sublistView(bytes)));
      await iconLoader.load();
      break;
    }
  }
}

Widget _buildPreviewApp({
  required Brightness brightness,
  required bool energyUi,
  required Size size,
  required Widget home,
}) {
  final base = VenireTheme.build(
    brightness: brightness,
    preset: energyUi ? VenirePalettePreset.energy : VenirePalettePreset.ptiloSage,
  );
  final themed = base.copyWith(
    textTheme: base.textTheme.apply(fontFamily: _goldenFontFamily),
    primaryTextTheme: base.primaryTextTheme.apply(
      fontFamily: _goldenFontFamily,
    ),
  );
  return MediaQuery(
    data: MediaQueryData(size: size),
    child: MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: themed,
      home: VenireExpressiveThemeBridge(
        child: DefaultTextStyle.merge(
          style: const TextStyle(fontFamily: _goldenFontFamily),
          child: home,
        ),
      ),
    ),
  );
}

Widget _buildFollowingFilterHarness() {
  return Scaffold(
    body: Padding(
      padding: const EdgeInsets.all(24),
      child: Row(
        children: [
          VenireExpandableSheetButton(
            buttonKey: const ValueKey('verify_filter_btn'),
            label: '全部',
            icon: Icons.filter_alt_outlined,
            activeIcon: Icons.filter_alt_rounded,
            trailingIcon: Icons.keyboard_arrow_down_rounded,
            active: false,
            sheetTitle: '筛选关注动态',
            sheetBuilder: (ctx, sc) {
              final scheme = Theme.of(ctx).colorScheme;
              return ListView(
                controller: sc,
                shrinkWrap: true,
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
                children: [
                  const VenireSheetSectionHeader(title: '关注范围'),
                  const SizedBox(height: 8),
                  ConnectedButtonGroup.singleSelect<String>(
                    equalWidth: true,
                    size: ConnectedButtonSize.s,
                    selected: 'all',
                    onChanged: (_) {},
                    options: [
                      ConnectedButtonOption<String>(
                        value: 'all',
                        icon: VenireAutoGlyphIcon.fromIconData(
                          Icons.people_outline_rounded,
                          size: 16,
                        ),
                        label: const Text('全部', maxLines: 1),
                      ),
                      ConnectedButtonOption<String>(
                        value: 'public',
                        icon: VenireAutoGlyphIcon.fromIconData(
                          Icons.public_rounded,
                          size: 16,
                        ),
                        label: const Text('公开关注', maxLines: 1),
                      ),
                      ConnectedButtonOption<String>(
                        value: 'private',
                        icon: VenireAutoGlyphIcon.fromIconData(
                          Icons.visibility_off_outlined,
                          size: 16,
                        ),
                        label: const Text('悄悄关注', maxLines: 1),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  const VenireSheetSectionHeader(title: '筛选与展示'),
                  const SizedBox(height: 8),
                  VenireSettingsToggleList(
                    toggles: [
                      VenireSettingToggle(
                        title: '按画师分组',
                        description: '聚合同一画师的近期投稿',
                        leading: VenireTonalIconBadge(
                          active: false,
                          child: GlyphIcon(
                            AppGlyphs.apps,
                            size: 18,
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                        value: false,
                        onChanged: (_) {},
                      ),
                      VenireSettingToggle(
                        title: '仅看未收藏',
                        description: '隐藏已收藏作品，专注浏览新图',
                        leading: VenireTonalIconBadge(
                          active: true,
                          child: GlyphIcon(
                            AppGlyphs.bookmark,
                            fill: 1.0,
                            size: 18,
                            color: VenireTonalIconBadge.foregroundColorOf(
                              ctx,
                              active: true,
                            ),
                          ),
                        ),
                        value: true,
                        onChanged: (_) {},
                      ),
                      VenireSettingToggle(
                        title: '隐藏 AI 作品',
                        description: '自动过滤标记为 AI 生成的投稿',
                        leading: VenireTonalIconBadge(
                          active: false,
                          child: GlyphIcon(
                            AppGlyphs.sparkle,
                            size: 18,
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                        value: false,
                        onChanged: (_) {},
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  const VenireSheetSectionHeader(title: '快捷栏内容'),
                  const SizedBox(height: 8),
                  Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: _demoTile(
                              ctx,
                              '分组 + 画师',
                              Icons.groups_rounded,
                              false,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _demoTile(
                              ctx,
                              '仅画师头像',
                              Icons.face_rounded,
                              false,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Expanded(
                            child: _demoTile(
                              ctx,
                              '关注范围',
                              Icons.visibility_outlined,
                              false,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _demoTile(
                              ctx,
                              '快捷开关',
                              Icons.tune_rounded,
                              true,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      SizedBox(
                        width: double.infinity,
                        child: _demoTile(
                          ctx,
                          '留空极简',
                          Icons.horizontal_rule_rounded,
                          false,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainer,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      children: [
                        VenireAutoGlyphIcon.fromIconData(
                          Icons.tune_rounded,
                          size: 15,
                          color: scheme.primary,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            '按画师分组、仅看未收藏、隐藏 AI 一键切换',
                            style: Theme.of(ctx).textTheme.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              );
            },
          ),
          const SizedBox(width: 8),
          VenireSelectablePill(
            selected: false,
            icon: Icons.workspaces_outline,
            label: '按画师分组',
            onTap: () {},
          ),
          const SizedBox(width: 8),
          VenireSelectablePill(
            selected: false,
            icon: Icons.bookmark_border_rounded,
            label: '仅看未收藏',
            onTap: () {},
          ),
        ],
      ),
    ),
  );
}

Widget _demoTile(
  BuildContext context,
  String label,
  IconData icon,
  bool isSelected,
) {
  final scheme = Theme.of(context).colorScheme;
  final energy = Theme.of(context).extension<VenireEnergyTheme>();
  final isEnergySelected = energy != null && isSelected;
  final bg = isEnergySelected
      ? scheme.primary
      : (isSelected
            ? scheme.primaryContainer
            : (energy != null
                  ? scheme.surfaceContainer
                  : scheme.surfaceContainerHigh));
  final fg = isEnergySelected
      ? scheme.onPrimary
      : (isSelected ? scheme.onPrimaryContainer : scheme.onSurface);
  final iconColor = isEnergySelected
      ? scheme.onPrimary
      : (isSelected ? scheme.onPrimaryContainer : scheme.onSurfaceVariant);

  return VenireInteractiveSurface(
    onTap: () {},
    radius: isSelected ? 22 : 14,
    pressedRadius: 10,
    color: bg,
    side: energy != null && !isSelected
        ? BorderSide(color: scheme.outlineVariant)
        : BorderSide.none,
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
    child: Row(
      children: [
        VenireAutoGlyphIcon.fromIconData(icon, size: 17, color: iconColor),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
              color: fg,
              fontWeight: isSelected ? FontWeight.w700 : FontWeight.w600,
            ),
          ),
        ),
        if (isSelected) ...[
          const SizedBox(width: 4),
          GlyphIcon(AppGlyphs.check, size: 15, color: fg),
        ],
      ],
    ),
  );
}

void main() {
  const outRoot = '../../../../docs/parity/screenshots/expressive_sheets';

  setUpAll(() async {
    await _ensureFontsLoaded();
  });

  testWidgets('视觉验证：M3E 暗色模式（关注动态筛选按钮与右侧抽屉）', (tester) async {
    const vp = Size(1100, 760);
    tester.view.physicalSize = vp;
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      _buildPreviewApp(
        brightness: Brightness.dark,
        energyUi: false,
        size: vp,
        home: _buildFollowingFilterHarness(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('verify_filter_btn')));
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('$outRoot/m3e_dark_following_filter_sheet.png'),
    );
  });

  testWidgets('视觉验证：EnergyUI 暗色模式（关注动态筛选按钮与右侧抽屉）', (tester) async {
    const vp = Size(1100, 760);
    tester.view.physicalSize = vp;
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      _buildPreviewApp(
        brightness: Brightness.dark,
        energyUi: true,
        size: vp,
        home: _buildFollowingFilterHarness(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('verify_filter_btn')));
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('$outRoot/energy_dark_following_filter_sheet.png'),
    );
  });

  testWidgets('视觉验证：M3E 暗色模式（采集设置 PrismUI 侧边抽屉）', (tester) async {
    const vp = Size(1100, 760);
    tester.view.physicalSize = vp;
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      _buildPreviewApp(
        brightness: Brightness.dark,
        energyUi: false,
        size: vp,
        home: _buildCollectionConfigHarness(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('open_collection_cfg_btn')));
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('$outRoot/m3e_dark_collection_config_sheet.png'),
    );
  });
}

Widget _buildCollectionConfigHarness() {
  return Scaffold(
    body: Center(
      child: Builder(
        builder: (ctx) => M3EButton.tonal(
          key: const ValueKey('open_collection_cfg_btn'),
          onPressed: () {
            VenireAdaptiveSheet.show<void>(
              context: ctx,
              title: '采集设置 · 狼嵜光',
              fitsContent: false,
              detents: const [0.76, 0.94],
              builder: (sheetCtx, sc) {
                final scheme = Theme.of(sheetCtx).colorScheme;
                Widget badge(IconData icon, {bool active = false}) {
                  return VenireTonalIconBadge(
                    active: active,
                    child: VenireAutoGlyphIcon.fromIconData(
                      icon,
                      size: 18,
                      color: VenireTonalIconBadge.foregroundColorOf(
                        sheetCtx,
                        active: active,
                      ),
                    ),
                  );
                }

                Widget stepperRow(
                  String title,
                  String subtitle,
                  IconData icon,
                  String value,
                ) {
                  return M3EListItem(
                    leading: badge(icon),
                    headline: title,
                    supportingText: subtitle,
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        M3EIconButton(
                          variant: M3EIconButtonVariant.tonal,
                          size: M3EIconButtonSize.xs,
                          shape: M3EIconButtonShapeVariant.round,
                          icon: const Icon(Icons.remove_rounded, size: 16),
                          onPressed: () {},
                        ),
                        const SizedBox(width: 2),
                        Container(
                          width: 58,
                          height: 32,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: scheme.surfaceContainerLow,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            value,
                            style: Theme.of(sheetCtx).textTheme.labelMedium
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                        const SizedBox(width: 2),
                        M3EIconButton(
                          variant: M3EIconButtonVariant.tonal,
                          size: M3EIconButtonSize.xs,
                          shape: M3EIconButtonShapeVariant.round,
                          icon: const Icon(Icons.add_rounded, size: 16),
                          onPressed: () {},
                        ),
                      ],
                    ),
                  );
                }

                return ListView(
                  controller: sc,
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 28),
                  children: [
                    const VenireSheetSectionHeader(title: '自动采集与触发'),
                    const SizedBox(height: 8),
                    VenireSettingsToggleList(
                      toggles: [
                        VenireSettingToggle(
                          title: '自动采集',
                          description: '按设定周期在后台自动增量更新该预设',
                          leading: badge(Icons.autorenew_rounded),
                          value: false,
                          onChanged: (_) {},
                        ),
                        VenireSettingToggle(
                          title: '打开榜单时采集',
                          description: '切入本预设榜单时自动触发一次增量检测',
                          leading: badge(Icons.open_in_browser_rounded),
                          value: false,
                          onChanged: (_) {},
                        ),
                        VenireSettingToggle(
                          title: '启动时采集',
                          description: '应用启动并就绪后检查是否到期更新',
                          leading: badge(
                            Icons.rocket_launch_outlined,
                            active: true,
                          ),
                          value: true,
                          onChanged: (_) {},
                        ),
                        VenireSettingToggle(
                          title: '网络恢复时采集',
                          description: '离线切回在线后自动续采未完成任务',
                          leading: badge(Icons.wifi_rounded, active: true),
                          value: true,
                          onChanged: (_) {},
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),
                    const VenireSheetSectionHeader(title: '范围与热度快照'),
                    const SizedBox(height: 8),
                    VenireSettingsToggleList(
                      toggles: [
                        VenireSettingToggle(
                          title: '记录热度快照',
                          description: '保留历次采集的热度变化，用于历史趋势对比',
                          leading: badge(
                            Icons.trending_up_rounded,
                            active: true,
                          ),
                          value: true,
                          onChanged: (_) {},
                        ),
                        VenireSettingToggle(
                          title: '不限时间范围',
                          description: '开启后自动采集与补采不再限制投稿日期窗口，直到命中页数上限',
                          leading: badge(Icons.all_inclusive_rounded),
                          value: false,
                          onChanged: (_) {},
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),
                    const VenireSheetSectionHeader(title: '频率与上限参数'),
                    const SizedBox(height: 8),
                    M3EList(
                      itemCount: 3,
                      outerRadius: 16,
                      innerRadius: 4,
                      itemBuilder: (context, index) => switch (index) {
                        0 => stepperRow(
                          '增量间隔（分钟）',
                          '范围 15 ~ 10080',
                          Icons.schedule_rounded,
                          '360',
                        ),
                        1 => stepperRow(
                          '全量刷新间隔（分钟）',
                          '范围 15 ~ 43200',
                          Icons.refresh_rounded,
                          '1440',
                        ),
                        _ => stepperRow(
                          '单次最大页数',
                          '范围 1 ~ 80',
                          Icons.layers_outlined,
                          '12',
                        ),
                      },
                    ),
                  ],
                );
              },
            );
          },
          child: const Text('打开采集设置'),
        ),
      ),
    ),
  );
}
