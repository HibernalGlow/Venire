// SPDX-License-Identifier: GPL-3.0-only
import 'package:flutter/widgets.dart';
import 'package:prism_ui/view_scope.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 为 FlClash 栏内搜索提供 prism_ui 所需的祖先作用域：
/// 主题/本地化桥接（复用 [VenirePrismThemeBridge]）与 [ViewScope]。
class VenireSearchHost extends StatelessWidget {
  const VenireSearchHost({
    super.key,
    required this.child,
    this.mobileBreakpoint = 600,
  });

  final Widget child;

  /// 宿主未提供 [ViewScope] 时，宽度低于此值视为手机端。
  final double mobileBreakpoint;

  @override
  Widget build(BuildContext context) {
    final hasViewScope =
        context.getInheritedWidgetOfExactType<ViewScope>() != null;
    Widget body = child;
    if (!hasViewScope) {
      final size = MediaQuery.sizeOf(context);
      body = ViewScope(
        size: size,
        isMobile: size.width < mobileBreakpoint,
        child: body,
      );
    }
    return VenirePrismThemeBridge.ensure(context, child: body);
  }
}
