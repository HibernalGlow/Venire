import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 1:1 对齐 Ptilo CMP `DetailPresentationStyle`。
enum PtiloDetailPresentationStyle {
  sidePanel('侧栏'),
  floatingCenter('悬浮居中'),
  domeSheet('圆顶展开');

  const PtiloDetailPresentationStyle(this.label);
  final String label;
}

/// 1:1 对齐 Ptilo CMP `DetailSidebarSide`。
enum PtiloDetailSidebarSide { left, right }

/// 1:1 对齐 Ptilo CMP `DetailContentLayout`（经典便当 vs 球冠空间，与外层容器正交共存）。
enum PtiloDetailContentLayout { classic, sphericalCap }

/// 1:1 对齐 Ptilo CMP `PtiloDetailLayout`。
enum PtiloDetailPlacement {
  dockedRight,
  dockedLeft,
  floatingRight,
  floatingLeft,
  center,
  dome;

  bool get isDocked => this == dockedRight || this == dockedLeft;
  bool get isSidePanel =>
      this == dockedRight ||
      this == dockedLeft ||
      this == floatingRight ||
      this == floatingLeft;

  PtiloDetailPresentationStyle get presentationStyle => switch (this) {
    dockedRight ||
    dockedLeft ||
    floatingRight ||
    floatingLeft => PtiloDetailPresentationStyle.sidePanel,
    center => PtiloDetailPresentationStyle.floatingCenter,
    dome => PtiloDetailPresentationStyle.domeSheet,
  };

  PtiloDetailSidebarSide get sidebarSide => switch (this) {
    dockedLeft || floatingLeft => PtiloDetailSidebarSide.left,
    _ => PtiloDetailSidebarSide.right,
  };

  bool get isPinned => this == dockedRight || this == dockedLeft;
}

/// 1:1 复刻 `DetailStyleSwitcher`（34dp 圆形 tonal 图标按钮 + 四形态下拉菜单）。
class PtiloDetailStyleSwitcher extends StatelessWidget {
  const PtiloDetailStyleSwitcher({
    super.key,
    required this.presentationStyle,
    required this.sidebarSide,
    required this.onChangeStyle,
  });

  final PtiloDetailPresentationStyle presentationStyle;
  final PtiloDetailSidebarSide sidebarSide;
  final void Function(
    PtiloDetailPresentationStyle style,
    PtiloDetailSidebarSide side,
  )
  onChangeStyle;

  int get _activeIndex => switch (presentationStyle) {
    PtiloDetailPresentationStyle.sidePanel =>
      sidebarSide == PtiloDetailSidebarSide.left ? 0 : 1,
    PtiloDetailPresentationStyle.floatingCenter => 2,
    PtiloDetailPresentationStyle.domeSheet => 3,
  };

  static const _options = [
    (
      '左侧栏',
      '在内容左侧展开（支持固定 / 悬浮）',
      PtiloDetailPresentationStyle.sidePanel,
      PtiloDetailSidebarSide.left,
      Icons.dock_rounded,
    ),
    (
      '右侧栏',
      '在内容右侧展开（支持固定 / 悬浮）',
      PtiloDetailPresentationStyle.sidePanel,
      PtiloDetailSidebarSide.right,
      Icons.view_sidebar_rounded,
    ),
    (
      '悬浮居中',
      '居中浮层，宽屏双栏展示',
      PtiloDetailPresentationStyle.floatingCenter,
      PtiloDetailSidebarSide.right,
      Icons.picture_in_picture_alt_rounded,
    ),
    (
      '圆顶展开',
      '从底部圆顶面板展开',
      PtiloDetailPresentationStyle.domeSheet,
      PtiloDetailSidebarSide.right,
      Icons.vertical_align_top_rounded,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final activeIdx = _activeIndex;
    final activeIcon = _options[activeIdx].$5;

    return PopupMenuButton<int>(
      key: const ValueKey('ptilo_detail_style_switcher'),
      tooltip: '详情面板布局：${_options[activeIdx].$1}',
      color: scheme.surfaceContainerHigh,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      onSelected: (idx) => onChangeStyle(_options[idx].$3, _options[idx].$4),
      itemBuilder: (context) => [
        for (var i = 0; i < _options.length; i++)
          PopupMenuItem<int>(
            value: i,
            child: Row(
              children: [
                Icon(
                  _options[i].$5,
                  size: 18,
                  color: i == activeIdx
                      ? scheme.primary
                      : scheme.onSurfaceVariant,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        _options[i].$1,
                        style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: i == activeIdx
                              ? scheme.primary
                              : scheme.onSurface,
                          fontWeight: i == activeIdx
                              ? FontWeight.w700
                              : FontWeight.w500,
                        ),
                      ),
                      Text(
                        _options[i].$2,
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                if (i == activeIdx)
                  Icon(Icons.check_rounded, size: 16, color: scheme.primary),
              ],
            ),
          ),
      ],
      child: Material(
        color: scheme.secondaryContainer,
        shape: const CircleBorder(),
        clipBehavior: Clip.antiAlias,
        child: SizedBox(
          width: 34,
          height: 34,
          child: Icon(activeIcon, size: 17, color: scheme.onSecondaryContainer),
        ),
      ),
    );
  }
}

/// 1:1 复刻 `DetailContentLayoutToggleButton`（正交切换「经典」/「球冠」）。
class PtiloDetailContentLayoutToggle extends StatelessWidget {
  const PtiloDetailContentLayoutToggle({
    super.key,
    required this.layout,
    required this.onChanged,
  });

  final PtiloDetailContentLayout layout;
  final ValueChanged<PtiloDetailContentLayout> onChanged;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isSpherical = layout == PtiloDetailContentLayout.sphericalCap;
    return Material(
      color: isSpherical
          ? scheme.tertiaryContainer
          : scheme.surfaceContainerHigh,
      shape: const StadiumBorder(),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        key: const ValueKey('ptilo_detail_content_layout_toggle'),
        onTap: () => onChanged(
          isSpherical
              ? PtiloDetailContentLayout.classic
              : PtiloDetailContentLayout.sphericalCap,
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Text(
            isSpherical ? '经典' : '球冠',
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: isSpherical
                  ? scheme.onTertiaryContainer
                  : scheme.onSurfaceVariant,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ),
    );
  }
}

/// 1:1 复刻 `IllustSidebarResizeHandle`（14dp 边缘调宽手柄：横向拖拽调宽，轻点握把收起侧栏）。
class PtiloSidebarResizeHandle extends StatefulWidget {
  const PtiloSidebarResizeHandle({
    super.key,
    required this.side,
    required this.onResizeDelta,
    required this.onCollapse,
  });

  final PtiloDetailSidebarSide side;
  final ValueChanged<double> onResizeDelta;
  final VoidCallback onCollapse;

  @override
  State<PtiloSidebarResizeHandle> createState() =>
      _PtiloSidebarResizeHandleState();
}

class _PtiloSidebarResizeHandleState extends State<PtiloSidebarResizeHandle> {
  bool _dragged = false;
  double _accum = 0;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return MouseRegion(
      cursor: SystemMouseCursors.resizeLeftRight,
      child: GestureDetector(
        key: const ValueKey('ptilo_sidebar_resize_handle'),
        behavior: HitTestBehavior.opaque,
        onTap: widget.onCollapse,
        onHorizontalDragStart: (_) {
          _dragged = false;
          _accum = 0;
        },
        onHorizontalDragUpdate: (details) {
          _accum += details.delta.dx;
          if (!_dragged && _accum.abs() > 6) {
            _dragged = true;
          }
          if (_dragged) {
            final delta = widget.side == PtiloDetailSidebarSide.right
                ? -details.delta.dx
                : details.delta.dx;
            widget.onResizeDelta(delta);
          }
        },
        onHorizontalDragEnd: (_) => _dragged = false,
        child: SizedBox(
          width: 14,
          height: double.infinity,
          child: Center(
            child: Container(
              width: 4,
              height: 52,
              decoration: BoxDecoration(
                color: scheme.onSurfaceVariant.withValues(alpha: 0.35),
                borderRadius: BorderRadius.circular(999),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 1:1 复刻 `PtiloDockedDetailRow.kt`（46a 右固定 / 46b 左固定，与背景 Feed 并排停靠 + 可选边缘调宽手柄）。
class PtiloDockedDetailRow extends StatelessWidget {
  const PtiloDockedDetailRow({
    super.key,
    required this.placement,
    required this.sidebarWidth,
    required this.detail,
    required this.background,
    this.onResizeDelta,
    this.onCollapseSidebar,
  });

  final PtiloDetailPlacement placement;
  final double sidebarWidth;
  final Widget detail;
  final Widget background;
  final ValueChanged<double>? onResizeDelta;
  final VoidCallback? onCollapseSidebar;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final maxSidebar = (constraints.maxWidth - 160).clamp(280.0, 820.0);
        final w = sidebarWidth.clamp(280.0, maxSidebar);
        final sideBox = SizedBox(
          width: w,
          child: onResizeDelta != null && onCollapseSidebar != null
              ? Stack(
                  fit: StackFit.expand,
                  children: [
                    detail,
                    Align(
                      alignment: placement == PtiloDetailPlacement.dockedRight
                          ? Alignment.centerLeft
                          : Alignment.centerRight,
                      child: PtiloSidebarResizeHandle(
                        side: placement.sidebarSide,
                        onResizeDelta: onResizeDelta!,
                        onCollapse: onCollapseSidebar!,
                      ),
                    ),
                  ],
                )
              : detail,
        );
        return Row(
          children: [
            if (placement == PtiloDetailPlacement.dockedLeft) sideBox,
            Expanded(child: background),
            if (placement == PtiloDetailPlacement.dockedRight) sideBox,
          ],
        );
      },
    );
  }
}

/// 1:1 复刻 `PtiloDetailOverlays.kt`（46c/46d 左右悬浮侧栏、47a/47b/47c 悬浮居中、47d/48b 圆顶展开）。
class PtiloDetailOverlayHost extends StatelessWidget {
  const PtiloDetailOverlayHost({
    super.key,
    required this.placement,
    required this.isPhone,
    required this.sidebarWidth,
    required this.onClose,
    required this.background,
    required this.detail,
    this.onResizeSidebarDelta,
  });

  final PtiloDetailPlacement placement;
  final bool isPhone;
  final double sidebarWidth;
  final VoidCallback onClose;
  final Widget background;
  final Widget detail;
  final ValueChanged<double>? onResizeSidebarDelta;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    if (placement.isDocked) {
      return PtiloDockedDetailRow(
        placement: placement,
        sidebarWidth: sidebarWidth,
        detail: detail,
        background: background,
        onResizeDelta: onResizeSidebarDelta,
        onCollapseSidebar: onResizeSidebarDelta != null ? onClose : null,
      );
    }

    return Stack(
      fit: StackFit.expand,
      children: [
        background,
        switch (placement) {
          PtiloDetailPlacement.floatingRight ||
          PtiloDetailPlacement.floatingLeft => GestureDetector(
            onTap: onClose,
            child: Container(
              color: Colors.black.withValues(alpha: 0.18),
              alignment: placement == PtiloDetailPlacement.floatingRight
                  ? Alignment.centerRight
                  : Alignment.centerLeft,
              child: GestureDetector(
                onTap: () {},
                child: SizedBox(
                  width: sidebarWidth.clamp(320.0, 480.0),
                  height: double.infinity,
                  child: Material(
                    color: scheme.surfaceContainerLow,
                    surfaceTintColor: Colors.transparent,
                    shadowColor: Colors.black.withValues(alpha: 0.14),
                    elevation: 2,
                    shape: RoundedRectangleBorder(
                      side: BorderSide(
                        color: scheme.outlineVariant.withValues(alpha: 0.26),
                      ),
                      borderRadius: BorderRadius.horizontal(
                        left: placement == PtiloDetailPlacement.floatingRight
                            ? const Radius.circular(24)
                            : Radius.zero,
                        right: placement == PtiloDetailPlacement.floatingLeft
                            ? const Radius.circular(24)
                            : Radius.zero,
                      ),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: detail,
                  ),
                ),
              ),
            ),
          ),
          PtiloDetailPlacement.center => GestureDetector(
            onTap: onClose,
            child: Container(
              color: Colors.black.withValues(alpha: 0.48),
              padding: EdgeInsets.all(isPhone ? 0 : 14),
              alignment: Alignment.center,
              child: GestureDetector(
                onTap: () {},
                child: Material(
                  color: scheme.surfaceContainerLow,
                  surfaceTintColor: Colors.transparent,
                  shadowColor: Colors.black.withValues(alpha: 0.14),
                  elevation: isPhone ? 0 : 2,
                  shape: RoundedRectangleBorder(
                    side: isPhone
                        ? BorderSide.none
                        : BorderSide(
                            color: scheme.outlineVariant.withValues(
                              alpha: 0.24,
                            ),
                          ),
                    borderRadius: BorderRadius.circular(isPhone ? 0 : 28),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: SizedBox.expand(child: detail),
                ),
              ),
            ),
          ),
          PtiloDetailPlacement.dome => GestureDetector(
            onTap: onClose,
            child: Container(
              color: Colors.black.withValues(alpha: 0.42),
              alignment: Alignment.bottomCenter,
              child: FractionallySizedBox(
                widthFactor: 1.0,
                heightFactor: isPhone ? 0.96 : 0.94,
                child: GestureDetector(
                  onTap: () {},
                  child: Material(
                    color: scheme.surfaceContainerLow,
                    surfaceTintColor: Colors.transparent,
                    shadowColor: Colors.black.withValues(alpha: 0.14),
                    elevation: 2,
                    shape: RoundedRectangleBorder(
                      side: BorderSide(
                        color: scheme.outlineVariant.withValues(alpha: 0.24),
                      ),
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(32),
                      ),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: detail,
                  ),
                ),
              ),
            ),
          ),
          _ => const SizedBox.shrink(),
        },
      ],
    );
  }
}

/// 辅助过渡容器：保持 VenireMotion 弹簧手感。
class PtiloDetailMotionBox extends StatelessWidget {
  const PtiloDetailMotionBox({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => AnimatedSize(
    duration: VenireMotion.defaultEffects,
    curve: VenireMotion.standardSpatialCurve,
    child: child,
  );
}
