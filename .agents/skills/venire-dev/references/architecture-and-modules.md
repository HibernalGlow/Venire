# Venire 项目细则

## 1. 核心架构红线

- **四层物理隔离**：`flutter/apps/`（薄分发壳）→ `flutter/packages/`（领域无关公共包）→ `flutter/modules/`（隔离业务模块，**严禁横向互相 import**）→ `core/`（Rust 核心）& `core_jvm/`（Kotlin 兼容桥接／过渡回退）→ `vendor/`（真实 git submodule 子仓库层）。
- **独立版只在子模块维护（[ADR-0021](docs/adr/0021-retire-standalone-app-shells.md)）**：`task dev:rossi` 直接运行 `vendor/rossi` 的 Flutter 应用，`task dev:ptilo` 直接运行 `vendor/ptilo` 的 Compose Desktop 应用。Venire 的 Flutter Ptilo 继续由 `module_ptilo` 提供，经 `unified` 装配（`task dev ENTRY=ptilo`）。不再新增 Rossi/Ptilo 的独立 Flutter 壳或源码副本。
- **Submodule 独立分支隔离与反补（[ADR-0003](docs/adr/0003-per-module-vendor-and-upstream-sync.md)）**：
  - `vendor/rossi`（`HibernalGlow/rossi.git`，嵌套 `vendor/mimageviewer`）与 `vendor/ptilo`（`HibernalGlow/Ptilo.git`）是带独立 `.git` 的真实 git submodule，统一工作在各自的 **`venire` 分支**上。`vendor/ptilo` 的 `venire` 分支已移除全部嵌套 upstream submodule（`upstream/pipixiv`、`upstream/pixiv-shaft`、`upstream/kototoro`）：Android 端不再 includeBuild Kotlin/CMP 核心，改走 Rust fat 核心的 UniFFI/FRB 绑定（见 [ADR-0018](docs/adr/0018-ptilo-rustification-and-dual-bindings.md)）；仅保留 `upstream/pixiv-api`（普通目录，非 submodule，`pixiv-client` 本地 crate，Rust 后端编译依赖）。
  - `core/rossi_rust` 是指向 `../vendor/rossi/rust` 的相对软链；`core_jvm/ptilo_bridge/settings.gradle.kts` 通过 `includeBuild("../../vendor/ptilo")` 直连子模块，严禁退化为普通文件拷贝或反向硬编码外部同级目录。
  - 修改核心代码时遵循「先子后主」：先确认子模块处于 `venire` 分支，在子模块内完成提交（不污染原仓库默认分支），再回 Venire 主仓更新 gitlink 指针；合并上游在 `venire` 分支执行，后期可按需 `merge` / `cherry-pick` 反补原仓库。
- **Ptilo 后端 Rust 单一真源 + 双绑定（[ADR-0018](docs/adr/0018-ptilo-rustification-and-dual-bindings.md)，修订 [ADR-0011](docs/adr/0011-ptilo-pure-kotlin-cmp-compatibility.md)）**：
  - 新增 Ptilo 后端能力（领域模型、Search V3、12 维榜单、标签池、Keep/收藏/稍后再看/屏蔽、下载调度、手势识别、统计与同步、CLI/MCP）一律落在 `vendor/ptilo/rust/`（Venire 侧软链 `core/ptilo_rust`）的框架无关 Rust crate；Flutter 经 `PtiloBackendRouter` 的 FRB 2.12.0 通道、CMP 经 Gobley/UniFFI 双绑定消费。
  - **Flutter → Rust 优先走 FRB 生成绑定**：Ptilo 经 `PtiloBackendRouter` 接 FRB，业务与 UI 不直接调用 `dart:ffi`、手写 C ABI 或动态库符号。网络、文件、数据库及耗时计算走异步绑定，不得在 UI isolate 阻塞；`async` / `Future` 包装同步原生调用不算异步边界。
  - **Kotlin/CMP → Rust 优先走 Gobley + UniFFI 生成绑定**：Android 与 Desktop 共用 UniFFI 契约，不新增手写 JNI/JNA 业务绑定；底层由生成器管理的 FFI 不在限制范围内。耗时调用不得阻塞主线程。
  - 现有手写原生桥只作为过渡兼容，不作为新能力接入模板。确有生成绑定无法覆盖的平台或 ABI 缺口，须在评审记录理由、隔离层、线程验证及退役条件；切流须证明实际命中生成绑定，不能以回退通过替代。
  - Kotlin 后端与 `core_jvm/ptilo_bridge` / `bridges/ptilo_bridge` 在 M0–M4 过渡期保留为兼容回退路径，仅由 Venire `unified` 装配；独立版 Ptilo（`vendor/ptilo/flutter`）已移除 Kotlin 业务后端与 `vendor/ptilo` Gradle 复合构建。两者都不再承载新增业务逻辑；严禁在 Dart 或 Kotlin 适配层再写一份平行真源。Room 数据原地接管、单写入权与四象限验证按 ADR-0018 执行。
  - 独立版 Ptilo Android 宿主只保留平台薄壳 Kotlin：`MainActivity`、`FreyaStoreHost` / `RossiFilePickerHost` 的权限与 SAF 文件选择、`PtiloRefreshRateHost` 高刷、rustls-platform-verifier 的 Context 初始化、`PtiloAndroidBridgeHost` 的 FRB 宿主初始化。这是 Flutter Android 平台机制必需的薄壳，不承载业务逻辑，不得再引入 Kotlin 业务模块或 `includeBuild("vendor/ptilo")`。
- **Ptilo 前端 1:1 UI 复刻 + 公共组件复用**：
  - **真实 UI 代码位置（当前现状）**：`flutter/modules/module_ptilo/lib` 目前基本没有业务代码（仅 `module_ptilo.dart`、`ptilo_locale_host.dart`、生成的 `i18n/strings.g.dart`）。画师页等真实 Ptilo Flutter UI 实现位于子模块 `vendor/ptilo/flutter/lib`，画师页核心文件集中在 `features/detail/`：`ptilo_artist_workspace.dart`、`ptilo_artist_workspace_profile.dart`、`ptilo_artist_related_sheet.dart`、`ptilo_artist_selection_bar.dart`、`ptilo_artist_and_tag_badges.dart`。排查/修改画师页等 Ptilo UI 时先到该子模块查找，不要在空的 `module_ptilo/lib` 里找实现，也不要在 Venire 主仓再复制一份；改动遵循「先子后主」（ADR-0003），在 `vendor/ptilo` 的 `venire` 分支提交后回主仓更新 gitlink。
  - `flutter/modules/module_ptilo` 1:1 复刻原版 Ptilo 的 UI 交互与信息密度，但必须复用 Venire 公共组件（`venire_design_system`、`venire_shell_ui`、`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_network_direct`、`venire_contracts`、`venire_widget_board`），不得重复造轮子。
  - **阅读器组件原地复用红线（[ADR-0004](docs/adr/0004-source-contracts-prisma-and-engines.md)）**：不是跨模块跳转移交，而是通过 `venire_shell_ui` 的 `VenireImageReaderHost` 原地直接内嵌 **Rossi** 的 `ComicReadPage` 组件、通过 `VenireNovelReaderHost` 原地直接内嵌 **Fushi** 的小说阅读器组件（保持 4 层隔离，不跨模块 import），严禁在 `module_ptilo` 重复重写 Ptilo CMP 的图片/漫画/小说阅读器界面。

- **框架无关 core 优先 Rust，框架适配层分离**：
  - 新增跨端共享能力（解析/索引、搜索、同步、统计、阅读器与播放器的排版/分页/状态机等）默认用 Rust 编写框架无关的 core，放在 `core/` 或可独立解析的 Rust crate 中，不依赖 Flutter/JVM 框架；Dart（Flutter）、Kotlin（JVM/CMP）、CLI/MCP 只做薄适配层，负责契约转换、生命周期与平台能力桥接，严禁在适配层重复实现 core 的业务逻辑。
  - core 对外只暴露一份稳定契约（ABI/FFI，沿用 `bridges/` / `core_jvm/` 的桥接约定）：接口、错误模型与数据结构单一真源；同一能力不得在 Dart 与 Kotlin 各维护一套平行实现。
  - 适配层只做「契约 ↔ 框架 API」的翻译；UI 渲染、交互与组件复用仍按 Flutter UI 复用红线执行，不把界面逻辑塞进 Rust。阅读器/播放器尤其按此拆分：Rust 负责排版、分页、进度与状态等纯逻辑，WebView/原生渲染与手势只留在适配层。
  - 既有红线优先：Ptilo 后端按 [ADR-0018](docs/adr/0018-ptilo-rustification-and-dual-bindings.md) 渐进锈化，新增能力优先落在 Rust core（见上）；`vendor/` 上游实现保持原样。确因框架强绑定或上游库约束需要例外时，必须在评审中记录理由与验证证据。
  - 验收按 [ADR-0006](docs/adr/0006-parity-and-verification-gates.md)：Rust core 单元测试 + 适配层桥接测试 + 上层 UI 测试三层都要覆盖，不得只测适配层而跳过 core。

### Crux 子应用与状态契约

[ADR-0028](../../../../docs/adr/0028-crux-framework-agnostic-rust-state-core.md) 和 NSH-124 约束共享状态。已有独立生命周期的局部 Crux 应用可继续保持独立。

1. 先在 `core/venire_state_core/src/domain/` 定义同步、确定性的状态迁移、事件和轻量投影，给契约涉及的 Rust 类型添加 `#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]`。默认依赖树保持无 UI、FFI 和生成工具。
2. 在 `src/app/<投影字段>.rs` 为 `Child<'_, State>` 实现 `validate`、`reduce`、`project`。参考 `artist_workspace.rs`。仅真实变更置 `self.changed.set(true)`，子应用返回 Crux 命令，由根层映射回执。模块只能修改自己的状态。
3. 在 `src/app.rs` 注册一行，例如 `ArtistWorkspace(ArtistWorkspaceEvent) => artist_workspace: ArtistWorkspaceState => ArtistWorkspaceView,`。保留事件及字段顺序。跨域依赖须在根层协调，使用同一次变更的全局 revision 标记依赖域。测试切换账号、跨版本追赶、无变化、非法输入和回执。
4. `StateFacade.subscribeDelta("")` 取得初始快照，后续原样传回字符串游标。补丁按顶层字段替换，缺失字段保留原引用，显式 `null` 清空。组件优先读 `bridge.domain(key)` 或现有选择器。独立适配器使用 `getDomain(key)`，旧宿主保留 `getViewModel()` 回退。
5. `nshm` 生成函数签名。业务 JSON 由 Rust 的 `schema` 特性、`examples/state_contracts.rs` 和 `tools/state-contracts` 生成。新领域直接引用 `stateContracts/inputs` 和 `outputs`。可复用类型别名，禁止复制联合类型或用双重断言掩盖字段漂移。

6. NSH-125 的 `facade.rs` 只注册和转发。共用的 JSON 编解码放在 `wire.rs`，运行时访问和游标在 `state.rs`。在同一写锁内派发并取出本次请求，复制所需投影后释放锁，再编码、等待或执行 I/O。只读查询优先使用读锁或无状态函数。独立手势和滚动会话复用 `SessionRegistry<T>`，覆盖多实例隔离与释放后晚到事件。
7. Rossi 同步和备份使用 `host.rs` 的有界工作线程。派发成功只表示受理。执行成功或失败后，宿主解析原始请求并写回领域终态。TS 不发送完成事件。设置页先经 Breeze 保存凭据，再传模式给 `runRossiCloudSync`。只有旧宿主缺少该方法时才走旧路径，调用失败不二次执行。其他交给壳层的操作用 `HostAck::Delegated`，保留现有错误。
8. 扩展只读查询时，同步修改 `rossi.rs` 的 `RossiQuery`、`RossiResult` 和处理分支。成功响应携带相同的 `op`、`ok: true` 和 `data`，失败返回 `ok: false` 和 `error`。仅 `rossiQueryClient.ts` 接受旧裸响应。补充生成样本或 `tools/state-contracts/contracts.test.ts` 的正反例。

从仓库根目录在后台运行下列无界面命令。初次使用或锁文件变动时安装依赖，修改 Rust 契约时重新生成并复核五份产物（`inputs.d.ts`、`outputs.d.ts`、`initial.ts`、`rossiQueries.d.ts`、`rossiResults.d.ts`）。验收时直接运行 `check`，它不会覆盖产物。相关 PR 通过 `.github/workflows/state-contracts.yml` 运行同一校验和增量回归。

```sh
npm --prefix tools/state-contracts ci --ignore-scripts
npm --prefix tools/state-contracts run generate
npm --prefix tools/state-contracts run check
cargo test --locked --manifest-path core/venire_state_core/Cargo.toml
cargo test --locked --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml
cargo tree --locked --manifest-path core/venire_state_core/Cargo.toml -e normal
```

macOS 的真实动态库回归在后台使用临时数据库，不连接云端。先设置本次构建的绝对 `CARGO_TARGET_DIR` 和可写的 `TMPDIR`。用户要求在 BOX 构建时，先用 `hdiutil info` 确认 `/Volumes/VenireBuild` 对应 `/Volumes/BOX/VenireBuild.sparsebundle`，再使用该卷下的独立目录。

```sh
breeze=nsh/workbench/ext/venire-breeze-ffi/Cargo.toml
state=nsh/workbench/ext/venire-state-nshm/Cargo.toml
cargo build --locked --manifest-path "$breeze" &&
  VENIRE_BREEZE_FFI_LIB="${CARGO_TARGET_DIR:?}/debug/libvenire_breeze_ffi.dylib" \
  cargo test --locked --manifest-path "$state" --test rossi_host -- --ignored
cargo test --locked --manifest-path "$breeze" --lib backup_ops
cargo test --locked --manifest-path "$breeze" --test trim_boundary_gate
```

### Rossi/Fushi 播放器的共享包边界

- Rossi 播放器属于 Venire 多应用共用能力，规范实现必须放在 `flutter/packages/` 的独立包中，例如 `flutter/packages/venire_media_player`，不得放入 `vendor/rossi`、`vendor/ptilo` 或任一业务模块。
- Rossi 原仓库与 Venire 只保留宿主接入、兼容适配和上游能力基线。播放器包不得依赖整个 Venire 工程、`module_rossi`、`module_fushi`、`module_ptilo` 或具体 app。
- 播放器包必须能通过自身 `pubspec.yaml` 独立解析和测试。Venire 应用通过 `path` 依赖接入，外部 Rossi 仓库通过 Git+path 接入。需要跨仓库实时联调时，使用工作区根的 Pub Workspace 组织本地仓库，不把本地绝对路径写进可发布依赖。
- Fushi 播放能力只通过公开播放器契约或独立 Fushi 播放包接入。不得复制 Fushi 实现，也不得在 Rossi 或 Ptilo 中各维护一套播放器状态、文件列表、操作绑定和播放历史。
- `otoban_*` 与 `fushi_video_player` 从 `HibernalGlow/Otoban`、`fushi_cli` 从 `HibernalGlow/playback-kit` 统一以 `git` + `path`（固定 commit）依赖；`vendor/Fushi` 子模块与本地 `pubspec_overrides.yaml` 已移除，CI 不再拉取整棵 Fushi 源码树。
- 播放器升级必须继承 Rossi 现有行为并补齐真实能力。操作绑定、文件列表、进度恢复、字幕、缩略帧、速度、全屏、手势、键盘和无障碍语义都属于共享能力验收范围。低频功能可以移动到次级菜单，不能通过删除功能完成迁移。
- 接入其他播放器后，Rossi 原播放器仍须保留为可切换后端；未配置时默认 Rossi。验收需覆盖 Rossi → 新后端 → Rossi 双向切换，并确认活动播放面能重建对应 transport。
- 播放器 UI 优先复用 `venire_design_system` 和仓库已采用的 Expressive 组件。媒体画布、拖拽、缩放和播放器专有手势只有在现成库没有等价能力时才允许在共享包中做最小适配。

### UI 组件必须复用，禁止手搓（[ADR-0016](docs/adr/0016-library-first-flutter-ui.md)）

- **优化 UI 或写新 UI 时的默认路径**：优先查找并直接使用项目已有的公共库和 UI 包（`flutter/packages/` 下的 `venire_*`，以及仓库已采用的 Expressive 等 UI 库）。确实需要新增组件/能力时，不要把实现写在业务模块或页面里，而是先把能力加进对应的公共包，再由业务层调用公共包暴露的接口；禁止在业务侧各写一套。
- 适用于所有自有 Flutter 壳、业务模块和公共包。先查 Venire 现有公共组件 → 仓库已采用且能满足交互的 UI 库 → Flutter SDK；都不满足才评估新依赖。不要把普通控件写成 `Material + InkWell`、`GestureDetector + Container` 或自建动画来模拟库组件。
- Expressive 按钮、图标按钮、连接式按钮组、设置列表、开关、卡片等优先用现成组件；业务层只组合排版、令牌、业务动作与无障碍标签。缺少能力时不允许只换圆角冒充形变或悄悄丢掉长按、键盘、选中等交互。
- 唯一例外是确认现成组件无等价能力的产品专有交互或确有必要的适配。必须在评审记录候选库、具体缺口和验证证据，最小实现落在相应公共包，禁止各业务模块各写一套。仅做布局、品牌内容或绑定的轻量包装不算重造控件。

- 悬浮导航复用 `VenireFloatingNavigation`，禁止业务页重写选中文字伸缩、点击节流或选择动画。替换上游时验收中途反向切换、窄屏、选中语义和减少动态效果。
- 系统动态取色只在应用根接 `VenireSystemColorsBuilder`；页面和组件只消费宿主主题。嵌套 MaterialApp 桥接宿主已解析的明暗色板，不得读取平台颜色或重建色板。优先级及覆盖范围见 [ADR-0008](docs/adr/0008-pluggable-design-system-themes.md)。
