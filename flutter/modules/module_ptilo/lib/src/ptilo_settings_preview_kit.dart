import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_settings_l10n.dart';

/// Expressive 预览舞台外壳：
/// 把「一堆开关」升级为「一块可实时观察、可真实操作的小舞台」。
///
/// 结构（自上而下）：
/// 1. 头部：异形图标徽章 + 标题/副标题 + `实时` 胶囊；
/// 2. 舞台：`surfaceContainerLow` 24dp 圆角容器，承载真实可交互的迷你界面；
/// 3. 底部：可选的操作条（试弹/重置等）与「点按舞台即可测试」提示。
class PtiloPreviewStage extends StatelessWidget {
  const PtiloPreviewStage({
    super.key,
    required this.title,
    this.subtitle,
    required this.icon,
    required this.stage,
    this.badgeText,
    this.controls,
    this.actions = const <Widget>[],
    this.showTestHint = true,
    this.stagePadding = const EdgeInsets.all(12),
    this.stageMinHeight = 132,
  });

  final String title;
  final String? subtitle;
  final IconData icon;
  final Widget stage;
  final String? badgeText;

  /// 紧贴舞台下方的控件区（滑块 / 可视化选项卡等），与舞台同处一张卡内，
  /// 保证「改设置」和「看效果」不分离。
  final Widget? controls;
  final List<Widget> actions;
  final bool showTestHint;
  final EdgeInsetsGeometry stagePadding;
  final double stageMinHeight;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;

    return M3ECard(
      variant: M3ECardVariant.filled,
      color: ptiloSettingsCardBackground(scheme),
      borderRadius: BorderRadius.circular(28),
      elevation: 0,
      padding: const EdgeInsets.all(16),
      child: Material(
        type: MaterialType.transparency,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                M3EShapeContainer(
                  kind: M3EShapeKind.cookie9Sided,
                  width: 34,
                  height: 34,
                  color: scheme.primaryContainer,
                  child: Icon(
                    icon,
                    size: 17,
                    color: scheme.onPrimaryContainer,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: tt.titleSmall?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      if (subtitle != null && subtitle!.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: tt.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                PtiloStageLiveBadge(text: badgeText ?? t.ptilo.stage_live_badge),
              ],
            ),
            const SizedBox(height: 12),
            Container(
              constraints: BoxConstraints(minHeight: stageMinHeight),
              padding: stagePadding,
              decoration: BoxDecoration(
                color: scheme.surfaceContainerLow,
                borderRadius: BorderRadius.circular(24),
              ),
              clipBehavior: Clip.antiAlias,
              child: stage,
            ),
            if (controls != null) ...[const SizedBox(height: 12), controls!],
            if (actions.isNotEmpty) ...[
              const SizedBox(height: 10),
              Wrap(spacing: 8, runSpacing: 8, children: actions),
            ],
            if (showTestHint) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  Icon(
                    Icons.touch_app_rounded,
                    size: 14,
                    color: scheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      t.ptilo.stage_tap_to_test,
                      style: tt.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// 舞台右上角的「实时 / 可测试」胶囊。
class PtiloStageLiveBadge extends StatelessWidget {
  const PtiloStageLiveBadge({super.key, required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: scheme.tertiaryContainer,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(
              color: scheme.onTertiaryContainer,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 5),
          Text(
            text,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: scheme.onTertiaryContainer,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}

/// 可视化选项卡：用一个迷你线框预览 + 标题替代纯文字胶囊。
/// 选中态用 `primaryContainer` + `2dp primary` 描边 + 勾选徽章表达，
/// 按压时走 `M3ECard` 的圆角形变（不做自建动画）。
class PtiloVisualOptionCard<T> extends StatelessWidget {
  const PtiloVisualOptionCard({
    super.key,
    required this.value,
    required this.selectedValue,
    required this.label,
    required this.onSelected,
    required this.preview,
    this.expand = true,
  });

  final T value;
  final T selectedValue;
  final String label;
  final ValueChanged<T> onSelected;
  final WidgetBuilder preview;
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final selected = value == selectedValue;

    final card = M3ECard(
      variant: M3ECardVariant.filled,
      color: selected ? scheme.primaryContainer : scheme.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(selected ? 22 : 18),
      border: selected ? BorderSide(color: scheme.primary, width: 2) : null,
      elevation: 0,
      padding: const EdgeInsets.all(8),
      onPressed: () => onSelected(value),
      semanticLabel: label,
      child: Material(
        type: MaterialType.transparency,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(
              height: 44,
              width: double.infinity,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  color: scheme.surfaceContainerLow,
                  padding: const EdgeInsets.all(5),
                  child: preview(context),
                ),
              ),
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                if (selected) ...[
                  Icon(
                    Icons.check_circle_rounded,
                    size: 13,
                    color: scheme.onPrimaryContainer,
                  ),
                  const SizedBox(width: 4),
                ],
                Flexible(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: tt.labelMedium?.copyWith(
                      fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                      color: selected
                          ? scheme.onPrimaryContainer
                          : scheme.onSurface,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );

    return expand ? Expanded(child: card) : card;
  }
}

/// 舞台内的小号状态胶囊（用于在预览里回显当前设置的真实效果）。
class PtiloStageStatusChip extends StatelessWidget {
  const PtiloStageStatusChip({
    super.key,
    required this.label,
    this.icon,
    this.emphasized = false,
  });

  final String label;
  final IconData? icon;
  final bool emphasized;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: emphasized
            ? scheme.primaryContainer
            : scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(
              icon,
              size: 12,
              color: emphasized
                  ? scheme.onPrimaryContainer
                  : scheme.onSurfaceVariant,
            ),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: tt.labelSmall?.copyWith(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              color: emphasized
                  ? scheme.onPrimaryContainer
                  : scheme.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

/// 舞台里的迷你作品占位卡（纯色渐变 + 异形装饰，不请求网络）。
class PtiloStageArtworkTile extends StatelessWidget {
  const PtiloStageArtworkTile({
    super.key,
    required this.seed,
    this.width,
    this.height,
    this.radius = 12,
    this.overlay,
  });

  final int seed;
  final double? width;
  final double? height;
  final double radius;
  final Widget? overlay;

  static const _kinds = [
    M3EShapeKind.sunny,
    M3EShapeKind.clover4Leaf,
    M3EShapeKind.flower,
    M3EShapeKind.cookie7Sided,
    M3EShapeKind.softBurst,
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final palettes = <List<Color>>[
      [scheme.primaryContainer, scheme.tertiaryContainer],
      [scheme.secondaryContainer, scheme.primary.withValues(alpha: 0.55)],
      [scheme.tertiaryContainer, scheme.secondary.withValues(alpha: 0.6)],
      [scheme.primary.withValues(alpha: 0.72), scheme.secondaryContainer],
      [scheme.secondaryContainer, scheme.tertiary.withValues(alpha: 0.6)],
    ];
    final colors = palettes[seed.abs() % palettes.length];
    final kind = _kinds[seed.abs() % _kinds.length];

    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: Container(
        width: width,
        height: height,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: colors,
          ),
        ),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Align(
              alignment: Alignment.topLeft,
              child: Padding(
                padding: const EdgeInsets.all(6),
                child: M3EShapeContainer(
                  kind: kind,
                  width: 14,
                  height: 14,
                  color: Colors.white.withValues(alpha: 0.38),
                ),
              ),
            ),
            if (overlay != null) overlay!,
          ],
        ),
      ),
    );
  }
}
