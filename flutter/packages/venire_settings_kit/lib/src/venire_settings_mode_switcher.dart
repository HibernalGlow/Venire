import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'venire_settings_controls.dart';

/// 多选一模式描述（如播放器后端 Rossi / mpv / ExoPlayer）。文案由调用方提供。
@immutable
class VenireSettingsMode<T> {
  const VenireSettingsMode({
    required this.value,
    required this.label,
    required this.builder,
    this.icon,
  });

  final T value;
  final String label;
  final IconData? icon;
  final WidgetBuilder builder;
}

/// 横向多选一容器：顶部连接式按钮组选择，下方内容横向切换。
///
/// 仅用于「多选一」语义；默认禁用横滑手势以避免与页面横滑 / 返回手势冲突。
class VenireSettingsModeSwitcher<T> extends StatefulWidget {
  const VenireSettingsModeSwitcher({
    super.key,
    required this.modes,
    required this.selected,
    required this.onSelected,
    this.swipeEnabled = false,
    this.spacing = 12,
  }) : assert(modes.length > 0);

  final List<VenireSettingsMode<T>> modes;
  final T selected;
  final ValueChanged<T> onSelected;
  final bool swipeEnabled;
  final double spacing;

  @override
  State<VenireSettingsModeSwitcher<T>> createState() =>
      _VenireSettingsModeSwitcherState<T>();
}

class _VenireSettingsModeSwitcherState<T>
    extends State<VenireSettingsModeSwitcher<T>> {
  late final PageController _controller;

  int get _index {
    final i = widget.modes.indexWhere((m) => m.value == widget.selected);
    return i < 0 ? 0 : i;
  }

  @override
  void initState() {
    super.initState();
    _controller = PageController(initialPage: _index);
  }

  @override
  void didUpdateWidget(VenireSettingsModeSwitcher<T> oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!_controller.hasClients) return;
    final target = _index;
    if ((_controller.page?.round() ?? target) == target) return;
    if (VenireMotionScope.isOff(context)) {
      _controller.jumpToPage(target);
    } else {
      _controller.animateToPage(
        target,
        duration: context.venireMotionDuration(VenireMotion.defaultEffects),
        curve: VenireMotion.standardSpatialCurve,
      );
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        VenireSettingSegmentedTabs(
          labels: [for (final m in widget.modes) m.label],
          icons: [for (final m in widget.modes) m.icon],
          selectedIndex: _index,
          onSelect: (i) => widget.onSelected(widget.modes[i].value),
        ),
        SizedBox(height: widget.spacing),
        _MeasuredPageView(
          controller: _controller,
          index: _index,
          swipeEnabled: widget.swipeEnabled,
          onPageChanged: (i) {
            if (i != _index) widget.onSelected(widget.modes[i].value);
          },
          children: [
            for (final m in widget.modes) Builder(builder: m.builder),
          ],
        ),
      ],
    );
  }
}

/// PageView 需要有界高度：这里以当前页的自然高度为准，不让未选中页撑高容器。
class _MeasuredPageView extends StatelessWidget {
  const _MeasuredPageView({
    required this.controller,
    required this.index,
    required this.swipeEnabled,
    required this.onPageChanged,
    required this.children,
  });

  final PageController controller;
  final int index;
  final bool swipeEnabled;
  final ValueChanged<int> onPageChanged;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        // 不可见的当前页副本，只用于决定高度；不参与语义与命中测试。
        ExcludeSemantics(
          child: IgnorePointer(
            child: Visibility(
              visible: false,
              maintainSize: true,
              maintainAnimation: true,
              maintainState: true,
              child: children[index],
            ),
          ),
        ),
        Positioned.fill(
          child: PageView(
            controller: controller,
            physics: swipeEnabled
                ? const PageScrollPhysics()
                : const NeverScrollableScrollPhysics(),
            onPageChanged: onPageChanged,
            children: children,
          ),
        ),
      ],
    );
  }
}
