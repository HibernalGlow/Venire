## Why
不同网页站点的媒体结构、懒加载属性与分页规则差异很大，仅靠通用 DOM 扫描器难以稳定提取原图与视频。Otoban 已沿用 Fushi 的 `flutter_inappwebview` 与 `OtobanBrowserFeature` 生命周期钩子，适合直接复用 Fushi 扩展宿主的通用外壳机制，而不引入 Fushi 业务层。

## What Changes
- 在 `flutter/packages/venire_browser` 新增精简版站点脚本扩展宿主（`VenireBrowserExtensionHostFeature`），实现为 `OtobanBrowserFeature` 挂载到每个独立的 `VenireBrowser` 实例。
- 支持 MV3 风格清单/脚本描述、域名与路径匹配、`AT_DOCUMENT_START` / `document_idle` 注入、双向消息通信、按扩展隔离的本地存储，以及站点脚本向宿主上报媒体集合进入既有 Reader/详情凭据管道。

## Capabilities
### Modified Capabilities
- `module-integration`：扩展嵌入式浏览器的站点脚本扩展宿主能力与安全隔离约束。

## Impact
FEATURE / BEHAVIOR / INTEGRATION。对应 `feature.module_integration.browser_extension_host`，仅影响共享包 `flutter/packages/venire_browser`，不修改 Otoban 上游及既有宿主 UI。

## Out of Scope
不实现完整 Chrome 扩展商店或 Tampermonkey 管理器，不引入 Fushi 查词/字幕/SRS 业务，不改动 Otoban 上游代码，不在本变更中耦合 Rossi QuickJS 宿主。
