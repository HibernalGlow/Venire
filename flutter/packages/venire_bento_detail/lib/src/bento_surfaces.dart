import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 便当磁贴交互容器：
/// - 默认 `surfaceContainerHigh`，选中态显示 `2.5dp primary` 描边 + `primaryContainer`；
/// - 按压态平滑形变圆角（`28dp -> 16dp`）+ `0.965` 弹簧缩放，由 `M3ECard` 承载交互与圆角插值。
class BentoTileSurface extends StatefulWidget {
  const BentoTileSurface({
    super.key,
    required this.selected,
    required this.onTap,
    required this.child,
    this.enabled = true,
    this.cornerRadius = 28,
    this.pressedCornerRadius = 16,
    this.containerColor,
    this.semanticLabel,
  });

  final bool selected;
  final VoidCallback? onTap;
  final Widget child;
  final bool enabled;
  final double cornerRadius;
  final double pressedCornerRadius;
  final Color? containerColor;
  final String? semanticLabel;

  @override
  State<BentoTileSurface> createState() => _BentoTileSurfaceState();
}

class _BentoTileSurfaceState extends State<BentoTileSurface> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final actionable = widget.enabled && widget.onTap != null;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final radius = (actionable && _pressed)
        ? widget.pressedCornerRadius
        : widget.cornerRadius;
    final bg = widget.selected
        ? scheme.primaryContainer
        : (widget.containerColor ?? scheme.surfaceContainerHigh);
    final duration = reduceMotion ? Duration.zero : VenireMotion.fastEffects;

    return Semantics(
      selected: widget.selected,
      enabled: actionable,
      child: AnimatedScale(
        scale: (actionable && _pressed) ? 0.965 : 1.0,
        duration: duration,
        curve: VenireMotion.fastSpatialCurve,
        child: M3ECard(
          variant: M3ECardVariant.filled,
          color: bg,
          elevation: 0,
          padding: EdgeInsets.zero,
          enabled: actionable,
          borderRadius: BorderRadius.circular(radius),
          border: widget.selected
              ? BorderSide(color: scheme.primary, width: 2.5)
              : null,
          animationDuration: duration,
          animationCurve: VenireMotion.fastSpatialCurve,
          semanticLabel: widget.semanticLabel,
          onPressed: widget.onTap,
          onStateChanged: (state) {
            final nextPressed = actionable && state.pressed;
            if (_pressed != nextPressed) {
              setState(() => _pressed = nextPressed);
            }
          },
          child: Semantics(selected: widget.selected, child: widget.child),
        ),
      ),
    );
  }
}

/// 详情页 Bento 信息卡外框（柔和 tonal 底色 + 细描边 + 20dp 超椭圆圆角）。
class DetailBentoSurface extends StatelessWidget {
  const DetailBentoSurface({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(14),
    this.radius = VenireShapes.large + 4,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainer,
      shape: RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(radius),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.22)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Padding(padding: padding, child: child),
    );
  }
}

/// 通用 Bento 区块标题头（左侧 4×14 竖色条 + 标题 + 计数徽章 + 右侧控制胶囊）。
class DetailBentoSectionHeader extends StatelessWidget {
  const DetailBentoSectionHeader({
    super.key,
    required this.title,
    this.countText,
    this.trailing = const [],
  });

  final String title;
  final String? countText;
  final List<Widget> trailing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Expanded(
          child: Row(
            children: [
              Container(
                width: 4,
                height: 14,
                decoration: ShapeDecoration(
                  color: scheme.primary,
                  shape: VenireShapes.pillShape,
                ),
              ),
              const SizedBox(width: 7),
              Flexible(
                child: Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(
                    context,
                  ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800),
                ),
              ),
              if (countText != null) ...[
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 2,
                  ),
                  decoration: ShapeDecoration(
                    color: scheme.surfaceContainerHigh,
                    shape: VenireShapes.pillShape,
                  ),
                  child: Text(
                    countText!,
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
        if (trailing.isNotEmpty) const SizedBox(width: 6),
        for (var i = 0; i < trailing.length; i++) ...[
          if (i > 0) const SizedBox(width: 5),
          trailing[i],
        ],
      ],
    );
  }
}

/// 微缩胶囊标签（多选 / 收起 / 放大 / 自动 / 全部）。
class DetailMiniPill extends StatelessWidget {
  const DetailMiniPill({
    super.key,
    required this.label,
    this.leadingIcon,
    this.trailingIcon,
    this.highlighted = false,
    this.onTap,
  });

  final String label;
  final IconData? leadingIcon;
  final IconData? trailingIcon;
  final bool highlighted;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tier = context.venireMotionTier;
    final duration = tier.resolveDuration(VenireMotion.fastEffects);
    final fg = highlighted
        ? scheme.onPrimaryContainer
        : scheme.onSurfaceVariant;
    return Material(
      type: MaterialType.transparency,
      shape: VenireShapes.pillShape,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        customBorder: VenireShapes.pillShape,
        onTap: onTap,
        child: AnimatedContainer(
          duration: duration,
          curve: VenireMotion.standardSpatialCurve,
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
          decoration: ShapeDecoration(
            color: highlighted
                ? scheme.primaryContainer
                : scheme.surfaceContainerHigh,
            shape: VenireShapes.pillShape,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (leadingIcon != null) ...[
                VenireAutoGlyphIcon.fromIconData(leadingIcon, size: 12, color: fg),
                const SizedBox(width: 3),
              ],
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: fg,
                    fontWeight: highlighted
                        ? FontWeight.w700
                        : FontWeight.w600,
                  ),
                ),
              ),
              if (trailingIcon != null) ...[
                const SizedBox(width: 3),
                VenireAutoGlyphIcon.fromIconData(trailingIcon, size: 12, color: fg),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
