## Context
Otoban 源自 Fushi 浏览器，底层使用 `flutter_inappwebview: ^6.1.5`，其 `OtobanBrowserController` 已支持 `extraFeatures`（`OtobanBrowserFeature`），提供 `userScripts()`、`onWebViewCreated`、`onLoadStop`、`onTabClosed`、`onWebViewDisposed` 等钩子。Fushi 的 `WebBrowserExtensionHostFeature` 验证了基于 `UserScript` + `addJavaScriptHandler` 的页内扩展宿主模式，但强耦合 Fushi 业务层。

## Goals / Non-Goals
- **Goals**：在 `venire_browser` 中复刻 Fushi 扩展宿主的通用外壳（脚本打包、主机/路径匹配、会话密钥、载荷限流、按扩展隔离存储、双向消息与媒体上报），保持每个 `VenireBrowser` 实例独立拥有自己的宿主实例与随机密钥。
- **Non-Goals**：不修改 Otoban 包；不把页内主世界 `secret` 当作沙箱隔离边界；不向页面脚本暴露全局 Cookie/凭据或宿主任意能力。

## Decisions
- **复用 OtobanFeature 接入点**：以 `VenireBrowserExtensionHostFeature extends OtobanBrowserFeature` 挂载到 `OtobanBrowserController.extraFeatures`，无需修改 Otoban。
- **按“任意网页可调用”设计安全边界**：沿用 Fushi 源码的实证经验——主世界 `secret` 仅防误调而非强隔离。因此：
  1. 复用 `limitOtobanPayload` 限制页内调用载荷大小与深度；
  2. `sendMedia` 仅接受 `http`/`https` 且无 `userInfo` 的媒体地址，并强制剥离页面伪造的 `Cookie` 头，统一由 `VenireBrowser._deliver` 按逐 URL 查 Cookie 并遵守 `contract.media.webpage_reader_credentials_session_scope`；
  3. 扩展存储按 `extensionId` 隔离并施加键数/体积上限，无痕标签页禁止写入存储；
  4. 每个挂载的 `VenireBrowser` 实例持有独立的 `VenireBrowserExtensionHostFeature` 与随机密钥，关闭即清理挂起回调。
- **为后续 L2 留口**：保留可选的 `onExtensionMessage` 异步消息路由，后续若需对接 `VenireQjsPluginHost` 可在宿主层平滑挂接，不在本变更中强绑。

## Risks / Trade-offs
- 主世界脚本与站点 JS 共享全局对象，复杂站点需脚本自身避免全局污染；通过 IIFE 闭包与幂等安装标记降低冲突。
- 原生 WebView 实际 `AT_DOCUMENT_START` 注入与跨平台（macOS/Android/iOS）行为仍需真机实测。

## Out of Scope
不实现扩展管理 UI、在线商店、远程自动更新或第三方 `.crx`/`.user.js` 任意安装器。
