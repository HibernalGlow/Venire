import 'package:flutter/widgets.dart';

/// 宿主请求打开某个创作者主页时携带的标识（与具体站点模块解耦，只用字符串）。
final class VenireCreatorPageRequest {
  const VenireCreatorPageRequest({
    required this.providerId,
    required this.service,
    required this.creatorId,
    this.name = '',
  });

  final String providerId;
  final String service;
  final String creatorId;
  final String name;
}

/// 返回创作者主页 Widget；站点模块无法处理该请求时返回 `null`，调用方回退到自带实现。
typedef VenireCreatorPageBuilder =
    Widget? Function(BuildContext context, VenireCreatorPageRequest request);

/// 创作者主页的跨模块复用入口：
/// - `module_prisma` 在注册站点适配器时按 `providerId` 注册同一个 `CreatorProfilePage`；
/// - `module_ptilo` 打开 Pawchive 系画师时优先取这里的页面，不再维护第二套画师页。
///
/// 只依赖 Flutter 与字符串标识，因此 Ptilo 与 Prisma 之间没有横向 import。
abstract final class VenireCreatorPageHost {
  static final Map<String, VenireCreatorPageBuilder> _builders = {};

  static void register(String providerId, VenireCreatorPageBuilder builder) {
    _builders[providerId] = builder;
  }

  static void unregister(String providerId) => _builders.remove(providerId);

  static bool canBuild(String providerId) => _builders.containsKey(providerId);

  /// 没有为 [VenireCreatorPageRequest.providerId] 注册构建器、或构建器返回 `null` 时返回 `null`。
  static Widget? build(BuildContext context, VenireCreatorPageRequest request) =>
      _builders[request.providerId]?.call(context, request);
}
