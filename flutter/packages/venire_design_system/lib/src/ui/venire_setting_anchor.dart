import 'package:flutter/widgets.dart';

/// 真实业务组件在设置实时预览中的作用域桥接器（由 `VenireSettingsLivePreview` 提供）。
///
/// 放在 `venire_design_system` 层，使业务组件与共享包（信息流卡片、阅读器、播放器等）
/// 无需依赖 `venire_settings_kit` 即可声明可锚定的设置元素。
class VenireSettingAnchorScope extends InheritedWidget {
  const VenireSettingAnchorScope({
    super.key,
    required this.revision,
    required this.wrapTarget,
    this.isTargetVisible,
    required super.child,
  });

  /// 作用域状态版本号，用于触发锚点重建（高亮、选中、宽度档位或可见性变化）。
  final int revision;

  /// 将真实元素包裹为可点击、高亮与连线的预览目标。
  final Widget Function(BuildContext context, String id, Widget child) wrapTarget;

  /// 查询指定锚点在当前设置下的可见状态（预览态下隐藏项需渲染虚线占位）。
  final bool Function(String id)? isTargetVisible;

  static VenireSettingAnchorScope? maybeOf(BuildContext context) {
    return context.dependOnInheritedWidgetOfExactType<VenireSettingAnchorScope>();
  }

  @override
  bool updateShouldNotify(VenireSettingAnchorScope oldWidget) =>
      oldWidget.revision != revision;
}

/// 真实组件内的零开销设置锚点（ADR-0029）。
///
/// - 不在设置实时预览作用域内时，直接原样返回 [child]，零额外节点、零像素差异；
/// - 在 `VenireSettingsLivePreview` 内时，自动接入点击、悬停高亮、虚线命中框与引线坐标采集。
class VenireSettingAnchor extends StatelessWidget {
  const VenireSettingAnchor({
    super.key,
    required this.id,
    required this.child,
  });

  final String id;
  final Widget child;

  /// 当前上下文是否处于设置实时预览舞台内。
  ///
  /// 真实组件仅需在需要为「已关闭元素渲染虚线占位」时查询该标志，
  /// 避免在非预览态引入任何行为或布局变化。
  static bool isPreviewing(BuildContext context) {
    return VenireSettingAnchorScope.maybeOf(context) != null;
  }

  /// 在预览态下查询某锚点当前是否处于启用可见状态；非预览态恒返回 `true`。
  static bool isVisibleInPreview(BuildContext context, String id) {
    final scope = VenireSettingAnchorScope.maybeOf(context);
    if (scope == null) return true;
    return scope.isTargetVisible?.call(id) ?? true;
  }

  @override
  Widget build(BuildContext context) {
    final scope = VenireSettingAnchorScope.maybeOf(context);
    if (scope == null) return child;
    return scope.wrapTarget(context, id, child);
  }
}
