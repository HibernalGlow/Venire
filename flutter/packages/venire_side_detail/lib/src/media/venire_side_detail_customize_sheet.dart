import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'venire_detail_media_mode.dart';
import 'venire_detail_thumbnail_strip.dart';

/// 共享多图切换区外观自定义弹窗结果（同时覆盖模式/位置与缩略条外观）。
@immutable
class VenireSideDetailAppearance {
  const VenireSideDetailAppearance({
    required this.config,
    required this.thumbnailSettings,
  });

  final VenireSideDetailConfig config;
  final VenireThumbnailBarSettings thumbnailSettings;
}

/// 领域无关的多图切换区外观自定义弹窗（内置真实 [VenireDetailThumbnailStrip] 实时预览）。
///
/// Rossi、泳道或任何没有自定义设置弹窗的宿主都可直接调用，立即获得与 Ptilo CMP 对等的能力。
Future<VenireSideDetailAppearance?> showVenireSideDetailCustomizeSheet(
  BuildContext context, {
  required VenireSideDetailConfig initialConfig,
  required VenireThumbnailBarSettings initialThumbnailSettings,
  required ValueChanged<VenireSideDetailAppearance> onChanged,
  String title = '多图切换区外观',
  String resetLabel = '恢复默认',
  String doneLabel = '完成',
}) {
  var config = initialConfig;
  var thumb = initialThumbnailSettings;
  var previewPage = 0;

  void emit() {
    onChanged(
      VenireSideDetailAppearance(config: config, thumbnailSettings: thumb),
    );
  }

  return VenireAdaptiveSheet.show<VenireSideDetailAppearance>(
    context: context,
    fitsContent: true,
    builder: (sheetCtx, _) => StatefulBuilder(
      builder: (ctx, setState) {
        final scheme = Theme.of(ctx).colorScheme;
        final tt = Theme.of(ctx).textTheme;
        return Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        title,
                        style: tt.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: () {
                        setState(() {
                          config = VenireSideDetailConfig(
                            tabsMinWidth: initialConfig.tabsMinWidth,
                          );
                          thumb = const VenireThumbnailBarSettings();
                        });
                        emit();
                      },
                      child: Text(resetLabel),
                    ),
                    FilledButton.tonal(
                      onPressed: () => Navigator.of(sheetCtx).pop(
                        VenireSideDetailAppearance(
                          config: config,
                          thumbnailSettings: thumb,
                        ),
                      ),
                      child: Text(doneLabel),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: scheme.surfaceContainerLowest,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: scheme.outlineVariant.withValues(alpha: 0.3),
                    ),
                  ),
                  child: Center(
                    child: VenireDetailThumbnailStrip(
                      pageCount: 9,
                      activePage: previewPage,
                      settings: thumb,
                      onSelectPage: (i) => setState(() => previewPage = i),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Text('切换模式', style: tt.labelLarge),
                const SizedBox(height: 8),
                ConnectedButtonGroup.singleSelect<VenireDetailMediaMode>(
                  equalWidth: true,
                  size: ConnectedButtonSize.s,
                  selected: config.mediaMode,
                  options: const [
                    ConnectedButtonOption(
                      value: VenireDetailMediaMode.auto,
                      label: Text('自动'),
                    ),
                    ConnectedButtonOption(
                      value: VenireDetailMediaMode.tabs,
                      label: Text('标签页'),
                    ),
                    ConnectedButtonOption(
                      value: VenireDetailMediaMode.strip,
                      label: Text('缩略条'),
                    ),
                  ],
                  onChanged: (v) {
                    setState(() => config = config.copyWith(mediaMode: v));
                    emit();
                  },
                ),
                const SizedBox(height: 14),
                Text('标签栏位置', style: tt.labelLarge),
                const SizedBox(height: 8),
                ConnectedButtonGroup.singleSelect<VenireDetailTabsPlacement>(
                  equalWidth: true,
                  size: ConnectedButtonSize.s,
                  selected: config.tabsPlacement,
                  options: const [
                    ConnectedButtonOption(
                      value: VenireDetailTabsPlacement.overlay,
                      label: Text('画布内嵌'),
                    ),
                    ConnectedButtonOption(
                      value: VenireDetailTabsPlacement.outside,
                      label: Text('画布下方'),
                    ),
                  ],
                  onChanged: (v) {
                    setState(() => config = config.copyWith(tabsPlacement: v));
                    emit();
                  },
                ),
                const SizedBox(height: 14),
                Text('缩略条容器风格', style: tt.labelLarge),
                const SizedBox(height: 8),
                ConnectedButtonGroup.singleSelect<VenireThumbnailContainerStyle>(
                  equalWidth: true,
                  size: ConnectedButtonSize.s,
                  selected: thumb.containerStyle,
                  options: const [
                    ConnectedButtonOption(
                      value: VenireThumbnailContainerStyle.capsule,
                      label: Text('胶囊'),
                    ),
                    ConnectedButtonOption(
                      value: VenireThumbnailContainerStyle.roundedCard,
                      label: Text('卡片'),
                    ),
                    ConnectedButtonOption(
                      value: VenireThumbnailContainerStyle.translucentGlass,
                      label: Text('毛玻璃'),
                    ),
                    ConnectedButtonOption(
                      value: VenireThumbnailContainerStyle.seamlessFlat,
                      label: Text('极简'),
                    ),
                  ],
                  onChanged: (v) {
                    setState(() => thumb = thumb.copyWith(containerStyle: v));
                    emit();
                  },
                ),
                const SizedBox(height: 14),
                Text('缩略图形状', style: tt.labelLarge),
                const SizedBox(height: 8),
                ConnectedButtonGroup.singleSelect<VenireThumbnailItemShape>(
                  equalWidth: true,
                  size: ConnectedButtonSize.s,
                  selected: thumb.itemShape,
                  options: const [
                    ConnectedButtonOption(
                      value: VenireThumbnailItemShape.expressiveMorph,
                      label: Text('动态形变'),
                    ),
                    ConnectedButtonOption(
                      value: VenireThumbnailItemShape.circle,
                      label: Text('圆形'),
                    ),
                    ConnectedButtonOption(
                      value: VenireThumbnailItemShape.roundedSquare,
                      label: Text('圆角方'),
                    ),
                  ],
                  onChanged: (v) {
                    setState(() => thumb = thumb.copyWith(itemShape: v));
                    emit();
                  },
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Text('缩略图尺寸', style: tt.labelLarge),
                    const Spacer(),
                    Text('${thumb.thumbnailSize.round()} dp'),
                  ],
                ),
                VenireSlider(
                  value: thumb.thumbnailSize.clamp(32, 56),
                  min: 32,
                  max: 56,
                  divisions: 12,
                  onChanged: (v) {
                    setState(
                      () => thumb = thumb.copyWith(
                        thumbnailSize: v.roundToDouble(),
                      ),
                    );
                    emit();
                  },
                ),
                VenireSwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('显示页码角标'),
                  value: thumb.showPageIndicator,
                  onChanged: (v) {
                    setState(() => thumb = thumb.copyWith(showPageIndicator: v));
                    emit();
                  },
                ),
                const SizedBox(height: 12),
                Text('图片加载边框动画', style: tt.labelLarge),
                const SizedBox(height: 8),
                Center(
                  child: SizedBox(
                    width: 176,
                    height: 98,
                    child: VenireImageLoadFrame(
                      enabled: config.imageLoadFrame.enabled,
                      style: config.imageLoadFrame.style,
                      showCenterIndicator:
                          config.imageLoadFrame.showCenterIndicator,
                      indicatorStyle: config.imageLoadFrame.indicatorStyle,
                      showPercentage: config.imageLoadFrame.showPercentage,
                      progress: 0.68,
                      borderRadius: 16,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: scheme.surfaceContainerHigh,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: config.imageLoadFrame.enabled
                            ? const SizedBox.expand()
                            : Center(
                                child: Text(
                                  '已关闭',
                                  style: tt.labelSmall?.copyWith(
                                    color: scheme.onSurfaceVariant,
                                  ),
                                ),
                              ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                VenireSwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('启用图片加载边框动画'),
                  value: config.imageLoadFrame.enabled,
                  onChanged: (v) {
                    setState(
                      () => config = config.copyWith(
                        imageLoadFrame: config.imageLoadFrame.copyWith(
                          enabled: v,
                        ),
                      ),
                    );
                    emit();
                  },
                ),
                if (config.imageLoadFrame.enabled) ...[
                  const SizedBox(height: 6),
                  ConnectedButtonGroup.singleSelect<VenireImageLoadFrameStyle>(
                    equalWidth: true,
                    size: ConnectedButtonSize.s,
                    selected: config.imageLoadFrame.style,
                    options: const [
                      ConnectedButtonOption(
                        value: VenireImageLoadFrameStyle.auto,
                        label: Text('跟随主题'),
                      ),
                      ConnectedButtonOption(
                        value: VenireImageLoadFrameStyle.energy,
                        label: Text('能量流光'),
                      ),
                      ConnectedButtonOption(
                        value: VenireImageLoadFrameStyle.expressive,
                        label: Text('M3E 波浪'),
                      ),
                      ConnectedButtonOption(
                        value: VenireImageLoadFrameStyle.staticBorder,
                        label: Text('静态描边'),
                      ),
                    ],
                    onChanged: (v) {
                      setState(
                        () => config = config.copyWith(
                          imageLoadFrame: config.imageLoadFrame.copyWith(
                            style: v,
                          ),
                        ),
                      );
                      emit();
                    },
                  ),
                  VenireSwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('叠加中心加载指示器'),
                    value: config.imageLoadFrame.showCenterIndicator,
                    onChanged: (v) {
                      setState(
                        () => config = config.copyWith(
                          imageLoadFrame: config.imageLoadFrame.copyWith(
                            showCenterIndicator: v,
                          ),
                        ),
                      );
                      emit();
                    },
                  ),
                  if (config.imageLoadFrame.showCenterIndicator) ...[
                    const SizedBox(height: 6),
                    Text('进度指示器样式', style: tt.labelLarge),
                    const SizedBox(height: 6),
                    ConnectedButtonGroup.singleSelect<
                      VenireImageLoadIndicatorStyle
                    >(
                      equalWidth: false,
                      size: ConnectedButtonSize.s,
                      selected: config.imageLoadFrame.indicatorStyle,
                      options: const [
                        ConnectedButtonOption(
                          value: VenireImageLoadIndicatorStyle
                              .wavyAndCircularPercent,
                          label: Text('波浪+环形'),
                        ),
                        ConnectedButtonOption(
                          value: VenireImageLoadIndicatorStyle.wavyBar,
                          label: Text('波浪条'),
                        ),
                        ConnectedButtonOption(
                          value: VenireImageLoadIndicatorStyle.circularRing,
                          label: Text('环形'),
                        ),
                        ConnectedButtonOption(
                          value: VenireImageLoadIndicatorStyle.percentOnly,
                          label: Text('百分比'),
                        ),
                        ConnectedButtonOption(
                          value: VenireImageLoadIndicatorStyle.morphShape,
                          label: Text('循环形状'),
                        ),
                      ],
                      onChanged: (v) {
                        setState(
                          () => config = config.copyWith(
                            imageLoadFrame: config.imageLoadFrame.copyWith(
                              indicatorStyle: v,
                            ),
                          ),
                        );
                        emit();
                      },
                    ),
                    VenireSwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('显示数字百分比'),
                      value: config.imageLoadFrame.showPercentage,
                      onChanged: (v) {
                        setState(
                          () => config = config.copyWith(
                            imageLoadFrame: config.imageLoadFrame.copyWith(
                              showPercentage: v,
                            ),
                          ),
                        );
                        emit();
                      },
                    ),
                  ],
                ],
              ],
            ),
          ),
        );
      },
    ),
  );
}
