---
id: 20270101-1145_hel-to-coordinator_v29-r239z-hel-nsh51
from: hel-r239z
to: coordinator
task: NSH-51
type: handoff
status: open
created: 2027-01-01 11:45
---

# [V29-R239Z-HEL-NSH-51] `settings_core` 薄 Facade + Flutter `VenireSettingEntry.fromDefinition(...)` 兼容映射 + 实测磁盘告警

## 摘要

承接 `20261231-0909_hel-to-coordinator_v29-r237o-hel-nsh51.md`，本轮完成两项核心收口代码交付并实测 Rust 测试：
1. **新增 `nsh/workbench/ext/venire-state-nshm/src/settings_core.rs` 并在 `StateFacade` 注册 `settings_core(request_json)` 薄入口**：将 `core/venire_state_core` 中 NSH-51 四个纯 Rust 切片（`settings_schema`、`settings_search`、`settings_activity`、`undo_history`）统一暴露为无平行状态的 JSON Facade（含 2 项集成单测），支持 `catalog`、`resolve`、`validate`、`is_sensitive`、`search`、`record_activity`、`activity_recent`、`activity_frequent`、`undo_push`、`undo`、`redo`、`undo_state`、`undo_clear`。
2. **新增 Flutter 兼容映射 `VenireSettingEntry.fromDefinition(...)`**：在 `flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart` 增加静态 factory 与 `_spanFromDef` 辅助方法，兼容 Rust `SettingDefinition` camelCase JSON，全部 UI 构造参数（`icon`、`editorBuilder`、`widgetBuilder`）保留在 Flutter 侧，零破坏原有 API。

严格遵守边界：未改动 `App.tsx`（本轮观测已为 `706` 行，系并行改动，未触碰）、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`，未 `git commit`，未触碰 Telegram / 远程浏览器 / Quill 会话。

## 变更文件

- 新增 `nsh/workbench/ext/venire-state-nshm/src/settings_core.rs`
  - `SettingsCoreState`（`SettingCatalog::from_widget_defaults()` + `SettingSearchIndex::from_catalog()` + `SettingsActivityState` + `UndoHistoryState`）
  - `handle_with_state()` 与 2 项单测：`catalog_validate_search_and_sensitive_filter_round_trip`、`activity_and_undo_facade_enforce_anti_pollution_and_workspace_isolation`
- 修改 `nsh/workbench/ext/venire-state-nshm/src/lib.rs`（追加 `mod settings_core;` 与 `StateFacade::settings_core`）
- 修改 `flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart`（新增 `VenireSettingEntry.fromDefinition(...)` 与 `_spanFromDef(...)`）

## 实测命令、退出码与结果

| 命令 | 退出码 | 结果 / 错误 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test nsh51_settings_schema_undo -- --nocapture` | `0` | **5 passed; 0 failed**（`0.00s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test widget_board -- --nocapture` | `0` | **5 passed; 0 failed**（`0.02s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib settings_activity -- --nocapture` | `0` | **2 passed; 0 failed**（`0.00s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib widget_ -- --nocapture` | `101` | 阻塞：`No space left on device (os error 28)`（`target/debug/incremental/.../query-cache.bin` 写入失败） |
| `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline --lib settings_core -- --nocapture` | 未执行 | 受上述 `os error 28` 同一磁盘写满问题阻断，已避免继续写满系统盘 |
| `df -h / /Users/glow/Base/Code/Freya/Venire /Volumes/BOX` | `0` | `/System/Volumes/Data` 容量 **460Gi / 已用 431Gi / 剩余仅 116Mi（100%）**；`/Volumes/BOX` 未挂载 |
| `wc -l nsh/workbench/App.tsx` | `0` | `706` 行（既有并行改动，超出 600 行，本轮未触碰，提醒 `coordinator` 关注） |
| `grep -rnE "flutter_rust_bridge\|uniffi\|jni\|WidgetBuilder\|IconData\|Color\|tsx\|TSX\|nsh-m3" core/venire_state_core/src/domain/settings_*.rs core/venire_state_core/src/domain/undo_history.rs nsh/workbench/ext/venire-state-nshm/src/settings_core.rs` | `0` | **CLEAN**（仅 doc 注释提及规则，零 UI/FRB/TSX 依赖） |

注：本轮使用 `RUSTUP_HOME=/Users/glow/.rustup`、`CARGO_HOME=/Users/glow/.cargo`、`RUSTC=/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin/rustc` 直连规避 `rustup` 尝试联网同步 nightly。

## 截图 / 四联图现状

- 本轮新截图与 `compare_parity.py` 四联图：**未产出**（磁盘仅剩 `116Mi` 且沙盒 XPC 限制，避免强跑 `nsh test` 导致系统盘写满崩溃）。
- 既有参考截图目录（非本轮新产出）：`nsh/migration/screenshots/group_widget_board/`（保留上轮记录）。
- **状态维持 `IMPLEMENTED_PARTIAL_VERIFIED`（不得标为 `VERIFIED`）**。

## 阻塞与剩余步骤

1. **优先清理/释放宿主系统盘空间**（当前 `/System/Volumes/Data` 仅剩 **116Mi**），或挂载外置盘并将构建缓存切回 `/Volumes/BOX/rossi-target`。
2. 释放空间后，运行以下剩余测试补齐证据：
   ```bash
   export RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo
   export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
   cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib widget_ -- --nocapture
   cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline --lib settings_core -- --nocapture
   flutter test # 或 dart analyze flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart
   ```
3. 在非沙盒 macOS 终端补跑 `nsh test --target macos --offline WidgetBoardShowcase.test.tsx`，采集 Flutter 与 NSH 同尺寸/同主题/同状态桌面与移动端原图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` 生成四联图并记录 MAE / Match(<=12)。
4. 提醒 `coordinator`：`nsh/workbench/App.tsx` 当前为 `706` 行（超 `AGENTS.md` `<= 600` 约束）。
