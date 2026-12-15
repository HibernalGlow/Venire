import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import 'theme/calm_theme.dart';

import 'package:venire_design_system/icons.dart';
/// 胶囊线性进度条（支持定长与不定长动画态、标签与等宽进度文本）。
///
/// Venire 修改版：内部走 `M3EProgressIndicator.linear`（Expressive），
/// 圆角继承 [VenireShapes] 超椭圆令牌，动效继承 [VenireMotion] 弹簧。
class CalmProgressBar extends StatelessWidget {
  const CalmProgressBar({
    super.key,
    this.value,
    this.label,
    this.trailingText,
    this.height = 6,
    this.color,
  });

  /// null 表示不定长加载动画态；0.0 ~ 1.0 表示确定进度。
  final double? value;
  final String? label;
  final String? trailingText;
  final double height;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final fill = color ?? c.accent;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (label != null || trailingText != null) ...[
          Row(
            children: [
              if (label != null)
                Expanded(
                  child: Text(
                    label!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: m.label,
                      fontWeight: FontWeight.w500,
                      color: c.text2,
                    ),
                  ),
                ),
              if (trailingText != null)
                Text(
                  trailingText!,
                  style: TextStyle(
                    fontSize: m.caption,
                    fontWeight: FontWeight.w600,
                    color: fill,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
            ],
          ),
          const SizedBox(height: 6),
        ],
        ClipPath(
          clipper: ShapeBorderClipper(shape: VenireShapes.pillShape),
          child: SizedBox(
            height: height,
            child: value == null
                ? M3EProgressIndicator.linear(
                    color: fill,
                    trackColor: c.surface2,
                    showTrack: true,
                  )
                : LayoutBuilder(
                    builder: (_, constraints) {
                      final clamped = value!.clamp(0.0, 1.0);
                      return Stack(
                        children: [
                          Container(color: c.surface2),
                          AnimatedContainer(
                            duration: reduceMotion
                                ? Duration.zero
                                : VenireMotion.defaultEffects,
                            curve: VenireMotion.standardSpatialCurve,
                            width: constraints.maxWidth * clamped,
                            decoration: ShapeDecoration(
                              color: fill,
                              shape: VenireShapes.pillShape,
                            ),
                          ),
                        ],
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }
}

/// 轻盈圆形头像（支持首字/图标兜底、柔和描边环与右下角徽章）。
class CalmAvatar extends StatelessWidget {
  const CalmAvatar({
    super.key,
    this.text,
    this.icon,
    this.size = 40,
    this.badge,
    this.backgroundColor,
    this.foregroundColor,
  });

  final String? text;
  final IconData? icon;
  final double size;
  final String? badge;
  final Color? backgroundColor;
  final Color? foregroundColor;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final bg = backgroundColor ?? c.accentSoft;
    final fg = foregroundColor ?? c.accent;
    final badgeFontSize = m.isMobile ? m.navBadge : 8.5;
    final badgeHeight = m.isMobile ? 18.0 : 16.0;

    return Stack(
      clipBehavior: Clip.none,
      children: [
        Container(
          width: size,
          height: size,
          decoration: ShapeDecoration(
            color: bg,
            shape: VenireShapes.allShape(size / 2).copyWith(
              side: BorderSide(color: c.accentBorder, width: 1.5),
            ),
          ),
          alignment: Alignment.center,
          child: text != null && text!.isNotEmpty
              ? Text(
                  text!.characters.first,
                  textHeightBehavior: kCalmTextHeightBehavior,
                  strutStyle: calmStrut(size * 0.4),
                  style: TextStyle(
                    fontSize: size * 0.4,
                    fontWeight: FontWeight.w700,
                    color: fg,
                    height: 1.2,
                    leadingDistribution: TextLeadingDistribution.even,
                  ),
                )
              : VenireAutoGlyphIcon.fromIconData(icon ?? Icons.person_rounded, size: size * 0.48, color: fg),
        ),
        if (badge != null && badge!.isNotEmpty)
          Positioned(
            right: -3,
            bottom: -2,
            child: Container(
              constraints: BoxConstraints(minHeight: badgeHeight),
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
              decoration: ShapeDecoration(
                color: c.accent,
                shape: VenireShapes.pillShape.copyWith(
                  side: BorderSide(color: c.surface, width: 1.5),
                ),
              ),
              alignment: Alignment.center,
              child: Text(
                badge!,
                textHeightBehavior: kCalmTextHeightBehavior,
                strutStyle: calmStrut(badgeFontSize),
                style: TextStyle(
                  fontSize: badgeFontSize,
                  fontWeight: FontWeight.w700,
                  color: c.accentFg,
                  height: 1.2,
                  leadingDistribution: TextLeadingDistribution.even,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// 柔和细分割线（支持居中提示文字）。
class CalmDivider extends StatelessWidget {
  const CalmDivider({super.key, this.label});

  final String? label;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    if (label == null || label!.isEmpty) {
      return Divider(height: 1, color: c.border);
    }
    return Row(
      children: [
        Expanded(child: Divider(height: 1, color: c.borderStrong)),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10),
          child: Text(
            label!,
            style: TextStyle(fontSize: m.caption, color: c.text3),
          ),
        ),
        Expanded(child: Divider(height: 1, color: c.borderStrong)),
      ],
    );
  }
}


/// 可点击分组标题头（统一替代 Rossi `SectionHeader`，底层消费 [CalmSectionHeader]）。
class VenireSectionHeader extends StatelessWidget {
  const VenireSectionHeader({
    super.key,
    required this.title,
    this.subtitle = '',
    this.onTap,
    this.margin = const EdgeInsets.all(5),
  });

  final String title;
  final String subtitle;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry margin;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final canNavigate = onTap != null;
    final trimmedSubtitle = subtitle.trim();
    return Padding(
      padding: margin,
      child: MouseRegion(
        cursor: canNavigate
            ? SystemMouseCursors.click
            : SystemMouseCursors.basic,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: CalmSectionHeader(
            title: title,
            countText: trimmedSubtitle.isEmpty ? null : trimmedSubtitle,
            trailing: canNavigate
                ? GlyphIcon(
                    AppGlyphs.chevronForward,
                    size: m.isMobile ? 20 : 16,
                    color: c.text3,
                  )
                : null,
          ),
        ),
      ),
    );
  }
}
