# Tasks

## 1. Rutis Host 基础

- [ ] 1.1 核对 Rutis 公开 API、Tokio 生命周期与错误/清理语义，记录被包装的 API 与限制；以最小 macOS 插件宿主 `cargo test -p venire_plugin_host` 验证可注册、依赖门控和卸载清理。
- [ ] 1.2 建立 `core/venire_plugin_host` 的 Venire-owned 插件 ID、能力清单、权限、版本化帧和结构化错误契约；以模型往返和无效输入测试验证。
- [ ] 1.3 实现 RustNativeDriver 与每插件 Rutis adapter，覆盖启动失败回滚、依赖失效重启、取消、逆序清理；运行宿主 crate 定向测试并记录结果。

## 2. Single Go Plugin Hub 与异步桥

- [ ] 2.1 检查 rust2go 的版本、生成代码、GC/cgo 配置、取消和目标支持；编写可复现评估记录，并对照手写 C ABI / cgo-rs 说明 Android/iOS 失败时的候选回退。
- [ ] 2.2 建立 `core_go/venire_go_hub` 的单一 Go module 注册表与 C ABI 入口，实现发现、启动、调用、取消、停止和 panic 转错误；运行 `go test ./...` 验证多插件共用单 runtime。
- [ ] 2.3 接通 GoHubDriver 与逐插件 Rutis adapter，实现跨边界请求、响应、事件、错误和清理；用 macOS 集成测试验证 Rust↔Go 调用、依赖门控和 LIFO 清理。
- [ ] 2.4 将 Go 构建输出限定在 Cargo `OUT_DIR`，固定工具版本并声明 rerun 输入；在全新 target 目录执行 Cargo 构建以验证增量与干净构建行为。

## 3. Android 与 iOS 本地运行门禁

- [ ] 3.1 用实际 Venire Flutter/Rust 构建链验证 rust2go 与 Go Hub 的 Android arm64 编译、归档链接和 APK ABI 裁剪；输出 ELF/ABI 检查结果与构建日志。
- [ ] 3.2 用实际 Venire Flutter/Rust 构建链验证 iOS device 与 simulator 的 Go Hub 编译、归档链接和签名；确认原生代码随 App Bundle 分发且无运行时下载路径。
- [ ] 3.3 在 Android 与 iOS 真机或模拟器执行 FRB 调用、并发请求、取消、重复启动/关闭及 Go runtime 信号压力验证；保存设备、系统版本、命令和结果，未通过的平台标为 unsupported。
- [ ] 3.4 若 rust2go 未覆盖任一移动目标，先验证 Venire-owned C ABI adapter 是否能复用同一 Hub 与帧契约；只有该路径通过相同构建和运行门禁后才保留五端目标。

## 4. 桌面分发与 FRB 接线

- [ ] 4.1 验证 Linux 单一 Go c-archive 的 Rust 链接和运行，验证 Windows MSVC 下 Go Hub DLL 的装载、错误传播和关闭；分别运行目标平台构建与集成检查。
- [ ] 4.2 经 FRB 2.12.0 生成绑定暴露异步插件宿主调用，在 unified App 装配 Rust 与 Go 插件；运行桥接测试并确认调用不会阻塞 Flutter UI isolate。
- [ ] 4.3 验证凭据和 QuickJS 边界：Cookie、宿主 Token、数据库句柄不得进入插件帧或脚本参数；运行相关 Rust、桥接和 QuickJS 契约测试。
- [ ] 4.4 验证 VenireQjsPluginHost、Breeze 插件 ABI 与 NativeSourceDriver 回归；运行现有源契约及 QuickJS 定向测试并记录任何行为漂移。

## 5. 首个产品 Go 插件与发布验收

- [ ] 5.1 在通用宿主通过平台门禁后，单独评估 xsh 作为首个真实 Go 插件的拆分和许可证/构建边界；形成独立接入提案与调用契约，不把产品接入混入 Hub 基础 crate。
- [ ] 5.2 执行 `openspec validate --specs --strict` 并核对新增 Requirement 与 `openspec/ids.yaml` 的标题映射；保存验证结果后再申请归档。

## Workflow follow-up

- 平台证据、Rutis/rust2go 版本与 cgo/GC 安全审查完成后，按 ADR-0031 更新决策状态与稳定 ID 状态。
- 通过评审及目标平台门禁后归档本 change；xsh 产品接入另建 OpenSpec change。
