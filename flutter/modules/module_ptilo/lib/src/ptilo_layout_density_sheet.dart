import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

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
              t
                  .ptilo
                  .waterfall_layout_card_appearance_1_1_replica_of_the_original_long_press_density_panel,
              style: Theme.of(context).textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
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
                Text(t.ptilo.column_density),
                const SizedBox(width: 8),
                for (final (label, val) in [
                  (t.ptilo.loose, -1),
                  (t.ptilo.comfortable, 0),
                  (t.ptilo.compact, 1),
                  (t.ptilo.ultra_dense, 2),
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
            VenireSwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(
                t
                    .ptilo
                    .horizontal_carousel_inside_multi_artwork_cards_espresso_carousel,
              ),
              value: controller.masonryMultiImageCarousel,
              onChanged: controller.setMasonryMultiImageCarousel,
            ),
          ],
        ),
      ),
    ),
  );
}
