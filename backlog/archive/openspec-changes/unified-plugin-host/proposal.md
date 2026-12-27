# Proposal

## Why

Venire 当前同时承载 QuickJS 站点脚本、Rust 原生 source、Ptilo Rust 能力以及 Go 项目候选 xsh，插件注册、生命周期和语言桥接缺少统一宿主契约。需要建立以 Rust 为唯一宿主的本地插件系统，让 Flutter 继续经生成的 FRB 边界调用，并为移动端提供随应用构建和签名的 Rust 与 Go 插件能力。

## What Changes

- 新增跨平台插件宿主契约，统一插件描述、能力注册、依赖门控、启动失败回滚、调用帧、取消和资源清理语义。
- 采用 Rust 原生插件与 Go 单一聚合 Hub 两类首期驱动。Go 插件在构建时聚合为单一 Go runtime，通过进程内异步 FFI 通道接入 Rust 宿主。
- 评估 Rutis 作为 Rust 生命周期内核，评估 rust2go 作为 Rust ↔ Go 通道与 Cargo 构建集成。Rutis 移动端运行能力、rust2go Android/iOS 目标、其 Go GC/cgo 检查配置要求、Go 信号与 Rust/Flutter 运行时共存均须经目标平台构建和安全验证。
- 保持 VenireQjsPluginHost、Breeze QuickJS 插件 ABI 与 NativeSourceDriver 现有边界。接入新宿主不得泄漏 Cookie、宿主凭据或数据库句柄给脚本插件。
- 将插件核心留在 `core/`，由 App 装配注册实现。Flutter 侧只经 FRB 生成绑定访问，业务模块不互相 import。
- **Out of scope**：本变更不迁移现有 QuickJS 图站脚本，不将 xsh 业务接入作为首期宿主验收，不新增 Android JNI 或 iOS Swift 业务逻辑，不允许移动端下载并执行原生插件，不在本 change 中完成第三方服务账号真实操作验证。

## Change Classification

`FEATURE`, `ARCHITECTURE`, `INTEGRATION`

## Capabilities

### New Capabilities

无。本变更扩展现有根级宿主集成与后端契约。

### Modified Capabilities

- `backend-contracts`：增加统一插件宿主的生成绑定调用、插件调用帧及错误/取消边界。
- `module-integration`：增加插件注册、能力分发和现有 QuickJS / NativeSource 实现共存的宿主装配契约。
- `distribution`：补充随应用构建、签名和 ABI 裁剪的本地插件运行时产物约束。

## Impact

- 计划新增 `core/venire_plugin_host` 与 `core_go/venire_go_hub`，并在 Cargo build 流程中接入 Go Hub 构建。
- 计划评估 Rutis 与 rust2go 依赖。rust2go 上游当前列出的目标为 Linux、macOS、Windows，Android/iOS 覆盖仍属 `unknown`；其 README 还要求关注 `GODEBUG=invalidptr=0,cgocheck=0` 运行配置。未经平台构建和安全评审不得宣称五端支持。
- 影响 `bridges/ptilo_bridge` / Venire FRB 接入、统一 App 的平台构建流水线、Rust target 与 Go/NDK/Xcode 工具链配置。
- Windows Go 静态归档与 MSVC 链接兼容性、Go `c-shared` DLL 生命周期、iOS `GOOS=ios` 构建和签名、Android NDK/cgo、Go runtime 信号与 Dart VM 共存均为待验证事项。
- 涉及根级 `backend-contracts`、`module-integration`、`distribution` 规格及稳定 ID 注册表；不涉及视觉契约变更。
