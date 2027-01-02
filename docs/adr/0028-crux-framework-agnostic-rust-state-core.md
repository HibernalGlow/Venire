# ADR-0028：基于 Crux 的框架无关 Rust 状态管理核心（`venire_state_core`）

- **状态**：已采纳（2026-12-09）
- **关联**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0014](./0014-ptilo-bridge-event-stream-and-single-channel.md)、[ADR-0017](./0017-composable-rust-cli-architecture.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0020](./0020-ptilo-native-source-and-rust-download-transport.md)、[ADR-0023](./0023-freya-dotdir-project-isolated-storage.md)、[ADR-0025](./0025-novel-reader-rust-core-and-fushi-replacement.md)

## 背景与问题

Venire 当前是一个跨平台、多前端形态（Flutter `unified`、Kotlin/CMP `vendor/ptilo`、纯 Rust `cli/venire-cli`）的统一客户端，但业务状态管理仍存在三处结构性痛点：

1. **前端状态栈割裂且强绑定框架**：目前 `unified` / `venire_shell_ui` / `ptilo_flutter` 使用 Flutter 原生 `ChangeNotifier` + `InheritedNotifier`，`module_rossi` 使用 `flutter_bloc`，`module_prisma` 与 `module_fushi` 使用 `flutter_riverpod`，而 `vendor/ptilo` CMP 侧使用 Kotlin `StateFlow`。业务状态逻辑在多端重复编写，难以保证行为一致。
2. **业务核心状态滞留在 UI Controller**：例如 `PtiloWorkspaceController` 与 `PtiloBulkDownloadManager` 承载了账号切换、留存（Keep）/ 收藏（Bookmark）/ 屏蔽（Mute）集合、批量下载状态机与过滤规则，导致 Controller 膨胀，且每次状态变更往往伴随 JSON-RPC 往返与全量重拉。
3. **桥接层污染纯 Rust 核心的风险**：仓库内部分历史 crate（如 `core/venire_bubbles_core`）直接依赖了 `flutter_rust_bridge`，使核心逻辑与特定跨语言桥接绑定，无法无缝复用到 Kotlin/CMP（UniFFI）与 CLI。

我们需要一套 **100% 框架无关（Framework-Agnostic）的纯 Rust 业务状态核心**，既不依赖 Flutter / Dart，也不绑定 FRB 或 UniFFI，使业务状态机成为整个 Venire 唯一的单一真源（Single Source of Truth）。

## 选型评估

| 候选方案 | 定位 | 评估结论 |
| :--- | :--- | :--- |
| **Crux (`crux_core 0.20+`)** | 纯 Rust TEA（Elm 架构）跨端状态核心 + `EffectRouter` | **采纳**。严格零 UI/FFI 依赖；`Event / Model / ViewModel / Effect / Command` 纯函数状态机极易测试；0.20 使用 `crux_core::effects::EffectRouter` 在 Rust 侧消化副作用，完美契合 Venire 多前端（Flutter + CMP + CLI） |
| **FRB + 自研 Store** | 直接在 FRB crate 里手写 Store | 不作为状态核心底座。FRB 应严格定位为 Flutter 专属传输层（`bindings/*-frb`），而非状态框架 |
| **Rinf** | Rust 驱动 Flutter 的消息框架 | **排除**。强绑定 Flutter 且上游已进入 Maintenance Mode（PR #703） |
| **Oxide** | 基于 FRB 的 Rust 状态管理 | **排除直接依赖，吸收其设计**。生态尚早（约 20 stars）且绑定 FRB；但其 `revision: u64` 单调版本快照与切片更新思路值得在 `venire_state_core` 中直接采用 |
| **Leptos (`reactive_graph`)** | 细粒度响应式信号图 | **排除**。面向同进程 UI 树细粒度 DOM/Widget 渲染，跨 FFI 边界无法直接映射为 Flutter/CMP 信号，且隐式依赖追踪不如显式 `Event -> Effect` 适合跨端调试与回放 |

## 核心决策

### 1. 新建严格零框架依赖的 `core/venire_state_core`

在 `core/venire_state_core` 建立纯 Rust 状态管理核心 crate，使用 `crux_core`（`0.20+`），并确立**硬性依赖红线**：

- **禁止依赖**：`flutter_rust_bridge`、`uniffi`、`jni`、任何 GUI / 平台运行时 crate。
- **核心依赖**：框架无关的 `venire_bubbles_core`、`crux_core`、`serde` / `serde_json`、`thiserror`、`tokio`（用于可选的异步 `VenireStateRuntime` 宿主层，纯状态机本身完全同步、无 I/O、确定性可测）。仅生成契约时开启 `schema` 特性，引入可选 `schemars`。
- **核心模型**：
  - `VenireEvent`：外部意图与内部副作用回执（账号切换、下载队列入队/暂停/恢复/取消/重试/进度更新、Keep/Bookmark/Mute 变更、同步状态更新等）。
  - `VenireModel`：权威内部领域状态，维护单调递增 `revision: u64` 与严格不变量。
  - `VenireEffect`：声明式副作用（`Render` 渲染通知 + `Host(HostEffect)` 持久化/下载调度/同步执行）。
  - `VenireViewModel`：面向前端壳的不可变、可序列化只读投影，通过 `Revisioned<VenireViewModel>` 附带 `revision` 版本号。

### 2. 基于 Crux 0.20 `EffectRouter` 的三路由架构（含未来 Flutter 预留）

遵循 Crux `0.19+ / 0.20` 的 **`EffectRouter` + `Routes` 三路由架构**（取代早期实验性的 `EffectMiddleware`），按副作用语义分流，避免所有请求都无差别序列化穿越 FFI：

| 路由（`crux_core::effects::routes`） | 在 `VenireRoutes` 中的用途 | 是否跨 FFI |
| :--- | :--- | :--- |
| **`Buffer`（+ Rust 内 `ResolveSink`）** | 收集并就地执行 `HostOperation`（SQLite 持久化、下载调度、同步），支持 `Buffered` 与 Tokio `AsyncWorker` 双模式 | **否（100% Rust 进程内消化）** |
| **`Parked`** | 以 `ParkedEffectId` 挂起不方便序列化的原生对象/不透明句柄（如 `OpaqueShellOperation` / 纹理或表面句柄 `OpaqueHandleRef`） | 自定义轻量句柄，**零序列化开销** |
| **`Serialized`** | 标准 Crux FFI 字节桥（`JsonFfiFormat` / `BincodeFfiFormat`），承载 `Render` 与 `ShellBridgeOperation` | **是（为官方未来 Flutter 支持与 CMP/Web 预留）** |

- 即使当前阶段通过 `bindings/ptilo-frb` 的 `StreamSink` 消费 `watch` 快照，`VenireRoutes` 仍完整保留并测试通过 `Serialized` 与 `Parked` 两条路由；待 Crux 官方落地 Flutter 支持或新增壳侧原语时，可直接接入而无需重构 `VenireApp`。

### 3. 状态职责二分（永不越界）

| 归属层 | 负责的状态 | 理由 |
| :--- | :--- | :--- |
| **Rust (`venire_state_core`)** | 下载队列状态机、Keep/收藏/屏蔽集合与隔离规则、多账号状态隔离、同步状态、阅读进度（后续 M3） | 跨 Flutter / CMP / CLI 共享；含严格业务不变量与持久化语义 |
| **前端壳（Flutter / CMP / Web）** | 60/120fps 动画、滚动偏移、手势、焦点、悬浮菜单开关、临时表单输入、大型瀑布流分页缓存 | 高频帧率敏感或纯视口瞬态，严禁跨 FFI |

### 4. 性能与正确性护栏

1. **严禁大列表进入 `ViewModel`**：`ViewModel` 只承载轻量摘要、计数、活跃任务队列与 O(1)/O(log N) 索引集合（如 `kept_keys`、`muted_tags`），严禁将数千条作品画廊列表直接塞入全量 `ViewModel` 每次序列化跨 FFI。
2. **高频进度节流（Throttling）**：`VenireStateRuntime` 对高频进度事件（如 `DownloadProgress`）内置可配置节流窗口（默认 `50–100ms`），仅在窗口到期时向订阅者广播 `Render` 快照；但关键生命周期跃迁（`Queued` / `Paused` / `Completed` / `Failed` / `Cancelled`）与非进度事件**立即透传、绝不延迟**。
3. **单调 Revision 与错误原子性**：每次真正改变领域状态的事件严格递增 `revision: u64`（初始为 `0`）；非法状态迁移或空操作（No-op）必须返回明确错误/忽略并**保持 `Model` 与 `revision` 完全不变**，确保状态原子性与前端按 `revision` 去重不重绘。
4. **核心业务不变量内置化**：
   - **屏蔽来源隔离**（保留 `PtiloWorkspaceController.isArtworkMuted` 既有契约）：Pixiv 数字 `work_id` / `user_id` 屏蔽规则只作用于 Pixiv 来源，绝不误伤外部图源（如 Booru / Gelbooru / Danbooru）恰好同号的数字 ID；标签屏蔽统一大小写不敏感匹配。
   - **下载队列合法状态迁移**：明确约束 `Queued / Running / Paused / Completed / Failed / Cancelled` 的允许边（例如已 `Completed` 的任务不可被 `Pause` 或 `Cancel`，只有 `Failed` / `Cancelled` 任务可 `Retry`），进度值强制防 `NaN`/负值/溢出（钳制至 `[0.0, 1.0]`）。
   - **多账号严格隔离**：按 `account_id` 隔离 Keep / Bookmark / Mute 数据，切换账号瞬间切换投影且不丢失其他账号内存态。

### 5. 多前端薄适配（Thin Shell Adapters）与 Strangler Fig 渐进切流

- **Flutter 壳**：由 `bindings/ptilo-frb` / `venire_runtime` 订阅 `VenireStateRuntime` 的 `watch` 通道并通过 FRB `StreamSink` 推送给 Dart；Dart 侧仅做极薄的 `ValueNotifier` / `ChangeNotifier` 包装，现有的 `module_rossi`（BLoC）、`module_prisma` & `module_fushi`（Riverpod）无需重写 UI。
- **Kotlin / CMP 壳**：由 `bindings/ptilo-uniffi`（Gobley + UniFFI）暴露 `dispatch_event` 与状态回调，映射为 Compose `StateFlow`。
- **CLI**：`cli/venire-cli` 直接依赖 `core/venire_state_core`，零 FFI 序列化开销。

### 6. 共享领域的组合与增量投影（NSH-124，2027-01-02）

保留一个 Crux Core 和三路 `EffectRouter`。共享领域在 `core/venire_state_core/src/app.rs` 的 `compose!` 清单注册。宏装配每个 `Child<State>` 的 `App` 实现、根事件、模型、完整视图、校验分发、域版本与增量投影。子应用只持有自身切片及必要的账号上下文，在 `src/app/` 各自决定命令。根应用通过 `Command::map_event` 提升回执，负责表面句柄、壳通知及跨域协调。新增领域需保留 Serde 标签和旧快照的读取能力。

`RuntimeApp` 包装纯 `VenireApp`。预校验、命令回执、按域读取及序列化事件共用同一个模型。运行时串行化派发与回执，避免预校验后被并发事件插入。异步宿主在锁外执行 I/O。完整快照的 `watch` 订阅继续支持进度节流和终态即时发布，没有订阅者时跳过逐次完整投影。直接使用 `router()` 的 Rust 调用方会看到包装后的具体 App 类型，应优先调用运行时公开方法。

每个领域记录最后一次变更对应的全局 `revision`。读取增量时，只构建晚于请求游标的领域投影，无需事件历史。切换活动账号一并刷新 `library_guard`，同步失败同时刷新账号和宿主错误。缺省字段表示不变，显式 `null` 表示清空。合法的多版本跳跃直接返回所有变更域的最新值。增量粒度是整个领域，域内仍需遵守轻量投影约束。

NSH 的 `subscribeDelta(cursor)` 是主动拉取接口。空游标、无效游标、越界或重置后的游标返回完整快照。其余请求返回 `delta` 或 `unchanged`。壳层透传包含运行时代次和 u64 版本的字符串，避免用 JS 数值构造新游标。单领域读取用 `getDomain(key)`。旧 `subscribe(u32)`、`getViewModel()`、事件 JSON 与完整快照保持兼容。Flutter、Kotlin 和 CLI 仍可消费原有契约。

原生模块函数签名由 NSH 生成。Rust Serde 输入和输出分别导出 JSON Schema，生成只读 TS 契约和真实的初始快照。契约位置为 `nsh/workbench/src/stateContracts/`。运行 `npm --prefix tools/state-contracts run check` 可核对生成结果、真实样本、客户端合并逻辑与 TS 正反例。类型检查无法代替运行时业务校验，状态迁移仍由 Rust 决定。

### 7. NSH 宿主执行与查询契约（NSH-125，2027-01-02）

`venire-state-nshm` 的入口保留原生模块注册，`facade.rs` 转发到独立处理器。运行时写锁覆盖派发和请求取出，避免不同调用拿错回执。增量和单域读取使用读锁，取得投影后在锁外编码。局部手势与滚动使用独立的 `SessionRegistry<T>`，释放句柄后不再接受样本。保留旧订阅 ABI 供旧宿主回退。

Rossi 同步、导出、恢复互斥。接受请求后，`HostExecutor` 在有界工作线程上调用已有的 Breeze 动态库。宿主回填 `HostAck::Ok` 或 `Failed` 和对应的领域终态。只有宿主完成事件才决定执行结果。并发提交返回忙，执行错误仅传递稳定错误码。TS 使用已保存的配置发起单次同步，凭据由 Breeze 读取。其他宿主操作随派发结果交给原有适配器，`Delegated` 表示转交，既不确认持久化也不清空已有错误。

备份限于 Rossi v2 数据归档，使用 Stored ZIP、`config.json` 与最大 256 MiB 的 `objectbox.json`。导出不覆盖已有文件。恢复只读指定条目，拒绝包含下载文件的归档和缺表数据，在同一 SQLite 事务中恢复业务表、合并可迁移设置并保留本机下载队列。本机同步配置、下载文件及工作台布局不随归档迁移。归档含书架和插件数据，未加密，只应导入可信来源。

`RossiQuery` 与 `RossiResult` 以 `op` 对应。Rust 导出请求、带标签的结果和错误信封，由生成器检查操作集合及样本。TS 通过生成的操作名推断结果类型。旧版裸响应只在 `rossiQueryClient.ts` 兼容。测试步骤见 [venire-dev 架构参考](../../.agents/skills/venire-dev/references/architecture-and-modules.md#crux-子应用与状态契约)。

## 分阶段落地路径

1. **M0（基建与首期核心领域 — 本次实施）**：
   - 落地 `core/venire_state_core`：包含 `Revisioned<T>`、Crux `VenireApp`、三大首期领域切片（`download`、`library_guard`、`account_sync`）、Rust 侧 `EffectRouter` + `VenireStateRuntime`（含进度节流与异步广播），以及覆盖状态迁移、边界不变量、错误原子性、并发异步与 Serde 往返的严密测试集。
2. **M1（双绑定接入与影子校验）**：
   - 在 `bindings/ptilo-frb` 与 `bindings/ptilo-uniffi` 接入薄桥接适配器，在 `unified` 中以 Shadow Mode 并行对比旧 `PtiloWorkspaceController` / `PtiloBulkDownloadManager` 输出，确认零行为偏差。
3. **M2（渐进切流与旧 Controller 瘦身）**：
   - 依次将下载队列、Keep/Bookmark/Mute、账号切换状态切流至 `venire_state_core`，删除 Dart 侧重复状态机与轮询回拉逻辑。
4. **M3（扩展领域切片）**：
   - 承接 `ADR-0025`（小说阅读进度）与 `ADR-0026`（多站混合画师工作区状态）进入统一状态核心。

## 验证门禁

1. **零框架污染门禁**：`cargo tree -p venire_state_core` 不得出现 `flutter_rust_bridge`、`uniffi`、`jni` 或任何 GUI crate。
2. **确定性状态机测试**：覆盖全部领域事件、合法/非法状态跃迁、边界值（`NaN` / 越界进度 / 大小写标签 / 跨源 ID 碰撞 / 空操作）、错误原子性与 `revision` 单调性。
3. **异步中间件与并发测试**：验证 `EffectRouter` 异步回执闭环、高频进度节流与终态即时透传、多并发派发无竞态且无死锁。
4. **序列化兼容性测试**：所有 `VenireEvent` / `Revisioned<VenireViewModel>` 必须通过 JSON 往返测试，确保未来 FRB / UniFFI / CLI 协议稳定。
