import 'package:flutter/material.dart';

import '../../icons.dart';
import '../desktop/venire_desktop_feel.dart';
import '../expressive_shapes.dart';
import '../motion/venire_motion_role.dart';

/// Presentation mode for [VenireTactileDockCluster] (`components.tactile_dock_cluster`).
enum VenireTactileDockMode {
  /// Automatically resolves by breakpoint (`< 640dp` -> [compactFloating],
  /// `>= 640dp` -> [railDocked], `>= 960dp` -> [sidebarDocked]).
  auto,

  /// Phone compact unboxed tactile cluster: 3-4 independent geometric blocks
  /// floating above the bottom navigation bar with no enclosing outer capsule.
  compactFloating,

  /// Tablet NavigationRail bottom slot: compact vertical stack using desktop
  /// state layers without floating over content.
  railDocked,

  /// Desktop Sidebar bottom slot: docked horizontal cluster using
  /// [VenireDesktopStateLayer] without floating over content.
  sidebarDocked,
}

/// Action descriptor for an individual geometric block in [VenireTactileDockCluster].
@immutable
class VenireTactileDockAction {
  const VenireTactileDockAction({
    this.key,
    required this.icon,
    required this.tooltip,
    required this.onPressed,
    this.glyph,
    this.active = false,
  });

  final Key? key;
  final IconData icon;
  final Glyph? glyph;
  final String tooltip;
  final VoidCallback? onPressed;
  final bool active;
}

/// Unboxed tactile floating dock cluster & cross-device sidebar dock
/// (`components.tactile_dock_cluster` / `patterns.unboxed_tactile_cluster`).
///
/// - Renders nothing when [active] is false (no dead placeholder bar).
/// - On Compact touch screens, renders 3-4 independent geometric blocks
///   (auxiliary circle, rounded live thumbnail, primary squircle, optional
///   secondary rounded square) with no outer capsule wrapper and no redundant
///   scrolling text marquee.
/// - On Tablet/Desktop widths, collapses into a NavigationRail or Sidebar
///   bottom slot backed by [VenireDesktopStateLayer].
class VenireTactileDockCluster extends StatelessWidget {
  const VenireTactileDockCluster({
    super.key,
    required this.primaryAction,
    required this.thumbnail,
    this.active = true,
    this.leadingAction,
    this.trailingAction,
    this.onThumbnailTap,
    this.thumbnailTooltip,
    this.sidebarTitle,
    this.sidebarSubtitle,
    this.mode = VenireTactileDockMode.auto,
    this.railBreakpoint = 640.0,
    this.sidebarBreakpoint = 960.0,
  });

  final bool active;
  final VenireTactileDockAction primaryAction;
  final Widget thumbnail;
  final VenireTactileDockAction? leadingAction;
  final VenireTactileDockAction? trailingAction;
  final VoidCallback? onThumbnailTap;
  final String? thumbnailTooltip;

  /// Optional concise static labels shown only in [VenireTactileDockMode.sidebarDocked].
  final String? sidebarTitle;
  final String? sidebarSubtitle;

  final VenireTactileDockMode mode;
  final double railBreakpoint;
  final double sidebarBreakpoint;

  VenireTactileDockMode resolveMode(BuildContext context) {
    if (mode != VenireTactileDockMode.auto) return mode;
    final width = MediaQuery.sizeOf(context).width;
    if (width >= sidebarBreakpoint) return VenireTactileDockMode.sidebarDocked;
    if (width >= railBreakpoint) return VenireTactileDockMode.railDocked;
    return VenireTactileDockMode.compactFloating;
  }

  @override
  Widget build(BuildContext context) {
    if (!active) return const SizedBox.shrink();
    final resolved = resolveMode(context);
    return switch (resolved) {
      VenireTactileDockMode.compactFloating => _CompactFloatingCluster(
        leadingAction: leadingAction,
        thumbnail: thumbnail,
        onThumbnailTap: onThumbnailTap,
        thumbnailTooltip: thumbnailTooltip,
        primaryAction: primaryAction,
        trailingAction: trailingAction,
      ),
      VenireTactileDockMode.railDocked => _RailDockedCluster(
        leadingAction: leadingAction,
        thumbnail: thumbnail,
        onThumbnailTap: onThumbnailTap,
        thumbnailTooltip: thumbnailTooltip,
        primaryAction: primaryAction,
      ),
      VenireTactileDockMode.sidebarDocked => _SidebarDockedCluster(
        leadingAction: leadingAction,
        thumbnail: thumbnail,
        onThumbnailTap: onThumbnailTap,
        thumbnailTooltip: thumbnailTooltip,
        primaryAction: primaryAction,
        trailingAction: trailingAction,
        title: sidebarTitle,
        subtitle: sidebarSubtitle,
      ),
      VenireTactileDockMode.auto => const SizedBox.shrink(),
    };
  }
}

class _CompactFloatingCluster extends StatelessWidget {
  const _CompactFloatingCluster({
    required this.leadingAction,
    required this.thumbnail,
    required this.onThumbnailTap,
    required this.thumbnailTooltip,
    required this.primaryAction,
    required this.trailingAction,
  });

  final VenireTactileDockAction? leadingAction;
  final Widget thumbnail;
  final VoidCallback? onThumbnailTap;
  final String? thumbnailTooltip;
  final VenireTactileDockAction primaryAction;
  final VenireTactileDockAction? trailingAction;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final auxBg = scheme.surfaceContainerHigh;
    final auxFg = scheme.onSurface;
    final primaryBg = scheme.primaryContainer;
    final primaryFg = scheme.onPrimaryContainer;

    return Row(
      key: const ValueKey('venire_tactile_dock_compact'),
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        if (leadingAction != null) ...[
          _TactilePieceButton(
            action: leadingAction!,
            size: const Size(48, 48),
            shape: VenireShapes.pillShape,
            backgroundColor: auxBg,
            foregroundColor: auxFg,
          ),
          const SizedBox(width: 8),
        ],
        _TactileThumbnailBlock(
          thumbnail: thumbnail,
          size: const Size(86, 48),
          radius: VenireShapes.medium,
          onTap: onThumbnailTap,
          tooltip: thumbnailTooltip,
        ),
        const SizedBox(width: 8),
        _TactilePieceButton(
          action: primaryAction,
          size: const Size(52, 52),
          shape: VenireShapes.cardShape,
          backgroundColor: primaryBg,
          foregroundColor: primaryFg,
          iconSize: 24,
        ),
        if (trailingAction != null) ...[
          const SizedBox(width: 8),
          _TactilePieceButton(
            action: trailingAction!,
            size: const Size(48, 48),
            shape: VenireShapes.cardShape,
            backgroundColor: auxBg,
            foregroundColor: auxFg,
          ),
        ],
      ],
    );
  }
}

class _RailDockedCluster extends StatelessWidget {
  const _RailDockedCluster({
    required this.leadingAction,
    required this.thumbnail,
    required this.onThumbnailTap,
    required this.thumbnailTooltip,
    required this.primaryAction,
  });

  final VenireTactileDockAction? leadingAction;
  final Widget thumbnail;
  final VoidCallback? onThumbnailTap;
  final String? thumbnailTooltip;
  final VenireTactileDockAction primaryAction;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      key: const ValueKey('venire_tactile_dock_rail'),
      mainAxisSize: MainAxisSize.min,
      children: [
        _DesktopDockedThumbnail(
          thumbnail: thumbnail,
          size: const Size(48, 48),
          radius: VenireShapes.medium,
          onTap: onThumbnailTap,
          tooltip: thumbnailTooltip,
        ),
        const SizedBox(height: 8),
        _DesktopDockedActionButton(
          action: primaryAction,
          size: const Size(44, 44),
          shape: VenireShapes.cardShape,
          backgroundColor: scheme.primaryContainer,
          foregroundColor: scheme.onPrimaryContainer,
        ),
        if (leadingAction != null) ...[
          const SizedBox(height: 6),
          _DesktopDockedActionButton(
            action: leadingAction!,
            size: const Size(44, 44),
            shape: VenireShapes.pillShape,
            backgroundColor: Colors.transparent,
            foregroundColor: scheme.onSurfaceVariant,
          ),
        ],
      ],
    );
  }
}

class _SidebarDockedCluster extends StatelessWidget {
  const _SidebarDockedCluster({
    required this.leadingAction,
    required this.thumbnail,
    required this.onThumbnailTap,
    required this.thumbnailTooltip,
    required this.primaryAction,
    required this.trailingAction,
    required this.title,
    required this.subtitle,
  });

  final VenireTactileDockAction? leadingAction;
  final Widget thumbnail;
  final VoidCallback? onThumbnailTap;
  final String? thumbnailTooltip;
  final VenireTactileDockAction primaryAction;
  final VenireTactileDockAction? trailingAction;
  final String? title;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      key: const ValueKey('venire_tactile_dock_sidebar'),
      padding: const EdgeInsets.all(8),
      decoration: ShapeDecoration(
        color: scheme.surfaceContainerHigh,
        shape: VenireShapes.cardShape,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _DesktopDockedThumbnail(
            thumbnail: thumbnail,
            size: const Size(44, 44),
            radius: VenireShapes.small,
            onTap: onThumbnailTap,
            tooltip: thumbnailTooltip,
          ),
          if (title != null || subtitle != null) ...[
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (title != null)
                    Text(
                      title!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  if (subtitle != null)
                    Text(
                      subtitle!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                ],
              ),
            ),
          ],
          const SizedBox(width: 8),
          if (leadingAction != null) ...[
            _DesktopDockedActionButton(
              action: leadingAction!,
              size: const Size(36, 36),
              shape: VenireShapes.pillShape,
              backgroundColor: Colors.transparent,
              foregroundColor: scheme.onSurfaceVariant,
              iconSize: 18,
            ),
            const SizedBox(width: 4),
          ],
          _DesktopDockedActionButton(
            action: primaryAction,
            size: const Size(38, 38),
            shape: VenireShapes.allShape(VenireShapes.medium),
            backgroundColor: scheme.primaryContainer,
            foregroundColor: scheme.onPrimaryContainer,
            iconSize: 20,
          ),
          if (trailingAction != null) ...[
            const SizedBox(width: 4),
            _DesktopDockedActionButton(
              action: trailingAction!,
              size: const Size(36, 36),
              shape: VenireShapes.allShape(VenireShapes.medium),
              backgroundColor: Colors.transparent,
              foregroundColor: scheme.onSurfaceVariant,
              iconSize: 18,
            ),
          ],
        ],
      ),
    );
  }
}

class _TactilePieceButton extends StatefulWidget {
  const _TactilePieceButton({
    required this.action,
    required this.size,
    required this.shape,
    required this.backgroundColor,
    required this.foregroundColor,
    this.iconSize = 20,
  });

  final VenireTactileDockAction action;
  final Size size;
  final OutlinedBorder shape;
  final Color backgroundColor;
  final Color foregroundColor;
  final double iconSize;

  @override
  State<_TactilePieceButton> createState() => _TactilePieceButtonState();
}

class _TactilePieceButtonState extends State<_TactilePieceButton> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final spec = VenireMotionRegistry.resolve(
      context,
      VenireMotionRole.microEffect,
    );
    final enabled = widget.action.onPressed != null;
    final scale = !enabled || !_pressed || spec.isInstant
        ? 1.0
        : 0.96;

    final iconWidget = widget.action.glyph != null
        ? GlyphIcon(
            widget.action.glyph!,
            size: widget.iconSize,
            color: widget.foregroundColor,
          )
        : VenireAutoGlyphIcon.fromIconData(
            widget.action.icon,
            size: widget.iconSize,
            color: widget.foregroundColor,
          );

    final button = Semantics(
      button: true,
      enabled: enabled,
      label: widget.action.tooltip,
      child: Tooltip(
        message: widget.action.tooltip,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: enabled ? (_) => setState(() => _pressed = true) : null,
          onTapUp: enabled ? (_) => setState(() => _pressed = false) : null,
          onTapCancel: enabled ? () => setState(() => _pressed = false) : null,
          onTap: widget.action.onPressed,
          child: AnimatedScale(
            scale: scale,
            duration: spec.duration,
            curve: spec.curve,
            child: DecoratedBox(
              key: widget.action.key,
              decoration: ShapeDecoration(
                color: enabled
                    ? widget.backgroundColor
                    : widget.backgroundColor.withValues(alpha: 0.45),
                shape: widget.shape,
              ),
              child: SizedBox(
                width: widget.size.width,
                height: widget.size.height,
                child: Center(child: iconWidget),
              ),
            ),
          ),
        ),
      ),
    );

    return button;
  }
}

class _TactileThumbnailBlock extends StatefulWidget {
  const _TactileThumbnailBlock({
    required this.thumbnail,
    required this.size,
    required this.radius,
    required this.onTap,
    required this.tooltip,
  });

  final Widget thumbnail;
  final Size size;
  final double radius;
  final VoidCallback? onTap;
  final String? tooltip;

  @override
  State<_TactileThumbnailBlock> createState() => _TactileThumbnailBlockState();
}

class _TactileThumbnailBlockState extends State<_TactileThumbnailBlock> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final spec = VenireMotionRegistry.resolve(
      context,
      VenireMotionRole.microEffect,
    );
    final enabled = widget.onTap != null;
    final scale = !enabled || !_pressed || spec.isInstant
        ? 1.0
        : 0.96;

    Widget content = AnimatedScale(
      scale: scale,
      duration: spec.duration,
      curve: spec.curve,
      child: ClipRSuperellipse(
        borderRadius: BorderRadius.circular(widget.radius),
        child: SizedBox(
          width: widget.size.width,
          height: widget.size.height,
          child: widget.thumbnail,
        ),
      ),
    );

    if (enabled) {
      content = GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: (_) => setState(() => _pressed = true),
        onTapUp: (_) => setState(() => _pressed = false),
        onTapCancel: () => setState(() => _pressed = false),
        onTap: widget.onTap,
        child: content,
      );
    }

    if (widget.tooltip != null && widget.tooltip!.isNotEmpty) {
      content = Tooltip(message: widget.tooltip!, child: content);
    }
    return Semantics(
      button: enabled,
      label: widget.tooltip,
      child: content,
    );
  }
}

class _DesktopDockedThumbnail extends StatelessWidget {
  const _DesktopDockedThumbnail({
    required this.thumbnail,
    required this.size,
    required this.radius,
    required this.onTap,
    required this.tooltip,
  });

  final Widget thumbnail;
  final Size size;
  final double radius;
  final VoidCallback? onTap;
  final String? tooltip;

  @override
  Widget build(BuildContext context) {
    final child = VenireDesktopStateLayer(
      onTap: onTap,
      shape: VenireShapes.allShape(radius),
      paintForeground: true,
      semanticsLabel: tooltip,
      child: ClipRSuperellipse(
        borderRadius: BorderRadius.circular(radius),
        child: SizedBox(
          width: size.width,
          height: size.height,
          child: thumbnail,
        ),
      ),
    );
    if (tooltip == null || tooltip!.isEmpty) return child;
    return Tooltip(message: tooltip!, child: child);
  }
}

class _DesktopDockedActionButton extends StatelessWidget {
  const _DesktopDockedActionButton({
    required this.action,
    required this.size,
    required this.shape,
    required this.backgroundColor,
    required this.foregroundColor,
    this.iconSize = 20,
  });

  final VenireTactileDockAction action;
  final Size size;
  final OutlinedBorder shape;
  final Color backgroundColor;
  final Color foregroundColor;
  final double iconSize;

  @override
  Widget build(BuildContext context) {
    final iconWidget = action.glyph != null
        ? GlyphIcon(action.glyph!, size: iconSize, color: foregroundColor)
        : VenireAutoGlyphIcon.fromIconData(
            action.icon,
            size: iconSize,
            color: foregroundColor,
          );

    return Tooltip(
      message: action.tooltip,
      child: VenireDesktopStateLayer(
        key: action.key,
        onTap: action.onPressed,
        enabled: action.onPressed != null,
        shape: shape,
        semanticsLabel: action.tooltip,
        child: DecoratedBox(
          decoration: ShapeDecoration(color: backgroundColor, shape: shape),
          child: SizedBox(
            width: size.width,
            height: size.height,
            child: Center(child: iconWidget),
          ),
        ),
      ),
    );
  }
}
