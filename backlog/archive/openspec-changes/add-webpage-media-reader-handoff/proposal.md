# Proposal

## Why

Ptilo 当前无法把用户正在浏览的任意网页变成可审阅、可交给 Rossi Reader 的媒体作品。增加浏览器媒体扫描入口后，用户能从已渲染页面中挑选图片和可播放视频，并沿用现有详情和阅读器会话链路。

## What Changes

- 在 Ptilo 的外部网页入口中打开可嵌入浏览器，并接收用户从当前已渲染页面多选的图片与可播放视频。
- 将扫描结果转换为 Ptilo 混合媒体详情项，保留页面标题、页面 URL、媒体 Referer、媒体类型、poster 和可用请求头，再通过现有图片/视频路径交给 Rossi Reader。
- 对 `blob:`、MSE、DRM 等不可交给 Reader 的资源拒绝导入，并在界面向用户说明原因。
- 将 User-Agent、Referer 和按媒体 URI 域读取的 Cookie 限定在当前 Reader 会话内存中，关闭详情或 Reader 时释放，禁止持久化到收藏、下载记录、偏好或日志。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `module-integration`：增加任意网页媒体进入 Ptilo 详情及 Rossi Reader 的跨模块行为，以及 Reader 请求凭据的会话边界。

## Impact

- 变更分类：`FEATURE`、`INTEGRATION`。
- 稳定 ID：`feature.module_integration.webpage_media_reader_handoff`、`contract.media.webpage_reader_credentials_session_scope`。
- 影响 `vendor/ptilo/flutter` 中的网页入口、混合媒体详情映射、请求头会话与 Reader handoff；扩展 `venire_contracts` 的按媒体 URL 请求头解析契约，并由 Rossi 宿主适配接入图片与视频请求；嵌入式浏览器通过独立适配接口接入 Otoban。
- 复用现有 Ptilo 详情页、`OpenMediaRequest` 和 Rossi Reader 图片/视频能力，不新增阅读器 UI 或播放器实现。

## Out of Scope

- 不实现 Fushi/Otoban 浏览器本体、网页 DOM 扫描器或媒体提取算法。
- 不支持把 `blob:`、DRM、MSE-only 流转换为可播放媒体，不绕过登录、付费墙或反爬限制。
- 不实现文章正文阅读模式、离线收藏、下载持久化、跨设备同步或站点专属提取规则。
- 本变更只维护所列跨模块 capability，不批量生成其他 capability、迁移账本或 ADR。
