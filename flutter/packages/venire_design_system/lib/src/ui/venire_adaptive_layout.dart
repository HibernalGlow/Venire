import 'package:flutter/material.dart';

/// 响应式操作提示条：宽屏时单行 `Row` 展示（文本带截断与 `Tooltip`），
/// 窄屏（`< breakpoint`）自动切换为上下两行（上行全宽文案，下行 `Wrap` 右对齐按钮组），
/// 避免 `Row` 内多按钮把 `Expanded(Text)` 挤成窄列「面条字」。
class VenireAdaptiveActionBanner extends StatelessWidget {
  const VenireAdaptiveActionBanner({
    super.key,
    required this.message,
    required this.actions,
    this.leading,
    this.breakpoint = 680,
    this.padding = const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
    this.backgroundColor,
    this.borderRadius = const BorderRadius.all(Radius.circular(16)),
    this.messageStyle,
    this.maxWideLines = 2,
    this.actionSpacing = 6,
  });

  final String message;
  final List<Widget> actions;
  final Widget? leading;
  final double breakpoint;
  final EdgeInsetsGeometry padding;
  final Color? backgroundColor;
  final BorderRadiusGeometry borderRadius;
  final TextStyle? messageStyle;
  final int maxWideLines;
  final double actionSpacing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final effectiveStyle =
        messageStyle ??
        Theme.of(context).textTheme.labelMedium?.copyWith(
          color: scheme.onSecondaryContainer,
        );
    final effectiveBg =
        backgroundColor ?? scheme.secondaryContainer.withValues(alpha: 0.65);

    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: effectiveBg,
        borderRadius: borderRadius,
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isWide = constraints.maxWidth >= breakpoint;
          if (isWide) {
            return Row(
              children: [
                if (leading != null) ...[
                  leading!,
                  const SizedBox(width: 8),
                ],
                Expanded(
                  child: Tooltip(
                    message: message,
                    child: Text(
                      message,
                      maxLines: maxWideLines,
                      overflow: TextOverflow.ellipsis,
                      style: effectiveStyle,
                    ),
                  ),
                ),
                if (actions.isNotEmpty) ...[
                  const SizedBox(width: 10),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      for (var i = 0; i < actions.length; i++) ...[
                        if (i > 0) SizedBox(width: actionSpacing),
                        actions[i],
                      ],
                    ],
                  ),
                ],
              ],
            );
          }

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (leading != null) ...[
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: leading!,
                    ),
                    const SizedBox(width: 8),
                  ],
                  Expanded(
                    child: Text(
                      message,
                      style: effectiveStyle,
                    ),
                  ),
                ],
              ),
              if (actions.isNotEmpty) ...[
                const SizedBox(height: 8),
                Wrap(
                  alignment: WrapAlignment.end,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: actionSpacing,
                  runSpacing: actionSpacing,
                  children: actions,
                ),
              ],
            ],
          );
        },
      ),
    );
  }
}

/// 响应式「左侧说明 + 右侧控件」行：宽屏时左右并排，窄屏（`< breakpoint`）
/// 自动切换为上文下控布局，避免多格分段按钮组或操作按钮组挤压说明文本。
class VenireAdaptiveLabeledControlRow extends StatelessWidget {
  const VenireAdaptiveLabeledControlRow({
    super.key,
    required this.label,
    required this.control,
    this.breakpoint = 460,
    this.spacing = 12,
    this.runSpacing = 8,
    this.crossAxisAlignment = CrossAxisAlignment.center,
    this.narrowControlAlignment = AlignmentDirectional.centerEnd,
  });

  final Widget label;
  final Widget control;
  final double breakpoint;
  final double spacing;
  final double runSpacing;
  final CrossAxisAlignment crossAxisAlignment;
  final AlignmentGeometry narrowControlAlignment;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth >= breakpoint) {
          return Row(
            crossAxisAlignment: crossAxisAlignment,
            children: [
              Expanded(child: label),
              SizedBox(width: spacing),
              control,
            ],
          );
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            label,
            SizedBox(height: runSpacing),
            Align(
              alignment: narrowControlAlignment,
              child: control,
            ),
          ],
        );
      },
    );
  }
}
