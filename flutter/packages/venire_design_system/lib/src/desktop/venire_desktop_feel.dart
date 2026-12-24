import 'dart:ui' show lerpDouble;

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../expressive_shapes.dart';

/// Design tokens for desktop-native tactile interaction (`venire.DESIGN`: `tokens.desktop_feel`).
@immutable
class VenireDesktopFeelTokens extends ThemeExtension<VenireDesktopFeelTokens> {
  const VenireDesktopFeelTokens({
    this.hoverAlpha = 0.08,
    this.pressAlpha = 0.12,
    this.rippleEnabled = false,
    this.hoverBounceEnabled = false,
    this.scrollbarThickness = 8.0,
    this.scrollbarMinHeight = 32.0,
    this.scrollbarUnhoverAlpha = 0.25,
    this.scrollbarHoverAlpha = 0.50,
    this.contextMenuWidth = 248.0,
    this.contextMenuRowHeight = 32.0,
    this.contextMenuRowRadius = 10.0,
    this.dynamicSeedSnapOnDesktop = true,
    this.bottomSheetDisallowed = true,
  });

  /// Canonical defaults synced 1:1 with `venire.DESIGN` (`tokens.desktop_feel`).
  const VenireDesktopFeelTokens.defaults() : this();

  final double hoverAlpha;
  final double pressAlpha;
  final bool rippleEnabled;
  final bool hoverBounceEnabled;
  final double scrollbarThickness;
  final double scrollbarMinHeight;
  final double scrollbarUnhoverAlpha;
  final double scrollbarHoverAlpha;
  final double contextMenuWidth;
  final double contextMenuRowHeight;
  final double contextMenuRowRadius;
  final bool dynamicSeedSnapOnDesktop;
  final bool bottomSheetDisallowed;

  static VenireDesktopFeelTokens of(BuildContext context) {
    final scoped = VenireDesktopFeelScope.maybeOf(context)?.tokens;
    if (scoped != null) return scoped;
    return Theme.of(context).extension<VenireDesktopFeelTokens>() ??
        const VenireDesktopFeelTokens.defaults();
  }

  @override
  VenireDesktopFeelTokens copyWith({
    double? hoverAlpha,
    double? pressAlpha,
    bool? rippleEnabled,
    bool? hoverBounceEnabled,
    double? scrollbarThickness,
    double? scrollbarMinHeight,
    double? scrollbarUnhoverAlpha,
    double? scrollbarHoverAlpha,
    double? contextMenuWidth,
    double? contextMenuRowHeight,
    double? contextMenuRowRadius,
    bool? dynamicSeedSnapOnDesktop,
    bool? bottomSheetDisallowed,
  }) {
    return VenireDesktopFeelTokens(
      hoverAlpha: hoverAlpha ?? this.hoverAlpha,
      pressAlpha: pressAlpha ?? this.pressAlpha,
      rippleEnabled: rippleEnabled ?? this.rippleEnabled,
      hoverBounceEnabled: hoverBounceEnabled ?? this.hoverBounceEnabled,
      scrollbarThickness: scrollbarThickness ?? this.scrollbarThickness,
      scrollbarMinHeight: scrollbarMinHeight ?? this.scrollbarMinHeight,
      scrollbarUnhoverAlpha:
          scrollbarUnhoverAlpha ?? this.scrollbarUnhoverAlpha,
      scrollbarHoverAlpha: scrollbarHoverAlpha ?? this.scrollbarHoverAlpha,
      contextMenuWidth: contextMenuWidth ?? this.contextMenuWidth,
      contextMenuRowHeight: contextMenuRowHeight ?? this.contextMenuRowHeight,
      contextMenuRowRadius: contextMenuRowRadius ?? this.contextMenuRowRadius,
      dynamicSeedSnapOnDesktop:
          dynamicSeedSnapOnDesktop ?? this.dynamicSeedSnapOnDesktop,
      bottomSheetDisallowed:
          bottomSheetDisallowed ?? this.bottomSheetDisallowed,
    );
  }

  @override
  VenireDesktopFeelTokens lerp(
    covariant ThemeExtension<VenireDesktopFeelTokens>? other,
    double t,
  ) {
    if (other is! VenireDesktopFeelTokens) return this;
    return VenireDesktopFeelTokens(
      hoverAlpha: lerpDouble(hoverAlpha, other.hoverAlpha, t) ?? hoverAlpha,
      pressAlpha: lerpDouble(pressAlpha, other.pressAlpha, t) ?? pressAlpha,
      rippleEnabled: t < 0.5 ? rippleEnabled : other.rippleEnabled,
      hoverBounceEnabled:
          t < 0.5 ? hoverBounceEnabled : other.hoverBounceEnabled,
      scrollbarThickness:
          lerpDouble(scrollbarThickness, other.scrollbarThickness, t) ??
          scrollbarThickness,
      scrollbarMinHeight:
          lerpDouble(scrollbarMinHeight, other.scrollbarMinHeight, t) ??
          scrollbarMinHeight,
      scrollbarUnhoverAlpha:
          lerpDouble(scrollbarUnhoverAlpha, other.scrollbarUnhoverAlpha, t) ??
          scrollbarUnhoverAlpha,
      scrollbarHoverAlpha:
          lerpDouble(scrollbarHoverAlpha, other.scrollbarHoverAlpha, t) ??
          scrollbarHoverAlpha,
      contextMenuWidth:
          lerpDouble(contextMenuWidth, other.contextMenuWidth, t) ??
          contextMenuWidth,
      contextMenuRowHeight:
          lerpDouble(contextMenuRowHeight, other.contextMenuRowHeight, t) ??
          contextMenuRowHeight,
      contextMenuRowRadius:
          lerpDouble(contextMenuRowRadius, other.contextMenuRowRadius, t) ??
          contextMenuRowRadius,
      dynamicSeedSnapOnDesktop: t < 0.5
          ? dynamicSeedSnapOnDesktop
          : other.dynamicSeedSnapOnDesktop,
      bottomSheetDisallowed:
          t < 0.5 ? bottomSheetDisallowed : other.bottomSheetDisallowed,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is VenireDesktopFeelTokens &&
        other.hoverAlpha == hoverAlpha &&
        other.pressAlpha == pressAlpha &&
        other.rippleEnabled == rippleEnabled &&
        other.hoverBounceEnabled == hoverBounceEnabled &&
        other.scrollbarThickness == scrollbarThickness &&
        other.scrollbarMinHeight == scrollbarMinHeight &&
        other.scrollbarUnhoverAlpha == scrollbarUnhoverAlpha &&
        other.scrollbarHoverAlpha == scrollbarHoverAlpha &&
        other.contextMenuWidth == contextMenuWidth &&
        other.contextMenuRowHeight == contextMenuRowHeight &&
        other.contextMenuRowRadius == contextMenuRowRadius &&
        other.dynamicSeedSnapOnDesktop == dynamicSeedSnapOnDesktop &&
        other.bottomSheetDisallowed == bottomSheetDisallowed;
  }

  @override
  int get hashCode => Object.hash(
    hoverAlpha,
    pressAlpha,
    rippleEnabled,
    hoverBounceEnabled,
    scrollbarThickness,
    scrollbarMinHeight,
    scrollbarUnhoverAlpha,
    scrollbarHoverAlpha,
    contextMenuWidth,
    contextMenuRowHeight,
    contextMenuRowRadius,
    dynamicSeedSnapOnDesktop,
    bottomSheetDisallowed,
  );
}

/// Returns true when [platform] is a desktop pointer-first OS.
bool _isDesktopPointerPlatform([TargetPlatform? platform]) {
  final target = platform ?? defaultTargetPlatform;
  return switch (target) {
    TargetPlatform.macOS ||
    TargetPlatform.windows ||
    TargetPlatform.linux => true,
    TargetPlatform.android ||
    TargetPlatform.iOS ||
    TargetPlatform.fuchsia => false,
  };
}

/// Scopes desktop-native interaction rules (`patterns.desktop_instant_feel`):
/// - Strips Material ripple via [NoSplash.splashFactory] when active and
///   `tokens.rippleEnabled == false`.
/// - Exposes instant dynamic-seed snapping (`themeSeedTransitionDuration`) and
///   `bottomSheetDisallowed` guards for downstream adaptive surfaces.
class VenireDesktopFeelScope extends StatelessWidget {
  const VenireDesktopFeelScope({
    super.key,
    required this.child,
    this.enabled,
    this.tokens = const VenireDesktopFeelTokens.defaults(),
  });

  /// Explicit override; when null, automatically enabled on desktop platforms.
  final bool? enabled;
  final VenireDesktopFeelTokens tokens;
  final Widget child;

  static _VenireDesktopFeelData? maybeOf(BuildContext context) {
    return context
        .dependOnInheritedWidgetOfExactType<_VenireDesktopFeelInherited>()
        ?.data;
  }

  static bool isActive(BuildContext context) {
    final scoped = maybeOf(context);
    if (scoped != null) return scoped.enabled;
    return _isDesktopPointerPlatform(Theme.of(context).platform);
  }

  static VenireDesktopFeelTokens tokensOf(BuildContext context) {
    return VenireDesktopFeelTokens.of(context);
  }

  /// True when desktop dynamic-color seed changes should snap in a single frame
  /// instead of running a full-window color interpolation.
  static bool shouldSnapDynamicSeed(BuildContext context) {
    return isActive(context) && tokensOf(context).dynamicSeedSnapOnDesktop;
  }

  /// Resolves the theme-seed transition duration: [Duration.zero] on desktop
  /// when single-frame snap is enabled, otherwise [fallback].
  static Duration themeSeedTransitionDuration(
    BuildContext context, {
    required Duration fallback,
  }) {
    if (shouldSnapDynamicSeed(context)) {
      return Duration.zero;
    }
    return fallback;
  }

  /// True when BottomSheets must be routed to anchored popovers instead.
  static bool isBottomSheetDisallowed(BuildContext context) {
    return isActive(context) && tokensOf(context).bottomSheetDisallowed;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final active = enabled ?? _isDesktopPointerPlatform(theme.platform);
    final data = _VenireDesktopFeelData(enabled: active, tokens: tokens);

    Widget content = _VenireDesktopFeelInherited(data: data, child: child);
    if (active && !tokens.rippleEnabled) {
      content = Theme(
        data: theme.copyWith(
          splashFactory: NoSplash.splashFactory,
          splashColor: Colors.transparent,
          highlightColor: Colors.transparent,
          hoverColor: Colors.transparent,
        ),
        child: content,
      );
    }
    return content;
  }
}

@immutable
class _VenireDesktopFeelData {
  const _VenireDesktopFeelData({required this.enabled, required this.tokens});

  final bool enabled;
  final VenireDesktopFeelTokens tokens;

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is _VenireDesktopFeelData &&
        other.enabled == enabled &&
        other.tokens == tokens;
  }

  @override
  int get hashCode => Object.hash(enabled, tokens);
}

class _VenireDesktopFeelInherited extends InheritedWidget {
  const _VenireDesktopFeelInherited({required this.data, required super.child});

  final _VenireDesktopFeelData data;

  @override
  bool updateShouldNotify(_VenireDesktopFeelInherited oldWidget) =>
      oldWidget.data != data;
}

/// Instant painted desktop state layer (`components.desktop_interaction_layer`):
/// - Zero Material ripple, zero hover bounce, zero layout shift.
/// - Instantly paints hover (`0.08`) and press (`0.12`) overlays using a
///   [ShapeBorder] (defaults to superellipse [VenireShapes.cardShape]).
/// - Supports [expandInsets] so cover cards with edge-hugging text can paint
///   their state layer outward without clipping text or altering layout bounds.
class VenireDesktopStateLayer extends StatefulWidget {
  const VenireDesktopStateLayer({
    super.key,
    required this.child,
    this.onTap,
    this.onSecondaryTapUp,
    this.onLongPress,
    this.enabled = true,
    this.selected = false,
    this.shape = VenireShapes.cardShape,
    this.expandInsets = EdgeInsets.zero,
    this.tintColor,
    this.hoverAlpha,
    this.pressAlpha,
    this.selectedAlpha = 0.12,
    this.paintForeground = false,
    this.cursor,
    this.focusNode,
    this.autofocus = false,
    this.semanticsLabel,
    this.onHoverChanged,
    this.onPressedChanged,
  });

  final Widget child;
  final VoidCallback? onTap;
  final GestureTapUpCallback? onSecondaryTapUp;
  final VoidCallback? onLongPress;
  final bool enabled;
  final bool selected;
  final ShapeBorder shape;

  /// Outward expansion for the painted state layer without clipping [child].
  final EdgeInsets expandInsets;

  /// Overlay tint color; defaults to `Theme.of(context).colorScheme.onSurface`.
  final Color? tintColor;
  final double? hoverAlpha;
  final double? pressAlpha;
  final double selectedAlpha;

  /// When true, paints the state layer over [child] (useful for cover art).
  final bool paintForeground;
  final MouseCursor? cursor;
  final FocusNode? focusNode;
  final bool autofocus;
  final String? semanticsLabel;
  final ValueChanged<bool>? onHoverChanged;
  final ValueChanged<bool>? onPressedChanged;

  @override
  State<VenireDesktopStateLayer> createState() =>
      _VenireDesktopStateLayerState();
}

class _VenireDesktopStateLayerState extends State<VenireDesktopStateLayer> {
  bool _hovered = false;
  bool _pressed = false;
  bool _focused = false;

  bool get _interactive =>
      widget.enabled &&
      (widget.onTap != null ||
          widget.onSecondaryTapUp != null ||
          widget.onLongPress != null);

  void _setHovered(bool value) {
    if (_hovered == value) return;
    setState(() => _hovered = value);
    widget.onHoverChanged?.call(value);
  }

  void _setPressed(bool value) {
    if (_pressed == value) return;
    setState(() => _pressed = value);
    widget.onPressedChanged?.call(value);
  }

  void _setFocused(bool value) {
    if (_focused == value) return;
    setState(() => _focused = value);
  }

  @override
  void didUpdateWidget(covariant VenireDesktopStateLayer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!_interactive && (_hovered || _pressed)) {
      _hovered = false;
      _pressed = false;
    }
  }

  double _resolveAlpha(VenireDesktopFeelTokens tokens) {
    if (!widget.enabled) return 0.0;
    final hover = widget.hoverAlpha ?? tokens.hoverAlpha;
    final press = widget.pressAlpha ?? tokens.pressAlpha;
    if (_pressed) return press;
    if (_hovered) return hover;
    if (_focused) return hover;
    if (widget.selected) return widget.selectedAlpha;
    return 0.0;
  }

  @override
  Widget build(BuildContext context) {
    final tokens = VenireDesktopFeelScope.tokensOf(context);
    final scheme = Theme.of(context).colorScheme;
    final alpha = _resolveAlpha(tokens);
    final baseTint = widget.tintColor ?? scheme.onSurface;
    final overlayColor = alpha > 0
        ? baseTint.withValues(alpha: alpha)
        : Colors.transparent;
    final painter = _VenireExpandedShapeStatePainter(
      color: overlayColor,
      shape: widget.shape,
      expandInsets: widget.expandInsets,
      textDirection: Directionality.maybeOf(context),
    );

    final painted = CustomPaint(
      painter: widget.paintForeground ? null : painter,
      foregroundPainter: widget.paintForeground ? painter : null,
      child: widget.child,
    );

    final effectiveCursor =
        widget.cursor ??
        (_interactive ? SystemMouseCursors.click : MouseCursor.defer);

    return Semantics(
      button: widget.onTap != null,
      enabled: widget.enabled,
      selected: widget.selected,
      label: widget.semanticsLabel,
      child: FocusableActionDetector(
        enabled: _interactive,
        focusNode: widget.focusNode,
        autofocus: widget.autofocus,
        mouseCursor: effectiveCursor,
        onShowFocusHighlight: (focused) => _setFocused(focused),
        shortcuts: widget.onTap != null
            ? const <ShortcutActivator, Intent>{
                SingleActivator(LogicalKeyboardKey.enter): ActivateIntent(),
                SingleActivator(LogicalKeyboardKey.space): ActivateIntent(),
              }
            : null,
        actions: widget.onTap != null
            ? <Type, Action<Intent>>{
                ActivateIntent: CallbackAction<ActivateIntent>(
                  onInvoke: (_) {
                    widget.onTap?.call();
                    return null;
                  },
                ),
              }
            : null,
        child: MouseRegion(
          cursor: effectiveCursor,
          onEnter: _interactive
              ? (event) {
                  if (event.kind != PointerDeviceKind.touch) {
                    _setHovered(true);
                  }
                }
              : null,
          onExit: _interactive ? (_) => _setHovered(false) : null,
          child: Listener(
            behavior: HitTestBehavior.translucent,
            onPointerDown: _interactive
                ? (event) {
                    if (event.kind != PointerDeviceKind.mouse ||
                        (event.buttons & kPrimaryMouseButton) != 0) {
                      _setPressed(true);
                    }
                  }
                : null,
            onPointerUp: _interactive ? (_) => _setPressed(false) : null,
            onPointerCancel: _interactive ? (_) => _setPressed(false) : null,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: _interactive ? widget.onTap : null,
              onSecondaryTapUp: _interactive ? widget.onSecondaryTapUp : null,
              onLongPress: _interactive ? widget.onLongPress : null,
              child: painted,
            ),
          ),
        ),
      ),
    );
  }
}

class _VenireExpandedShapeStatePainter extends CustomPainter {
  const _VenireExpandedShapeStatePainter({
    required this.color,
    required this.shape,
    required this.expandInsets,
    required this.textDirection,
  });

  final Color color;
  final ShapeBorder shape;
  final EdgeInsets expandInsets;
  final TextDirection? textDirection;

  @override
  void paint(Canvas canvas, Size size) {
    if (color.a <= 0 || size.isEmpty) return;
    final rect = Rect.fromLTRB(
      -expandInsets.left,
      -expandInsets.top,
      size.width + expandInsets.right,
      size.height + expandInsets.bottom,
    );
    final path = shape.getOuterPath(rect, textDirection: textDirection);
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.fill
      ..isAntiAlias = true;
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant _VenireExpandedShapeStatePainter oldDelegate) {
    return oldDelegate.color != color ||
        oldDelegate.shape != shape ||
        oldDelegate.expandInsets != expandInsets ||
        oldDelegate.textDirection != textDirection;
  }
}

/// Always-visible 8dp capsule desktop scrollbar (`tokens.desktop_feel`):
/// - Fixed 8dp thickness, 32dp minimum thumb length, full capsule radius.
/// - Instant opacity toggle between `0.25` (resting) and `0.50` (hovered),
///   avoiding fade-in/fade-out lag on desktop scroll views.
class VenireDesktopScrollbar extends StatefulWidget {
  const VenireDesktopScrollbar({
    super.key,
    required this.child,
    this.controller,
    this.thumbColor,
    this.interactive = true,
    this.scrollbarOrientation,
    this.notificationPredicate = defaultScrollNotificationPredicate,
  });

  final Widget child;
  final ScrollController? controller;
  final Color? thumbColor;
  final bool interactive;
  final ScrollbarOrientation? scrollbarOrientation;
  final ScrollNotificationPredicate notificationPredicate;

  @override
  State<VenireDesktopScrollbar> createState() => _VenireDesktopScrollbarState();
}

class _VenireDesktopScrollbarState extends State<VenireDesktopScrollbar> {
  bool _hovered = false;

  void _setHovered(bool value) {
    if (_hovered == value) return;
    setState(() => _hovered = value);
  }

  @override
  Widget build(BuildContext context) {
    final tokens = VenireDesktopFeelScope.tokensOf(context);
    final scheme = Theme.of(context).colorScheme;
    final baseColor = widget.thumbColor ?? scheme.onSurface;
    final alpha = _hovered
        ? tokens.scrollbarHoverAlpha
        : tokens.scrollbarUnhoverAlpha;

    return MouseRegion(
      opaque: false,
      onEnter: (event) {
        if (event.kind != PointerDeviceKind.touch) {
          _setHovered(true);
        }
      },
      onExit: (_) => _setHovered(false),
      child: RawScrollbar(
        controller: widget.controller,
        thumbVisibility: true,
        interactive: widget.interactive,
        thickness: tokens.scrollbarThickness,
        minThumbLength: tokens.scrollbarMinHeight,
        radius: const Radius.circular(VenireShapes.full),
        fadeDuration: Duration.zero,
        timeToFade: Duration.zero,
        thumbColor: baseColor.withValues(alpha: alpha),
        scrollbarOrientation: widget.scrollbarOrientation,
        notificationPredicate: widget.notificationPredicate,
        child: widget.child,
      ),
    );
  }
}
