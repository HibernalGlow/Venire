# Venire Agent 规则

修改代码、文档或配置前，先读取 [venire-dev](.agents/skills/venire-dev/SKILL.md)，并按下面的触发条件按需加载参考文档。

## 架构与边界

- **四层依赖**：`flutter/apps/` → `flutter/packages/` → `flutter/modules/` → `core/` / `core_jvm/` → `vendor/`。业务模块之间禁止横向 import；共享能力优先用框架无关 Rust core，单一真源。
- **应用壳与播放器**：独立应用在各自子模块维护，Venire 统一由既有模块装配；共享播放器放在 `flutter/packages/`。
- **子模块隔离**：修改 `vendor/` 时在 `venire` 分支遵循「先子后主」，保留现存改动。
- **Skwir fork**：`vendor/skwir`（Wulfperl 子模块，`HibernalGlow/skwir:venire`）是自有 fork，插件、宿主适配与修复直接在 `venire` 分支开发，`upstream` 仅用于合并上游。仅在**发布**时推送 fork 并同步 Wulfperl gitlink、`tools/skwir/fork.lock` 及 `UPSTREAM_PROVENANCE.json`。
- **其他上游（Rossi、Ptilo 等）**：优先用独立插件、扩展或适配层；无法触达时再改上游，并在 OpenSpec 与对应仓库记录文件、函数边界。
- **Ptilo 与 UI 复用**：Ptilo 新增后端逻辑进入 Rust core 并通过生成绑定接入；UI 复用 `flutter/packages/` 公共包与已采用组件。
- **NSH UI 设计系统基线**：NSH 通用 Material 3 / Material 3 Expressive 基础统一使用已锁定的 `nsh-m3 0.5.0`。禁止新增平行手搓通用 M3 组件；既有实现保留原有证据，后续按「库组件 → 薄适配 → Venire 领域行为」迁移。具体版本、边界、未验证差异与 AST 对照以 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](backlog/decisions/nsh-m3-vanilla-design-system.md) 和 [`nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md`](nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md) 为准。

## 实施与验证

- **所有测试只能在后台运行**。用户当前桌面只允许纯无界面检查，禁止启动任何图形应用或 GUI 测试宿主，包括带 `--headless` 的 NSH / GPUI 宿主。禁止弹窗、激活或置顶应用、抢占焦点、移动系统鼠标、注入全局键鼠事件或操作用户窗口。需要图形界面的测试、截图和调试只能在与用户桌面及输入设备完全隔离的环境中进行。无法确认隔离时，跳过该项并报告未验证范围，继续其余无界面检查，严禁切到前台重试。

- **文件大小**：除 `vendor/` 外，自有源码与配置文件不超过 1000 行。
- **`nsh/workbench/App.tsx` 模块化与行数红线**：`App.tsx` 只负责顶层壳层装配、路由切换与主题 Provider 注入，**严禁把页面渲染细节、详情侧栏容器、业务状态机、示例数据或工具栏编辑器继续往 `App.tsx` 堆叠**。新增 UI/功能一律拆到 `nsh/packages/venire-ui/`（Venire 自有 TSX 组件库，复用 `nsh-m3 0.5.0` + `nsh-base` 模板，不手搓平行通用 M3 组件）或 `nsh/workbench/pages/`、`nsh/workbench/src/` 独立子模块；目标收敛至 `<= 600` 行，硬上限 `<= 1000` 行。
- **`.gen.tsx` 与 `.gen.ts` 规范**：`bulk_emit.py` 生成的 `*.gen.tsx` 占位壳必须重写为真实 NSH TSX 并重命名为不带 `.gen` 的 `*.tsx`（同步更新引用）；`rpc_catalog.py` / `rpc_codegen.dart` 生成的 `*.gen.ts`（Rust RPC 绑定）也须由智能体逐一复核类型、错误处理与契约——可通过刷新生成器或薄手写适配器完善为生产级实现，避免粗糙脚本产物长期留存。
- **Crux 状态管理与 Rust 核心设计铁律（框架无关 · 模块化 · 便于迁移，防第三次重写）**：
  - **严格框架无关（零污染边界）**：统一复用 `core/venire_state_core`（Crux：`Event → Model → Effect → ViewModel`，[ADR-0028](docs/adr/0028-crux-framework-agnostic-rust-state-core.md)）及 `core/*` 纯 Rust 核心，**严禁依赖任何 UI 框架或桥接库**（零 Flutter/Dart、零 NSH/TS、零 FRB、零 UniFFI/JNI、零 GUI 运行时；可用 `cargo tree` 门禁校验）。纯状态机保持同步、无 I/O、确定性可测；副作用经 `EffectRouter` / `Routes` 三路由分流（`Buffer` 进程内消化、`Parked` 挂起不透明句柄、`Serialized` 预留跨 FFI 契约）。
  - **状态职责二分与 Rust-First**：凡涉及业务状态、前后端交互逻辑、数据合并/过滤/排序/分页/手势识别/气泡状态机/采集运行控制/同步校验/阅读进度等，能用 Rust 写一律下沉框架无关 Rust Core，**严禁在 NSH/TS 或前端 Controller 再造平行/分散的业务状态管理**。前端壳（TSX / Dart / Compose）只保留 UI 绘制、布局、动画、滚动偏移、焦点、临时输入与大型列表视口缓存；`ViewModel` 仅承载轻量摘要、计数与索引，严禁塞入大列表跨 FFI。
  - **按领域模块化拆分**：`core/venire_state_core` 与各 `core/*` crate 按业务领域切片组织（如 `download`、`library_guard`、`account_sync` 等），每个切片独立维护 `Event` / `Model` / `Effect` / `ViewModel`、不变量与单元测试，禁止堆成单一上帝模块。统一采用单调递增 `revision: u64` 的不可变可序列化快照（`Revisioned<T>`），高频进度内置节流、生命周期终态立即透传，非法迁移保持错误原子性与 `revision` 不变。
  - **Crux 子应用装配（NSH-124）**：共享领域的转换和不变量放在 `core/venire_state_core/src/domain/`，子应用在 `src/app/<投影字段>.rs` 实现校验、更新、副作用和投影，在 `src/app.rs` 的 `compose!` 清单注册一次。根层只协调跨域变化及回执，保留既有事件标签与快照兼容性。变更时用同一全局版本标记所有受影响的投影，禁止新增预校验状态副本。
  - **按域读取与契约生成**：NSH 优先消费 `subscribeDelta`、`getDomain` 与 `bridge.domain(key)`，保留旧订阅与完整快照回退。Rust Serde 契约变更后运行 `npm --prefix tools/state-contracts run generate` 和 `npm --prefix tools/state-contracts run check`。禁止手改 `nsh/workbench/src/stateContracts/` 或在 TS 重写同一业务契约。首次安装、校验和回归命令见 [venire-dev 架构参考](.agents/skills/venire-dev/references/architecture-and-modules.md#crux-子应用与状态契约)。
  - **NSH 宿主执行与会话（NSH-125）**：在 `venire-state-nshm` 中按领域拆分门面。锁内完成状态迁移、取出对应请求和投影，锁外执行 I/O、等待和 JSON 编码。Rossi 同步与备份由 `host.rs` 单次执行，只有执行器可回填结果；交给壳层的操作使用 `HostAck::Delegated`，不得伪报成功。局部会话复用 `SessionRegistry<T>`，释放后忽略晚到事件。`rossi_query` 的请求与结果按 `op` 从 Rust 生成，兼容逻辑集中于 `rossiQueryClient.ts`。
  - **薄适配层与便于迁移**：Rust Core 只暴露一份稳定契约，各 UI 引擎仅通过可替换的薄适配层做「契约 ↔ 框架 API」翻译（Strangler Fig 渐进切流），确保未来更换任意 UI 引擎或切回 Flutter 均可零重写复用核心逻辑。
- **NSH ↔ Rust 唯一主桥接规范（`nshm`）**：纯 `core/*` 保持零 NSH、零 FRB 依赖；NSH 主桥接统一采用官方 **NSH Native Module (`nshm`)**（暴露稳定 UI Facade，如 `dispatch()` / `subscribe()` / `get_view_model()` / `execute()`），由 NSH 从 Rust 自动生成 TSX 声明，并利用 Cargo Features / `targets` 按宿主与平台条件链接（如 Skwir）；逐步淘汰 `rpc_catalog.py`、`rpc_codegen.dart` 与临时 `*.gen.ts`。旧版 Flutter 仅通过独立 `*_frb` 薄适配层复用同一套 Core；Kotlin/CMP 经 UniFFI 接入，CLI 直接零 FFI 依赖。
- **性能与 GPU 优化红线（严禁简单粗暴与无脑堆砌组件）**：除 Rust 后端核心外，前端渲染与 GPU 调用路径同样必须以性能为先，不能只求「能跑」或靠堆砌组件换取效果：
  - **控制组件层级与过度绘制（Overdraw）**：严禁无脑嵌套容器、重复包装层或堆砌冗余组件；精简视图树深度，避免不必要的透明合成层、离屏渲染（offscreen pass）以及大面积实时模糊、阴影或滤镜叠加。
  - **审慎调用 GPU 与着色器资源**：涉及 `CAMetalLayer`、Metal/GPUI 管线、自定义 Shader、视频帧与大图纹理时，优先零拷贝与管线/纹理复用，严格控制绘制区域、纹理分辨率与帧率预算；离屏或不可见区域及时暂停动画/着色器并释放 GPU 资源，禁止每帧重建缓冲区或纹理。
  - **虚拟化、按需解码与最小粒度刷新**：大列表、图库与瀑布流必须使用视口虚拟化、缩略图按需解码与有界缓存回收；状态订阅、布局计算与重绘保持最小粒度，避免高频事件触发整页重排或全量重绘。
  - **性能测试与基准验证**：涉及 GPU/着色器、渲染管线、大列表、动画或高频交互的改动，须尽量补齐可复现的性能测试或基准校验（如无界面基准、节点/分配次数检查、帧耗时与内存/显存占用观测）；受后台桌面隔离约束无法启动 GUI 采样时，先完成无界面基准与代码/树结构审计，并在汇报中明确未验证项。
- **NSH 渲染目标与 Skwir 原生视图回退边界**：`task nsh`（等价于 `task dev:nsh`）默认 `NSH_TARGET` 为空，走 `nsh dev App.tsx`（macOS AppKit 原生渲染）；传 `NSH_TARGET=gpui` 切换为 `nsh run --target gpui App.tsx`。`nsh/workbench/ext/venire-skwir-native` 当前仅通过 `#[native_components(macos)]` 注册 `dev.venire/skwir`（`dlopen` + `NSView` / `CAMetalLayer`），`gpui` / `web` / `tui` 后端均不注册该原生组件。前端挂载前必须经 `canMountSkwirNativeView(platform, SkwirNative.available())` 校验运行后端（禁止仅凭 `SkwirNative.available()` 决定 `nativeMode`），确保 `gpui` 等非 AppKit 后端自动回退到跨平台 Skwir 浏览器面板。
- **NSH 国际化（`nsh-i18n`）**：NSH 侧文案与多语言切换统一接入 **`nsh-i18n`**（与 `~/.freya/` 语言偏好一致，不改删 Flutter 原有 slang 词条）。
- **迁移验收**：按 ADR-0006 覆盖后端、桥接与 UI 测试；仅当迁移账本硬校验及要求的真实截图通过时标为 `VERIFIED`，汇报使用实测 `VERIFIED / TOTAL`。
- **NSH 多组迁移协作与规范入口**：原 `openspec/` 已完整迁移至 `backlog/` 并移除根目录 `openspec/`——13 份长期规范位于 `backlog/docs/specs/`（`doc-1`..`doc-13`），任务、里程碑和架构决策位于 `backlog/`，历史 104 个变更与元数据归档于 `backlog/archive/openspec-changes/` 与 `backlog/archive/openspec-meta/`；`venire.DESIGN` 暂时保留。多对话并行迁移统一使用 `backlog/`（任务前缀 `NSH`，`auto_commit: false`）追踪波次、里程碑与依赖，使用 `nsh/migration/handoffs/` 作为只追加（append-only）跨组文件信箱（详见 [nsh/migration/handoffs/README.md](nsh/migration/handoffs/README.md)）。各分组仅修改所认领任务卡与各自组件目录；`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 等共享热点文件由总控（`coordinator`）统一合入。
- **Git**：使用用户指定身份，不改身份配置、不加 Agent 署名；按单一内聚改动拆分，未获明确要求不提交。
- **Skills**：统一放在仓库根 `.agents/skills/`。

## 按需加载参考

- 分层、Rust 绑定、子模块、Ptilo UI、公共组件或共享播放器：[architecture-and-modules.md](.agents/skills/venire-dev/references/architecture-and-modules.md)
- 构建缓存、迁移账本或验收门禁：[build-and-migration.md](.agents/skills/venire-dev/references/build-and-migration.md)
- Flutter 文案与本地化：[flutter-i18n.md](.agents/skills/venire-dev/references/flutter-i18n.md)
- Git 提交、身份或子模块流程：[git-and-submodules.md](.agents/skills/venire-dev/references/git-and-submodules.md)
- 产品、行为、架构或视觉变更：[spec-maintenance.md](.agents/skills/venire-dev/references/spec-maintenance.md)
- 新增或迁移 Skill：[skill-storage.md](.agents/skills/venire-dev/references/skill-storage.md)
