import 'package:flutter/material.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';

import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 对齐 `PtiloCardCustomizeDialog.kt`：卡片比例、信息叠层与元素开关弹窗。
Future<void> showPtiloCardCustomizeDialog(
  BuildContext context,
  PtiloWorkspaceController controller,
  PtiloSettingsStore store,
) {
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_card_customize_dialog'),
      title: const Text('插画卡片与画框定制'),
      content: ListenableBuilder(
        listenable: Listenable.merge([controller, store]),
        builder: (context, _) => SizedBox(
          width: 440,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('卡片比例'),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                children: [
                  for (final m in PtiloCardAspectMode.values)
                    ChoiceChip(
                      label: Text(m.label),
                      selected: controller.cardAspectMode == m,
                      onSelected: (_) {
                        controller.setCardAspectMode(m);
                        store.setValue('cards.cardAspectMode', m.name);
                      },
                    ),
                ],
              ),
              const SizedBox(height: 12),
              const Text('信息呈现方式'),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                children: [
                  for (final s in PtiloCardInfoStyle.values)
                    ChoiceChip(
                      label: Text(s.label),
                      selected: controller.cardInfoStyle == s,
                      onSelected: (_) {
                        controller.setCardInfoStyle(s);
                        store.setValue('cards.cardInfoStyle', s.name);
                      },
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('完成'),
        ),
      ],
    ),
  );
}

/// 1:1 对齐 `PtiloDockCustomizeDialog.kt`：Dock 形态与侧栏标签定制弹窗。
Future<void> showPtiloDockCustomizeDialog(
  BuildContext context, {
  required PtiloSidebarStyle currentStyle,
  required bool expanded,
  required ValueChanged<PtiloSidebarStyle> onSelectStyle,
  required VoidCallback onToggleExpanded,
}) {
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_dock_customize_dialog'),
      title: const Text('Dock 与导航栏定制'),
      content: SizedBox(
        width: 420,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              children: [
                for (final st in PtiloSidebarStyle.values)
                  ChoiceChip(
                    label: Text(st.label),
                    selected: currentStyle == st,
                    onSelected: (_) {
                      onSelectStyle(st);
                      Navigator.of(context).pop();
                    },
                  ),
              ],
            ),
            const SizedBox(height: 12),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('展开桌面侧栏文字标签'),
              value: expanded,
              onChanged: (_) => onToggleExpanded(),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('关闭'),
        ),
      ],
    ),
  );
}

/// 1:1 对齐 `PtiloThumbnailBarCustomizeDialog.kt`：详情页多图缩略图底栏定制。
Future<void> showPtiloThumbnailBarCustomizeDialog(
  BuildContext context,
  PtiloSettingsStore store,
) {
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_thumbnail_bar_customize_dialog'),
      title: const Text('多图缩略图底栏定制'),
      content: ListenableBuilder(
        listenable: store,
        builder: (context, _) {
          final pos = store.stringValue('appearance.thumbnailCounterPos', 'right');
          final visibleCount = store.intValue(
            'appearance.thumbnailStripCount',
            7,
          );
          return Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('页码数字按钮位置'),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                children: [
                  for (final p in const [('left', '居左'), ('right', '居右')])
                    ChoiceChip(
                      label: Text(p.$2),
                      selected: pos == p.$1,
                      onSelected: (_) => store.setValue(
                        'appearance.thumbnailCounterPos',
                        p.$1,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              Text('显示缩略图数量：$visibleCount'),
              Slider(
                value: visibleCount.toDouble().clamp(3, 12),
                min: 3,
                max: 12,
                divisions: 9,
                onChanged: (v) => store.setValue(
                  'appearance.thumbnailStripCount',
                  v.round(),
                ),
              ),
            ],
          );
        },
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('关闭'),
        ),
      ],
    ),
  );
}

/// 1:1 对齐 `SearchProviderVisibilityDialog.kt`：3 态图源搜索入口/历史可见性策略。
Future<void> showSearchProviderVisibilityDialog(
  BuildContext context,
  PtiloSettingsStore store,
  List<String> providerIds,
) {
  const states = [
    ('follow', '自动跟随工作空间'),
    ('force_show', '强制显示'),
    ('force_hide', '强制隐藏'),
  ];
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const ValueKey('search_provider_visibility_dialog'),
      title: const Text('图源搜索入口与历史可见性'),
      content: ListenableBuilder(
        listenable: store,
        builder: (context, _) => SizedBox(
          width: 480,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (final pid in providerIds)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          pid,
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 4),
                        Wrap(
                          spacing: 6,
                          children: [
                            for (final st in states)
                              ChoiceChip(
                                label: Text(st.$2),
                                selected:
                                    store.stringValue(
                                      'search.providerEntry.$pid',
                                      'follow',
                                    ) ==
                                    st.$1,
                                onSelected: (_) => store.setValue(
                                  'search.providerEntry.$pid',
                                  st.$1,
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('关闭'),
        ),
      ],
    ),
  );
}

/// 1:1 对齐 `PtiloDanmakuControlSheet.kt`：弹幕数据源与垃圾过滤控制抽屉。
Future<void> showPtiloDanmakuControlSheet(
  BuildContext context,
  PtiloWorkspaceController controller,
) {
  return showModalBottomSheet<void>(
    context: context,
    builder: (context) => SafeArea(
      child: Padding(
        key: const ValueKey('ptilo_danmaku_control_sheet'),
        padding: const EdgeInsets.all(20),
        child: ListenableBuilder(
          listenable: controller,
          builder: (context, _) => Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '弹幕数据源与过滤控制',
                style: Theme.of(
                  context,
                ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 10),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('启用 Shaft 垃圾评论过滤'),
                value: controller.danmakuSpamFilterEnabled,
                onChanged: controller.toggleDanmakuSpamFilter,
              ),
              Wrap(
                spacing: 8,
                children: [
                  for (final src in DanmakuSource.values)
                    FilterChip(
                      label: Text(src.label),
                      selected: controller.danmakuSources.contains(src),
                      onSelected: (v) => controller.toggleDanmakuSource(src, v),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

/// 1:1 对齐 `PtiloTopNotificationOverlay.kt` & `PtiloGlobalHubOverlay.kt`：顶部微胶囊与脉搏中枢浮层。
class PtiloTopNotificationOverlay extends StatelessWidget {
  const PtiloTopNotificationOverlay({
    super.key,
    required this.message,
    this.onDismiss,
  });

  final String? message;
  final VoidCallback? onDismiss;

  @override
  Widget build(BuildContext context) {
    if (message == null || message!.trim().isEmpty) {
      return const SizedBox.shrink();
    }
    final scheme = Theme.of(context).colorScheme;
    return Material(
      key: const ValueKey('ptilo_top_notification_overlay'),
      color: scheme.primaryContainer,
      borderRadius: BorderRadius.circular(999),
      elevation: 3,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.notifications_active_rounded,
              size: 16,
              color: scheme.onPrimaryContainer,
            ),
            const SizedBox(width: 8),
            Flexible(
              child: Text(
                message!,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: scheme.onPrimaryContainer,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            if (onDismiss != null) ...[
              const SizedBox(width: 6),
              GestureDetector(
                onTap: onDismiss,
                child: Icon(
                  Icons.close_rounded,
                  size: 16,
                  color: scheme.onPrimaryContainer,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// 1:1 对齐 `PtiloGlobalHubOverlay.kt`：桌面/平板侧栏中部脉搏中枢卡片。
class PtiloGlobalHubOverlay extends StatelessWidget {
  const PtiloGlobalHubOverlay({
    super.key,
    required this.activeTasks,
    required this.syncStatus,
    required this.onOpenDownloads,
  });

  final int activeTasks;
  final String? syncStatus;
  final VoidCallback onOpenDownloads;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      key: const ValueKey('ptilo_global_hub_overlay'),
      color: scheme.secondaryContainer.withValues(alpha: 0.72),
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onOpenDownloads,
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          child: Row(
            children: [
              Icon(
                Icons.bolt_rounded,
                size: 18,
                color: scheme.onSecondaryContainer,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  syncStatus ?? '队列任务 $activeTasks 项',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: scheme.onSecondaryContainer,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
