import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'notify_style.dart';

/// 统一应用内通知卡片：
/// 融合 Rossi `ToastCard`（同步倒计时进度条、悬停暂停、自然换行、透明度与最大宽度）
/// 与 Venire M3E / EnergyUI 语义视觉语言（左侧 3px 强调色条、操作按钮、会话勿扰按钮）。
class VenireToastCard extends StatefulWidget {
  const VenireToastCard({
    super.key,
    required this.title,
    required this.spec,
    required this.onDismiss,
    this.message,
    this.tone = VenireTone.info,
    this.icon,
    this.actionLabel,
    this.onAction,
    this.onMuteForSession,
    this.muteTooltip = '本次运行静音',
  });

  final String title;
  final String? message;
  final VenireTone tone;
  final IconData? icon;
  final VenireToastOverlaySpec spec;
  final VoidCallback onDismiss;
  final String? actionLabel;
  final VoidCallback? onAction;
  final VoidCallback? onMuteForSession;
  final String muteTooltip;

  @override
  State<VenireToastCard> createState() => _VenireToastCardState();
}

class _VenireToastCardState extends State<VenireToastCard>
    with SingleTickerProviderStateMixin {
  AnimationController? _countdown;

  @override
  void initState() {
    super.initState();
    final duration = widget.spec.duration;
    if (duration > Duration.zero) {
      _countdown = AnimationController(vsync: this, duration: duration)
        ..addStatusListener((status) {
          if (status == AnimationStatus.completed) {
            widget.onDismiss();
          }
        })
        ..forward();
    }
  }

  @override
  void dispose() {
    _countdown?.dispose();
    super.dispose();
  }

  IconData _resolveIcon() =>
      widget.icon ??
      switch (widget.tone) {
        VenireTone.success => Icons.check_circle_outline_rounded,
        VenireTone.warning => Icons.warning_amber_rounded,
        VenireTone.error => Icons.error_outline_rounded,
        _ => Icons.notifications_active_outlined,
      };

  @override
  Widget build(BuildContext context) {
    final spec = widget.spec;
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final isDark = scheme.brightness == Brightness.dark;
    final colors = resolveVenireToneColors(scheme, widget.tone);
    final energyFamily = energy != null
        ? resolveVenireEnergyToneFamily(widget.tone)
        : null;
    final accent = energyFamily != null
        ? (isDark ? energyFamily.midColor : energyFamily.topColor)
        : colors.accent;
    final surfaceColor = energy != null
        ? (isDark ? const Color(0xFF171A21) : Colors.white)
        : scheme.surfaceContainerHigh;
    final titleColor = energy != null ? energy.onSurface : scheme.onSurface;
    final bodyColor = energy != null
        ? energy.onSurfaceVariant
        : scheme.onSurfaceVariant;
    final borderColor = energy != null
        ? accent.withValues(alpha: isDark ? 0.42 : 0.28)
        : scheme.outlineVariant.withValues(alpha: 0.45);
    final hasBody = widget.message != null && widget.message!.trim().isNotEmpty;

    Widget card = Material(
      key: const ValueKey('venire_notification_toast_card'),
      color: Colors.transparent,
      child: Opacity(
        opacity: spec.opacity,
        child: Container(
          constraints: BoxConstraints(minHeight: 48, maxWidth: spec.maxWidth),
          clipBehavior: Clip.antiAlias,
          decoration: ShapeDecoration(
            color: surfaceColor,
            shape: VenireShapes.allShape(VenireShapes.large).copyWith(
              side: BorderSide(color: borderColor),
            ),
            shadows: [
              BoxShadow(
                color: (energy != null
                        ? (energyFamily?.ambientGlow ?? energy.primaryAccent)
                        : Colors.black)
                    .withValues(alpha: isDark ? 0.30 : 0.16),
                blurRadius: 16,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Padding(
                      padding: const EdgeInsets.only(
                        left: 6,
                        top: 10,
                        bottom: 10,
                      ),
                      child: Container(
                        width: 3,
                        constraints: const BoxConstraints(minHeight: 22),
                        decoration: ShapeDecoration(
                          color: accent,
                          shape: VenireShapes.pillShape,
                        ),
                      ),
                    ),
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(10, 10, 8, 10),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.center,
                          children: [
                            if (spec.showIcon) ...[
                              Container(
                                width: 32,
                                height: 32,
                                decoration: ShapeDecoration(
                                  color: colors.container,
                                  shape: VenireShapes.allShape(10),
                                ),
                                alignment: Alignment.center,
                                child: Icon(
                                  _resolveIcon(),
                                  size: 17,
                                  color: accent,
                                ),
                              ),
                              const SizedBox(width: 10),
                            ],
                            Expanded(
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    widget.title,
                                    style: tt.labelLarge?.copyWith(
                                      color: titleColor,
                                      fontWeight: FontWeight.w700,
                                      height: 1.3,
                                    ),
                                  ),
                                  if (hasBody) ...[
                                    const SizedBox(height: 2),
                                    Text(
                                      widget.message!,
                                      style: tt.bodySmall?.copyWith(
                                        color: bodyColor,
                                        height: 1.38,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                            if (widget.actionLabel != null &&
                                widget.onAction != null) ...[
                              const SizedBox(width: 8),
                              FilledButton.tonal(
                                style: FilledButton.styleFrom(
                                  visualDensity: VisualDensity.compact,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  minimumSize: Size.zero,
                                  shape: const StadiumBorder(),
                                ),
                                onPressed: () {
                                  widget.onAction!();
                                  widget.onDismiss();
                                },
                                child: Text(widget.actionLabel!),
                              ),
                            ],
                            if (widget.onMuteForSession != null) ...[
                              const SizedBox(width: 4),
                              Tooltip(
                                message: widget.muteTooltip,
                                child: _ToastIconAction(
                                  icon: Icons.notifications_off_outlined,
                                  color: bodyColor,
                                  onPressed: () {
                                    widget.onMuteForSession!();
                                    widget.onDismiss();
                                  },
                                ),
                              ),
                            ],
                            if (spec.showClose) ...[
                              const SizedBox(width: 2),
                              _ToastIconAction(
                                icon: Icons.close_rounded,
                                color: bodyColor,
                                onPressed: widget.onDismiss,
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (spec.showsCountdown && _countdown != null)
                AnimatedBuilder(
                  animation: _countdown!,
                  builder: (context, _) => Align(
                    alignment: Alignment.centerLeft,
                    child: FractionallySizedBox(
                      widthFactor: (1 - _countdown!.value).clamp(0.0, 1.0),
                      child: SizedBox(
                        height: 2.5,
                        child: ColoredBox(
                          color: accent.withValues(alpha: 0.65),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );

    if (_countdown != null) {
      card = MouseRegion(
        onEnter: (_) => _countdown?.stop(),
        onExit: (_) => _countdown?.forward(),
        child: card,
      );
    }

    return card;
  }
}

class _ToastIconAction extends StatelessWidget {
  const _ToastIconAction({
    required this.icon,
    required this.color,
    required this.onPressed,
  });

  final IconData icon;
  final Color color;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      child: GestureDetector(
        onTap: onPressed,
        behavior: HitTestBehavior.opaque,
        child: Padding(
          padding: const EdgeInsets.all(5),
          child: Icon(icon, size: 15, color: color.withValues(alpha: 0.85)),
        ),
      ),
    );
  }
}
