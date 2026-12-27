# Proposal

## Why

Ptilo 的站点切换目前只改变一个工作区中的全局活动站点，用户无法同时并排查看多个站点。多窗口实例若继续共享活动站点选择和无界启动任务，会造成窗口串状态、重复请求和额外内存占用。

## What Changes

- 在 macOS 聚合壳接通双窗口启动选项，允许分别打开 Rossi、Ptilo 主窗口，并与站点窗口共存。
- **FEATURE / BEHAVIOR** 为 Ptilo 站点选择器增加“在新窗口打开”入口，桌面上同一规范站点重复请求时聚焦既有窗口。
- **ARCHITECTURE / INTEGRATION** 扩展 Venire 窗口服务，以模块和站点实例身份管理窗口，并继续通过单 Flutter Engine 承载多个窗口。
- 为每个站点窗口建立独立的活动工作区与页面状态，站点窗口的切换动作打开或聚焦目标站点窗口，不改写其他窗口的活动站点。
- 对多窗口的站点注册表读取、首屏任务和网络预热作有界调度，复用共享设置与后端连接，避免重复初始化和空闲窗口的重型预热。
- 在不支持桌面 windowing API 的平台或 SDK 配置下保留原有站点切换行为。

- 通过 macOS 窗口菜单和设置面板合并或移出窗口，所有窗口实时跟随应用标题栏设置。

## Capabilities

### New Capabilities

- `site-windows`: Ptilo 站点窗口的打开、聚焦、状态隔离、冲突控制与资源调度。

### Modified Capabilities

- 无。现有 `navigation` 规格定义顶层模块切换与 Ptilo Tab 集合，本变更新增独立站点窗口能力，不改变这些既有行为。

## Impact

- 影响 `flutter/packages/venire_shell_ui` 的窗口身份与窗口服务契约、`flutter/packages/venire_design_system` 的工作区选择器扩展点，以及 `vendor/ptilo/flutter` 的站点窗口入口和窗口级状态。
- 复用 Ptilo 现有 `PtiloWorkspaceController`、`PtiloWorkspaceRegistryController`、`PtiloCoreClient` 与设置持久化，不新增后端数据真源或 Flutter Engine。
- 桌面窗口实现依赖 Flutter 实验性 windowing API 与 `enable-windowing` feature flag。Stable 3.50.0 保留单窗回退，原生桌面验证使用独立 Flutter main SDK。

## Out of Scope

- Android、iOS、Web 上为每个站点创建独立原生任务或窗口。
- 修改 Ptilo 站点数据模型、后端持久化契约、站点网络配置与跨端同步格式。
- 将 Flutter 实验性 windowing API 包装成稳定公开 API，或承诺其可用于生产发布。
- 批量生成其他 capability、迁移账本条目或截图证据。
