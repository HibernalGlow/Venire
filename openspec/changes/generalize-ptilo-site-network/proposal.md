# Proposal

## Why

Ptilo 已有 Rust 直连策略模型，却主要把实际路由和设置集中在 Pixiv；其余站点共用代理设置，无法针对网络环境分别选择直连、系统代理或站点代理。把已有策略抽成按 `sourceId` 生效的通用能力后，各站点可以独立配置，同时保留 Pixiv 已有的目标级传输规则。

## What Changes

- **FEATURE / BEHAVIOR / ARCHITECTURE / INTEGRATION**，新增 `ptilo-site-network` 能力，稳定 ID 包含 `feature.ptilo.site_network_profiles`、`feature.ptilo.site_network_direct_routing` 与 `feature.ptilo.site_network_settings_ui`，归属 `module:ptilo`。
- 激活 Rust `ptilo-network::SourceNetworkPolicy`，为已注册的外部站点（Pixiv 除外）持久化独立的连接模式、DoH、SNI、代理和超时配置；未配置站点继续沿用现有默认路由。
- 让外站 API 请求从统一配置读取站点策略，支持绕过系统代理的直连、站点自定义代理与站点域名解析覆盖，并保留 TLS 证书验证。
- 让 Rust 外站 API 与 QuickJS 站点插件共用站点网络策略，并提供主动测速入口。测速比较直连、系统代理和已配置的站点代理，以及 DoH/SNI 组合；按响应延迟选择可用方案，延迟接近时优先直连，并把结果写回该站点配置。
- 在 Ptilo 站点管理中为支持的外部站点增加网络策略入口，打开后直接编辑对应站点；网络设置页保留跨站点编辑器。配置按站点 ID 保存并从真实设置存储恢复，Pixiv 继续使用原有专用配置。
- Pixiv 完全沿用既有 API、OAuth、网页与图片目标网络路由；通用站点策略不读取或改写 Pixiv 旧键与默认行为。

## Capabilities

### New Capabilities

- `ptilo-site-network`：按站点隔离持久化网络传输策略，并将策略应用于对应站点请求。

### Modified Capabilities

- 无。

## Impact

- Rust `vendor/ptilo/rust/crates/ptilo-network` 的策略模型、测速候选选择与 `ptilo-engine` 请求客户端构建。
- QuickJS 共享 HTTP 客户端的按运行时站点策略覆盖。
- Flutter `vendor/ptilo/flutter/lib/features/settings` 的网络设置面板、主动测速与定向测试。
- 根级稳定 ID 注册表 `openspec/ids.yaml`。

## Out of Scope

- 不新增或重建站点目录、站点适配器、下载器或并行 Dart 网络实现。测速仅发起轻量 HEAD 请求并记录响应头延迟。
- 不把 Pixiv 迁入通用站点网络策略；其既有多目标直连、ECH、绕代理与兼容路由保持不变。
- 不移除 Pixiv 目标级 ECH、SNI、图片域名和兼容设置，也不为未声明支持 ECH 的站点强行启用 ECH。
- 不批量生成其他 capability、迁移账本或 ADR；本变更不改变 `venire.DESIGN` 的视觉令牌。
