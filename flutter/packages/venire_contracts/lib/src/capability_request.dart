import 'app_module.dart';

/// 跨模块协作意图，所有模块间跳转与能力调用都必须通过此协议流转。
sealed class CapabilityRequest {
  const CapabilityRequest();

  ModuleCapability get requiredCapability;
}

/// 请求具备阅读能力的模块打开本地压缩包、图片列表或漫画章节。
final class OpenMediaRequest extends CapabilityRequest {
  const OpenMediaRequest({
    required this.sourceId,
    required this.uri,
    this.title,
    this.initialPage = 0,
  });

  final String sourceId;
  final String uri;
  final String? title;
  final int initialPage;

  @override
  ModuleCapability get requiredCapability => ModuleCapability.mangaReader;
}

/// 请求具备搜索能力的模块执行聚合搜索。
final class SearchQueryRequest extends CapabilityRequest {
  const SearchQueryRequest({
    required this.query,
    this.preferredModuleId,
  });

  final String query;
  final String? preferredModuleId;

  @override
  ModuleCapability get requiredCapability => ModuleCapability.illustDiscovery;
}

/// 能力执行结果（含降级与错误信息，确保单模块故障不拖垮外壳）。
final class CapabilityResult {
  const CapabilityResult.ok({
    required this.handledByModuleId,
    this.payload = const <String, Object?>{},
  })  : success = true,
        errorMessage = null;

  const CapabilityResult.unhandled(String reason)
      : success = false,
        handledByModuleId = null,
        payload = const <String, Object?>{},
        errorMessage = reason;

  const CapabilityResult.failed({
    required this.handledByModuleId,
    required String error,
  })  : success = false,
        payload = const <String, Object?>{},
        errorMessage = error;

  final bool success;
  final String? handledByModuleId;
  final Map<String, Object?> payload;
  final String? errorMessage;
}
