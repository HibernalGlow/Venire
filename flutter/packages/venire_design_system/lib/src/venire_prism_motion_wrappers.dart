import 'package:flutter/material.dart';
import 'package:material_ui/material_ui.dart' as mui;
import 'package:prism_ui/card_surface.dart' as prism_card_surface;
import 'package:prism_ui/color.dart';
import 'package:prism_ui/dialog.dart' as prism_dialog;
import 'package:prism_ui/goo.dart' as prism_goo;
import 'package:prism_ui/icons/animated_glyph.dart' as prism_animated_glyph;
import 'package:prism_ui/icons/icons.dart' as prism_icons;
import 'package:prism_ui/keyed_animated_list.dart' as prism_keyed_list;
import 'package:prism_ui/l10n.dart' as prism_l10n;
import 'package:prism_ui/navigation_dock.dart' as prism_dock;
import 'package:prism_ui/press_surface.dart' as prism_press_surface;
import 'package:prism_ui/prism_list.dart' show SliverPrismList;
import 'package:prism_ui/surface.dart' as prism_surface;
import 'package:prism_ui/theme_cross_fade.dart' as prism_cross_fade;
import 'package:prism_ui/theme_data.dart' as prism_theme;

import 'expressive_motion.dart';
import 'expressive_shapes.dart';
import 'venire_motion_tier.dart';
import 'venire_prism_bridge.dart';

/// Mounts FlClash [prism_dock.ElasticPress] only on [VenireMotionTier.rich];
/// passes [child] straight through on lower tiers so zero spring controllers
/// are allocated.
class VenireElasticPress extends StatelessWidget {
  static const ButtonStyle buttonStyle = ButtonStyle(
    splashFactory: NoSplash.splashFactory,
    overlayColor: WidgetStateProperty<Color?>.fromMap(
      <WidgetStatesConstraint, Color?>{
        WidgetState.pressed: Colors.transparent,
      },
    ),
  );

  static const mui.ButtonStyle materialUiButtonStyle = mui.ButtonStyle(
    splashFactory: mui.NoSplash.splashFactory,
    overlayColor: WidgetStateProperty<Color?>.fromMap(
      <WidgetStatesConstraint, Color?>{
        WidgetState.pressed: Colors.transparent,
      },
    ),
  );

  const VenireElasticPress({
    super.key,
    this.enabled = true,
    this.pullPastEdges = false,
    this.maxGrowth = 16.0,
    this.maxPull,
    this.panelOf,
    required this.child,
  });

  final bool enabled;
  final bool pullPastEdges;
  final double maxGrowth;
  final double? maxPull;
  final Rect Function(RenderBox box)? panelOf;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (!enabled || !context.venireMotionTier.enableElasticPress) {
      return child;
    }
    return prism_dock.ElasticPress(
      enabled: true,
      pullPastEdges: pullPastEdges,
      maxGrowth: maxGrowth,
      maxPull: maxPull,
      panelOf: panelOf,
      child: child,
    );
  }
}

/// Mounts FlClash [prism_dock.ElasticHover] only on [VenireMotionTier.rich].
class VenireElasticHover extends StatelessWidget {
  const VenireElasticHover({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (!context.venireMotionTier.enableElasticPress) {
      return child;
    }
    return prism_dock.ElasticHover(child: child);
  }
}

/// Mounts FlClash [prism_dock.ElasticButton] only on [VenireMotionTier.rich].
class VenireElasticButton extends StatelessWidget {
  const VenireElasticButton({
    super.key,
    this.enabled = true,
    required this.child,
  });

  final bool enabled;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (!enabled || !context.venireMotionTier.enableElasticPress) {
      return child;
    }
    return VenirePrismThemeBridge.ensure(
      context,
      child: prism_dock.ElasticButton(enabled: true, child: child),
    );
  }
}

class _VenireGooFallbackScope extends InheritedWidget {
  const _VenireGooFallbackScope({
    required this.color,
    required this.shadows,
    required super.child,
  });

  final Color color;
  final List<BoxShadow> shadows;

  static _VenireGooFallbackScope? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<_VenireGooFallbackScope>();

  @override
  bool updateShouldNotify(covariant _VenireGooFallbackScope oldWidget) =>
      color != oldWidget.color || shadows != oldWidget.shadows;
}

/// Mounts FlClash [prism_goo.GooSurface] on [VenireMotionTier.rich]; on lower
/// tiers avoids metaball render objects and passes pill styling down to
/// [VenireGooPane].
class VenireGooSurface extends StatelessWidget {
  const VenireGooSurface({
    super.key,
    required this.color,
    this.shadows = const [],
    required this.child,
  });

  final Color color;
  final List<BoxShadow> shadows;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (context.venireMotionTier.enableGooSurface) {
      return VenirePrismThemeBridge.ensure(
        context,
        child: prism_goo.GooSurface(
          color: color,
          shadows: shadows,
          child: child,
        ),
      );
    }
    return _VenireGooFallbackScope(
      color: color,
      shadows: shadows,
      child: child,
    );
  }
}

/// Mounts FlClash [prism_goo.GooPane] on [VenireMotionTier.rich]; on lower tiers
/// draws a lightweight pill surface without metaball tracking.
class VenireGooPane extends StatelessWidget {
  const VenireGooPane({super.key, this.child});

  final Widget? child;

  @override
  Widget build(BuildContext context) {
    if (context.venireMotionTier.enableGooSurface) {
      return prism_goo.GooPane(child: child);
    }
    final scope = _VenireGooFallbackScope.maybeOf(context);
    if (scope == null) {
      return child ?? const SizedBox.shrink();
    }
    return DecoratedBox(
      decoration: ShapeDecoration(
        color: scope.color,
        shape: VenireShapes.pillShape,
        shadows: scope.shadows,
      ),
      child: child,
    );
  }
}

/// Mounts FlClash [prism_cross_fade.ThemeCrossFade] only on
/// [VenireMotionTier.rich], skipping `RepaintBoundary` capture and offscreen
/// `ui.Image` allocation on lower tiers.
class VenireThemeCrossFade extends StatelessWidget {
  const VenireThemeCrossFade({
    super.key,
    this.duration = prism_theme.kThemeAnimationDuration,
    required this.child,
  });

  final Duration duration;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (!context.venireMotionTier.enableThemeCrossFade) {
      return child;
    }
    return VenirePrismThemeBridge.ensure(
      context,
      child: prism_cross_fade.ThemeCrossFade(duration: duration, child: child),
    );
  }
}

/// Tier-gated facade for FlClash [prism_press_surface.PressSurface].
///
/// - `rich`: full sparkle fragment shader and press animations.
/// - `standard` / `reduced`: downgrades `PressLook.ink` to `PressLook.tint` so
///   the sparkle fragment shader is never loaded.
/// - `off`: renders a zero-controller stateless container.
class VenirePressSurface extends StatelessWidget {
  const VenirePressSurface({
    super.key,
    required this.fill,
    required this.shape,
    this.look = prism_card_surface.PressLook.ink,
    this.side = BorderSide.none,
    this.ringColor,
    this.ringStandsOff = false,
    this.foreground,
    this.inkColor,
    this.iconSize,
    this.textStyle,
    this.padding = EdgeInsets.zero,
    this.minimum = const BoxConstraints(),
    this.tapTarget = Size.zero,
    this.onPressed,
    this.inert = false,
    this.selected = false,
    this.statesController,
    this.reportsHover = false,
    this.showsHover = true,
    this.onKeyEvent,
    this.childFills = false,
    this.clipsChild = false,
    required this.child,
  });

  final Color fill;
  final OutlinedBorder shape;
  final prism_card_surface.PressLook look;
  final BorderSide side;
  final Color? ringColor;
  final bool ringStandsOff;
  final Color? foreground;
  final Color? inkColor;
  final double? iconSize;
  final TextStyle? textStyle;
  final EdgeInsets padding;
  final BoxConstraints minimum;
  final Size tapTarget;
  final VoidCallback? onPressed;
  final bool inert;
  final bool selected;
  final WidgetStatesController? statesController;
  final bool reportsHover;
  final bool showsHover;
  final FocusOnKeyEventCallback? onKeyEvent;
  final bool childFills;
  final bool clipsChild;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final tier = context.venireMotionTier;
    if (tier.isOff) {
      Widget content = Padding(padding: padding, child: child);
      if (foreground != null) {
        content = IconTheme.merge(
          data: IconThemeData(color: foreground, size: iconSize),
          child: DefaultTextStyle.merge(
            style: (textStyle ?? const TextStyle()).copyWith(
              color: foreground,
            ),
            child: content,
          ),
        );
      }
      final box = ConstrainedBox(
        constraints: minimum,
        child: DecoratedBox(
          decoration: ShapeDecoration(
            color: fill,
            shape: shape.copyWith(side: side),
          ),
          child: clipsChild
              ? ClipPath(
                  clipper: ShapeBorderClipper(shape: shape),
                  child: content,
                )
              : content,
        ),
      );
      if (inert || onPressed == null) {
        return box;
      }
      return GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onPressed,
        child: box,
      );
    }

    final effectiveLook =
        !tier.enableSparkleShader && look == prism_card_surface.PressLook.ink
        ? prism_card_surface.PressLook.tint
        : look;

    return VenirePrismThemeBridge.ensure(
      context,
      child: prism_press_surface.PressSurface(
        fill: fill,
        shape: shape,
        look: effectiveLook,
        side: side,
        ringColor: ringColor,
        ringStandsOff: ringStandsOff,
        foreground: foreground,
        inkColor: inkColor,
        iconSize: iconSize,
        textStyle: textStyle,
        padding: padding,
        minimum: minimum,
        tapTarget: tapTarget,
        onPressed: onPressed,
        inert: inert,
        selected: selected,
        statesController: statesController,
        reportsHover: reportsHover,
        showsHover: showsHover,
        onKeyEvent: onKeyEvent,
        childFills: childFills,
        clipsChild: clipsChild,
        child: child,
      ),
    );
  }
}

/// Mounts FlClash [prism_animated_glyph.AnimatedGlyph] on [VenireMotionTier.rich];
/// renders a static [prism_icons.GlyphIcon] on lower tiers to avoid per-icon
/// animation controllers.
class VenireAnimatedGlyph extends StatelessWidget {
  const VenireAnimatedGlyph({
    super.key,
    required this.glyph,
    required this.filled,
  });

  final prism_icons.Glyph glyph;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    if (context.venireMotionTier.enableAnimatedGlyphs) {
      return prism_animated_glyph.AnimatedGlyph(glyph: glyph, filled: filled);
    }
    return prism_icons.GlyphIcon(glyph, fill: filled ? 1.0 : 0.0);
  }
}

/// Mounts FlClash [prism_keyed_list.KeyedAnimatedList] on `standard`/`rich`;
/// falls back to a standard [ListView] on `off`/`reduced` without diff tickers.
class VenireKeyedAnimatedList<T> extends StatelessWidget {
  const VenireKeyedAnimatedList({
    super.key,
    required this.items,
    required this.keyOf,
    required this.itemBuilder,
    this.separator,
    this.controller,
    this.padding,
    this.estimatedItemExtent = SliverPrismList.defaultEstimatedItemExtent,
    this.duration = const Duration(milliseconds: 300),
    this.scrollCacheExtent,
  });

  final List<T> items;
  final Object Function(T item) keyOf;
  final Widget Function(BuildContext context, T item) itemBuilder;
  final Widget? separator;
  final ScrollController? controller;
  final EdgeInsetsGeometry? padding;
  final double estimatedItemExtent;
  final Duration duration;
  final ScrollCacheExtent? scrollCacheExtent;

  @override
  Widget build(BuildContext context) {
    final tier = context.venireMotionTier;
    if (tier.enableListDiffMotion) {
      return prism_keyed_list.KeyedAnimatedList<T>(
        items: items,
        keyOf: keyOf,
        itemBuilder: itemBuilder,
        separator: separator,
        controller: controller,
        padding: padding,
        estimatedItemExtent: estimatedItemExtent,
        duration: tier.resolveDuration(duration),
        scrollCacheExtent: scrollCacheExtent,
      );
    }

    if (separator != null) {
      return ListView.separated(
        controller: controller,
        padding: padding,
        itemCount: items.length,
        itemBuilder: (context, index) => KeyedSubtree(
          key: ValueKey<Object>(keyOf(items[index])),
          child: itemBuilder(context, items[index]),
        ),
        separatorBuilder: (_, _) => separator!,
      );
    }

    return ListView.builder(
      controller: controller,
      padding: padding,
      itemCount: items.length,
      itemBuilder: (context, index) => KeyedSubtree(
        key: ValueKey<Object>(keyOf(items[index])),
        child: itemBuilder(context, items[index]),
      ),
    );
  }
}

class _VenireFloatingAlertRoute<T> extends PopupRoute<T>
    with prism_dialog.AlertMotionRouteMixin<T>, prism_dialog.AlertHostRoute<T> {
  _VenireFloatingAlertRoute({
    required this.barrierColor,
    required this.barrierDismissible,
    required this.barrierLabel,
    required this.prismScheme,
    required this.builder,
  });

  @override
  final Color barrierColor;

  @override
  final bool barrierDismissible;

  @override
  final String? barrierLabel;

  final prism_theme.ColorScheme prismScheme;
  final WidgetBuilder builder;

  @override
  Widget buildModalBarrier() =>
      VenirePrismThemeBridge(child: super.buildModalBarrier());

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) {
    return VenirePrismThemeBridge(
      child: prism_surface.SurfaceScope(
        level: prism_surface.SurfaceLevel.floatingOf(prismScheme),
        child: Semantics(
          scopesRoute: true,
          explicitChildNodes: true,
          child: SafeArea(child: Builder(builder: builder)),
        ),
      ),
    );
  }
}

/// Presents a FlClash spring-animated floating dialog on `standard`/`rich`, or
/// a lightweight/instant dialog on `reduced`/`off`.
Future<T?> showVenireFloatingDialog<T>({
  required BuildContext context,
  required Widget child,
  bool dismissible = true,
}) {
  final tier = VenireMotionScope.of(context);
  final prismScheme = VenirePrismThemeBridge.adapt(
    Theme.of(context),
  ).colorScheme;
  final barrierLabel = dismissible
      ? (Localizations.of<prism_l10n.UiLocalizations>(
              context,
              prism_l10n.UiLocalizations,
            )?.close ??
            MaterialLocalizations.of(context).modalBarrierDismissLabel)
      : null;

  if (tier.enableSpringPhysics) {
    return Navigator.of(context).push<T>(
      _VenireFloatingAlertRoute<T>(
        barrierColor: prismScheme.alertScrim,
        barrierDismissible: dismissible,
        barrierLabel: barrierLabel,
        prismScheme: prismScheme,
        builder: (_) => child,
      ),
    );
  }

  return showGeneralDialog<T>(
    context: context,
    barrierDismissible: dismissible,
    barrierLabel: barrierLabel,
    barrierColor: prismScheme.alertScrim,
    transitionDuration: tier.resolveDuration(VenireMotion.fastEffects),
    pageBuilder: (dialogContext, _, _) => VenirePrismThemeBridge(
      child: prism_surface.SurfaceScope(
        level: prism_surface.SurfaceLevel.floatingOf(prismScheme),
        child: SafeArea(child: child),
      ),
    ),
    transitionBuilder: tier.isOff
        ? (_, _, _, page) => page
        : (_, animation, _, page) =>
              FadeTransition(opacity: animation, child: page),
  );
}
