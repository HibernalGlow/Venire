import 'package:flutter/material.dart';

import 'ptilo_masonry_grid.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻原版长按布局切换按钮弹出的密度、信息栏风格与多图轮播设置面板。
Future<void> showPtiloLayoutDensitySheet(
  BuildContext context,
  PtiloWorkspaceController controller,
) {
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    builder: (ctx) => ListenableBuilder(
      listenable: controller,
      builder: (context, _) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '瀑布流布局与卡片外观（1:1 复刻原版长按密度面板）',
              style: Theme.of(
                context,
              ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final mode in PtiloFeedLayoutMode.values)
                  ChoiceChip(
                    label: Text(mode.label),
                    selected: controller.layoutMode == mode,
                    onSelected: (_) => controller.setLayoutMode(mode),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final style in PtiloCardInfoStyle.values)
                  ChoiceChip(
                    label: Text(style.label),
                    selected: controller.cardInfoStyle == style,
                    onSelected: (_) => controller.setCardInfoStyle(style),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final aspect in PtiloCardAspectMode.values)
                  ChoiceChip(
                    label: Text(aspect.label),
                    selected: controller.cardAspectMode == aspect,
                    onSelected: (_) => controller.setCardAspectMode(aspect),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                const Text('列密度：'),
                const SizedBox(width: 8),
                for (final (label, val) in [
                  ('宽松', -1),
                  ('舒适', 0),
                  ('紧凑', 1),
                  ('超密', 2),
                ])
                  Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ChoiceChip(
                      label: Text(label),
                      selected: controller.densityOffset == val,
                      onSelected: (_) => controller.setDensityOffset(val),
                    ),
                  ),
              ],
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('多图作品卡片内横向轮播（Espresso Carousel）'),
              value: controller.masonryMultiImageCarousel,
              onChanged: controller.setMasonryMultiImageCarousel,
            ),
          ],
        ),
      ),
    ),
  );
}
