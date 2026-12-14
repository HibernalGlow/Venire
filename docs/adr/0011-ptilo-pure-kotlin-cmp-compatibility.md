# ADR-0011：Ptilo 后端纯血 Kotlin（CMP 兼容）与前端 1:1 Flutter 复刻边界（历史基线，已被 ADR-0018 修订）

- **状态**：已被 [ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md) 修订（2026-12-05 起渐进锈化；下文“永久纯血 Kotlin”条款仅作历史基线，不再是现行决策）
- **日期**：2026-12-03
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0006](./0006-parity-and-verification-gates.md)、[ADR-0010](./0010-cross-platform-direct-network-rhttp-and-fallback.md)、[ADR-0014](./0014-ptilo-bridge-event-stream-and-single-channel.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)

> **现行决策见 [ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)**：Ptilo 后端以 `vendor/ptilo/rust/`（Venire 侧软链 `core/ptilo_rust`）Rust Workspace 为单一真源，Flutter 经 FRB 2.12.0（`PtiloBackendRouter`）、CMP 经 Gobley/UniFFI 双绑定按 M0–M4 渐进切流；Kotlin 后端与 NDJSON / MethodChannel 桥接在过渡期保留为兼容回退路径，不再承载新增业务逻辑。本 ADR 以下内容记录 2026-12-03 的历史决策，其中第 2–4 条（桥接、前端 1:1、行数上限）在过渡期仍有效，凡与 ADR-0018 冲突处以 ADR-0018 为准。

## 背景与动机
1. 原版 Ptilo（`/Users/glow/Base/Code/Freya/Ptilo`）已经沉淀了完整且经过充分单测验证的纯 Kotlin Multiplatform（`commonMain`）核心体系：`:core:contracts`、`:core:domain`、`:core:application`、`:infrastructure:*`、`:gesture-engine:core`、`:cli` 与 `:mcp`，并直连 `upstream/pixiv-shaft` 与 `upstream/pipixiv`。
2. 在将 Ptilo 功能迁入 Venire 时，如果把后端业务逻辑用 Dart 重写一遍，不仅会制造双份真源、破坏与原版 Compose Multiplatform（CMP）的兼容性，还会让后续拉取上游 `pixiv-shaft` / `pipixiv` 更新和回流 Ptilo 变得极其困难。
3. 同时，Venire 的前端层已经沉淀了统一的设计系统与公共交互包（`venire_design_system`、`venire_shell_ui`、`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_network_direct`、`venire_widget_board`、`venire_contracts`）。

## 决策内容
确立 **「后端纯血 Kotlin（CMP 兼容）+ 薄桥接层 + 前端 1:1 Flutter 复刻并复用 Venire 公共组件」** 铁律（**后端部分已由 ADR-0018 修订为 Rust 单一真源 + 渐进切流**）：

1. **后端单一真源：100% 纯血 Kotlin（KMP / CMP 兼容）—— 历史基线，已由 ADR-0018 修订**
   - Ptilo 的全部领域模型、业务用例、Search V3 筛选引擎、12 维榜单、本地热度榜二次筛选、按需标签池 5 表（Room v14）、收藏/留存（Keep）/稍后再看/屏蔽、可逆模板下载调度、动图导出、小说读取导出、`$1/Protractor` 混合手势识别（`:gesture-engine:core`）、统计/回顾引擎、云同步快照、CLI 与 MCP 全部保留在**纯 Kotlin 代码**中。
   - **严禁将 Ptilo 后端业务逻辑用 Dart 重新实现一份平行真源**。新增任何 Ptilo 业务能力必须先在纯 Kotlin 层实现并保持与 Compose Multiplatform（`Ptilo`）兼容，再通过桥接协议暴露给 Flutter。
   - **现行状态（ADR-0018）**：上述“必须先在 Kotlin 实现”已被取代——新增后端能力以 `vendor/ptilo/rust/` 的框架无关 Rust crate 为真源，Flutter 经 `PtiloBackendRouter` 的 FRB 通道、CMP 经 Gobley/UniFFI 消费；Kotlin 实现仅作过渡期回退，禁止在 Dart 或 Kotlin 适配层再写一份平行业务逻辑。Room 数据原地接管、单写入权与四象限验证按 ADR-0018 执行。
2. **薄桥接层：`core_jvm/ptilo_bridge` + `bridges/ptilo_jvm`**（过渡期继续有效；Flutter 侧新增 `PtiloBackendRouter` 按能力域分派 Rust FRB / Kotlin 传输）
   - `core_jvm/ptilo_bridge`：纯 Kotlin Gradle 复合构建（`includeBuild` 直连 Ptilo 纯 Kotlin 模块，零源码拷贝），提供基于标准输入输出 NDJSON JSON-RPC 的按需懒启动本地守护桥（Desktop 休眠态 0 内存），并保持与 Android 进程内通道一致的契约。
   - `bridges/ptilo_jvm`：纯 Dart 薄客户端包，只负责进程懒启停、JSON-RPC 编解码、强类型 DTO 映射与故障隔离降级，不含业务规则。
   - **同一套 `BridgeRequest` / `BridgeResponse` / `BridgeEvent`（v1.1，详见 [ADR-0014](./0014-ptilo-bridge-event-stream-and-single-channel.md)）契约按平台分派到两种传输**（`PtiloAndroidChannelTransport.resolvePlatformTransport()`）：
     - **Desktop**：`PtiloNdjsonDaemonTransport` 懒启动 `ptilo-bridge-daemon` 子进程，通过 `stdout` 同时承载响应帧与主动推送的 `event` 推流帧（下载进度、收藏、留存变更）。
     - **Android（已退役 Kotlin 进程内通道，venire 分支现行 Rust fat 核心）**：早期 `PtiloAndroidChannelTransport` 走单入口 Flutter `MethodChannel("org.venire.ptilo/bridge")` + `EventChannel("org.venire.ptilo/bridge_events")`（**不使用 JNIgen**），经 `unified/android` 的 Gradle `includeBuild` 把 ptilo KMP 模块编进 APK。ADR-0018 后 Android 端已改为纯 Rust fat 核心：`settings.gradle.kts` 不再 `includeBuild`，`buildPtiloRust` 编出 `libptilo_uniffi.so`，Dart 经 FRB 消费，平台薄壳 `PtiloAndroidTls` 只做 TLS/SQLite 初始化。桌面端守护桥（`core_jvm/ptilo_bridge`）当前仍通过 `includeBuild` 直连 `vendor/ptilo` 的 Kotlin KMP 模块； venire 分支已移除 ptilo 的嵌套 upstream submodule，这些 Kotlin 模块的构建脚本需随之调整（Desktop 后端最终也应以 ADR-0018 的 Rust core 为真源）。
     - **无宿主环境**（`flutter test`）：回退 `LoopbackPtiloTransport`。它只用于单测，**不是可交付的运行时路径** —— 任何真机/桌面包都必须落在上面两条真实传输上。
   - 历史 Android 接线要点（Kotlin KMP 路径已退役，仅作迁移回溯）：
     - 旧 `unified/android/settings.gradle.kts` 曾用 `dependencySubstitution` 覆盖全部 `org.ptilo:*` 坐标；现行配置已移除，不再需要。
     - 旧 `org.venire.ptilo.bridge` 包只存在于 `core_jvm/ptilo_bridge/src/shared/kotlin`，`sourceSets` 相对路径从 `android/app` 往上数 5 层才到仓库根；这一路径已被 UniFFI 生成绑定的 `kotlin.srcDir` 取代。
     - 旧 Kotlin KMP 路径下 `upstream/pixiv-shaft` 与 `upstream/pipixiv` 是构建期硬依赖，CI 需显式递归拉取；venire 分支已移除这两个嵌套 submodule 及对应 CI 拉取，Rust 核心只依赖普通目录 `upstream/pixiv-api`（`pixiv-client` 本地 crate）。
3. **前端 1:1 UI 复刻 + 复用 Venire 公共组件**
   - `flutter/modules/module_ptilo` 1:1 复刻原版 Ptilo 全部 11 个主导航 Tab（推荐、发现、榜单、动态、搜索、收藏、回顾、数据、我的、下载、设置）、画师/小说/搜索气泡工作区与便当详情页。
   - **阅读器本体不在复刻范围内**：图片/漫画归 Rossi，小说归 Fushi；Ptilo 只对账详情与回顾入口、宿主接入和来源数据回传，见 [ADR-0015](./0015-reader-component-reuse-session-delegate-and-swimlane-responsive.md)。
   - 所有跨模块公共能力与 UI 骨架必须优先复用 Venire 公共包（`venire_design_system`、`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_network_direct`、`venire_contracts`），并遵守模块隔离规则（禁止横向 import 其他 `modules/*`）。
   - 免代理直连网络策略由 `venire_network_direct` 统一调度（ADR-0010），支持 Rust `rhttp`（DoH/ECH/SNI-Bypass）与原版 Ptilo JVM 通道切换。
4. **单文件行数上限（继承 Ptilo 规范）**
   - `core_jvm/`、`bridges/ptilo_jvm/` 与 `flutter/modules/module_ptilo/` 下所有自有源码文件单文件严格 `<= 1000` 物理行，超限前按职责拆分。

## 验收要求
- 纯 Kotlin 桥接层 `core_jvm/ptilo_bridge` 必须通过 JUnit4 测试，真调 Ptilo 纯 Kotlin 核心用例与手势引擎（过渡期回退路径）；锈化部分按 ADR-0018 通过 Rust crate 测试、Shared Fixture 等价断言与 FRB / Gobley+UniFFI 双绑定测试；
- Dart 桥接包 `bridges/ptilo_jvm` 必须通过协议、懒启动与故障降级单测；
- `flutter/modules/module_ptilo` 必须通过全 11 Tab 交互、契约移交 Rossi、布局比例门禁与 UI 对齐测试；
- **Android 腿必须真实编译进 APK**：`:app:compileReleaseKotlin` 通过，且产物里 `PtiloAndroidBridgeHost` 注册的 `org.venire.ptilo/bridge` 通道可用。判据打在编译与产物上，不看「代码写了」—— 桌面 daemon 能跑不代表 Android 那条腿通了，两者传输方式完全不同。
- 跨框架行为等价由 [ADR-0012](./0012-behavioral-ui-parity-infrastructure.md) 的 `ParityTrace` 门禁保障（`task test:parity`）。
