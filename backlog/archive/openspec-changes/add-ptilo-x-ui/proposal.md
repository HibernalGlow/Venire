# Proposal

## Why

Ptilo 后端与桥接层已经具备 `x.*` 会话导入、本地加密恢复、WebDAV 加密同步、撤销与能力探测能力，但桌面与移动端界面均没有入口，`PtiloXClient` 尚未接入工作区。另外，在 xsh 与 Go Hub 暂停编译期间，界面必须按 `x.capabilities` 准确反映在线后端不可用状态，避免把停编的后端伪装成可用，同时保持本地会话管理可用并加固 FRB 异常脱敏。

## What Changes

- 对齐 Telegram 独立站点模式，在 Ptilo 桌面侧栏与移动端站点切换器（`PtiloMobileWorkspacePill`）新增独立 X 站点入口，保持前 5 项默认直达站点顺序（Pixiv / Pawchive / Danbooru / Yande.re / Telegram）与原有 13 个主导航 Tab 不变。
- 独立 X 站点不绑定图源、不触发作品流刷新、支持冷启动恢复与切回原图库保活；离开站点或撤销会话时丢弃页面内的临时输入与查询状态。
- 仅提供唯一会话导入方式：浏览器 Cookie Editor JSON 导入（不新增内置 WebView 登录、系统浏览器 Cookie 回读、桌面数据库解析或手动单字段粘贴 Cookie），并支持本地安全存储恢复、WebDAV 加密推送/拉取及本地/远端撤销。
- 页面严格依据 `x.capabilities`（`available`、`transport`、`authenticated` 及读写能力位）渲染：在线后端停编（`available == false`）时明确说明当前暂停状态及可执行操作（按 `venire.DESIGN` `voice.errors` 规范，不只展示错误码），禁用在线检索与互动入口；在线后端可用且已认证时开放帖子搜索、用户搜索、用户动态与显式点赞/关注操作，失败或 `X_RESULT_UNKNOWN` 禁止自动重放。
- 在 `PtiloRustFrbTransport` 补齐 `x.*` 传输层异常脱敏，并将写操作（`x.like` / `x.unlike` / `x.follow` / `x.unfollow`）的传输异常映射为不可重试的 `X_RESULT_UNKNOWN`。

## Capabilities

### New Capabilities

- `ptilo-x-ui`: 负责 Ptilo 桌面与移动端独立 X 站点入口、会话管理、能力探测降级展示与受控查询/互动页面，稳定 ID 为 `screen.ptilo.x`。

### Modified Capabilities

无。复用 `social-provider`（`feature.social.x_capabilities`、`data.social.x_session_import_sync`、`feature.social.x_queries`、`feature.social.x_actions`、`contract.social.x_credential_isolation`、`contract.social.x_scope_boundary`）与 `contract.backend.ptilo_rust_first`。

## Impact

FEATURE、BEHAVIOR、VISUAL、INTEGRATION。独立版 Ptilo（`vendor/ptilo/flutter`）与聚合版 Venire（`flutter/apps/unified`）共用同一套 Flutter 页面与 `bridges/ptilo_bridge` 路由，不引入新第三方依赖，继续保持 xsh 与 Go Hub 停编状态。

## Out of Scope

本变更不恢复 xsh 或 Go Hub 编译、不接入 Twikit 到生产调用链、不改 CMP/Kotlin 业务层、不新增内置 WebView 登录或手动 Cookie 字段输入、不提供发帖/回复/私信/书签/媒体上传，也不做真实账号真机截图验收。
