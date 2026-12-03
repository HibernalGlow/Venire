# ADR-0011：Ptilo 后端纯血 Kotlin（CMP 兼容）与前端 1:1 Flutter 复刻边界

- **状态**：已采纳
- **日期**：2026-12-03
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0006](./0006-parity-and-verification-gates.md)、[ADR-0010](./0010-cross-platform-direct-network-rhttp-and-fallback.md)

## 背景与动机
1. 原版 Ptilo（`/Users/glow/Base/Code/Freya/Ptilo`）已经沉淀了完整且经过充分单测验证的纯 Kotlin Multiplatform（`commonMain`）核心体系：`:core:contracts`、`:core:domain`、`:core:application`、`:infrastructure:*`、`:gesture-engine:core`、`:cli` 与 `:mcp`，并直连 `upstream/pixiv-shaft` 与 `upstream/pipixiv`。
2. 在将 Ptilo 功能迁入 Venire 时，如果把后端业务逻辑用 Dart 重写一遍，不仅会制造双份真源、破坏与原版 Compose Multiplatform（CMP）的兼容性，还会让后续拉取上游 `pixiv-shaft` / `pipixiv` 更新和回流 Ptilo 变得极其困难。
3. 同时，Venire 的前端层已经沉淀了统一的设计系统与公共交互包（`venire_design_system`、`venire_shell_ui`、`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_network_direct`、`venire_widget_board`、`venire_contracts`）。

## 决策内容
确立 **「后端纯血 Kotlin（CMP 兼容）+ 薄桥接层 + 前端 1:1 Flutter 复刻并复用 Venire 公共组件」** 铁律：

1. **后端单一真源：100% 纯血 Kotlin（KMP / CMP 兼容）**
   - Ptilo 的全部领域模型、业务用例、Search V3 筛选引擎、12 维榜单、本地热度榜二次筛选、按需标签池 5 表（Room v14）、收藏/留存（Keep）/稍后再看/屏蔽、可逆模板下载调度、动图导出、小说读取导出、`$1/Protractor` 混合手势识别（`:gesture-engine:core`）、统计/回顾引擎、云同步快照、CLI 与 MCP 全部保留在**纯 Kotlin 代码**中。
   - **严禁将 Ptilo 后端业务逻辑用 Dart 重新实现一份平行真源**。新增任何 Ptilo 业务能力必须先在纯 Kotlin 层实现并保持与 Compose Multiplatform（`Ptilo`）兼容，再通过桥接协议暴露给 Flutter。
2. **薄桥接层：`core_jvm/ptilo_bridge` + `bridges/ptilo_jvm`**
   - `core_jvm/ptilo_bridge`：纯 Kotlin Gradle 复合构建（`includeBuild` 直连 Ptilo 纯 Kotlin 模块，零源码拷贝），提供基于标准输入输出 NDJSON JSON-RPC 的按需懒启动本地守护桥（Desktop 休眠态 0 内存），并保持与 Android JNIgen 通道一致的契约。
   - `bridges/ptilo_jvm`：纯 Dart 薄客户端包，只负责进程懒启停、JSON-RPC 编解码、强类型 DTO 映射与故障隔离降级，不含业务规则。
3. **前端 1:1 UI 复刻 + 复用 Venire 公共组件**
   - `flutter/modules/module_ptilo` 1:1 复刻原版 Ptilo 全部 11 个主导航 Tab（推荐、发现、榜单、动态、搜索、收藏、回顾、数据、我的、下载、设置）、画师/小说/搜索气泡工作区与便当详情页。
   - 所有跨模块公共能力与 UI 骨架必须优先复用 Venire 公共包（`venire_design_system`、`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_network_direct`、`venire_contracts`），并遵守模块隔离规则（禁止横向 import 其他 `modules/*`）。
   - 免代理直连网络策略由 `venire_network_direct` 统一调度（ADR-0010），支持 Rust `rhttp`（DoH/ECH/SNI-Bypass）与原版 Ptilo JVM 通道切换。
4. **单文件行数上限（继承 Ptilo 规范）**
   - `core_jvm/`、`bridges/ptilo_jvm/` 与 `flutter/modules/module_ptilo/` 下所有自有源码文件单文件严格 `<= 1000` 物理行，超限前按职责拆分。

## 验收要求
- 纯 Kotlin 桥接层 `core_jvm/ptilo_bridge` 必须通过 JUnit4 测试，真调 Ptilo 纯 Kotlin 核心用例与手势引擎；
- Dart 桥接包 `bridges/ptilo_jvm` 必须通过协议、懒启动与故障降级单测；
- `flutter/modules/module_ptilo` 必须通过全 11 Tab 交互、契约移交 Rossi、布局比例门禁与 UI 对齐测试。
