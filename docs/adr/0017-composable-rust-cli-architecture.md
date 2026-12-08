# ADR-0017：Venire Rust 可组合 CLI 架构（Composable CLI Host + CommandDescriptor 单一真源）

- **状态**：已采纳（“Ptilo 后端永久纯血 Kotlin”相关表述由 [ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md) 修订，CLI 架构本身不变）
- **日期**：2026-12-05
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0003](./0003-per-module-vendor-and-upstream-sync.md)、[ADR-0011](./0011-ptilo-pure-kotlin-cmp-compatibility.md)、[ADR-0014](./0014-ptilo-bridge-event-stream-and-single-channel.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)

## 背景与动机

1. **双产品形态共生**：Rossi 既是 Venire 的一个核心业务模块，也是可以独立构建与发行的 CLI/桌面产品；Ptilo 后端按 ADR-0018 正渐进锈化为 `vendor/ptilo/rust/` Rust Workspace 单一真源，Kotlin 桥接（`core_jvm/ptilo_bridge` 的 NDJSON v1.1 单通道）在过渡期保留为回退路径。如果分别为 `venire` 和 `rossi` 各写一套命令行解析与执行逻辑，必然导致参数漂移、维护翻倍和双套数据库/服务初始化冲突。
2. **统一自动化与多端消费**：除终端人工操作外，Venire 还需要向 MCP Server、Agent 工作流、JSON-RPC 与 Flutter UI 暴露结构化命令能力与 Schema。若将 Clap `Command` 当作唯一定义来源，无法无损生成 MCP `tools/list`、`output_schema` 与权限声明。
3. **物理边界与缓存约束**：
   - `vendor/rossi/rust/Cargo.toml` 的根包 `windcore` 仅输出 `cdylib`/`staticlib` 并强绑定 `flutter_rust_bridge = "=2.12.0"` 与三段互斥 `cfg` 的 `ort`，不适合让 CLI 直接依赖整个 `windcore`，也不能将 Venire 宿主 CLI 写入 `vendor/rossi` 污染 `venire` 子模块分支（ADR-0003）；
   - Ptilo 业务核心严禁在 Rust 中重写（ADR-0011），Rust 侧必须复用 `core_jvm/ptilo_bridge` NDJSON v1.1 协议（ADR-0014）；
   - 全仓 Rust 产物共用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`（ADR-0002）。

## 决策内容

### 1. 独立 Rust Workspace（`cli/`）与模块分层

在 Venire 根目录建立独立 Cargo Workspace `cli/Cargo.toml`（`edition = "2024"`、`resolver = "3"`），划分 6 个 crate：

- `venire-cli-core`：核心协议与宿主引擎，定义 `CommandDescriptor`、`ArgSpec`、`Permissions`、`CommandHandler`、`CliModule`、`CapabilityRegistry`、`RuntimeContext`、`OutputSink`、`CliError` 与 `CliHost`（将 `CommandDescriptor` 编译为 Clap 4 命令树并支持 `schema` 导出）。
- `venire-cli-rossi`：Rossi 可组合 CLI 模块（实现 `CliModule` 并向 `CapabilityRegistry` 注册 Rossi 能力适配器；后续 M2 按需直连 `rossi_local_core` / `rossi_ocr_core` / 独立 DB crate，不依赖 `windcore` FRB 胶水）。
- `venire-cli-ptilo`：Ptilo 可组合 CLI 模块（薄 Rust NDJSON v1.1 客户端，复用 `PtiloDaemonMain` 的 `BridgeRequest`/`BridgeResponse`/`BridgeEvent` 单通道，零业务逻辑重写）。
- `venire-cli-cross`：跨项目命令层（`search`、`library`、`metadata`、`task`），严格只依赖 `CapabilityRegistry` 抽象接口，禁止直接 import Rossi 或 Ptilo 内部实现。
- `venire-cli`：统一宿主二进制 `venire`，挂载 `rossi`、`ptilo` 子命名空间，并将 `cross` 命令提升至根层级（`venire search --source all|rossi|ptilo`），同时提供 `venire schema` 与 `venire completions`。
- `rossi-cli`：独立发行二进制 `rossi`，直接将 `RossiCliModule` 挂载至根节点（`rossi search`、`rossi library scan` 等），与 `venire rossi ...` 共享 100% 相同的命令定义、执行器与输出 Schema。

### 2. `CommandDescriptor` 单一真源

所有命令统一通过 `CommandDescriptor`（`id`、`namespace`、`path`、`summary`、`args`、`input_schema`、`output_schema`、`permissions`、`streaming`）声明：

- **Clap 4 终端解析**：由 `CliHost` 在启动时动态编译为 `clap::Command`，解析后的 `ArgMatches` 统一转为 JSON `Value` 传入 `CommandHandler::execute`；
- **结构化输出**：全局支持 `--format human|json|ndjson`，流式命令（扫描、下载、OCR）经 `OutputSink::emit_event` 推送进度帧；
- **MCP / Agent / Flutter 复用**：通过 `venire schema` 导出全量描述符 JSON，M3 阶段由 `venire-cli-mcp` 直接映射为 MCP `tools/list` 与 `tools/call`。

### 3. 统一 `RuntimeContext`（惰性加载与防双锁）

`RuntimeContext` 持有全局配置（`VenireProfile`）与 `CapabilityRegistry`，对重资源（Rossi 本地库/ONNX、Ptilo JVM Daemon 连接）采用惰性按需初始化：

- 执行 `venire rossi ...` 不拉起 Ptilo JVM；
- 执行 `venire ptilo ...` 不加载 Rossi 本地推理引擎；
- Ptilo 连接优先探测已运行的本机 Daemon Socket，未运行时再按需拉起短生命周期 `PtiloDaemonMain` 子进程，避免 SQLite 锁竞争与双倍内存开销。

## 2026-12-08 修订（对齐 ADR-0018 / ADR-0021 / ADR-0023）

随着 Ptilo 后端完成单 Rust 化（ADR-0018）、独立发行壳收归各自子模块（ADR-0021）以及共享 `.freya` 数据目录落地（ADR-0023），CLI Workspace 按以下四段重组，使各子模块可独立编译、测试与发行自己的 CLI 二进制，同时继续被 Venire 统一宿主零重复挂载：

1. **共享协议层 `core/venire_cli_core`**：从 `cli/` 提升至 `core/`（与 `core/freya_core` 同级），承载 `CommandDescriptor`、`CliModule`、`CliHost`、`CapabilityRegistry` 与基于 `freya_core` 的 `VenireProfile`（支持 `--freya-root`、`--ptilo-db`）。
2. **Ptilo 子模块自有 CLI `vendor/ptilo/rust/crates/ptilo-cli`**：同时输出 `ptilo_cli` 库（`PtiloCliModule`）与独立二进制 `ptilo`（`MountMode::RootPromoted`），直连同工作区 `ptilo-engine`，移除旧版 Kotlin NDJSON Daemon 占位代码，支持本地采集预设与采集数据导出导入、老版 `ptilo_room.db` 直导、ZIP 备份与三路云同步。
3. **Rossi 子模块自有 CLI `vendor/rossi/rust/rossi_cli`**：纳入 `vendor/rossi/rust` Workspace `members`（保持 `default-members = ["."]` 不影响 `windcore` 构建），同时输出 `rossi_cli` 库（`RossiCliModule`）与独立二进制 `rossi`，零依赖 `windcore` FRB 胶水。
4. **Venire 薄装配层 `cli/`**：收敛为 `venire-cli-cross` + `venire-cli`（`venire` 二进制），直接 path 依赖 `core/venire_cli_core`、`vendor/ptilo/rust/crates/ptilo-cli` 与 `vendor/rossi/rust/rossi_cli`，移除主仓冗余的 `rossi-cli`。

## 分阶段实施与验收

- **M0（本阶段）**：落地 `cli/` Workspace、`venire-cli-core`、`venire-cli-rossi`、`venire-cli-ptilo`、`venire-cli-cross`、`venire-cli`、`rossi-cli` 完整骨架与单元测试，`venire` / `rossi` 双入口共享同一命令与能力注册表。
- **M1**：打通 `venire-cli-ptilo` 与真实 `core_jvm/ptilo_bridge` NDJSON v1.1 进程/Socket 通信与流式下载进度条。
- **M2**：`venire-cli-rossi` 直连 `rossi_local_core` / `rossi_ocr_core` 实现真实漫画扫描、归档检视与 OCR 管线，并打通 `venire-cli-cross` 跨源并发搜索。
- **M3**：新增 `venire-cli-mcp`（`venire mcp serve`），自动从 `CommandDescriptor` 暴露统一 MCP 工具集。

## 从 CMP 恢复快速回顾已读标记

先关闭正在使用目标库的 Venire/Ptilo，再预演和导入：

```sh
venire --format json ptilo storage import-read-marks --with-history --dry-run
venire --format json ptilo storage import-read-marks --with-history
```

不指定路径时，从 Freya 项目目录及旧 `~/.ptilo` 位置查找 CMP 的 `quick-review-v1/state.json` 和 `ptilo_room.db`。也可用 `--snapshot`、`--room-db` 指定一个或两个来源，或用全局 `--ptilo-db` 选择目标 Rust 库。独立 CLI 对应 `ptilo storage import-read-marks`。

- 按账号合并 CMP 的明确已读及看图进度。Room 的 `RECALL_READ` 视为已读，`WORK_VIEW` 仅补封面页进度，不会把多页作品整部标记为已读。已有回顾批次、偏好和重置决定不覆盖。
- `--with-history` 另外补入 Room 浏览历史，供「浏览历史」来源回顾；它不将整张历史表标记为已读，也不覆盖目标库已有记录。要重看已读作品，在回顾设置中关闭「过滤已读」。
- 源文件只读，目标库使用一个事务；`--dry-run` 不写目标库，重复执行不会再增加同一记录。
