import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import '../energy/venire_energy_theme.dart';
import '../expressive_shapes.dart';
import '../venire_ui_strings.dart';

import 'package:venire_design_system/icons.dart';
/// 轻量无卡片预览舞台容器：
/// 默认彻底去除外层卡片、边框与标题栏，直接呈现真实可交互 UI 组件本身，
/// 让组件直接悬浮于设置页或自由画布上；仅在显式传入 `framed: true` 时保留装饰壳体。
class VenirePreviewStage extends StatelessWidget {
  const VenirePreviewStage({
    super.key,
    required this.title,
    this.subtitle,
    required this.icon,
    required this.stage,
    this.badgeText,
    this.testHintText,
    this.controls,
    this.actions = const <Widget>[],
    this.showTestHint = false,
    this.framed = false,
    this.stagePadding = const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
    this.stageMinHeight = 0,
  });

  final String title;
  final String? subtitle;
  final IconData icon;
  final Widget stage;
  final String? badgeText;
  final String? testHintText;

  /// 紧贴舞台下方的控件区（滑块 / 可视化选项卡等）。
  final Widget? controls;
  final List<Widget> actions;
  final bool showTestHint;

  /// 默认 `false`：彻底去除外层卡片与标题区，直接呈现真实 UI 组件。
  final bool framed;
  final EdgeInsetsGeometry stagePadding;
  final double stageMinHeight;

  @override
  Widget build(BuildContext context) {
    final content = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: framed
          ? CrossAxisAlignment.stretch
          : CrossAxisAlignment.center,
      children: [
        ConstrainedBox(
          constraints: BoxConstraints(minHeight: stageMinHeight),
          child: Padding(
            padding: stagePadding,
            child: stage,
          ),
        ),
        if (controls != null)
          Padding(
            padding: const EdgeInsets.fromLTRB(8, 8, 8, 4),
            child: controls!,
          ),
        if (actions.isNotEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(8, 8, 8, 4),
            child: Wrap(spacing: 8, runSpacing: 8, children: actions),
          ),
      ],
    );

    if (!framed) {
      return Semantics(
        container: true,
        label: title,
        child: content,
      );
    }

    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final tt = theme.textTheme;
    final strings = VenireUiStringsScope.of(context);
    final energy = theme.extension<VenireEnergyTheme>();
    final isDark = scheme.brightness == Brightness.dark;

    final canvasTop = energy != null
        ? energy.surfaceLow
        : (isDark ? scheme.surfaceContainerLow : scheme.surfaceBright);
    final canvasBottom = energy != null
        ? energy.surfaceContainer
        : (isDark ? scheme.surfaceContainer : scheme.surfaceContainerLow);
    final rimColor = energy != null
        ? energy.outlineVariant
        : scheme.outlineVariant.withValues(alpha: isDark ? 0.36 : 0.42);
    final dotColor = (energy != null ? energy.outline : scheme.outlineVariant)
        .withValues(alpha: isDark ? 0.22 : 0.34);

    return DecoratedBox(
      decoration: ShapeDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [canvasTop, canvasBottom],
        ),
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(VenireShapes.extraLargeIncreased),
          side: BorderSide(color: rimColor, width: 1),
        ),
      ),
      child: ClipRSuperellipse(
        borderRadius: BorderRadius.circular(VenireShapes.extraLargeIncreased),
        child: CustomPaint(
          painter: _ExpressiveStudioDotGridPainter(dotColor: dotColor),
          child: Material(
            type: MaterialType.transparency,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 16, 16, 4),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      M3EShapeContainer(
                        kind: M3EShapeKind.cookie9Sided,
                        width: 36,
                        height: 36,
                        color: energy != null
                            ? energy.surfaceContainer
                            : scheme.secondaryContainer,
                        child: VenireAutoGlyphIcon.fromIconData(
                          icon,
                          size: 18,
                          color: energy != null
                              ? energy.onSurface
                              : scheme.onSecondaryContainer,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              title,
                              style: tt.titleMedium?.copyWith(
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.2,
                              ),
                            ),
                            if (subtitle != null && subtitle!.isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(
                                subtitle!,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: tt.bodySmall?.copyWith(
                                  color: scheme.onSurfaceVariant,
                                  height: 1.32,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      VenireStageLiveBadge(text: badgeText ?? strings.liveBadge),
                    ],
                  ),
                ),
                content,
                if (showTestHint)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(18, 0, 18, 14),
                    child: Row(
                      children: [
                        GlyphIcon(
                          AppGlyphs.touch,
                          fill: 1.0,
                          size: 14,
                          color: scheme.onSurfaceVariant,
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            testHintText ?? strings.testHint,
                            style: tt.labelSmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 轻量的工作室点阵底纹，赋予 Expressive 空间舞台感而不抢占真实 UI 主体。
class _ExpressiveStudioDotGridPainter extends CustomPainter {
  const _ExpressiveStudioDotGridPainter({required this.dotColor});

  final Color dotColor;

  @override
  void paint(Canvas canvas, Size size) {
    const step = 18.0;
    final paint = Paint()
      ..color = dotColor
      ..style = PaintingStyle.fill;
    for (double y = 12; y < size.height; y += step) {
      for (double x = 12; x < size.width; x += step) {
        canvas.drawCircle(Offset(x, y), 1.0, paint);
      }
    }
  }

  @override
  bool shouldRepaint(_ExpressiveStudioDotGridPainter old) =>
      old.dotColor != dotColor;
}

/// 舞台右上角的「实时 / 可测试」胶囊。
class VenireStageLiveBadge extends StatelessWidget {
  const VenireStageLiveBadge({super.key, required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: ShapeDecoration(
        color: scheme.tertiaryContainer,
        shape: VenireShapes.pillShape,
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

/// 可视化选项卡：用迷你线框预览 + 标题替代纯文字胶囊。
/// 选中态用 `primaryContainer` + `2dp primary` 描边 + 勾选徽章表达，
/// 按压时走 `M3ECard` 的圆角形变。
class VenireVisualOptionCard<T> extends StatelessWidget {
  const VenireVisualOptionCard({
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
              child: Material(
                color: scheme.surfaceContainerLow,
                shape: VenireShapes.allShape(VenireShapes.medium),
                clipBehavior: Clip.antiAlias,
                child: Padding(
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
                  GlyphIcon(AppGlyphs.checkCircle, fill: 1.0, size: 13, color: scheme.onPrimaryContainer),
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
class VenireStageStatusChip extends StatelessWidget {
  const VenireStageStatusChip({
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
      decoration: ShapeDecoration(
        color: emphasized
            ? scheme.primaryContainer
            : scheme.surfaceContainerHighest,
        shape: VenireShapes.pillShape,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            VenireAutoGlyphIcon.fromIconData(icon, size: 12, color: emphasized
                  ? scheme.onPrimaryContainer
                  : scheme.onSurfaceVariant),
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
class VenireStageArtworkTile extends StatelessWidget {
  const VenireStageArtworkTile({
    super.key,
    required this.seed,
    this.width,
    this.height,
    this.radius = VenireShapes.medium,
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

    return Container(
      width: width,
      height: height,
      decoration: ShapeDecoration(
        shape: VenireShapes.allShape(radius),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: colors,
        ),
      ),
      clipBehavior: Clip.antiAlias,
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
    );
  }
}
