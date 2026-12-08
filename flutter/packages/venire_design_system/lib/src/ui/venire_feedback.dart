import 'dart:async';

import 'package:flutter/material.dart';

import '../energy/venire_energy_theme.dart';
import '../energy/widgets/energy_decorators.dart';
import '../expressive_shapes.dart';
import '../venire_motion_tier.dart';
import '../venire_prism_bridge.dart';
import '../venire_prism_motion.dart';
import '../venire_ui_strings.dart';

/// 语义色调（融合 Rossi CalmUI 语义反馈与 Material 3 Expressive ColorScheme）。
enum VenireTone {
  neutral,
  primary,
  secondary,
  tertiary,
  success,
  warning,
  error,
}

/// 将 [VenireTone] 映射到多色 EnergyUI 家族（用于多色横幅、徽标与悬浮提示）。
VenireEnergyAccentFamily? resolveVenireEnergyToneFamily(VenireTone tone) =>
    switch (tone) {
      VenireTone.neutral => null,
      VenireTone.primary => VenireEnergyAccentFamily.blue,
      VenireTone.secondary => VenireEnergyAccentFamily.violet,
      VenireTone.tertiary => VenireEnergyAccentFamily.cyan,
      VenireTone.success => VenireEnergyAccentFamily.green,
      VenireTone.warning => VenireEnergyAccentFamily.yellow,
      VenireTone.error => VenireEnergyAccentFamily.red,
    };

/// 根据 `VenireTone` 从当前 `ColorScheme` 解析容器色、前景色与强调色。
({Color container, Color onContainer, Color accent}) resolveVenireToneColors(
  ColorScheme scheme,
  VenireTone tone,
) {
  final isDark = scheme.brightness == Brightness.dark;
  return switch (tone) {
    VenireTone.neutral => (
      container: scheme.surfaceContainerHigh,
      onContainer: scheme.onSurface,
      accent: scheme.onSurfaceVariant,
    ),
    VenireTone.primary => (
      container: scheme.primaryContainer,
      onContainer: scheme.onPrimaryContainer,
      accent: scheme.primary,
    ),
    VenireTone.secondary => (
      container: scheme.secondaryContainer,
      onContainer: scheme.onSecondaryContainer,
      accent: scheme.secondary,
    ),
    VenireTone.tertiary => (
      container: scheme.tertiaryContainer,
      onContainer: scheme.onTertiaryContainer,
      accent: scheme.tertiary,
    ),
    VenireTone.success => (
      container: isDark ? const Color(0xFF1A3A2A) : const Color(0xFFDDF5E6),
      onContainer: isDark ? const Color(0xFFA7E8C3) : const Color(0xFF0E4D2D),
      accent: isDark ? const Color(0xFF66D19A) : const Color(0xFF1A7F4B),
    ),
    VenireTone.warning => (
      container: isDark ? const Color(0xFF3F2E12) : const Color(0xFFFFF0D4),
      onContainer: isDark ? const Color(0xFFFAD38A) : const Color(0xFF5D3C00),
      accent: isDark ? const Color(0xFFF2B649) : const Color(0xFFB36B00),
    ),
    VenireTone.error => (
      container: scheme.errorContainer,
      onContainer: scheme.onErrorContainer,
      accent: scheme.error,
    ),
  };
}

/// 轻量化悬浮提示条（参考 Rossi `CalmToast` + FlClash `FadeScaleEnterBox`）：
/// - 单例替换式展示，避免多条重叠；
/// - 底层复用 FlClash 入场动效，并在减少动效模式下自动退化。
abstract final class VenireToast {
  static OverlayEntry? _activeEntry;
  static Timer? _dismissTimer;

  static void dismiss() {
    _dismissTimer?.cancel();
    _dismissTimer = null;
    _activeEntry?.remove();
    _activeEntry = null;
  }

  static void show(
    BuildContext context,
    String message, {
    VenireTone tone = VenireTone.neutral,
    IconData? icon,
    String? actionLabel,
    VoidCallback? onAction,
    Duration duration = const Duration(milliseconds: 2600),
    Alignment alignment = Alignment.bottomCenter,
  }) {
    final overlay = Overlay.maybeOf(context, rootOverlay: true);
    if (overlay == null) return;
    dismiss();

    final entry = OverlayEntry(
      builder: (overlayContext) {
        final padding = MediaQuery.paddingOf(overlayContext);
        final scheme = Theme.of(overlayContext).colorScheme;
        final energy = Theme.of(overlayContext).extension<VenireEnergyTheme>();
        final isDark = scheme.brightness == Brightness.dark;
        final colors = resolveVenireToneColors(scheme, tone);
        final energyFamily = energy != null
            ? resolveVenireEnergyToneFamily(tone)
            : null;
        final resolvedIcon = icon ?? _defaultIconForTone(tone);
        final energyAccent = energyFamily != null
            ? (isDark ? energyFamily.midColor : energyFamily.topColor)
            : (energy?.primaryAccent ?? colors.accent);
        final toastBg = energy != null
            ? (isDark ? const Color(0xFF14161B) : Colors.white)
            : colors.container;
        final toastFg = energy != null ? energy.onSurface : colors.onContainer;
        final toastCard = DecoratedBox(
          decoration: energy != null
              ? BoxDecoration(
                  borderRadius: BorderRadius.circular(VenireShapes.full),
                  boxShadow: [
                    BoxShadow(
                      color: (energyFamily?.ambientGlow ?? energy.primaryAccent)
                          .withValues(alpha: isDark ? 0.34 : 0.22),
                      blurRadius: 18,
                      offset: const Offset(0, 4),
                    ),
                  ],
                )
              : const BoxDecoration(),
          child: Material(
            key: const ValueKey('venire_toast_surface'),
            color: toastBg,
            elevation: energy != null ? 0 : 6,
            shadowColor: scheme.shadow.withValues(alpha: 0.22),
            shape: RoundedSuperellipseBorder(
              borderRadius: BorderRadius.circular(VenireShapes.full),
              side: BorderSide(
                color: energy != null
                    ? energyAccent.withValues(alpha: isDark ? 0.48 : 0.34)
                    : colors.accent.withValues(alpha: 0.2),
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (resolvedIcon != null) ...[
                    Icon(
                      resolvedIcon,
                      size: 18,
                      color: energy != null ? energyAccent : colors.onContainer,
                    ),
                    const SizedBox(width: 8),
                  ],
                  Flexible(
                    child: Text(
                      message,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(overlayContext).textTheme.labelLarge
                          ?.copyWith(
                            color: toastFg,
                            fontWeight: FontWeight.w600,
                          ),
                    ),
                  ),
                  if (actionLabel != null && onAction != null) ...[
                    const SizedBox(width: 10),
                    TextButton(
                      style: TextButton.styleFrom(
                        foregroundColor: energy != null
                            ? energyAccent
                            : colors.accent,
                        visualDensity: VisualDensity.compact,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        minimumSize: Size.zero,
                      ),
                      onPressed: () {
                        dismiss();
                        onAction();
                      },
                      child: Text(actionLabel),
                    ),
                  ],
                ],
              ),
            ),
          ),
        );
        return IgnorePointer(
          ignoring: actionLabel == null,
          child: SafeArea(
            child: Align(
              alignment: alignment,
              child: Padding(
                padding: EdgeInsets.fromLTRB(
                  16,
                  16,
                  16,
                  alignment == Alignment.bottomCenter ? 24 + padding.bottom : 16,
                ),
                child: VenirePrismThemeBridge(
                  child: VenireMotionScope.isOff(overlayContext)
                      ? toastCard
                      : FadeScaleEnterBox(child: toastCard),
                ),
              ),
            ),
          ),
        );
      },
    );

    _activeEntry = entry;
    overlay.insert(entry);
    _dismissTimer = Timer(duration, dismiss);
  }

  static IconData? _defaultIconForTone(VenireTone tone) => switch (tone) {
    VenireTone.success => Icons.check_circle_rounded,
    VenireTone.warning => Icons.warning_amber_rounded,
    VenireTone.error => Icons.error_outline_rounded,
    VenireTone.primary => Icons.info_outline_rounded,
    _ => null,
  };
}

/// 行内状态横幅（参考 Rossi `CalmStatusBanner` + M3E 20dp 容器 + FlClash 入场动效）。
class VenireStatusBanner extends StatelessWidget {
  const VenireStatusBanner({
    super.key,
    required this.title,
    this.subtitle,
    this.icon,
    this.tone = VenireTone.primary,
    this.action,
    this.onDismiss,
    this.animate = true,
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final VenireTone tone;
  final Widget? action;
  final VoidCallback? onDismiss;
  final bool animate;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final colors = resolveVenireToneColors(scheme, tone);
    final textTheme = Theme.of(context).textTheme;
    final isDark = scheme.brightness == Brightness.dark;
    final energyFamily = energy != null
        ? resolveVenireEnergyToneFamily(tone)
        : null;
    final energyStart = energyFamily?.topColor ?? colors.accent;
    final energyMid =
        energyFamily?.highlightColor ?? energy?.primaryHighlight ?? colors.accent;
    final energyIconColor = energyFamily != null
        ? (isDark ? energyFamily.midColor : energyFamily.topColor)
        : colors.onContainer;
    final bannerTextColor = energy != null
        ? energy.onSurface
        : colors.onContainer;

    final card = DecoratedBox(
      decoration: energy != null
          ? BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              gradient: LinearGradient(
                begin: Alignment.centerLeft,
                end: Alignment.centerRight,
                colors: [
                  energyStart.withValues(alpha: isDark ? 0.14 : 0.08),
                  energyMid.withValues(alpha: isDark ? 0.05 : 0.03),
                  energy.surfaceLow,
                ],
                stops: const [0.0, 0.42, 1.0],
              ),
              border: Border.all(
                color: energyStart.withValues(alpha: isDark ? 0.28 : 0.20),
              ),
            )
          : const BoxDecoration(),
      child: Material(
        color: energy != null ? Colors.transparent : colors.container,
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(20),
          side: energy != null
              ? BorderSide.none
              : BorderSide(color: colors.accent.withValues(alpha: 0.18)),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(
            children: [
              if (icon != null) ...[
                Icon(
                  icon,
                  size: 20,
                  color: energy != null ? energyIconColor : colors.onContainer,
                ),
                const SizedBox(width: 10),
              ],
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: textTheme.labelLarge?.copyWith(
                        color: bannerTextColor,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (subtitle != null && subtitle!.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle!,
                        style: textTheme.bodySmall?.copyWith(
                          color: bannerTextColor.withValues(alpha: 0.80),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              if (action != null) ...[
                const SizedBox(width: 8),
                action!,
              ],
              if (onDismiss != null) ...[
                const SizedBox(width: 4),
                IconButton(
                  onPressed: onDismiss,
                  icon: Icon(
                    Icons.close_rounded,
                    size: 18,
                    color: bannerTextColor,
                  ),
                  visualDensity: VisualDensity.compact,
                  constraints: const BoxConstraints.tightFor(
                    width: 30,
                    height: 30,
                  ),
                  padding: EdgeInsets.zero,
                ),
              ],
            ],
          ),
        ),
      ),
    );

    if (!animate || VenireMotionScope.isOff(context)) {
      return card;
    }
    return FadeScaleEnterBox(child: card);
  }
}

/// 统一空状态视图（参考 Rossi `CalmEmptyState`）。
class VenireEmptyState extends StatelessWidget {
  const VenireEmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
    this.action,
    this.compact = false,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final Widget? action;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 360),
        child: Padding(
          padding: EdgeInsets.all(compact ? 16 : 28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (isEnergy)
                VenireEnergyOverlapBadge(
                  icon: icon,
                  family: VenireEnergyAccentFamily.blue,
                  size: compact ? 44 : 56,
                )
              else
                Container(
                  width: compact ? 44 : 56,
                  height: compact ? 44 : 56,
                  decoration: BoxDecoration(
                    color: scheme.surfaceContainerHigh,
                    borderRadius: BorderRadius.circular(compact ? 14 : 18),
                  ),
                  alignment: Alignment.center,
                  child: Icon(
                    icon,
                    size: compact ? 22 : 28,
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              SizedBox(height: compact ? 10 : 14),
              Text(
                title,
                textAlign: TextAlign.center,
                style: (compact ? textTheme.titleSmall : textTheme.titleMedium)
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              if (subtitle != null && subtitle!.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text(
                  subtitle!,
                  textAlign: TextAlign.center,
                  style: textTheme.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                    height: 1.45,
                  ),
                ),
              ],
              if (action != null) ...[
                SizedBox(height: compact ? 12 : 16),
                action!,
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// 统一错误状态视图（参考 Rossi `CalmErrorState`）。
class VenireErrorState extends StatelessWidget {
  const VenireErrorState({
    super.key,
    required this.title,
    this.message,
    this.onRetry,
    this.retryLabel,
    this.icon = Icons.error_outline_rounded,
  });

  final String title;
  final String? message;
  final VoidCallback? onRetry;

  /// 为 null 时回退到 [VenireUiStringsScope] 注入的词条。
  final String? retryLabel;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 380),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  color: scheme.errorContainer,
                  borderRadius: BorderRadius.circular(18),
                ),
                alignment: Alignment.center,
                child: Icon(icon, size: 28, color: scheme.onErrorContainer),
              ),
              const SizedBox(height: 14),
              Text(
                title,
                textAlign: TextAlign.center,
                style: textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              if (message != null && message!.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text(
                  message!,
                  textAlign: TextAlign.center,
                  style: textTheme.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                    height: 1.45,
                  ),
                ),
              ],
              if (onRetry != null) ...[
                const SizedBox(height: 16),
                FilledButton.tonalIcon(
                  onPressed: onRetry,
                  icon: const Icon(Icons.refresh_rounded, size: 18),
                  label: Text(
                    retryLabel ?? VenireUiStringsScope.of(context).retry,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// 轻量脉冲骨架屏占位块（参考 Rossi `CalmSkeletonBox`，遵循减少动效规范）。
class VenireSkeletonBox extends StatefulWidget {
  const VenireSkeletonBox({
    super.key,
    this.width,
    required this.height,
    this.borderRadius = const BorderRadius.all(Radius.circular(12)),
  });

  final double? width;
  final double height;
  final BorderRadius borderRadius;

  @override
  State<VenireSkeletonBox> createState() => _VenireSkeletonBoxState();
}

class _VenireSkeletonBoxState extends State<VenireSkeletonBox>
    with SingleTickerProviderStateMixin {
  AnimationController? _controller;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final disableAnimations = VenireMotionScope.isOff(context);
    if (disableAnimations) {
      _controller?.dispose();
      _controller = null;
    } else {
      _controller ??= AnimationController(
        vsync: this,
        duration: const Duration(milliseconds: 900),
      )..repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final base = scheme.surfaceContainerHighest;
    final highlight = scheme.surfaceContainerLow;
    final controller = _controller;

    if (controller == null) {
      return Container(
        width: widget.width,
        height: widget.height,
        decoration: BoxDecoration(
          color: base,
          borderRadius: widget.borderRadius,
        ),
      );
    }

    return AnimatedBuilder(
      animation: controller,
      builder: (context, _) {
        return Container(
          width: widget.width,
          height: widget.height,
          decoration: BoxDecoration(
            color: Color.lerp(base, highlight, controller.value * 0.55),
            borderRadius: widget.borderRadius,
          ),
        );
      },
    );
  }
}
