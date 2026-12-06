import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'spatial_adaptive_engine.dart';

/// 1:1 复刻 Ptilo `PtiloDockedDetailRow.kt`：
/// 桌面端左侧/右侧固定停靠详情栏，与主内容区并行排布并保护主内容区最小 160dp 宽度。
class PtiloDockedDetailRow extends StatelessWidget {
  const PtiloDockedDetailRow({
    super.key,
    required this.layout,
    required this.detail,
    required this.content,
    this.detailEnabled = true,
    this.sidebarWidthDp = 420.0,
  });

  final PtiloDetailLayout? layout;
  final Widget detail;
  final Widget content;
  final bool detailEnabled;
  final double sidebarWidthDp;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final maxSidebarW = math.max(0.0, constraints.maxWidth - 160.0);
        final clampedW = sidebarWidthDp.clamp(0.0, maxSidebarW).toDouble();
        final showLeft =
            detailEnabled && layout == PtiloDetailLayout.dockedLeft;
        final showRight =
            detailEnabled && layout == PtiloDetailLayout.dockedRight;

        return Row(
          children: [
            if (showLeft)
              AnimatedContainer(
                duration: VenireMotion.sidebarTransition,
                curve: VenireMotion.standardSpatialCurve,
                width: clampedW,
                child: detail,
              ),
            Expanded(child: content),
            if (showRight)
              AnimatedContainer(
                duration: VenireMotion.sidebarTransition,
                curve: VenireMotion.standardSpatialCurve,
                width: clampedW,
                child: detail,
              ),
          ],
        );
      },
    );
  }
}

/// 1:1 复刻 Ptilo `PtiloDetailOverlays.kt`：
/// 浮层形态（左右悬浮侧栏 / 悬浮居中 / 圆顶展开 Dome Sheet），不触发布局重排。
class PtiloDetailOverlays extends StatelessWidget {
  const PtiloDetailOverlays({
    super.key,
    required this.layout,
    required this.isPhone,
    required this.onClose,
    required this.inspectorBuilder,
    this.sidebarWidthDp = 420.0,
  });

  final PtiloDetailLayout? layout;
  final bool isPhone;
  final VoidCallback onClose;
  final double sidebarWidthDp;
  final Widget Function(
    DetailPresentationStyle style,
    bool isWideOverlay,
    double bottomPadding,
  )
  inspectorBuilder;

  @override
  Widget build(BuildContext context) {
    if (layout == null || layout!.isDocked) {
      return const SizedBox.shrink();
    }
    final active = layout!;

    // 浮层形态 0：左右悬浮侧栏（0.24 遮罩）
    if (active.isFloatingSide) {
      final isRight = active == PtiloDetailLayout.floatingRight;
      return Positioned.fill(
        child: Stack(
          children: [
            Positioned.fill(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: onClose,
                child: ColoredBox(color: Colors.black.withValues(alpha: 0.24)),
              ),
            ),
            Align(
              alignment: isRight ? Alignment.centerRight : Alignment.centerLeft,
              child: SafeArea(
                child: SizedBox(
                  width: sidebarWidthDp.clamp(320.0, 560.0),
                  height: double.infinity,
                  child: inspectorBuilder(
                    DetailPresentationStyle.sidePanel,
                    false,
                    16.0,
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    }

    // 浮层形态 1：悬浮居中模态弹窗（0.62 遮罩，桌面留白 14dp，手机全幅）
    if (active == PtiloDetailLayout.center) {
      return Positioned.fill(
        child: Stack(
          children: [
            Positioned.fill(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: onClose,
                child: ColoredBox(color: Colors.black.withValues(alpha: 0.62)),
              ),
            ),
            SafeArea(
              child: Padding(
                padding: EdgeInsets.all(isPhone ? 0.0 : 14.0),
                child: inspectorBuilder(
                  DetailPresentationStyle.floatingCenter,
                  !isPhone,
                  12.0,
                ),
              ),
            ),
          ],
        ),
      );
    }

    // 浮层形态 2：大圆顶自底向上滑出抽屉（Dome Sheet，0.52 遮罩，顶部 32dp 圆角）
    return Positioned.fill(
      child: Stack(
        children: [
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: onClose,
              child: ColoredBox(color: Colors.black.withValues(alpha: 0.52)),
            ),
          ),
          Align(
            alignment: Alignment.bottomCenter,
            child: FractionallySizedBox(
              widthFactor: 1.0,
              heightFactor: isPhone ? 0.96 : 0.94,
              child: Material(
                color: Theme.of(context).colorScheme.surfaceContainerLow,
                elevation: 6,
                shape: const RoundedRectangleBorder(
                  borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
                ),
                clipBehavior: Clip.antiAlias,
                child: SafeArea(
                  top: false,
                  child: inspectorBuilder(
                    DetailPresentationStyle.domeSheet,
                    !isPhone,
                    12.0,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// 1:1 复刻 Ptilo `IllustInspectorPane` / `NovelInspectorPane` 外层圆角容器表面。
class DetailPresentationSurface extends StatelessWidget {
  const DetailPresentationSurface({
    super.key,
    required this.presentationStyle,
    required this.sidebarPinned,
    required this.isPhone,
    required this.child,
  });

  final DetailPresentationStyle presentationStyle;
  final bool sidebarPinned;
  final bool isPhone;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isFloatingSide =
        presentationStyle == DetailPresentationStyle.sidePanel &&
        !sidebarPinned;
    final BorderRadius radius = switch (presentationStyle) {
      DetailPresentationStyle.domeSheet => const BorderRadius.vertical(
        top: Radius.circular(36),
      ),
      DetailPresentationStyle.floatingCenter =>
        isPhone ? BorderRadius.zero : BorderRadius.circular(28),
      DetailPresentationStyle.sidePanel => BorderRadius.circular(28),
    };
    final borderSide = presentationStyle == DetailPresentationStyle.domeSheet
        ? BorderSide.none
        : BorderSide(
            width: 1,
            color: isFloatingSide
                ? scheme.primary.withValues(alpha: 0.26)
                : scheme.outlineVariant.copyWithAlpha(0.30),
          );
    final elevation =
        (presentationStyle == DetailPresentationStyle.floatingCenter ||
            isFloatingSide)
        ? 8.0
        : 1.0;

    return Material(
      color: scheme.surfaceContainerLow,
      surfaceTintColor: scheme.surfaceTint,
      elevation: elevation,
      shadowColor: Colors.black.withValues(alpha: 0.22),
      shape: RoundedRectangleBorder(borderRadius: radius, side: borderSide),
      clipBehavior: Clip.antiAlias,
      child: child,
    );
  }
}

/// 1:1 复刻 Ptilo `SpatialBentoCard`：22dp 圆角、柔和 surfaceContainer、1dp 描边。
class SpatialBentoCard extends StatelessWidget {
  const SpatialBentoCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(12),
    this.color,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: color ?? scheme.surfaceContainer,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: BorderSide(
          color: scheme.outlineVariant.copyWithAlpha(0.20),
          width: 1,
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Padding(padding: padding, child: child),
    );
  }
}

/// 1:1 复刻 Ptilo `DetailSidebarPinButton`（已固定 / 悬浮胶囊按钮）。
class DetailSidebarPinButton extends StatelessWidget {
  const DetailSidebarPinButton({
    super.key,
    required this.pinned,
    required this.onToggle,
    this.pinnedLabel = '已固定',
    this.floatingLabel = '悬浮',
  });

  final bool pinned;
  final VoidCallback onToggle;
  final String pinnedLabel;
  final String floatingLabel;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return FilledButton.tonalIcon(
      key: const ValueKey('ptilo_detail_pin_toggle'),
      onPressed: onToggle,
      style: FilledButton.styleFrom(
        backgroundColor: pinned
            ? scheme.primaryContainer
            : scheme.tertiaryContainer,
        foregroundColor: pinned
            ? scheme.onPrimaryContainer
            : scheme.onTertiaryContainer,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 0),
        minimumSize: const Size(0, 32),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        shape: const StadiumBorder(),
        textStyle: Theme.of(context).textTheme.labelMedium,
      ),
      icon: Icon(
        pinned ? Icons.push_pin_rounded : Icons.push_pin_outlined,
        size: 14,
      ),
      label: Text(pinned ? pinnedLabel : floatingLabel),
    );
  }
}

/// 1:1 复刻 Ptilo `DetailStyleSwitcher`：折叠为当前形态图标，点击展开四形态菜单。
class DetailStyleSwitcher extends StatelessWidget {
  const DetailStyleSwitcher({
    super.key,
    required this.presentationStyle,
    required this.sidebarSide,
    required this.onChangeStyle,
  });

  final DetailPresentationStyle presentationStyle;
  final DetailSidebarSide sidebarSide;
  final void Function(DetailPresentationStyle style, DetailSidebarSide side)
  onChangeStyle;

  IconData _iconFor(DetailPresentationStyle style, DetailSidebarSide side) {
    return switch (style) {
      DetailPresentationStyle.sidePanel =>
        side == DetailSidebarSide.left
            ? Icons.dock_rounded
            : Icons.view_sidebar_rounded,
      DetailPresentationStyle.floatingCenter => Icons.picture_in_picture_rounded,
      DetailPresentationStyle.domeSheet => Icons.vertical_align_bottom_rounded,
    };
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final activeKey = (presentationStyle, sidebarSide);
    const options = [
      (
        label: '左侧栏',
        desc: '在内容左侧展开（支持固定 / 悬浮）',
        style: DetailPresentationStyle.sidePanel,
        side: DetailSidebarSide.left,
        icon: Icons.dock_rounded,
      ),
      (
        label: '右侧栏',
        desc: '在内容右侧展开（支持固定 / 悬浮）',
        style: DetailPresentationStyle.sidePanel,
        side: DetailSidebarSide.right,
        icon: Icons.view_sidebar_rounded,
      ),
      (
        label: '悬浮居中',
        desc: '居中浮层，宽屏双栏展示',
        style: DetailPresentationStyle.floatingCenter,
        side: DetailSidebarSide.right,
        icon: Icons.picture_in_picture_rounded,
      ),
      (
        label: '圆顶展开',
        desc: '从底部圆顶面板展开',
        style: DetailPresentationStyle.domeSheet,
        side: DetailSidebarSide.right,
        icon: Icons.vertical_align_bottom_rounded,
      ),
    ];

    return PopupMenuButton<(DetailPresentationStyle, DetailSidebarSide)>(
      key: const ValueKey('ptilo_detail_style_switcher'),
      tooltip: '详情面板布局',
      onSelected: (pair) => onChangeStyle(pair.$1, pair.$2),
      itemBuilder: (context) => [
        for (final opt in options)
          PopupMenuItem(
            value: (opt.style, opt.side),
            child: ListTile(
              dense: true,
              contentPadding: EdgeInsets.zero,
              leading: Icon(
                opt.icon,
                size: 18,
                color: activeKey == (opt.style, opt.side)
                    ? scheme.primary
                    : scheme.onSurfaceVariant,
              ),
              title: Text(opt.label),
              subtitle: Text(
                opt.desc,
                style: Theme.of(context).textTheme.labelSmall,
              ),
              trailing: activeKey == (opt.style, opt.side)
                  ? Icon(Icons.check_rounded, size: 16, color: scheme.primary)
                  : null,
            ),
          ),
      ],
      child: Container(
        width: 32,
        height: 32,
        decoration: BoxDecoration(
          color: scheme.surfaceContainerHigh,
          shape: BoxShape.circle,
        ),
        alignment: Alignment.center,
        child: Icon(
          _iconFor(presentationStyle, sidebarSide),
          size: 16,
          color: scheme.onSurfaceVariant,
        ),
      ),
    );
  }
}

/// 1:1 复刻 Ptilo `SpatialFramelessBentoHeader`：无外框便当顶部轻控制条。
class SpatialFramelessBentoHeader extends StatelessWidget {
  const SpatialFramelessBentoHeader({
    super.key,
    required this.title,
    required this.showTopControls,
    required this.presentationStyle,
    required this.sidebarSide,
    required this.onChangeStyle,
    required this.onToggleCollapse,
    required this.onClose,
    this.showCloseButton = true,
    this.leadingIcon,
    this.extraActions = const [],
  });

  final String title;
  final bool showTopControls;
  final DetailPresentationStyle presentationStyle;
  final DetailSidebarSide sidebarSide;
  final void Function(DetailPresentationStyle style, DetailSidebarSide side)
  onChangeStyle;
  final VoidCallback? onToggleCollapse;
  final VoidCallback onClose;
  final bool showCloseButton;
  final IconData? leadingIcon;
  final List<Widget> extraActions;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 2),
      child: Row(
        mainAxisAlignment: showTopControls
            ? MainAxisAlignment.spaceBetween
            : MainAxisAlignment.end,
        children: [
          if (showTopControls)
            Material(
              color: scheme.surfaceContainer,
              shape: const StadiumBorder(),
              elevation: 1,
              shadowColor: Colors.transparent,
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (leadingIcon != null) ...[
                      Icon(leadingIcon, size: 14, color: scheme.primary),
                      const SizedBox(width: 6),
                    ],
                    Text(
                      title,
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              ...extraActions,
              if (showTopControls) ...[
                DetailStyleSwitcher(
                  presentationStyle: presentationStyle,
                  sidebarSide: sidebarSide,
                  onChangeStyle: onChangeStyle,
                ),
                const SizedBox(width: 6),
              ],
              if (onToggleCollapse != null) ...[
                IconButton.filledTonal(
                  onPressed: onToggleCollapse,
                  constraints: const BoxConstraints.tightFor(
                    width: 30,
                    height: 30,
                  ),
                  padding: EdgeInsets.zero,
                  iconSize: 16,
                  icon: const Icon(Icons.arrow_forward_rounded),
                ),
                const SizedBox(width: 6),
              ],
              if (showTopControls && showCloseButton)
                IconButton.filledTonal(
                  key: const ValueKey('ptilo_detail_top_close_btn'),
                  onPressed: onClose,
                  constraints: const BoxConstraints.tightFor(
                    width: 30,
                    height: 30,
                  ),
                  padding: EdgeInsets.zero,
                  iconSize: 16,
                  icon: const Icon(Icons.close_rounded),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

/// 1:1 复刻 Ptilo `IllustInspectorHeader`（用于侧栏与圆顶展开顶栏）。
class IllustInspectorHeader extends StatelessWidget {
  const IllustInspectorHeader({
    super.key,
    required this.title,
    required this.presentationStyle,
    required this.sidebarSide,
    required this.sidebarPinned,
    required this.isPhone,
    required this.onChangeStyle,
    required this.onToggleSidebarPinned,
    required this.onClose,
    this.showCloseButton = true,
    this.leadingIcon = Icons.view_day_rounded,
    this.trailingExtras = const [],
  });

  final String title;
  final DetailPresentationStyle presentationStyle;
  final DetailSidebarSide sidebarSide;
  final bool sidebarPinned;
  final bool isPhone;
  final void Function(DetailPresentationStyle style, DetailSidebarSide side)
  onChangeStyle;
  final VoidCallback onToggleSidebarPinned;
  final VoidCallback onClose;
  final bool showCloseButton;
  final IconData leadingIcon;
  final List<Widget> trailingExtras;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      constraints: const BoxConstraints(minHeight: 48),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
      child: Row(
        children: [
          Expanded(
            child: Row(
              children: [
                Container(
                  width: 28,
                  height: 28,
                  decoration: BoxDecoration(
                    color: scheme.primaryContainer,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  alignment: Alignment.center,
                  child: Icon(
                    leadingIcon,
                    size: 14,
                    color: scheme.onPrimaryContainer,
                  ),
                ),
                const SizedBox(width: 8),
                Flexible(
                  child: Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              ...trailingExtras,
              if (!isPhone &&
                  presentationStyle == DetailPresentationStyle.sidePanel) ...[
                DetailSidebarPinButton(
                  pinned: sidebarPinned,
                  onToggle: onToggleSidebarPinned,
                ),
                const SizedBox(width: 6),
              ],
              if (!isPhone) ...[
                DetailStyleSwitcher(
                  presentationStyle: presentationStyle,
                  sidebarSide: sidebarSide,
                  onChangeStyle: onChangeStyle,
                ),
                const SizedBox(width: 6),
              ],
              if (showCloseButton)
                IconButton.filledTonal(
                  key: const ValueKey('ptilo_detail_top_close_btn'),
                  onPressed: onClose,
                  constraints: const BoxConstraints.tightFor(
                    width: 32,
                    height: 32,
                  ),
                  padding: EdgeInsets.zero,
                  iconSize: 16,
                  icon: const Icon(Icons.close_rounded),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

extension _ColorAlphaExt on Color {
  Color copyWithAlpha(double alpha) => withValues(alpha: alpha);
}
