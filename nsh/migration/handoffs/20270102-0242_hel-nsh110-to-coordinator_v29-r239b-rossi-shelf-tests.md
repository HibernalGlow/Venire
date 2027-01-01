# Handoff: [V29-R239B-HEL-NSH-110] Rossi Bookshelf Workbench Crux 域盘点与单元测试补齐

- **Task ID**: `NSH-110`（`backlog/tasks/nsh-110 - Crux-书架工作台域-文件夹管理-历史洞察-便携导入导出与上下文菜单引擎.md`，Status: `Done`，Ordinal: `110000`，Milestone: `m-2`，Deps: `NSH-108`, `NSH-109`）
- **From**: `hel-nsh110`
- **To**: `coordinator`
- **Timestamp**: `2027-01-02 02:42`
- **Unique Marker**: `[V29-R239B-HEL-NSH-110]`
- **Status**: `TEST_BLOCKED_BY_PARALLEL_SLICE`（不得标为 `VERIFIED`）

## 1. 现状盘点（只读确认，零冲突）

- `core/venire_state_core/src/domain/rossi_shelf.rs` 已实现完整的同步、无 I/O Crux 域切片（无 `std::fs`/`std::net`/`tokio`/async）：
  - `ContextMenuResolver`（`MAX_CONTEXT_MENU_STRIP_ITEMS = 6`、`materialize_context_menu_layout`、`resolve_context_menu`、`ContextMenuPlan`）
  - `HistoryInsights`（`build_history_insights`：7 日趋势、连续阅读天数、7×24=168 热力图、来源分布排序）
  - `PortableImportExport`（`export_portable_library` / `import_portable_library`，兼容 `snake_case`/`camelCase` 与跳过原因报告）
  - `ShelfQuery`（`matches_shelf_query`，基于 `fold_zh_lower`）
  - `RossiShelfEvent` / `RossiShelfState`（`validate`/`apply`/`view`）/ `RossiShelfView`
- `core/venire_state_core/src/app.rs` 已完成接线（`VenireEvent::RossiShelf`、`VenireModel.rossi_shelf`、`VenireViewModel.rossi_shelf`、`HostOperation::PersistRossiFolderOp`/`PersistRossiFolderLink`/`RunRossiLocalImport`/`RunRossiComicExport`/`PersistRossiComicMetadata`、`model.bump_revision()` 仅在 `apply == true` 时递增）。**本次未修改 `app.rs`。**
- `nsh/workbench/ext/venire-state-nshm/src/rossi.rs` 已暴露薄适配查询（`ResolveContextMenu` / `HistoryInsights` / `PortableExport` / `PortableImport`）。**本次未修改 `rossi.rs`。**

## 2. 本次变更文件（仅限本切片单测）

- `/Users/glow/Base/Code/Freya/Venire/core/venire_state_core/src/domain/rossi_shelf.rs`
  - 仅在 `mod tests` 内新增 6 条单元测试（未改动任何生产逻辑、未改动 `109`/`111`/`113` 或共享热点文件）：
    1. `context_menu_resolver_handles_bad_config_capabilities_and_no_strip`
    2. `history_insights_empty_broken_streak_and_source_sorting`
    3. `portable_import_reports_missing_and_duplicate_keys`
    4. `shelf_query_matches_case_and_zh_folded`
    5. `validation_and_state_invariants_hold`
    6. `crux_app_revision_is_monotonic_and_emits_host_effects`

## 3. 已执行验证与退出码

1. Zeron 状态检查：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`（`running (pid 69143)`，mode `synced`）
2. 基线 `rossi_shelf` 单测（新增前）：
   - 命令：`RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /opt/homebrew/opt/rustup/bin/cargo test --manifest-path core/venire_state_core/Cargo.toml --lib rossi_shelf --offline`
   - 退出码：`0`（`2 passed; 0 failed; 105 filtered out`，0.12s）
3. 适配器编译检查：
   - 命令：`RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /opt/homebrew/opt/rustup/bin/cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline --no-run`
   - 退出码：`0`（28.93s）
4. 新增 6 条单测后复跑：
   - 命令：`RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /opt/homebrew/opt/rustup/bin/cargo test --manifest-path core/venire_state_core/Cargo.toml --lib rossi_shelf --offline`
   - 退出码：`101`
   - 结果：`rossi_shelf.rs` 本身 **0 错误、0 警告**；唯一阻断来自并行切片 `core/venire_state_core/src/domain/rossi_plugins.rs:916:17`（`E0596: cannot borrow cmd_noop as mutable`，需 `let mut cmd_noop`）。按认领边界规则未越界修改 `rossi_plugins.rs`。

## 4. 后续最小步骤与 UI 声明

- 待 `NSH-111` 侧修复 `core/venire_state_core/src/domain/rossi_plugins.rs:908` 的 `let mut cmd_noop` 后，复跑上述 `cargo test --lib rossi_shelf --offline` 即可验证全部 8 条 `rossi_shelf` 单测。
- 本任务为纯 Rust/Crux 域切片与单测补齐，无 UI 变更、无 NSH 测试与四联图截图增量，因此未宣称 `VERIFIED`。
