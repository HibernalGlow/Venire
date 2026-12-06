# ADR-0018：Ptilo 后端渐进锈化、双绑定（FRB + Gobley/UniFFI）与 Room 原地接管架构

- **状态**：已采纳（修订 [ADR-0011](./0011-ptilo-pure-kotlin-cmp-compatibility.md) 与 [ADR-0017](./0017-composable-rust-cli-architecture.md) 中“Ptilo 后端永久纯血 Kotlin”条款）
- **日期**：2026-12-05
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0003](./0003-per-module-vendor-and-upstream-sync.md)、[ADR-0010](./0010-cross-platform-direct-network-rhttp-and-fallback.md)、[ADR-0011](./0011-ptilo-pure-kotlin-cmp-compatibility.md)、[ADR-0012](./0012-behavioral-ui-parity-infrastructure.md)、[ADR-0014](./0014-ptilo-bridge-event-stream-and-single-channel.md)、[ADR-0017](./0017-composable-rust-cli-architecture.md)

## 背景与动机

1. **双运行时维护成本**：Venire 现已通过 `ADR-0011` 与 `ADR-0014` 打通 Flutter ↔ Kotlin 真后端（Desktop 走 `PtiloDaemonMain` NDJSON 子进程，Android 走单入口 `MethodChannel + EventChannel` + Room 3），但长期来看仍需在 Android（Kotlin/JVM + Room3）、Desktop（独立 JVM Daemon + sqlite-jdbc）与 Rossi（Rust + FRB）之间维护多套运行时与桥接层。
2. **Rust 基础设施已在仓内成熟**：`core/rossi_rust` 已验证 `flutter_rust_bridge = "=2.12.0"`、`tokio`、`reqwest`、`rusqlite (bundled)`、`rquickjs`（`quickjs-ng`）及三段互斥 `ort`（CoreML / DirectML / CPU），共享构建缓存 `/Volumes/BOX/rossi-target` 与 `cli/` Rust 可组合 CLI（ADR-0017）均已就位。
3. **保护 CMP 与现有用户数据**：原版 `Ptilo`（Compose Multiplatform）仍为生产基线，且拥有 483 个文件 / 73,647 行既有 Kotlin 后端代码与 Room 3.0.3 SQLite 用户数据。严禁一次性推倒重写，也不得要求用户迁移或重建数据库文件。

## 决策内容

确立 **「独立 Rust Workspace 单一真源 + 双绑定（Flutter 走 FRB / CMP 走 Gobley+UniFFI）+ Strangler Fig 逐域切流 + Room SQLite 原地接管」** 路线：

### 1. 物理边界与对称目录（严守 ADR-0003 子模块隔离）

- **真源目录**：在 `vendor/ptilo/rust/` 建立独立 Cargo Workspace（`edition = "2024"`、`resolver = "3"`），并在 Venire 根目录通过相对软链 `core/ptilo_rust -> ../vendor/ptilo/rust` 挂载（与 `core/rossi_rust -> ../vendor/rossi/rust` 完全对称），共用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`。
- **Crate 分层**（所有自有源码文件保持单文件 `<= 1000` 物理行）：
  - `crates/ptilo-contracts`：跨语言 DTO、错误码、v1.1 事件帧与 Shared Fixture 模型。
  - `crates/ptilo-gesture`：`$1/Protractor` 纯 Rust 手势与命令引擎（M0 首发真业务模块）。
  - `crates/ptilo-domain`：Search V3、12 维榜单、本地热度榜二次筛选、标签池查询规则与下载路径模板。
  - `crates/ptilo-storage`：`rusqlite (bundled)` 存储层与独立 SQL 迁移文件（`migrations/V001__*.sql`）。
  - `crates/ptilo-network`：Pixiv OAuth/API、多源 Booru 适配、可取消并发下载与节流事件流（直连策略复用 `venire_network_direct`）。
  - `crates/ptilo-core`：Application UseCase 聚合与统一异步运行时门面（纯 Rust，零 FFI 宏污染）。
  - `bindings/ptilo-uniffi`：面向 CMP/Kotlin 的薄 UniFFI 绑定层，由 **Gobley** 接入 `vendor/ptilo` Gradle（Android 与 JVM Desktop，平台互操作由生成绑定封装）。
  - `bindings/ptilo-frb`：面向 Venire Flutter 的薄 FRB 2.12.0 绑定层，与 `windcore` 符号隔离。

### 2. 双内核 Strangler Fig 切流与四象限验证

- **Flutter 侧路由**：在 `PtiloCoreClient` 下引入 `PtiloBackendRouter`，按能力域（Capability Feature Flag）分派到 `PtiloRustFrbTransport` 或现有 Kotlin 传输层（`PtiloNdjsonDaemonTransport` / `PtiloAndroidChannelTransport`）。上层 `module_ptilo` 零感知。
- **CMP 侧路由**：原版 Ptilo 各 UseCase 接口保留 `BackendSelector`，按模块在 Kotlin 实现与 `Gobley/UniFFI` Rust 实现间切换。
- **共享契约夹具（Shared Fixtures）**：统一存于 `vendor/ptilo/migration/contracts/<capability>/`，同时由 Kotlin（JUnit4/Kotest）与 Rust（`cargo nextest` + `insta`）执行等价断言。
- **四象限矩阵**：Nightly / Release 覆盖 `CMP+Kotlin`、`CMP+Rust`、`Flutter+Kotlin`、`Flutter+Rust`，复用 `ADR-0012`（`task test:parity`）与 `PTILO_MIGRATION_LEDGER.json`（`task verify:migration`）。

### 3. 生成绑定优先与线程边界

- **Flutter → Rust**：新增和改造中的 Rust 能力优先接入 FRB 2.12.0 生成绑定，不在业务层手写 `dart:ffi`、动态库符号查找或 C ABI JSON 通道。网络、文件、数据库和耗时计算使用 FRB 异步入口，不使用同步绑定（如 `#[frb(sync)]`）在 UI isolate 执行；给同步 FFI 外层套 `Future` 不会转移执行线程。
- **Kotlin/CMP → Rust**：Android 与 Desktop 使用同一份 UniFFI 契约，由 Gobley 生成 Kotlin 绑定并经 Gradle 接入。不新增业务自己的 `external` 函数、JNI 导出或手写 JNA 绑定；生成层内部使用的原生互操作不在限制范围内。优先采用挂起接口，无法避免的阻塞调用须由适配层调度到后台，不能占用主线程。
- **运行时接线**：Flutter 默认使用 `PtiloRustFrbTransport`，旧的 `PtiloSingleRustTransport` / 手写 Dart FFI 已移除。`libptilo_uniffi` 同时导出生成的 FRB 与 UniFFI 符号，两个入口复用同一 Rust 分发器。Android 的平台 TLS 初始化不承载业务 RPC；纯 Kotlin 回退是独立路径，不能作为生成绑定通过的证据。
- **例外与验收**：生成绑定确实无法覆盖特定平台或 ABI 时，评审须记录缺口、受影响平台、隔离的薄适配层、非阻塞验证和退役条件。切流要在目标包验证实际命中 FRB / Gobley 生成绑定；分别覆盖兼容回退。Flutter 对网络与磁盘场景用 profile 验证 UI isolate 未被阻塞；CMP 验证主线程不受阻塞。

### 4. Room 3.0.3 → Rust Storage 原地接管铁律

不重建数据库、不复制用户数据，由 Rust `rusqlite (bundled)` 原地接管原有 SQLite 文件，完整保留：**原表名、字段名与类型、主键与索引、外键约束、`PRAGMA user_version` 及现有全部数据**。

1. **Schema 唯一真源**：以 Room 导出的真实 SQL Schema / `sqlite_master` 快照为起点生成 `crates/ptilo-storage/migrations/`，**严禁根据 `@Entity` 凭空猜测表结构**。
2. **六步安全接管顺序**：
   - 阶段 A（现状）：保留 Room 3.0.3，不改表结构，不影响 CMP 生产使用；
   - 阶段 B：抽象独立 Storage Contract（`ArtworkRepository`、`BookmarkRepository`、`KeepRepository`、`LocalPoolRepository`、`DownloadRepository` 等）；
   - 阶段 C：先完成无 DB 依赖模块（手势、领域纯计算、网络/任务调度）并验证 Gobley + FRB 双绑定；
   - 阶段 D：Rust Storage 基于真实 Schema 在临时库跑满 CRUD、事务、索引、外键与版本迁移测试，并在生产库副本上做只读影子比对（Shadow Read Diff）；
   - 阶段 E：执行数据库接管——**先备份原 `.db`/WAL 文件 → 关闭 Room 连接 → 切换至 Rust Storage → 执行 `PRAGMA integrity_check` + `PRAGMA foreign_key_check` 校验**；
   - 阶段 F：CMP 与 Flutter 统一经各自绑定访问同一份 Rust Storage，验证稳定后再移除 Room 业务访问代码。
3. **单一写入权（Single-Writer）**：双内核共存期允许双读比对，**严禁 Room 与 Rust 同时作为同一份 SQLite 数据的生产写入方**。

## 分阶段路线图（M0 → M4）

| 阶段 | 核心目标 | 验收门禁 |
| --- | --- | --- |
| **M0（双绑定 POC 与底座）** | 落地 ADR-0018、`ptilo-incremental-migration` Skill、`vendor/ptilo/rust/` Workspace、`core/ptilo_rust` 软链、`ptilo-gesture`（`$1/Protractor` 100% 移植）+ 异步任务取消/进度流原型 + Shared Fixtures + `ptilo-storage` 校验骨架 | `cargo test` 全绿；Shared Fixture 与 Kotlin `HybridGestureRecognizerTest` 行为 100% 一致；Workspace 边界与软链完好 |
| **M1（纯计算域切流）** | 迁移 `core/contracts` + `core/domain`（Search V3、12 维榜单、二次筛选、路径模板）；接通 `Gobley/UniFFI` 与 `FRB 2.12.0` 双端绑定与 `PtiloBackendRouter` | 四象限纯计算域契约测试全绿；CMP 与 Flutter 运行时分别命中 Gobley / FRB，另测回退 |
| **M2（网络与下载切流）** | 迁移 `pixiv-network`、`booru-network`、`core/application` 无 DB 用例；复用 `venire_network_direct`（ADR-0010）；Tokio 承载并发下载与 v1.1 节流事件推流 | 真实 API / 断点下载 / 取消与 `download.progress` 事件流通过双端集成测试 |
| **M3（Room → Rust SQLite 原地接管）** | 导出 Room v14 权威 Schema，完成 `ptilo-storage` CRUD / 索引 / 5 表标签池 / 同步快照；执行备份 → 关 Room → 接管 → `integrity_check` 闭环 | 真实生产副本原地接管零丢数、`integrity_check == ok`、单写入权验证通过 |
| **M4（运行时收口与退役）** | `MediaAI` 并入 Rossi `ort` 基座；插件系统评估迁至 `rquickjs`；`venire-cli-ptilo` 切进程内直连 `ptilo-core`；下线 Desktop JVM Daemon 与 Android Kotlin 后端 | Venire Flutter（`unified` 的 Ptilo 入口）与 `vendor/ptilo` CMP 全量回归绿灯，零 JVM Daemon 进程残留 |
