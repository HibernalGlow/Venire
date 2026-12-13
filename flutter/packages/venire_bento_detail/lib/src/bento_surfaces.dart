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

/// Material 3 Expressive 详情页 Bento 模块形态（消除千篇一律的同质矩形卡片）：
/// 每个语义角色拥有独特的非对称超椭圆轮廓、tonal 层级与微弱色相描边。
enum DetailBentoVariant {
  standard,
  hero,
  tags,
  stats,
  comments,
  gallery,
  extension,
}

/// 详情页 Bento 信息卡外框（支持多形态 Expressive 非对称超椭圆轮廓与 tonal 层级）。
class DetailBentoSurface extends StatelessWidget {
  const DetailBentoSurface({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(14),
    this.radius = VenireShapes.large + 4,
    this.variant = DetailBentoVariant.standard,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;
  final DetailBentoVariant variant;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final (Color bg, BorderRadius borderRadius, Color borderColor) =
        switch (variant) {
          DetailBentoVariant.standard => (
            scheme.surfaceContainer,
            BorderRadius.circular(radius),
            scheme.outlineVariant.withValues(alpha: 0.22),
          ),
          DetailBentoVariant.hero => (
            scheme.surfaceContainerHigh,
            const BorderRadius.only(
              topLeft: Radius.circular(28),
              topRight: Radius.circular(28),
              bottomLeft: Radius.circular(16),
              bottomRight: Radius.circular(28),
            ),
            scheme.primary.withValues(alpha: 0.22),
          ),
          DetailBentoVariant.tags => (
            scheme.surfaceContainer,
            const BorderRadius.only(
              topLeft: Radius.circular(26),
              topRight: Radius.circular(14),
              bottomLeft: Radius.circular(14),
              bottomRight: Radius.circular(26),
            ),
            scheme.outlineVariant.withValues(alpha: 0.24),
          ),
          DetailBentoVariant.stats => (
            scheme.surfaceContainerLow,
            const BorderRadius.only(
              topLeft: Radius.circular(14),
              topRight: Radius.circular(26),
              bottomLeft: Radius.circular(26),
              bottomRight: Radius.circular(14),
            ),
            scheme.secondary.withValues(alpha: 0.20),
          ),
          DetailBentoVariant.comments => (
            scheme.surfaceContainerLow,
            const BorderRadius.only(
              topLeft: Radius.circular(24),
              topRight: Radius.circular(24),
              bottomLeft: Radius.circular(8),
              bottomRight: Radius.circular(24),
            ),
            scheme.tertiary.withValues(alpha: 0.20),
          ),
          DetailBentoVariant.gallery => (
            scheme.surfaceContainerHigh.withValues(alpha: 0.72),
            BorderRadius.circular(26),
            scheme.outlineVariant.withValues(alpha: 0.20),
          ),
          DetailBentoVariant.extension => (
            Color.alphaBlend(
              scheme.secondaryContainer.withValues(alpha: 0.24),
              scheme.surfaceContainer,
            ),
            const BorderRadius.only(
              topLeft: Radius.circular(12),
              topRight: Radius.circular(24),
              bottomLeft: Radius.circular(24),
              bottomRight: Radius.circular(12),
            ),
            scheme.secondary.withValues(alpha: 0.24),
          ),
        };
    return Material(
      color: bg,
      shape: RoundedSuperellipseBorder(
        borderRadius: borderRadius,
        side: BorderSide(color: borderColor),
      ),
      clipBehavior: Clip.antiAlias,
      child: Padding(padding: padding, child: child),
    );
  }
}

/// 通用 Bento 区块标题头（支持 Expressive 多边形徽标或语义色条 + 标题 + 计数徽章 + 右侧控制胶囊）。
class DetailBentoSectionHeader extends StatelessWidget {
  const DetailBentoSectionHeader({
    super.key,
    required this.title,
    this.countText,
    this.trailing = const [],
    this.accentColor,
    this.leadingShape,
    this.leadingIcon,
  });

  final String title;
  final String? countText;
  final List<Widget> trailing;
  final Color? accentColor;
  final M3EShapeKind? leadingShape;
  final IconData? leadingIcon;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final accent = accentColor ?? scheme.primary;
    return Row(
      children: [
        Expanded(
          child: Row(
            children: [
              if (leadingShape != null)
                M3EShapeContainer(
                  kind: leadingShape!,
                  color: accent.withValues(alpha: 0.20),
                  width: 20,
                  height: 20,
                  child: leadingIcon != null
                      ? Center(
                          child: VenireAutoGlyphIcon.fromIconData(
                            leadingIcon,
                            size: 11,
                            color: accent,
                          ),
                        )
                      : Center(
                          child: Container(
                            width: 6,
                            height: 6,
                            decoration: BoxDecoration(
                              color: accent,
                              shape: BoxShape.circle,
                            ),
                          ),
                        ),
                )
              else
                Container(
                  width: 4,
                  height: 14,
                  decoration: ShapeDecoration(
                    color: accent,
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
