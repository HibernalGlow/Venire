# Venire 项目细则

## 2. 单文件行数上限

- 除 `vendor/` 子模块外，任何自有源码与配置文件不得超过 **1000 行**（按物理行数计）。接近上限时按职责拆分为独立文件。

## 3. 构建缓存与验证门禁

- Rust 构建缓存统一指向内盘 `nsh/workbench/target`（与根 `.cargo/config.toml`、`nsh/workbench/.cargo/config.toml` 一致）；Gradle 缓存留在 APFS `~/.gradle/caches`（严禁放到 `/Volumes/BOX`）。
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
