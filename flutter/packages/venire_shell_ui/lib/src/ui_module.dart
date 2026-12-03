import 'package:flutter/widgets.dart';
import 'package:venire_contracts/venire_contracts.dart';

/// 带 Flutter UI 渲染能力的隔离模块契约。
/// 各子模块在 buildWorkspace 内部自行挂载各自的 BLoC / Riverpod / 嵌套路由，
/// 彻底避免全局状态树互相污染。
abstract interface class VenireUiModule implements VenireModule {
  IconData get icon;

  /// 构建该模块的主工作区子树（由外壳 IndexedStack 保活，切走不重载）。
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher);
}
