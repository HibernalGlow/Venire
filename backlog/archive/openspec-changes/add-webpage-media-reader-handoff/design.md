# Design

## Context

See `proposal.md` for motivation and `specs/module-integration/spec.md` for observable behavior. Ptilo 的外部 URL 智能路由目前只提示链接；作品模型、详情页和 `buildPtiloMediaRequest` / `handoffIllustToRossi` 已有图片、视频和共享 Reader 入口。`OpenMediaRequest.headers` 是整组媒体共用的，不能承载多个媒体域各自的 Cookie。

## Goals / Non-Goals

**Goals:**

- 让 Ptilo 通过稳定的浏览器 launcher/DTO 边界接收 Otoban 当前页面的媒体选择。
- 将媒体暂存为合成 `webpage` 来源的 Ptilo 混合媒体详情项，并复用现有详情和 Rossi Reader 请求流程。
- 保持 per-media 请求信息与当前详情/Reader 生命周期绑定，并支持按 URI 域读取 Cookie。

**Non-Goals:**

- 在 Ptilo 重写网页浏览器、DOM 扫描或正文阅读器。
- 改写 Rossi Reader 或共享播放器的实现；媒体与视频适配由既有公共契约和独立播放器工作负责。
- 将任意网页媒体登记为 Ptilo 后端、收藏、下载队列或共享偏好中的持久作品。

## Decisions

### 浏览器接入使用薄适配边界

Ptilo 只依赖自己的 `PtiloWebMediaBrowserLauncher` 与媒体 DTO，不直接依赖 Fushi 的内部浏览器实现。launcher 接收 `initialUrl`，回调页面信息、媒体 URL、类型、poster、Referer、可用请求头与拒绝原因。Otoban API 可用后由适配器绑定；在其导出尚未可用时保留可编译实现，并以明确的不可用提示结束启动流程。

### 使用合成来源并绕过站点详情加载

将一次扫描产生的媒体集合映射为 `sourceId = webpage`、非 Pixiv 的临时 `PtiloArtworkItem`，页面标题和 URL 用作作品标识与来源信息，图片和视频按浏览器顺序组成详情与 Reader 页面列表。网页来源不调用 Rust/QJS 外站详情解析，不提供 Pixiv `numericId`，也不进入 ugoira 解析。详情加载与收藏/下载动作须保持 source-aware，避免把临时网页作品当成可持久化外站作品。

### 请求凭据放在独立的内存会话

Ptilo 的临时网页媒体会话按规范化 media URL 持有媒体级请求头与关闭句柄，不把 Cookie 放进 `PtiloArtworkItem.mediaHeaders` 或任何可序列化对象。每个媒体的 Cookie 只从该媒体 URI 对应域取得。Reader 请求不得把某一域的 Cookie 放进集合级 `OpenMediaRequest.headers`；图片通过 URI 级 resolver 消费媒体级 headers，视频由视频会话适配携带目标媒体自己的 headers。关闭详情或 Reader 时清空会话并释放浏览器资源。

为贯通该路径，`OpenMediaRequest` 提供仅当前 Reader 会话使用的 `mediaHeadersResolver(mediaUrl)`；Rossi adapter 将它映射到 `ExternalReaderMediaEntry`，图片网络取图和 `VideoPageTarget` 都以实际资源 URL 查询。媒体类型同时显式携带 `videoUrls`，确保无扩展名的视频仍按视频构造。网页来源不进入 Rossi 持久下载队列。

### 拒绝项在入口反馈，不降级为详情媒体

浏览器 DTO 对 `blob:`、DRM、MSE-only 等不可移交资源附带类型化拒绝原因。Ptilo 保留可交付媒体并使用现有通知组件逐项说明被拒绝资源，Reader 列表只包含可交付资源。Ptilo 不尝试下载、转码或解除保护。

界面沿用 `venire.DESIGN.policy.reuse`、`venire.DESIGN.voice.errors` 与 `venire.DESIGN.constraints.always`，不新增视觉组件或 token。此变更的集成锚点为 `openspec/ids.yaml` 中的 `feature.module_integration.webpage_media_reader_handoff` 和 `contract.media.webpage_reader_credentials_session_scope`。

## Risks / Trade-offs

- [Otoban 包的真实导出/API 尚可能变化] → Ptilo 只对接内部 launcher 契约，验证 API 绑定时无需改详情与 Reader 规则。
- [Reader 现有 headers 字段为集合级，无法安全表达 per-media Cookie] → Cookie 不进入公共集合 headers；视频和图片使用按目标 URI 解析的请求路径。若运行时契约无法实现 URI 级注入，则该媒体不带 Cookie，并向用户显示需要源站会话的说明。
- [SPA、加密流和浏览器专属 URL 不可交付] → 过滤并显示具体原因，不将其伪装成可用链接。
- [合成作品被普通外站动作误处理] → `webpage` 来源在详情加载、收藏、下载和 Pixiv 特定路径上单独防护，并以定向测试覆盖。

## Migration Plan

无持久化 schema 迁移。浏览器会话和媒体凭据均为进程内临时状态。回退时移除 Ptilo 的网页入口和 adapter 即可，不影响现有外站作品。

## Open Questions

- Otoban 最终包名、widget 导出和 Cookie URI 查询接口仍待 Otoban 实现落地后确认；Ptilo launcher 的调用语义保持不变。

## Out of Scope

- 不处理网页正文提取、批量爬取、DRM 绕过、离线收藏和持久下载。
- 本变更只扩展 `venire_contracts` 中的 Reader 请求契约与 Rossi 宿主 adapter；不修改 Otoban、共享播放器实现或 Reader 引擎。
- 不复制 Fushi 或 Rossi 的浏览器与阅读器 UI。
