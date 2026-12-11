import 'package:flutter/widgets.dart';

/// 宿主请求打开某个创作者主页时携带的标识（与具体站点模块解耦，只用字符串）。
final class VenireCreatorPageRequest {
  const VenireCreatorPageRequest({
    required this.providerId,
    required this.service,
    required this.creatorId,
    this.name = '',
    this.onOpenWork,
    this.onBack,
  });

  final String providerId;
  final String service;
  final String creatorId;
  final String name;

  /// 宿主接管「点击作品」：传入站点模块的作品对象（如 `MediaWork`）与当前列表，
  /// 由宿主直接打开它自己的详情页。为 `null` 时站点模块使用自带详情页。
  final void Function(Object work, List<Object> all)? onOpenWork;

  /// 宿主接管顶栏返回：为 `null` 时页面回退到最近 Navigator 的 `maybePop`。
  /// 嵌在气泡等宿主内时必须传入，否则 pop 会穿透到外层导航，一次退两级。
  final VoidCallback? onBack;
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

  /// 全局作品打开器：宿主（Ptilo）注册后，站点模块所有入口点作品都交给宿主详情页；
  /// 这是唯一的作品打开入口，站点模块不得绕过它直接推自带详情页。
  static void Function(Object work, List<Object> all)? _workOpener;

  static void registerWorkOpener(
    void Function(Object work, List<Object> all)? opener,
  ) => _workOpener = opener;

  /// 宿主已接管时打开并返回 `true`；未注册时返回 `false`，调用方回退自带详情页。
  static bool openWork(Object work, [List<Object>? all]) {
    final opener = _workOpener;
    if (opener == null) return false;
    opener(work, all ?? [work]);
    return true;
  }

  static bool canBuild(String providerId) => _builders.containsKey(providerId);

  /// 没有为 [VenireCreatorPageRequest.providerId] 注册构建器、或构建器返回 `null` 时返回 `null`。
  static Widget? build(BuildContext context, VenireCreatorPageRequest request) =>
      _builders[request.providerId]?.call(context, request);
}
