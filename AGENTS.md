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

## 2. 单文件行数上限

- 除 `vendor/` 子模块外，任何自有源码与配置文件不得超过 **1000 行**（按物理行数计）。接近上限时按职责拆分为独立文件。

## 3. 构建缓存与验证门禁

- Rust 构建缓存统一指向 `/Volumes/BOX/rossi-target`（含 `vendor/rossi/rust/target` 软链）；Gradle 缓存留在 APFS `~/.gradle/caches`（严禁放到 `/Volumes/BOX`）。
- 任何功能迁移必须遵循 [ADR-0006](docs/adr/0006-parity-and-verification-gates.md)：同时通过后端引擎测试 + 桥接测试 + Flutter UI/比例门禁测试，拒绝仅交付静态画皮。
