import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:prism_ui/animated_visibility.dart' as prism_vis;
import 'package:prism_ui/divider.dart' as prism_divider;
import 'package:prism_ui/fade_box.dart' as prism_fade;
import 'package:prism_ui/icons/icons.dart' as prism_icons;
import 'package:prism_ui/l10n.dart' as prism_l10n;
import 'package:prism_ui/press_region.dart' as prism_press;
import 'package:prism_ui/scroll_behavior.dart' as prism_scroll;
import 'package:prism_ui/shape.dart' as prism_shape;
import 'package:prism_ui/surface.dart' as prism_surface;

import '../energy/venire_energy_theme.dart';
import '../energy/widgets/energy_decorators.dart';
import '../expressive_motion.dart';
import '../venire_prism_bridge.dart';
import '../venire_prism_motion_wrappers.dart';

import 'package:venire_design_system/icons.dart';

import 'venire_action_group.dart';
import 'venire_navigation_layers.dart';
import 'venire_workspace_emblem.dart';
import 'venire_workspace_switcher_stage.dart';

part 'venire_sidebar_panes.dart';
part 'venire_sidebar_rows.dart';
part 'venire_sidebar_workspace.dart';

/// 向下透传当前侧栏是否处于原生半透明材质模式下，供 `footerBuilder` 等插槽组件
/// （如工作区气泡条目、紧凑竖排气泡条）同步切换为半透明玻璃叠层。
class VenireSidebarMaterialScope extends InheritedWidget {
  const VenireSidebarMaterialScope({
    super.key,
    required this.translucent,
    required super.child,
  });

  final bool translucent;

  static bool isTranslucentOf(BuildContext context) =>
      context
          .dependOnInheritedWidgetOfExactType<VenireSidebarMaterialScope>()
          ?.translucent ??
      false;

  @override
  bool updateShouldNotify(VenireSidebarMaterialScope oldWidget) =>
      translucent != oldWidget.translucent;
}

/// 侧栏展开态文字标签显示策略。
enum VenireSidebarLabelMode { always, selected, none }

/// 侧栏展开/收起开关按钮的位置。
enum VenireSidebarTogglePlacement { top, bottom }

/// [VenireSidebar] 主导航区条目模型。
@immutable
class VenireSidebarDestination {
  const VenireSidebarDestination({
    required this.id,
    required this.label,
    this.icon,
    this.selectedIcon,
    this.glyph,
    this.group,
    this.badgeText,
    this.tooltip,
    this.energyFamily,
    this.layers,
    this.layeredIcon = false,
    this.isAction = false,
  }) : assert(
         icon != null || glyph != null,
         'Provide icon or glyph for VenireSidebarDestination.',
       );

  final String id;
  final String label;
  final Widget? icon;
  final Widget? selectedIcon;
  final prism_icons.Glyph? glyph;
  final String? group;
  final String? badgeText;
  final String? tooltip;

  /// 跟随栏目而非位置。未指定时沿用按顺序分配的颜色。
  final VenireEnergyAccentFamily? energyFamily;
  final VenireNavigationLayers? layers;
  final bool layeredIcon;
  final bool isAction;
}

/// [VenireSidebar] 底部动作区条目模型（竖排 [VenireActionGroup]，点击不改变当前页）。
@immutable
class VenireSidebarAction {
  const VenireSidebarAction({
    required this.id,
    required this.label,
    this.icon,
    this.glyph,
    this.tooltip,
    required this.onTap,
  }) : assert(
         icon != null || glyph != null,
         'Provide icon or glyph for VenireSidebarAction.',
       );

  final String id;
  final String label;
  final Widget? icon;
  final prism_icons.Glyph? glyph;
  final String? tooltip;
  final VoidCallback onTap;
}

/// 融合 Rossi 自定义侧栏与 FlClash `prism_ui` 侧栏的共享通用侧栏组件：
/// - 完整保留 FlClash `OverlayPortal` 窄栏浮层展开、`OverflowBox` 零溢出裁切、
///   `AnimatedGlyph` / `FadeBox` 图标切换、拉伸选中指示条与 `Glyphs.sidebar(progress)`；
/// - 完整集成 Rossi 底部竖排 `VenireActionGroup` 动作区、可选自定义入口与扩展插槽；
/// - 统一单一 Venire 侧栏视觉与语义分组。
class VenireSidebar extends StatefulWidget {
  const VenireSidebar({
    super.key,
    required this.destinations,
    required this.selectedIndex,
    required this.expanded,
    required this.onSelected,
    this.onToggle,
    this.onLongPressToggle,
    this.onSecondaryTapToggle,
    this.toggleKey,
    this.togglePlacement = VenireSidebarTogglePlacement.top,
    this.toggleCollapseLabel,
    this.toggleExpandLabel,
    this.toggleTooltip,
    this.showToggleLabelWhenExpanded = false,
    this.windowControls = Size.zero,
    this.compactWidth = 48.0,
    this.expandedWidth = 220.0,
    this.labelMode = VenireSidebarLabelMode.always,
    this.visible = true,
    this.reduceMotion = false,
    this.actions = const [],
    this.onCustomize,
    this.customizeLabel,
    this.workspaceConfig,
    this.headerBuilder,
    this.footerBuilder,
    this.topSpacerBuilder,
    this.autoCompactDestinations = false,
    this.footerEstimatedHeight = 0.0,
    this.materialTranslucent = false,
    this.materialOpacity = 0.5,
  });

  final List<VenireSidebarDestination> destinations;
  final int selectedIndex;
  final bool expanded;
  final ValueChanged<int> onSelected;
  final VoidCallback? onToggle;
  final VoidCallback? onLongPressToggle;
  final VoidCallback? onSecondaryTapToggle;
  final Key? toggleKey;
  final VenireSidebarTogglePlacement togglePlacement;
  final String? toggleCollapseLabel;
  final String? toggleExpandLabel;
  final String? toggleTooltip;
  final bool showToggleLabelWhenExpanded;
  final Size windowControls;
  final double compactWidth;
  final double expandedWidth;
  final VenireSidebarLabelMode labelMode;
  final bool visible;
  final bool reduceMotion;
  final List<VenireSidebarAction> actions;
  final VoidCallback? onCustomize;
  final String? customizeLabel;
  final VenireSidebarWorkspaceConfig? workspaceConfig;
  final Widget Function(BuildContext context, double progress)? headerBuilder;
  final Widget Function(BuildContext context, double progress)? footerBuilder;

  /// 内嵌标题栏下（[windowControls].height > 0）替换顶部留白，通常用于挂载
  /// 窗口拖拽区，使红绿灯右侧与侧栏顶部保持原生标题栏拖拽手感。
  final Widget Function(BuildContext context, double height)? topSpacerBuilder;

  /// 侧栏展开且纵向空间不足时，自动将顶部主导航项切换为紧凑横排图标网格（优先 2 排），释放空间给底部插槽（如工作区气泡）。
  final bool autoCompactDestinations;

  /// 底部 `footerBuilder` 期望占用的纵向高度估算值，用于判断是否触发紧凑横排导航。
  final double footerEstimatedHeight;

  /// Makes only the normal rail surface translucent so the host window material
  /// can show through. Overlay rails remain opaque.
  final bool materialTranslucent;

  /// Opacity of the theme surface layered over the host window material.
  final double materialOpacity;

  @override
  State<VenireSidebar> createState() => _VenireSidebarState();
}

class _VenireSidebarState extends State<VenireSidebar>
    with SingleTickerProviderStateMixin {
  final _overlayController = OverlayPortalController();
  late final AnimationController _overlayExpansion = AnimationController(
    vsync: this,
    duration: VenireMotion.sidebarTransition,
  );
  late final CurvedAnimation _overlayProgress = CurvedAnimation(
    parent: _overlayExpansion,
    curve: VenireMotion.standardSpatialCurve,
  );

  bool get _reduceMotion =>
      widget.reduceMotion || MediaQuery.disableAnimationsOf(context);

  @override
  void didUpdateWidget(covariant VenireSidebar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.onToggle != null && _overlayController.isShowing) {
      _overlayExpansion.value = 0;
      WidgetsBinding.instance.addPostFrameCallback((_) => _hideIfDismissed());
    }
  }

  void _handleToggle() {
    final onToggle = widget.onToggle;
    if (onToggle != null) {
      onToggle();
    } else if (_overlayExpansion.isForwardOrCompleted) {
      _closeOverlay();
    } else {
      _overlayController.show();
      if (_reduceMotion) {
        _overlayExpansion.value = 1;
      } else {
        _overlayExpansion.forward();
      }
    }
  }

  void _closeOverlay() {
    if (_reduceMotion) {
      _overlayExpansion.value = 0;
      _hideIfDismissed();
      return;
    }
    _overlayExpansion.reverse().whenCompleteOrCancel(_hideIfDismissed);
  }

  void _hideIfDismissed() {
    if (mounted &&
        _overlayExpansion.isDismissed &&
        _overlayController.isShowing) {
      _overlayController.hide();
    }
  }

  @override
  void dispose() {
    _overlayProgress.dispose();
    _overlayExpansion.dispose();
    super.dispose();
  }

  Widget _buildPane(
    BuildContext context, {
    required double progress,
    required bool expanded,
    required ValueChanged<int> onSelected,
    required VoidCallback onToggle,
    bool inOverlay = false,
  }) {
    return _RailSidebarPane(
      widget: widget,
      progress: progress,
      expanded: expanded,
      reduceMotion: _reduceMotion,
      onSelected: onSelected,
      onToggle: onToggle,
      inOverlay: inOverlay,
    );
  }

  @override
  Widget build(BuildContext context) {
    final safePadding = MediaQuery.paddingOf(context);
    final duration = _reduceMotion
        ? Duration.zero
        : VenireMotion.sidebarTransition;

    final content = OverlayPortal.overlayChildLayoutBuilder(
      controller: _overlayController,
      overlayChildBuilder: (context, info) {
        if (widget.onToggle != null) return const SizedBox.shrink();
        return VenirePrismThemeBridge(
          child: Builder(
            builder: (bridgedContext) => _VenireSidebarOverlay(
              anchor: MatrixUtils.transformRect(
                info.childPaintTransform,
                Offset.zero & info.childSize,
              ),
              overlayWidth: info.overlaySize.width,
              progress: _overlayProgress,
              onDismiss: _closeOverlay,
              builder: (progress) => Padding(
                padding: safePadding,
                child: _buildPane(
                  bridgedContext,
                  progress: progress,
                  expanded: true,
                  inOverlay: true,
                  onSelected: (index) {
                    widget.onSelected(index);
                    _closeOverlay();
                  },
                  onToggle: _closeOverlay,
                ),
              ),
            ),
          ),
        );
      },
      child: RepaintBoundary(
        child: SafeArea(
          left: true,
          right: false,
          top: true,
          bottom: true,
          child: TweenAnimationBuilder<double>(
            tween: Tween(end: widget.expanded ? 1.0 : 0.0),
            duration: duration,
            curve: VenireMotion.standardSpatialCurve,
            builder: (context, progress, _) => _buildPane(
              context,
              progress: progress,
              expanded: widget.expanded,
              onSelected: widget.onSelected,
              onToggle: _handleToggle,
            ),
          ),
        ),
      ),
    );

    return VenirePrismThemeBridge(
      child: prism_vis.AnimatedVisibility.sidebar(
        visible: widget.visible,
        child: content,
      ),
    );
  }
}
