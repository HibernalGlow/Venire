# ADR-0031：Rutis Rust 宿主与单 Go Hub 的跨平台原生插件架构

- **状态**：已采纳架构方向，五端 Go Hub 构建与运行仍待验证
- **日期**：2026-12-14
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0017](./0017-composable-rust-cli-architecture.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0020](./0020-ptilo-native-source-and-rust-download-transport.md)
- **关联规格**：[unified-plugin-host](../../openspec/changes/unified-plugin-host/proposal.md)，`backend-contracts`、`module-integration`、`distribution`

## 背景与问题

Venire 已有 Rust 核心与 FRB 2.12.0 生成绑定、Rossi QuickJS 站点插件宿主、Rust `NativeSourceDriver`，并计划复用 Go 实现的 xsh 等能力。Rutis 纯 Rust crate 与静态 Rust 插件已在隔离探针中构建为 Android arm64 和 iOS arm64 目标产物，证明其 Rust 代码可交叉编译；此证据没有覆盖 Go c-archive、Flutter App 链接、设备执行或不同 runtime 的并发行为。

单独进程或每插件一个 Go 动态库不能作为移动端统一模型。五端目标需要单一 Go runtime、随应用构建的原生代码，以及能保持 Rust 插件生命周期语义的语言桥接层。rutis、rust2go 与 Go Hub 的平台和 ABI 能力须以实际构建和运行证据为准。

## 决策

采用 **Rutis Rust 内核 + Venire-owned `PluginRuntimeDriver` + Single Go Plugin Hub + FRB Flutter 边界** 的架构方向：

1. **Rutis 是宿主生命周期内核**：在 `core/venire_plugin_host` 封装 rutis，管理插件注册、依赖就绪门控、服务发现、失败回滚、事件和逆序资源清理。初始阶段使用上游 crate，不 fork。
2. **插件身份由 Rust 宿主持有**：Rust 原生插件实现 Rutis plugin 接口。每个 Go 插件以独立 manifest 身份映射为 Rutis adapter；适配器共享同一 GoHubDriver，不为插件重复加载 Go runtime。
3. **Go Hub 是唯一 Go runtime**：`core_go/venire_go_hub` 在构建时聚合 Go 模块和注册表。Hub 暴露版本化 C ABI 与请求/响应/事件帧，覆盖发现、启动、调用、取消和停止。Go panic 在导出边界转为结构化错误；不得声称 `recover` 能隔离 Go runtime fatal、进程 abort 或内存破坏。
4. **驱动协议由 Venire 维护**：`PluginRuntimeDriver` 定义版本化帧、相关 ID、插件 ID、capability、取消、事件与错误语义。协议不直接暴露 Rutis 内部类型，避免 Go ABI 随 Rutis 内部重构漂移。
5. **rust2go 是首选候选桥，不是五端支持承诺**：先评估其 Cargo 构建、异步 FFI、所有权安全和桌面目标。上游列出的 Linux/macOS/Windows 支持不等于 Android/iOS 支持。其 README 文档要求关注 `GODEBUG=invalidptr=0,cgocheck=0` peer-pointer 运行设置，该设置须经具体版本的安全评审，不能当作普通环境配置略过。若目标平台未覆盖或安全边界不获接受，则对同一个 Go Hub 评估 Venire-owned 薄 C ABI；Rutis fork 不作为 Go 代码生成或交叉工具链的补救方式。
6. **Cargo 编排构建，工具链仍需安装**：`build.rs` 将 Go Hub 归档、链接信息和变更监听接入 Cargo。开发者仍需 Go、C linker、Android NDK 和 Xcode 等对应目标工具链。产物写入 Cargo `OUT_DIR`，Rust 缓存仍按 ADR-0002 使用 `/Volumes/BOX/rossi-target`。
7. **移动原生代码随 App 分发**：Android 与 iOS 只运行随应用构建并签名的原生插件代码。Android 保持现有 ABI 裁剪规则。安装后不下载或执行新的原生二进制。
8. **现有 QuickJS 与 NativeSource 并存**：不改变 `VenireQjsPluginHost`、Breeze 插件 ABI、Cookie 凭据隔离或 `NativeSourceDriver` 路由。QuickJS 迁移须另有兼容性和安全提案。FRB 继续是 Flutter 调用 Rust 的生成边界，不新增 Dart 手写 FFI、Android JNI 业务层或 iOS Swift 业务层。

## 平台接入基线

以下均为候选构建模式，状态需由 `unified-plugin-host` change 中的实际证据升级。宿主对这些产物的支持未经验证前，不得宣称目标平台完整可用。

| 平台 | Go Hub 候选产物 | 接入方式 | 状态 |
| --- | --- | --- | --- |
| macOS | 单份 `c-archive` | 链接进 Rust 宿主 | 未验证 |
| Linux | 单份 `c-archive` | 链接进 Rust 宿主 | 未验证 |
| Android arm64 | NDK 构建的单份 `c-archive` | 链接进随 APK 分发的 Rust 原生库 | 未验证 |
| iOS device / simulator | 每目标构建的单份 `c-archive` | 链接进 App 签名覆盖的 Rust 库 | 未验证 |
| Windows MSVC | 单份 `c-shared` Hub DLL | 随应用分发，通过显式宿主边界装载 | 未验证 |

Windows DLL 路径是平台工具链候选，不能当作静态链接已经验证。Android/iOS Rust-only Rutis 探针也不能替代 Go Hub、FRB 和真实应用的端到端验证。

## 决策依据与限制

- Rutis 具备 Rust 侧插件生命周期和依赖驱动重载模型，可避免 Venire 从零维护宿主内核。
- Go Hub 将多个 Go 模块组成一个进程内 Go runtime，符合单进程仅集成一份 Go runtime 的设计边界。
- rust2go 可减少 Cargo build 集成与 Rust/Go 异步调用胶水，但其 Android/iOS 支持、`GODEBUG` 检查配置的安全可接受性、生成代码安全属性和跨 runtime 并发行为目前为 `unknown`。
- Cargo 驱动不等于只有 Cargo 依赖。目标 Go 工具链、cgo 编译器、SDK、签名和分发步骤仍需显式管理。
- 本 ADR 确认宿主和桥接边界。Go Hub 五端可用性、Go 信号与 Dart VM 共存、Windows DLL 装载及 rust2go 安全审查均须通过对应门禁后才能标记 verified。

## 分阶段实施与验收

1. **M0 — 契约和桌面最小闭环**：建立 `core/venire_plugin_host` 与 `core_go/venire_go_hub`；验证一个 Rust 插件、两个 Go 插件共用一个 Hub，覆盖依赖启动、请求、取消、失败回滚和逆序清理。
2. **M1 — Android 与 iOS 风险门禁**：用真实 Flutter/Rust 构建链分别验证 Android arm64、iOS device 和 simulator 的 Go 构建、最终链接与 FRB 调用；设备或模拟器压测多线程、信号、取消和重复关闭。任何目标失败时，不将其声明为支持。
3. **M2 — Linux 与 Windows**：验证 Linux 静态归档，以及 Windows MSVC 宿主加载随包 DLL、结构化错误和清理。
4. **M3 — 首个业务 Go 插件**：通用宿主完成平台门禁后，另行评估 xsh 或其他 Go 模块的拆分与许可证边界，并通过独立 OpenSpec change 接入。
5. **M4 — 选择性 QuickJS 互操作**：仅当单独提案定义迁移对象、权限和 Breeze 兼容证据后，才考虑把脚本能力注册到统一宿主。

## 回退策略

若 Rutis 与 FRB 生命周期无法稳定协作，可替换 `core/venire_plugin_host` 内部内核而保留 Venire-owned manifest、帧和 driver 契约。若 rust2go 不能构建某目标，可在同一 Go Hub 上替换桥接实现。若 Go Hub 某移动目标未通过门禁，该目标停用 Go 插件注册，继续使用既有 Rust/QuickJS 路径，不提供运行时下载二进制作为回退。
