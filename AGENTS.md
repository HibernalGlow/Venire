# Venire Agent 规则

## 1. 核心架构红线

- **四层物理隔离**：`flutter/apps/`（薄分发壳）→ `flutter/packages/`（领域无关公共包）→ `flutter/modules/`（隔离业务模块，**严禁横向互相 import**）→ `core/`（Rust 核心）& `core_jvm/`（纯血 Kotlin 桥接）→ `vendor/`（真实 git submodule 子仓库层）。
- **Submodule 独立分支隔离与反补（[ADR-0003](docs/adr/0003-per-module-vendor-and-upstream-sync.md)）**：
  - `vendor/rossi`（`HibernalGlow/rossi.git`，嵌套 `vendor/mimageviewer`）与 `vendor/ptilo`（`HibernalGlow/Ptilo.git`，嵌套 `upstream/pipixiv`、`upstream/pixiv-shaft`）是带独立 `.git` 的真实 git submodule，统一工作在各自的 **`venire` 分支**上。
  - `core/rossi_rust` 是指向 `../vendor/rossi/rust` 的相对软链；`core_jvm/ptilo_bridge/settings.gradle.kts` 通过 `includeBuild("../../vendor/ptilo")` 直连子模块，严禁退化为普通文件拷贝或反向硬编码外部同级目录。
  - 修改核心代码时遵循「先子后主」：先确认子模块处于 `venire` 分支，在子模块内完成提交（不污染原仓库默认分支），再回 Venire 主仓更新 gitlink 指针；合并上游在 `venire` 分支执行，后期可按需 `merge` / `cherry-pick` 反补原仓库。
- **Ptilo 后端纯血 Kotlin 与 CMP 兼容（[ADR-0011](docs/adr/0011-ptilo-pure-kotlin-cmp-compatibility.md)）**：
  - Ptilo 的全部后端业务逻辑、领域模型、Search V3、12 维榜单、按需标签池 5 表、Keep/收藏/稍后再看/屏蔽、下载模板与队列、手势识别（`:gesture-engine:core`）、统计与同步、CLI/MCP **必须保持纯血 Kotlin（KMP/CMP 兼容）**。
  - 严禁在 Dart 中重新实现一套平行的 Ptilo 后端业务逻辑；所有后端能力统一经 `core_jvm/ptilo_bridge` 与 `bridges/ptilo_jvm` 暴露。
- **Ptilo 前端 1:1 UI 复刻 + 公共组件复用**：
  - `flutter/modules/module_ptilo` 1:1 复刻原版 Ptilo 的 UI 交互与信息密度，但必须复用 Venire 公共组件（`venire_design_system`、`venire_shell_ui`、`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_network_direct`、`venire_contracts`、`venire_widget_board`），不得重复造轮子。
  - **阅读器组件原地复用红线（[ADR-0004](docs/adr/0004-source-contracts-prisma-and-engines.md)）**：不是跨模块跳转移交，而是通过 `venire_shell_ui` 的 `VenireImageReaderHost` 原地直接内嵌 **Rossi** 的 `ComicReadPage` 组件、通过 `VenireNovelReaderHost` 原地直接内嵌 **Fushi** 的小说阅读器组件（保持 4 层隔离，不跨模块 import），严禁在 `module_ptilo` 重复重写 Ptilo CMP 的图片/漫画/小说阅读器界面。

### UI 组件必须复用，禁止手搓（[ADR-0016](docs/adr/0016-library-first-flutter-ui.md)）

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

## 4. 防幻觉迁移账本与汇报红线

- **唯一真源**：[docs/PTILO_MIGRATION_LEDGER.json](docs/PTILO_MIGRATION_LEDGER.json) 由 `task sync:migration-ledger`（`tools/verify_migration_ledger.dart --sync`）直接从 `vendor/ptilo/shared` 与 `vendor/ptilo/core/domain/.../*Settings.kt` 机器派生全量页面、设置分区（17）、弹窗/抽屉、小组件（含 9 个「我的」小组件）与全部设置字段。每项只允许 4 种状态：`NOT_STARTED`、`SKELETON`、`PARTIAL`、`VERIFIED`。
- **四道反虚报硬校验（`task verify:migration`）**：任何条目升为 `VERIFIED` 前必须同时通过 `tools/verify_migration_ledger.dart --strict` 与 `tools/migration_ledger/verify_migration_ledger.py --strict-claims` 的四道机械校验，缺一项门禁直接标红失败：
  1. **源码映射校验**：目标 `dart_files` 与全部 `required_dart_symbols` 必须真实存在；
  2. **真后端接线校验**：需后端持久化的条目必须声明并真实调用 `PtiloCoreClient` / Kotlin Bridge RPC（如 `settings.get` / `settings.set` / `sync.*`），严禁仅在 Dart 内存改本地字段假装生效；
  3. **行为测试与对账报告校验**：必须绑定可运行的 `test_files` + `required_test_anchors`，并提供真实存在的结构化视觉/行为对账报告（`parity_evidence`，如 `docs/parity/reports/<module>_visual_parity.md`）；
  4. **强制真截图并排对比校验（UI 项必填，见 [docs/VISUAL_SCREENSHOT_PARITY_GUIDE.md](docs/VISUAL_SCREENSHOT_PARITY_GUIDE.md)）**：所有 UI 类别条目（`screen` / `settings_pane` / `dialog` / `widget`）在升为 `VERIFIED` 前，**必须**完成原版 Ptilo（CMP）与 Venire（Flutter）的真实截图并排对比，并在账本声明真实存在且非空的 `screenshot_evidence.baseline` 与 `screenshot_evidence.venire`（`.png`/`.jpg`/`.webp`）；严禁仅凭代码阅读或 Widget 测试绿灯宣称 UI 已 1:1 还原。
- **逐模块闭环与汇报红线**：
  - 每次提交或汇报迁移进度，**必须运行 `task verify:migration` 并直接贴出命令行原始输出**；
  - **严禁再说“已完整迁移 / 1:1 完成”**，一切以 `VERIFIED / TOTAL` 实测数字为准；
  - 严格逐模块闭环推进：每完成一个子模块（代码 + Kotlin Bridge 接线 + 测试 + **原版/Venire 截图并排对比**）才将账本里对应条目升为 `VERIFIED`，不混着做、不跳步。
