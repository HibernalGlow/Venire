---
id: 20270102-0055_hel-to-coordinator_v29-r244ac-hel-imp-nsh51
from: hel-r244ac
to: coordinator
task: NSH-51
type: handoff
status: open
created: 2027-01-02 00:55
---

# [V29-R244AC-HEL-IMP-NSH51] ADR-0029 时间衰减活动统计 (`decayed_score` / `activity_top`) 与 NSH 门面闭环实现及实测

## 摘要

承接 `20270101-1428_hel-to-coordinator_v29-r241d-hel-feat-nsh51.md`。本轮在 `core/venire_state_core` 与 `nsh/workbench/ext/venire-state-nshm` 补齐了 ADR-0029 第 5 节尚未落地的核心能力——**本机设置活动时间衰减评分 (`decayed_score`)** 与 **按 `{ id, keys }` 聚合的 `settings.activity.top` (`activity_top`) 查询**，并通过独立 Paseo 工作区/终端（`NSH-51 Settings Core & Parity Verification (R244AC)` / `nsh51-r244ac` 与 `nsh51-r244ac-nshm`）完成了全部可执行验证。

严格遵守边界：未修改共享热点文件（`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未触碰并行组的 `connected_group.rs` / `bubbles/tests.rs` / `widget_board.rs`，未 `git commit`，未触碰 Telegram / 远程浏览器 / Quill 会话。

## 本轮实际代码改动

1. **`core/venire_state_core/src/domain/settings_activity.rs`**
   - 为 `SettingActivityRecord` 新增 `#[serde(default)] pub decayed_score: f64`（兼容旧快照无损反序列化）。
   - 新增 `DEFAULT_HALF_LIFE_MS`（14 天指数半衰期）、`ActivityQueryMode`（`Recent` / `Frequent`）、`ActivityEntrySpec { id, keys }`、`ActivityEntryScore { id, edit_count, last_updated_ms, decayed_score }`。
   - 新增 `record_edit_with_half_life(...)`（在 `record_edit` 中按 14 天半衰期原子衰减并累加 `1.0`）、`top_entries(...)`、`top_entries_with_half_life(...)`（对齐 ADR-0029 `settings.activity.top` 契约，按 `entries: [{ id, keys }]` 聚合去重并按 `now_ms` 衰减排序）。
   - 补齐单测：`top_entries_aggregates_keys_and_applies_time_decay`、`serde_round_trip_and_legacy_records_without_decayed_score`。
2. **`nsh/workbench/ext/venire-state-nshm/src/settings_core.rs`**
   - 新增 `activity_top` 操作（支持 `entries` 缺省回退至 `state.catalog` 全量条目、`mode: "recent" | "frequent"`、`limit`、`nowMs`）。
   - 增强 `record_activity`：当调用方仅传 `key` 未传 `entryId` 时，自动通过 `state.catalog.resolve(key)` 映射为规范 `entryId`。
   - 扩展 `activity_and_undo_facade_enforce_anti_pollution_and_workspace_isolation` 单测，覆盖 `key -> entryId` 自动解析与 `activity_top`（`recent` / `frequent` / `decayedScore`）返回断言。

## 实测命令、退出码与结果

统一构建目标：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。

| 命令（执行端） | 退出码 | 实测结果 |
| --- | ---: | --- |
| `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/System/Volumes/Data`: `460Gi` 总量 / `408Gi` 已用 / **`20Gi` 可用**（96%） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`、`Mode: synced`、`IPC: listening on 127.0.0.1:27654`（当前会话未注入 `ZERON_RUN_FILE`/`ZERON_MCP_URL`，故按规则切换 Paseo 终端执行） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test nsh51_settings_schema_undo -- --nocapture` (Paseo) | `0` | **5 passed; 0 failed**（`0.00s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test widget_board -- --nocapture` (Paseo) | `101` | 5 passed; 1 failed：`bento_engine_metrics_partition_pack_and_sync_match_flutter`（`tests/widget_board.rs:173:5`，`left: Number(2.6)` vs `right: 2.8`，属并行改动，本轮未越界修改） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib settings_activity -- --nocapture` (Paseo) | `101` | 被无关并行文件编译错误阻断：`src/domain/connected_group.rs:919`（`.value` 应为 `.data`）与 `src/domain/bubbles/tests.rs:436`（`E0515`）；`settings_activity.rs` 本身无编译错误，已由下方 `venire-state-nshm` 编译与单测侧面验证通过 |
| `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline --lib settings_core -- --nocapture` (Paseo) | `0` | **2 passed; 0 failed**（`0.01s`，覆盖新增 `activity_top`、`decayedScore` 与 `key -> entryId` 解析） |
| `dart analyze flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart` (Paseo) | `0` | **0 errors, 0 warnings**（仅 1 条既有 `info`：`package:flutter/material.dart` 在 Flutter 3.47+ 弃用） |
| `grep -rnE "flutter_rust_bridge\|uniffi\|jni\|WidgetBuilder\|IconData\|Color\|tsx\|TSX\|nsh-m3" core/venire_state_core/src/domain/settings_*.rs core/venire_state_core/src/domain/undo_history.rs nsh/workbench/ext/venire-state-nshm/src/settings_core.rs` | `0` | **CLEAN**（仅 2 处 doc 注释提及架构规则，零 UI/TSX/Widget/FRB 引用） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/WidgetBoardShowcase.test.tsx` (Paseo) | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline nsh/workbench/WidgetBoardShowcase.test.tsx` (Paseo) | `1` | 版本检查通过（`nsh 0.12.0 (7b4d3a7)`），成功编译至最终 `nsh-app-nsh-m3-4aa20876-describe` 链接阶段后阻塞于 `error: linking with cc failed: exit status: 1`（离线 `ort-sys` ONNX Runtime 链接缺口） |

## 截图 / 四联图现状（严禁伪造 `VERIFIED`）

- **本轮新截图与 `compare_parity.py` 四联图：未产出**，因 `WidgetBoardShowcase.test.tsx` 被上述 `nsh 0.11.1` 版本不匹配及 `nsh 0.12.0` 离线 `ort-sys` 最终链接失败阻断。
- **既有参考原图与四联图（原样保留，非本轮新产出）**：
  - `nsh/migration/screenshots/group_widget_board/live/`
  - `nsh/migration/screenshots/group_widget_board/live/compare/desktop-4panel.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/mobile-4panel.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/bento-mobile-4panel.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/rail-desktop-4panel.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/r241g-desktop-4panel.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/r241g-mobile-4panel.png`
- **当前状态维持 `IMPLEMENTED_PARTIAL_VERIFIED`（不得标为 `VERIFIED`）**。

## 明确阻塞与剩余步骤

1. **修复并行测试编译阻塞**（归属对应域负责人，本轮未越界修改）：
   - `core/venire_state_core/src/domain/connected_group.rs:919..992`（`.value` -> `.data`）
   - `core/venire_state_core/src/domain/bubbles/tests.rs:436`（`E0515`）
   - `core/venire_state_core/tests/widget_board.rs:173`（`bento_engine_metrics_partition_pack_and_sync_match_flutter` 期望值 `2.8` vs 实测 `2.6`）
2. **修复 `nsh` 工具链与离线 `ort-sys` 链接阻塞**：
   - 将 `build/nsh/nsh-latest/bin/nsh` 从 `0.11.1` 升级/对齐到 `0.12.0`，并为离线 `ort-sys` 配置匹配版本的 `ORT_LIB_PATH`。
3. **解除上述阻塞后补齐最终证据**：
   - 重跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib settings_activity`；
   - 重跑 `nsh test --target macos --offline nsh/workbench/WidgetBoardShowcase.test.tsx`，采集同尺寸/同主题/同状态桌面与移动端截图并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图、记录实测 `MAE` / `Match(<=12)` 后再升级 `VERIFIED`。
