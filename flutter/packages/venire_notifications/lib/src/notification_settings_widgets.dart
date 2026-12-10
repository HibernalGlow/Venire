import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'notify_style.dart';
import 'notify_topic.dart';

/// 九宫格提示条停靠位置选择器（提取自 Rossi `ToastSettingPage`）。
class VenireToastPositionPicker extends StatelessWidget {
  const VenireToastPositionPicker({
    super.key,
    required this.value,
    required this.onChanged,
    this.labelBuilder,
  });

  final VenireToastPosition value;
  final ValueChanged<VenireToastPosition> onChanged;
  final String Function(VenireToastPosition position)? labelBuilder;

  static String defaultLabel(VenireToastPosition pos) => switch (pos) {
    VenireToastPosition.topLeft => '左上',
    VenireToastPosition.topCenter => '顶部居中',
    VenireToastPosition.topRight => '右上',
    VenireToastPosition.middleLeft => '左中',
    VenireToastPosition.center => '居中',
    VenireToastPosition.middleRight => '右中',
    VenireToastPosition.bottomLeft => '左下',
    VenireToastPosition.bottomCenter => '底部居中',
    VenireToastPosition.bottomRight => '右下',
  };

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final labelOf = labelBuilder ?? defaultLabel;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          labelOf(value),
          style: Theme.of(context).textTheme.labelLarge?.copyWith(
            color: scheme.primary,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final pos in VenireToastPosition.values)
              _PositionCell(
                position: pos,
                label: labelOf(pos),
                selected: pos == value,
                onTap: () => onChanged(pos),
              ),
          ],
        ),
      ],
    );
  }
}

class _PositionCell extends StatelessWidget {
  const _PositionCell({
    required this.position,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final VenireToastPosition position;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Tooltip(
      message: label,
      child: InkWell(
        key: ValueKey('venire_toast_pos_${position.storageValue}'),
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          width: 56,
          height: 38,
          decoration: BoxDecoration(
            color: selected
                ? scheme.primaryContainer
                : scheme.surfaceContainerHighest.withValues(alpha: 0.45),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: selected ? scheme.primary : scheme.outlineVariant,
              width: selected ? 1.6 : 1,
            ),
          ),
          child: Align(
            alignment: position.alignment,
            child: Padding(
              padding: const EdgeInsets.all(5),
              child: Container(
                width: 16,
                height: 6,
                decoration: BoxDecoration(
                  color: selected ? scheme.primary : scheme.outline,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 逐事项后台通知开关面板（提取自 Rossi `NotifySettingPage`）。
///
/// 宿主只需传入自己登记的 [topics] 列表与当前 [settings] 状态，
/// 面板自动展示总闸提示、逐事项开关与「操作反馈不受静音」说明。
class VenireNotifyTopicsSection extends StatelessWidget {
  const VenireNotifyTopicsSection({
    super.key,
    required this.topics,
    required this.settings,
    required this.onTopicChanged,
    this.onReset,
    this.title = '后台提示逐事项开关',
    this.masterOffNote = '当前应用内通知总开关已关闭，下方逐事项配置已保留但暂不弹出。',
    this.actionFeedbackNote = '操作反馈（收藏、保存、复制、手动同步）不受静音影响，确保每次点击都有回应。',
    this.resetLabel = '恢复默认提示策略',
  });

  final List<VenireNotifyTopic> topics;
  final VenireNotifySettings settings;
  final void Function(VenireNotifyTopic topic, bool enabled) onTopicChanged;
  final VoidCallback? onReset;
  final String title;
  final String masterOffNote;
  final String actionFeedbackNote;
  final String resetLabel;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final ambientTopics = [
      for (final t in topics)
        if (t.policy == VenireNotifyPolicy.ambient) t,
    ];

    return Container(
      key: const ValueKey('venire_notify_topics_section'),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerLow,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: scheme.outlineVariant.withValues(alpha: 0.35)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.tune_rounded, size: 18, color: scheme.primary),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  title,
                  style: tt.titleSmall?.copyWith(fontWeight: FontWeight.w800),
                ),
              ),
              if (onReset != null)
                TextButton.icon(
                  key: const ValueKey('venire_notify_topics_reset'),
                  onPressed: onReset,
                  icon: const Icon(Icons.restart_alt_rounded, size: 16),
                  label: Text(resetLabel),
                ),
            ],
          ),
          if (!settings.enabled || settings.sessionMuted) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              decoration: BoxDecoration(
                color: scheme.secondaryContainer.withValues(alpha: 0.5),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.info_outline_rounded,
                    size: 16,
                    color: scheme.onSecondaryContainer,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      masterOffNote,
                      style: tt.bodySmall?.copyWith(
                        color: scheme.onSecondaryContainer,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 8),
          for (final topic in ambientTopics)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(
                children: [
                  Icon(
                    topic.icon ?? Icons.notifications_none_rounded,
                    size: 19,
                    color: scheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          topic.label ?? topic.id,
                          style: tt.titleSmall?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (topic.hint != null && topic.hint!.isNotEmpty)
                          Text(
                            topic.hint!,
                            style: tt.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  VenireSwitch(
                    key: ValueKey('venire_notify_topic_switch_${topic.id}'),
                    value: settings.topicEnabled(topic),
                    onChanged: (v) => onTopicChanged(topic, v),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                Icons.touch_app_outlined,
                size: 15,
                color: scheme.onSurfaceVariant,
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  actionFeedbackNote,
                  style: tt.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
