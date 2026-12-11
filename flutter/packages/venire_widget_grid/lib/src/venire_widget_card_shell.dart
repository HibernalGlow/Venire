import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

import 'card_layout_scope.dart';

/// 向子树小组件外壳自动注入 Layer 3 外观检查器触发回调（支持编辑态点击与常态右键直达）。
class VenireWidgetInspectScope extends InheritedWidget {
  const VenireWidgetInspectScope({
    super.key,
    required this.onInspect,
    required super.child,
  });

  final VoidCallback onInspect;

  static VoidCallback? maybeOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<VenireWidgetInspectScope>()
      ?.onInspect;

  @override
  bool updateShouldNotify(VenireWidgetInspectScope oldWidget) =>
      onInspect != oldWidget.onInspect;
}

/// 向子树小组件外壳注入画板级随机形状种子（用于 `shapeToken == 'random'` 时一键换形）。
class VenireWidgetShapeSeedScope extends InheritedWidget {
  const VenireWidgetShapeSeedScope({
    super.key,
    required this.shuffleSeed,
    required super.child,
  });

  final int shuffleSeed;

  static int of(BuildContext context) =>
      context
          .dependOnInheritedWidgetOfExactType<VenireWidgetShapeSeedScope>()
          ?.shuffleSeed ??
      0;

  @override
  bool updateShouldNotify(VenireWidgetShapeSeedScope oldWidget) =>
      shuffleSeed != oldWidget.shuffleSeed;
}

/// 统一的小组件容器外壳（支持 ADR-0027 Content-first Spatial Widgets 三层模型）。
///
/// - **Layer 1 · Content Surface**：支持 `card` / `tinted` / `borderless` / `transparent` /
///   `expressiveShape`（MD3E 异形裁剪）以及 `ambient`（无强制标题栏）/ `minimal` / `header`；
/// - **Layer 2 · Interaction Overlay**：编辑态下在 `ambient` / 异形 / 无边框模式下以零重排叠加层
///   悬浮展示组件元数据标题、编辑控制条、整卡拖拽句柄与右下角缩放手柄，不挤压底层展示内容；
/// - 完全向后兼容存量调用（默认 `surfaceStyle: WidgetSurfaceStyle.card`、`chromeMode: WidgetChromeMode.header`）。
class VenireWidgetCardShell extends StatelessWidget {
  const VenireWidgetCardShell({
    super.key,
    this.cardKey,
    required this.icon,
    required this.title,
    this.subtitle,
    this.badgeText,
    required this.accentRole,
    this.iconShape = M3EShapeKind.cookie7Sided,
    this.surfaceStyle = WidgetSurfaceStyle.card,
    this.chromeMode = WidgetChromeMode.header,
    this.surfaceShape,
    this.shapeToken,
    this.seedKey,
    this.isEditing = false,
    this.onCardTap,
    this.trailing,
    this.onOpenFullView,
    this.openFullViewTooltip,
    this.extraTrailing,
    this.editControls,
    this.onInspect,
    this.badgeUsesAccent = false,
    this.hideBadgeWhenEditing = true,
    this.expandBody = true,
    this.padding = const EdgeInsets.all(14),
    this.useCardLayoutScope = false,
    required this.child,
  });

  final Key? cardKey;
  final IconData icon;
  final String title;
  final String? subtitle;
  final String? badgeText;
  final WidgetAccentRole accentRole;
  final M3EShapeKind? iconShape;
  final WidgetSurfaceStyle surfaceStyle;
  final WidgetChromeMode chromeMode;
  final M3EShapeKind? surfaceShape;
  final String? shapeToken;
  final String? seedKey;
  final bool isEditing;
  final VoidCallback? onCardTap;
  final Widget? trailing;
  final VoidCallback? onOpenFullView;
  final String? openFullViewTooltip;
  final Widget? extraTrailing;
  final Widget? editControls;
  final VoidCallback? onInspect;
  final bool badgeUsesAccent;
  final bool hideBadgeWhenEditing;
  final bool expandBody;
  final EdgeInsetsGeometry padding;
  final bool useCardLayoutScope;
  final Widget child;

  /// 接入 `VenireExpressiveShapes.catalog` 全局 35 枚 M3E 形状真源。
  static List<(String token, String label, M3EShapeKind kind)>
  get expressiveShapeCatalog => [
    for (final entry in VenireExpressiveShapes.catalog)
      (entry.token, entry.label, entry.kind),
  ];

  static M3EShapeKind? resolveShapeKind(
    String? token, {
    String seedKey = '',
    int shuffleSeed = 0,
  }) => VenireExpressiveShapes.resolve(
    token,
    seedKey: seedKey,
    shuffleSeed: shuffleSeed,
  );

  static (Color bg, Color fg) resolveAccentColors(
    ColorScheme scheme,
    WidgetAccentRole role,
  ) {
    return switch (role) {
      WidgetAccentRole.primary => (
        scheme.primaryContainer,
        scheme.onPrimaryContainer,
      ),
      WidgetAccentRole.secondary => (
        scheme.secondaryContainer,
        scheme.onSecondaryContainer,
      ),
      WidgetAccentRole.tertiary => (
        scheme.tertiaryContainer,
        scheme.onTertiaryContainer,
      ),
      WidgetAccentRole.neutral => (
        scheme.surfaceContainerHighest,
        scheme.onSurfaceVariant,
      ),
    };
  }

  Widget? _resolveTrailing(ColorScheme scheme, bool effectiveEditing) {
    if (effectiveEditing && editControls != null) {
      // 编辑控件在窄卡里必须可收缩并换行，否则固定宽度会顶爆标题 Row。
      return Flexible(fit: FlexFit.loose, child: editControls!);
    }
    if (trailing != null) return trailing;
    if (extraTrailing == null && onOpenFullView == null) return null;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        ?extraTrailing,
        if (extraTrailing != null && onOpenFullView != null)
          const SizedBox(width: 4),
        if (onOpenFullView != null)
          IconButton.filledTonal(
            visualDensity: VisualDensity.compact,
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints.tightFor(width: 28, height: 28),
            style: IconButton.styleFrom(
              backgroundColor: scheme.surfaceContainerHigh,
              foregroundColor: scheme.onSurfaceVariant,
            ),
            tooltip: openFullViewTooltip,
            onPressed: onOpenFullView,
            icon: const GlyphIcon(AppGlyphs.chevronForward, size: 18),
          ),
      ],
    );
  }

  Widget _buildHeader(
    BuildContext context,
    ColorScheme scheme,
    Color accentBg,
    Color accentFg,
    M3EShapeKind? effectiveShape,
    bool effectiveEditing,
    CardLayoutScope? layoutScope,
  ) {
    final resolvedTrailing = _resolveTrailing(scheme, effectiveEditing);
    final showBadge =
        badgeText != null && (!hideBadgeWhenEditing || !effectiveEditing);

    if (chromeMode == WidgetChromeMode.minimal) {
      final minimalShape =
          effectiveShape ?? iconShape ?? M3EShapeKind.clover4Leaf;
      final isTinted = surfaceStyle == WidgetSurfaceStyle.tinted;
      Widget minimal = Row(
        children: [
          M3EShapeContainer(
            kind: minimalShape,
            width: 22,
            height: 22,
            color: isTinted ? scheme.surface.withValues(alpha: 0.72) : accentBg,
            child: Center(child: VenireAutoGlyphIcon.fromIconData(icon, size: 13, color: accentFg)),
          ),
          const SizedBox(width: 7),
          Expanded(
            child: Text(
              title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.titleSmall?.copyWith(
                color: isTinted ? accentFg : scheme.onSurface,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.2,
              ),
            ),
          ),
          if (showBadge) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
              decoration: ShapeDecoration(
                color: isTinted
                    ? scheme.surface.withValues(alpha: 0.65)
                    : accentBg,
                shape: VenireShapes.pillShape,
              ),
              child: Text(
                badgeText!,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: accentFg, fontWeight: FontWeight.w800),
              ),
            ),
            if (resolvedTrailing != null) const SizedBox(width: 6),
          ],
          ?resolvedTrailing,
        ],
      );
      if (layoutScope != null && effectiveEditing) {
        minimal = layoutScope.wrapHeader(minimal);
      }
      return minimal;
    }

    final headerShape = effectiveShape ?? iconShape;
    final iconBox = headerShape != null
        ? M3EShapeContainer(
            kind: headerShape,
            width: 32,
            height: 32,
            color: accentBg,
            child: Center(child: VenireAutoGlyphIcon.fromIconData(icon, size: 16, color: accentFg)),
          )
        : Container(
            width: 30,
            height: 30,
            decoration: ShapeDecoration(
              color: accentBg,
              shape: VenireShapes.allShape(10),
            ),
            alignment: Alignment.center,
            child: VenireAutoGlyphIcon.fromIconData(icon, size: 16, color: accentFg),
          );

    Widget header = Row(
      children: [
        iconBox,
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.titleSmall
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              if (subtitle != null)
                Text(
                  subtitle!,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall
                      ?.copyWith(color: scheme.onSurfaceVariant),
                ),
            ],
          ),
        ),
        if (showBadge) ...[
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
            decoration: ShapeDecoration(
              color: badgeUsesAccent ? accentBg : scheme.surfaceContainerHigh,
              shape: VenireShapes.pillShape,
            ),
            child: Text(
              badgeText!,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: badgeUsesAccent ? accentFg : scheme.onSurfaceVariant,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          if (resolvedTrailing != null) const SizedBox(width: 6),
        ],
        ?resolvedTrailing,
      ],
    );

    if (layoutScope != null && effectiveEditing) {
      header = layoutScope.wrapHeader(header);
    }
    return header;
  }

  /// Layer 2：无顶栏（Ambient）或无边框/异形模式下的零重排编辑叠加层。
  Widget _buildAmbientEditOverlay(
    BuildContext context,
    ColorScheme scheme,
    CardLayoutScope? layoutScope,
  ) {
    Widget topPill = Material(
      color: scheme.surfaceContainerHighest.withValues(alpha: 0.92),
      shape: const StadiumBorder(),
      elevation: 1,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            GlyphIcon(AppGlyphs.dragHandle, size: 14, color: scheme.primary),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
            ),
            if (editControls != null) ...[
              const SizedBox(width: 4),
              Flexible(fit: FlexFit.loose, child: editControls!),
            ],
          ],
        ),
      ),
    );
    if (layoutScope != null) {
      topPill = layoutScope.wrapHeader(topPill);
    }
    return Positioned(
      left: 8,
      right: 8,
      top: 8,
      child: Align(alignment: Alignment.topLeft, child: topPill),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final layoutScope = useCardLayoutScope
        ? CardLayoutScope.maybeOf(context)
        : null;
    final effectiveEditing = isEditing || (layoutScope?.editing ?? false);
    final effectiveInspect =
        onInspect ?? VenireWidgetInspectScope.maybeOf(context);
    final shuffleSeed = VenireWidgetShapeSeedScope.of(context);
    final effectiveShape =
        surfaceShape ??
        resolveShapeKind(
          shapeToken,
          seedKey: seedKey ?? title,
          shuffleSeed: shuffleSeed,
        ) ??
        iconShape;
    final (accentBg, accentFg) = resolveAccentColors(scheme, accentRole);
    final isAmbient = chromeMode == WidgetChromeMode.ambient;
    final isFrameless =
        surfaceStyle == WidgetSurfaceStyle.borderless ||
        surfaceStyle == WidgetSurfaceStyle.transparent;

    // 无边框/透明模式在展示态去掉厚重内边距，让信息与卡片直接贴合网格边缘；编辑态恢复轻微留白便于选中与缩放。
    final effectivePadding = isFrameless
        ? (effectiveEditing
              ? const EdgeInsets.all(10)
              : const EdgeInsets.symmetric(horizontal: 2, vertical: 2))
        : padding;

    // 编辑态屏蔽内容区内部手势（长按弹层、按钮等），避免与头部 LongPressDraggable 拖拽、缩放手柄抢占长按；
    // 头部拖拽、缩放手柄与外层点击检查不在此层内，保持可用。
    final content = effectiveEditing ? IgnorePointer(child: child) : child;

    final body = Padding(
      padding: effectivePadding,
      child: isAmbient
          ? content
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: expandBody ? MainAxisSize.max : MainAxisSize.min,
              children: [
                _buildHeader(
                  context,
                  scheme,
                  accentBg,
                  accentFg,
                  effectiveShape,
                  effectiveEditing,
                  layoutScope,
                ),
                SizedBox(
                  height: chromeMode == WidgetChromeMode.minimal ? 8 : 10,
                ),
                if (expandBody) Expanded(child: content) else content,
              ],
            ),
    );

    final effectiveTap = effectiveEditing ? effectiveInspect : onCardTap;
    final interactiveBody = effectiveTap != null
        ? InkWell(onTap: effectiveTap, child: body)
        : body;

    final Color surfaceColor = switch (surfaceStyle) {
      WidgetSurfaceStyle.card => scheme.surfaceContainerLow,
      WidgetSurfaceStyle.tinted => accentBg.withValues(alpha: 0.92),
      WidgetSurfaceStyle.borderless =>
        effectiveEditing
            ? scheme.primaryContainer.withValues(alpha: 0.12)
            : Colors.transparent,
      WidgetSurfaceStyle.transparent =>
        effectiveEditing
            ? scheme.primaryContainer.withValues(alpha: 0.10)
            : Colors.transparent,
      WidgetSurfaceStyle.expressiveShape => accentBg,
    };

    final BorderSide borderSide = effectiveEditing
        ? BorderSide(color: scheme.primary.withValues(alpha: 0.72), width: 1.5)
        : switch (surfaceStyle) {
            WidgetSurfaceStyle.card => BorderSide(
              color: scheme.outlineVariant.withValues(alpha: 0.30),
              width: 1.0,
            ),
            WidgetSurfaceStyle.tinted ||
            WidgetSurfaceStyle.borderless ||
            WidgetSurfaceStyle.transparent ||
            WidgetSurfaceStyle.expressiveShape => BorderSide.none,
          };

    Widget surface;
    if (surfaceStyle == WidgetSurfaceStyle.expressiveShape) {
      final shapeKind = effectiveShape ?? M3EShapeKind.clover4Leaf;
      surface = LayoutBuilder(
        key: cardKey,
        builder: (context, constraints) {
          final w = constraints.hasBoundedWidth && constraints.maxWidth > 0
              ? constraints.maxWidth
              : 160.0;
          final h = constraints.hasBoundedHeight && constraints.maxHeight > 0
              ? constraints.maxHeight
              : 160.0;
          // 窄列（w < 120dp）时下限必须退化为 w，否则 clamp 的 min > max 会抛错。
          final minShapeW = w < 120.0 ? w : 120.0;
          final maxShapeW = (h * 1.32).clamp(minShapeW, w);
          final shapeWidget = M3EShapeContainer(
            kind: shapeKind,
            width: maxShapeW,
            height: h,
            color: surfaceColor,
            child: Material(
              type: MaterialType.transparency,
              child: interactiveBody,
            ),
          );
          final centered = maxShapeW < w - 4
              ? Center(child: shapeWidget)
              : shapeWidget;
          if (!effectiveEditing) return centered;
          return DecoratedBox(
            decoration: ShapeDecoration(
              color: scheme.primaryContainer.withValues(alpha: 0.08),
              shape: RoundedSuperellipseBorder(
                borderRadius: VenireShapes.islandRadius,
                side: borderSide,
              ),
            ),
            child: centered,
          );
        },
      );
    } else if (isFrameless && !effectiveEditing) {
      surface = KeyedSubtree(
        key: cardKey,
        child: Material(
          type: MaterialType.transparency,
          child: interactiveBody,
        ),
      );
    } else {
      final tintedAccentShape = surfaceStyle == WidgetSurfaceStyle.tinted
          ? effectiveShape
          : null;
      final Widget decoratedBody = tintedAccentShape != null
          ? Stack(
              fit: expandBody ? StackFit.expand : StackFit.loose,
              children: [
                Positioned(
                  right: -22,
                  bottom: -24,
                  child: IgnorePointer(
                    child: M3EShapeContainer(
                      kind: tintedAccentShape,
                      width: 108,
                      height: 108,
                      color: accentFg.withValues(alpha: 0.07),
                      child: const SizedBox.shrink(),
                    ),
                  ),
                ),
                interactiveBody,
              ],
            )
          : interactiveBody;
      surface = Material(
        key: cardKey,
        type:
            surfaceColor == Colors.transparent && borderSide == BorderSide.none
            ? MaterialType.transparency
            : MaterialType.canvas,
        color: surfaceColor,
        shape: RoundedSuperellipseBorder(
          borderRadius: VenireShapes.islandRadius,
          side: borderSide,
        ),
        clipBehavior: Clip.antiAlias,
        child: decoratedBody,
      );
    }

    // 无顶栏（Ambient）或异形容器在编辑态下，支持整卡拖拽与 Layer 2 悬浮元数据覆盖，不挤压 Layer 1。
    if (effectiveEditing && isAmbient && layoutScope != null) {
      surface = layoutScope.wrapHeader(surface);
    }

    final needsOverlayStack =
        layoutScope?.resizeHandle != null || (effectiveEditing && isAmbient);
    if (needsOverlayStack) {
      surface = Stack(
        fit: expandBody ? StackFit.expand : StackFit.loose,
        children: [
          surface,
          if (effectiveEditing && isAmbient)
            _buildAmbientEditOverlay(context, scheme, layoutScope),
          if (layoutScope?.resizeHandle != null)
            Positioned(right: 4, bottom: 4, child: layoutScope!.resizeHandle!),
        ],
      );
    }

    // 桌面端常态下支持右键直达 Layer 3 外观检查器，无需先进入编辑模式。
    if (effectiveInspect != null) {
      surface = GestureDetector(
        behavior: HitTestBehavior.translucent,
        onSecondaryTap: effectiveInspect,
        child: surface,
      );
    }

    return surface;
  }
}
