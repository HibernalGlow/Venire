# Venire Agent 规则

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

### Rossi/Fushi 播放器的共享包边界

- Rossi 播放器属于 Venire 多应用共用能力，规范实现必须放在 `flutter/packages/` 的独立包中，例如 `flutter/packages/venire_media_player`，不得放入 `vendor/rossi`、`vendor/ptilo` 或任一业务模块。
- Rossi 原仓库与 Venire 只保留宿主接入、兼容适配和上游能力基线。播放器包不得依赖整个 Venire 工程、`module_rossi`、`module_fushi`、`module_ptilo` 或具体 app。
- 播放器包必须能通过自身 `pubspec.yaml` 独立解析和测试。Venire 应用通过 `path` 依赖接入，外部 Rossi 仓库通过 Git+path 接入。需要跨仓库实时联调时，使用工作区根的 Pub Workspace 组织本地仓库，不把本地绝对路径写进可发布依赖。
- Fushi 播放能力只通过公开播放器契约或独立 Fushi 播放包接入。不得复制 Fushi 实现，也不得在 Rossi 或 Ptilo 中各维护一套播放器状态、文件列表、操作绑定和播放历史。
- `fushi_video_player` / `fushi_cli` 两个叶子包从 `HibernalGlow/playback-kit` 以 `git` + `path`（固定 commit）依赖；`vendor/Fushi` 已不再作为子模块挂载，CI 不再拉取整棵 Fushi 源码树。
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

## 2. 单文件行数上限

- 除 `vendor/` 子模块外，任何自有源码与配置文件不得超过 **1000 行**（按物理行数计）。接近上限时按职责拆分为独立文件。

## 3. 构建缓存与验证门禁

- Rust 构建缓存统一指向 `/Volumes/BOX/rossi-target`（含 `vendor/rossi/rust/target` 软链）；Gradle 缓存留在 APFS `~/.gradle/caches`（严禁放到 `/Volumes/BOX`）。
- 任何功能迁移必须遵循 [ADR-0006](docs/adr/0006-parity-and-verification-gates.md)：同时通过后端引擎测试 + 桥接测试 + Flutter UI/比例门禁测试，拒绝仅交付静态画皮。
- Android release APK 只打包 `--target-platform` 请求的 ABI，默认 `arm64-v8a`，并开启 R8（`isMinifyEnabled` + `isShrinkResources`）与 native 库压缩。Flutter 的 target-platform 仅约束 Dart AOT，第三方预编译 `.so` 由各 `android/app/build.gradle.kts` 按同一参数重建 `defaultConfig.ndk.abiFilters` 裁剪；`task build:ptilo:apk` / `task build:rossi:apk` / `task build:apk` 会在产物上校验不存在 `armeabi-v7a` / `x86_64` 目录。

## 4. 防幻觉迁移账本与汇报红线

- **唯一真源**：[docs/PTILO_MIGRATION_LEDGER.json](docs/PTILO_MIGRATION_LEDGER.json) 由 `task sync:migration-ledger`（`tools/verify_migration_ledger.dart --sync`）直接从 `vendor/ptilo/shared` 与 `vendor/ptilo/core/domain/.../*Settings.kt` 机器派生全量页面、设置分区（17）、弹窗/抽屉、小组件（含 9 个「我的」小组件）与全部设置字段。每项只允许 4 种状态：`NOT_STARTED`、`SKELETON`、`PARTIAL`、`VERIFIED`。
- **四道反虚报硬校验（`task verify:migration`）**：任何条目升为 `VERIFIED` 前必须同时通过 `tools/verify_migration_ledger.dart --strict` 与 `tools/migration_ledger/verify_migration_ledger.py --strict-claims` 的四道机械校验，缺一项门禁直接标红失败：
  1. **源码映射校验**：目标 `dart_files` 与全部 `required_dart_symbols` 必须真实存在；
  2. **真后端接线校验**：需后端持久化的条目必须声明并真实调用 `PtiloCoreClient` / Kotlin Bridge RPC 或 ADR-0018 的 Rust FRB 路由（如 `settings.get` / `settings.set` / `sync.*`），严禁仅在 Dart 内存改本地字段假装生效；
  3. **行为测试与对账报告校验**：必须绑定可运行的 `test_files` + `required_test_anchors`，并提供真实存在的结构化视觉/行为对账报告（`parity_evidence`，如 `docs/parity/reports/<module>_visual_parity.md`）；
  4. **强制真截图并排对比校验（UI 项必填，见 [docs/VISUAL_SCREENSHOT_PARITY_GUIDE.md](docs/VISUAL_SCREENSHOT_PARITY_GUIDE.md)）**：所有 UI 类别条目（`screen` / `settings_pane` / `dialog` / `widget`）在升为 `VERIFIED` 前，**必须**完成原版 Ptilo（CMP）与 Venire（Flutter）的真实截图并排对比，并在账本声明真实存在且非空的 `screenshot_evidence.baseline` 与 `screenshot_evidence.venire`（`.png`/`.jpg`/`.webp`）；严禁仅凭代码阅读或 Widget 测试绿灯宣称 UI 已 1:1 还原。
- **逐模块闭环与汇报红线**：
  - **严禁再说“已完整迁移 / 1:1 完成”**，一切以 `VERIFIED / TOTAL` 实测数字为准；
  - 严格逐模块闭环推进：每完成一个子模块（代码 + Kotlin Bridge 接线 + 测试 + **原版/Venire 截图并排对比**）才将账本里对应条目升为 `VERIFIED`，不混着做、不跳步。

## 5. Flutter i18n 规范

- **框架统一为 slang（`slang` + `slang_flutter`，当前 ^4.6.0）**，与 `vendor/rossi` 现有方案一致：`slang.yaml` 配置（base_locale `zh_CN`、`translate_var: t`、`enum_name: AppLocale`），输入 `lib/i18n/*.i18n.json`，`dart run slang` 生成 `strings.g.dart`。严禁引入 flutter_gen、intl arb 或其他第二套 i18n 体系。
- **当前语言范围只做中英**：`zh_CN`（基线）+ `en_US` 两份 JSON。新增语言只允许补 JSON 与重新生成，不得改动业务代码。
- **隔离模块自带翻译表**：`flutter/modules/*` 因四层隔离严禁横向 import 其他模块或 app 的生成物，各模块（如 `module_ptilo`）持有自己的 `slang.yaml` 与 `lib/i18n/*.i18n.json`，key 使用模块命名空间（如 `ptilo.*`）；跨模块复用的通用词在各自翻译表内各自维护，不做跨模块共享生成包。
- **禁止 UI 层硬编码中文**：所有面向用户的字符串（含带插值的，如「稍后 N」）必须走 `context.t.xxx` 占位符语法，不得在 `lib/` 下写中文字面量；测试断言中的中文文本必须跟随 key，不得依赖语言环境假设。
- **外壳接线**：Flutter 分发壳（如 `flutter/apps/unified`）`main.dart` 必须接 `LocaleSettings` 初始化与 `localizationsDelegates`（含 `flutter_localizations` 的 Material/Cupertino 委托），系统 locale 解析复用 rossi 的 ICU4X 方案（`system_locale_service.dart` 模式）。
- **原版对照**：原版 Ptilo（`vendor/ptilo`）带多语言 strings.xml，Venire 侧不强制全量移植；1:1 视觉对账以 `zh_CN` 为基线语言进行。

## 6. Git 提交粒度规范

- **一次提交只做一件内聚的事**：按功能模块拆分，一个独立小功能、一次修复、一次文档或配置更新就是一个提交。严禁把多个不同方面混进同一个提交。
- **同一方面也要按改动跨度拆**：即便同属一个主题，只要改动跨越多个子系统、多个独立行为或多个版本步骤，就继续拆成多个提交；不允许用「大类」把几十上百个文件打包成一次提交。
- **提交前自检**：查看暂存路径与 diff——若出现互不相关的功能模块，或同一模块内彼此独立的多个改动，必须继续拆；只有为完成同一个原子行为而必须一起改的文件才能放同一提交，并在提交信息里说明。
- **子模块与主仓分离**：遵循「先子后主」（ADR-0003）——先在 `venire` 分支提交子模块改动，回主仓后 gitlink 指针更新单独作为一次 `chore(vendor)` 提交，不与功能提交混合。
- **机械性变更独立提交**：i18n 重新生成、格式化、依赖锁文件更新等配套变更，若与功能没有强绑定就单独提交，不塞进功能提交里充数。
- **提交信息**：统一用 `feat/fix/chore/docs/refactor/test(scope): 简短描述`，scope 落到具体模块或包，不用泛化标签代替。

### Git 身份与署名（硬红线，适用于所有 AI Agent）

- **不得自行修改 author / committer**：任何 Agent 不得改写 `user.name` / `user.email`，不得通过 `--author`、`--committer`、`GIT_AUTHOR_*` / `GIT_COMMITTER_*` 环境变量、`git -c user.*`、`git commit --amend --reset-author` 等方式替换提交人。
- **不得添加 `Co-authored-by`**：提交信息、merge 信息、tag 与 PR 描述中禁止出现 `Co-authored-by:` 及其他署名 trailer，也禁止 "Generated with …"、Agent/工具名署名。
- **不得使用 Agent 自身身份**：禁止以 Agent 的 GitHub 账号、机器人邮箱或任何非用户指定身份提交。
- **一律使用用户指定的 Git 身份**：所有提交必须使用用户指定的身份（当前为 `HibernalGlow <3090253564@qq.com>`，以用户实际指定为准）。发现身份不符或缺失时停下交给用户处理，不得自行"补救"或静默绕过。
- **不得新建身份或改全局配置**：禁止擅自 `git config --global`、新增临时/仓库级其他身份、修改 credential 或签名相关配置。

## 7. Skill 存放规范

- **唯一 skill 目录**：所有 Agent skill（含 OpenSpec 系列、AgentsORG DESIGN 的 `design`、项目自有 skill）只能放在仓库根 `.agents/skills/`。该目录是框架中立、harness 无关的规范位置。
- **禁止 harness dotfile 外置 skill**：严禁在 `.agents/` 以外为存放或写入 skill 创建 harness 专用 dotfile（如 `.codebuddy/`、`.claude/`、`.cursor/` 等）。已安装 skill 的 harness 链接必须由 `.agents/skills/` 指向，不得反向把真实 skill 复制进 harness 目录。
- **安装方式**：新增 skill 一律落到 `.agents/skills/`——用 skills CLI 时直接指定该目标或用 `--copy` 放置真实文件，OpenSpec 相关命令不得生成 harness 侧副本/链接；`skills-lock.json` 是 skill 来源清单，保留仓库根属正常工具产物，不算被禁的 harness dotfile。
- **全局与个人 skill 不受约束**：用户主目录下的全局 skill（如 `~/.codebuddy/skills`）属于个人环境，不在本规范范围内。

## 8. Specification Maintenance Policy（规格维护政策）

本节与第 6 节（提交粒度）、第 7 节（Skill 存放）配套使用；第 1–7 节保持不变。核心原则：规格描述产品应该是什么，不是代码变化的流水账；同一信息只有一个权威来源。

### 8.1 强制发现（Mandatory discovery）
修改产品功能、UI、架构或共享契约前，按顺序执行：① `openspec list --json` 掌握现有规格与变更；② 读相关的 `openspec/specs/<capability>/spec.md`；③ 读 `openspec/ids.yaml` 找到相关稳定 ID 与证据；④ 用 `design` skill 的 READ 流程读仓库根 `venire.DESIGN` 及其继承契约；⑤ 读相关 ADR 与迁移账本条目。若没有对应 capability，先用 `openspec new change` 建立，不得先写代码再补规格。不要假设规格是最新的——必须结合实现核对。

### 8.2 变更分类（Change classification）
实施前先分类，可多选：`FEATURE`（新增/改变产品能力）、`BEHAVIOR`（交互、状态转换或业务规则变化）、`VISUAL`（布局、字体、颜色、形状、动效或组件外观变化）、`ARCHITECTURE`（内部实现或模块边界变化）、`BUGFIX`（纠正违反既有契约的行为）、`REFACTOR`（无外部行为变化的纯实现改动）、`INTEGRATION`（跨模块或 Venire 全局契约变化）。分类决定触发哪些工件维护（见 8.3 / 8.4）。

### 8.3 OpenSpec 维护
- `FEATURE` / `BEHAVIOR` / `BUGFIX`（若改变行为）/ `INTEGRATION`：使用已安装的 OpenSpec 工作流——读现有规格 → 建或更新 change proposal → 用框架无关语言描述预期行为 → 跟踪 tasks → 对照规格 verify → 验收后同步长期规格并归档。**必须通过 `openspec new change` 创建 change，禁止手写 change 目录。**
- delta 用 `WHEN/THEN`，capability-path 用 kebab-case；`RENAMED` 的 FROM/TO 是跨版本追踪同一需求的唯一机制；主 spec 只含单一 `## Requirements`；归档前先 sync，完成后 `openspec validate --specs --strict`。
- `REFACTOR`：不为无行为变化的重构制造产品规格变更；仅当文档化架构或依赖真的改变时才更新架构类文档。

### 8.4 DESIGN 维护
- 每个 `VISUAL` 变更：用 `design` skill 的 `READ → FOLLOW → UPDATE → VERIFY`；先读最近的 `.design`（根为 `venire.DESIGN`），遵循继承契约；对照现有 tokens/components/patterns/constraints 验证实现并报告设计漂移。
- `VERIFY` 默认只报告每组的 added/removed/modified 与 regression 标记，**只在用户明确要求时才改写 `.design`**；不得把偶然的实现差异提升为设计决策。
- `locked` 路径（见 venire.DESIGN 的 locked 列表）改前必须询问用户，不得静默修改；版本按 SemVer（MAJOR 破坏性 / MINOR 新增 / PATCH 澄清）递增；禁止在 `.design` 中新增 `ops` / `proposed_changes` / `history` 字段，历史交给 Git。
- 若视觉变化同时改变功能行为，同步更新 OpenSpec（按 8.3）。

### 8.5 Venire 聚合规则
- 根级只拥有跨模块集成、共享架构、共享数据契约（Freya）与统一产品体验；各独立维护的模块拥有自身功能与 UI 规格；共享契约只有一个权威来源，禁止在 Venire 复制模块完整规格。
- 影响多模块的变更须同时更新相关模块规格与 Venire 集成规格；四层隔离与 modules 禁横向 import 红线不变；vendor 子模块遵循「先子后主」（ADR-0003）。
- 稳定 ID 单一注册表为 `openspec/ids.yaml`；`.design` 用点路径引用、不发明 ID 字段；真实截图证据只放既有 `docs/parity/screenshots/`，不新建第二套证据体系。

### 8.6 完成门禁（Completion gate）
宣告任务完成前必须报告：① 变更分类；② 读/改了哪些 OpenSpec 规格；③ 读/改了哪些 DESIGN 契约；④ 检查了哪些测试与视觉证据；⑤ 剩余的漂移或未知行为；⑥ 是否可归档。通过条件：`openspec validate --specs` 通过、DESIGN VERIFY 无未解释漂移、证据成对且非空、ADR-0006 四道硬校验全过才可将账本项升为 `VERIFIED`、「另一个 Agent 仅凭规格重建页面」检查通过、Unknown/Needs Verification 已显式列出。未实际核对前不得声称规格已同步。

### 8.7 不做无谓维护
- 变更分类未命中时不改工件；不为每次 commit 更新规格；不创建重复文档；不改写无关规格；不修改未获批准的 locked 决策；不静默遗漏对外可见变化的规格更新。目标是让产品规格准确、精简、框架无关、可迁移。
