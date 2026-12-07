import 'package:flutter/services.dart';
import 'package:flutter/material.dart';

import '../expressive_shapes.dart';
import '../venire_ui_strings.dart';
import 'calm_button.dart';
import 'theme/calm_metrics.dart';
import 'theme/calm_theme.dart';

/// 轻盈空状态占位。
class CalmEmptyState extends StatelessWidget {
  const CalmEmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
    this.action,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final iconCircle = m.isPhone
        ? 44.0
        : (m.mode == CalmLayoutMode.tablet ? 42.0 : 38.0);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 22),
      decoration: ShapeDecoration(
        color: c.bg,
        shape: VenireShapes.allShape(VenireShapes.large),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: iconCircle,
            height: iconCircle,
            decoration: ShapeDecoration(
              color: c.surface,
              shape: VenireShapes.allShape(iconCircle / 2),
              shadows: c.shadowSm,
            ),
            alignment: Alignment.center,
            child: Icon(icon, size: iconCircle * 0.48, color: c.text3),
          ),
          const SizedBox(height: 10),
          Text(
            title,
            style: TextStyle(
              fontSize: m.bodyLarge,
              fontWeight: FontWeight.w600,
              color: c.text,
            ),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 4),
            Text(
              subtitle!,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: m.caption, color: c.text3),
            ),
          ],
          if (action != null) ...[const SizedBox(height: 12), action!],
        ],
      ),
    );
  }
}

/// 友好错误态组件：带一键复制错误详情 + 主次双按钮（如去登录 / 重试）。
class CalmErrorState extends StatelessWidget {
  const CalmErrorState({
    super.key,
    required this.title,
    required this.errorDetail,
    this.subtitle,
    this.primaryLabel,
    this.onPrimary,
    this.onRetry,
    this.onCopied,
    this.retryLabel,
    this.errorDetailMaxLines = 1,
  });

  final String title;
  final String? subtitle;
  final String errorDetail;
  final String? primaryLabel;
  final VoidCallback? onPrimary;
  final VoidCallback? onRetry;
  final VoidCallback? onCopied;

  /// 重试按钮文案；为 null 时回退到 [VenireUiStringsScope] 注入的词条。
  final String? retryLabel;

  /// 错误详情单行截断行数（页内错误态给 1 行，整页错误态可给多行）。
  final int errorDetailMaxLines;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final s = VenireUiStringsScope.of(context);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: ShapeDecoration(
        color: c.bg,
        shape: VenireShapes.allShape(VenireShapes.large),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: m.isPhone ? 34 : 30,
                height: m.isPhone ? 34 : 30,
                decoration: ShapeDecoration(
                  color: c.warningSoft,
                  shape: VenireShapes.allShape(m.isPhone ? 17 : 15),
                ),
                alignment: Alignment.center,
                child: Icon(
                  Icons.wifi_off_rounded,
                  size: m.isPhone ? 17 : 15,
                  color: c.warning,
                ),
              ),
              const SizedBox(width: 9),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        fontSize: m.bodyLarge,
                        fontWeight: FontWeight.w600,
                        color: c.text,
                      ),
                    ),
                    if (subtitle != null)
                      Text(
                        subtitle!,
                        style: TextStyle(fontSize: m.micro, color: c.text3),
                      ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: ShapeDecoration(
              color: c.surface,
              shape: VenireShapes.allShape(10),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    errorDetail,
                    maxLines: errorDetailMaxLines,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: m.caption,
                      fontFamily: 'monospace',
                      color: c.text2,
                    ),
                  ),
                ),
                const SizedBox(width: 6),
                MouseRegion(
                  cursor: SystemMouseCursors.click,
                  child: GestureDetector(
                    onTap: () {
                      Clipboard.setData(ClipboardData(text: errorDetail));
                      onCopied?.call();
                    },
                    child: Icon(
                      Icons.copy_rounded,
                      size: m.isPhone ? 16 : 13.5,
                      color: c.text3,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              if (primaryLabel != null && onPrimary != null)
                CalmButton(
                  label: primaryLabel!,
                  variant: CalmButtonVariant.primary,
                  size: CalmButtonSize.xs,
                  onPressed: onPrimary,
                ),
              if (onRetry != null)
                CalmButton(
                  label: retryLabel ?? s.refreshRetry,
                  icon: Icons.refresh_rounded,
                  variant: CalmButtonVariant.secondary,
                  size: CalmButtonSize.xs,
                  onPressed: onRetry,
                ),
            ],
          ),
        ],
      ),
    );
  }
}

/// 轻盈脉冲骨架占位块。
class CalmSkeletonBox extends StatefulWidget {
  const CalmSkeletonBox({
    super.key,
    this.width,
    required this.height,
    this.radius = 8,
  });

  final double? width;
  final double height;
  final double radius;

  @override
  State<CalmSkeletonBox> createState() => _CalmSkeletonBoxState();
}

class _CalmSkeletonBoxState extends State<CalmSkeletonBox>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      if (_ctrl.isAnimating) _ctrl.stop();
    } else if (!_ctrl.isAnimating) {
      _ctrl.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    return AnimatedBuilder(
      animation: _ctrl,
      builder: (_, _) => Container(
        width: widget.width,
        height: widget.height,
        decoration: ShapeDecoration(
          color: Color.lerp(c.surface2, c.surfaceHover, _ctrl.value),
          shape: VenireShapes.allShape(widget.radius),
        ),
      ),
    );
  }
}
