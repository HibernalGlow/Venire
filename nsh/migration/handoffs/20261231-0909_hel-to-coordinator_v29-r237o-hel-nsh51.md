---
id: 20261231-0909_hel-to-coordinator_v29-r237o-hel-nsh51
from: hel-r237o
to: coordinator
task: NSH-51
type: handoff
status: open
created: 2026-12-31 09:09
---

# [V29-R237O-HEL-NSH-51] Rust Core 实跑验证 + `settings_activity` 活动统计模块补齐

## 摘要

承接 `20261231-r234-hel-nsh51.md`，本轮在 `glow-air` 完成两件事：
1. **打通沙盒内真实 `cargo test` 验证**：直调 `/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin/cargo`（规避 `~/.cargo/bin` 路径差异），统一使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`，完整跑通 `NSH-51` 相关 **19 项 Rust 测试（全部 `0` 失败）**。
2. **补齐缺失的纯 Rust 活动统计模块 `settings_activity.rs`**：为 `ptilo_settings_activity` 提供框架无关 `recent` / `frequent` 聚合，严格复用 `is_sensitive_key()` 与 `UndoActionKind::should_track_activity()` 防止敏感键及撤销/重做/导入/同步回放污染统计。

未触碰任何共享热点文件（`App.tsx` 保持 **555 行** <= 600，`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/` 及并行改动文件均未修改），未 `git commit`。因 macOS 沙盒 XPC 阻断 `nsh test` GUI 宿主连接且缺本轮真机/桌面移动端对比四联图，**状态维持 `IMPLEMENTED_PARTIAL_VERIFIED`（不得标为 `VERIFIED`）**。

## 变更文件

- 新增 `core/venire_state_core/src/domain/settings_activity.rs`
  - `SettingActivityRecord { entry_id, edit_count, last_updated_ms }`
  - `SettingsActivityState`：`record_edit()` 仅记录非敏感键且 `UndoActionKind::UserEdit`；`recent(limit)` 按 `last_updated_ms` 倒序；`frequent(limit)` 按 `edit_count` 倒序；内置 2 项单测
- 修改 `core/venire_state_core/src/domain/mod.rs`（仅追加 1 行 `pub mod settings_activity;`）

## 实测命令、退出码与结果

| 命令 | 退出码 | 结果 / 错误 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/App.tsx` | `0` | `555` 行（符合 `<= 600`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test nsh51_settings_schema_undo -- --nocapture` | `0` | **5 passed; 0 failed**（`0.00s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test widget_board -- --nocapture` | `0` | **5 passed; 0 failed**（`0.01s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib widget_ -- --nocapture` | `0` | **7 passed; 0 failed**（`0.01s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib settings_activity -- --nocapture` | `0` | **2 passed; 0 failed**（`0.00s`） |
| `grep -rnE "flutter_rust_bridge\|uniffi\|jni\|WidgetBuilder\|IconData\|Color\|tsx\|TSX\|nsh-m3" core/venire_state_core/src/domain/settings_activity.rs` | `0` | `CLEAN`（无 UI / FRB / TSX / NSH 引用） |
| `nsh test --target macos --offline WidgetBoardShowcase.test.tsx`（无网络权限，stable rustc） | `1` | `rustc` 不支持 `-Zunstable-options --jobs-frontend=4`（需 nightly） |
| `nsh test --target macos --offline WidgetBoardShowcase.test.tsx`（无网络权限，nightly rustc） | `1` | 4 项纯逻辑测试 **PASS**；4 项 UI 截图测试报 `cannot start a dev server: Operation not permitted (os error 1)` |
| `nsh test --target macos --offline WidgetBoardShowcase.test.tsx`（开启网络权限，nightly rustc） | `9` (终止) | 9 个 crate 编译通过（`1.6s`）、macOS dev host 构建通过（`3.5s`）、4 项逻辑测试 **PASS**；Test A 卡死 60s 报 `Connection Invalid error for service com.apple.hiservices-xpcservice`（沙盒 XPC 限制） |

## 截图 / 四联图现状

- 本轮新截图与 `compare_parity.py` 四联图：**缺**（因 `client:run_command` 沙盒 XPC 阻断 `nsh-app-nsh-m3-*-macos-host` 与 GUI 服务通信）。
- 既有参考截图目录（非本轮新产出）：`nsh/migration/screenshots/group_widget_board/`（7 张 PNG：`widget_board_{discover_dark,discover_light,discover_edit_dark,inspector_dark,settings_dark,mobile_dark,mobile_light}.png`）。

## 剩余阻塞与下一步（需宿主非沙盒终端执行）

1. 在非沙盒 macOS 终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   export PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:/Users/glow/.cargo/bin:$PATH"
   export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WidgetBoardShowcase.test.tsx
   ```
2. 补采同尺寸/同主题/同状态的真实 Flutter 与 NSH 桌面+移动端原图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` 生成四联图并记录 MAE / Match(<=12)。
3. 在 `nsh/workbench/ext/venire-state-nshm` 增加 `settings_schema` / `settings_search` / `settings_activity` / `undo_history` 薄 Facade（避免 TS 侧平行业务状态机）。
4. 在 `flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart` 增加 `VenireSettingEntry.fromDefinition(...)` 兼容映射。
5. 上述全部通过后再推进 `NSH-51` 至 `VERIFIED`。
