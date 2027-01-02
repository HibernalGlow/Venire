---
id: 20270102-r244bd_hel-to-coordinator_nsh94-save-ordering-fix
from: v29-r244bd-hel
to: coordinator
task: NSH-94
marker: V29-R244BD-HEL-IMP-NSH94
type: handoff
status: open
created: 2027-01-02 03:38
---

## 摘要

延续 `V29-R244J`，本轮修复 `RossiSettingsPanels.tsx` 中操作绑定保存链路的一处真实时序缺陷：此前 `dispatchEditorEvent(bridge, { op: "mark_saved" })` 在 `mutateBookshelf("rossi.bindings", ...)` 持久化**之前**执行，若 SQLite 写入失败（如磁盘满或参数校验拒写），Rust Crux 状态机会误标记 `dirty = false` 造成前后端状态分裂。本轮抽出纯辅助模块 `rossi_binding_save.ts` 实现「冲突门禁 → 持久化写入 → `mark_saved` 确认 → 广播激活绑定」严格顺序，并补齐 3 项针对性 Bun 单元测试。

**状态结论**：严格保持 **`In Progress`（NOT `VERIFIED`）**——受磁盘紧缺（`/System/Volumes/Data` 可用 `4.1Gi` / `100%`）、既有跨领域编译错误（`core/venire_state_core/src/domain/bubbles/tests.rs:436`）以及缺少真机物理交互采样约束，未执行重型 Cargo/NSH 构建。

## 任务卡与依赖核查

- 任务卡：`backlog/tasks/nsh-94 - 硬门槛-操作绑定自定义与九宫格完整移植至-NSH-Reader-与设置页.md`
  - `ordinal: 94000` | `milestone: m-2` | `priority: high` | `status: In Progress` | `dependencies: [NSH-91]`
  - AC 现状：
    - `#1` 待核（此前 `r244j` 已验证 `venire-reader bindings::tests` 8/8 通过；`core/venire_state_core` 仍被 `bubbles/tests.rs:436` 阻塞）。
    - `#2` / `#3` 已勾。
    - `#4` 待核（已有 `nsh94_r244j` 无头桌面/移动端四联对照图，待真机键鼠/触屏实测及全页基线像素对齐）。

## 本轮实际代码变更

1. **`nsh/packages/reader-kit/src/rossi/rossi_binding_save.ts`**（新建，`61` 行）：
   - 纯 TS 零依赖辅助函数 `commitOperationBindingsSave(...)`。
   - 严格顺序：
     1. 校验 `conflicts.length === 0` 与 Crux `view.data.conflictCount === 0 && canSave !== false`（冲突则触发 `onSyncCruxView()` 并返回 `{ ok: false, reason: "conflict" }`）。
     2. 调用 `persist()`（`mutateBookshelf("rossi.bindings", ...)`），失败返回 `{ ok: false, reason: "persist_failed" }`，**绝不**调用 `mark_saved` 或广播。
     3. 仅在持久化成功后调用 `dispatchEditorEvent(bridge, { op: "mark_saved" })`，失败则回同步 Crux 视图并返回 `{ ok: false, reason: "mark_saved_failed" }`。
     4. 全部通过后调用 `onPublished()`（`publishActiveBindings`）。
2. **`nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`**（修改，`317` 行，`<= 1000`）：
   - `save()` 改为委托 `commitOperationBindingsSave(...)`，消除持久化前提前 `mark_saved` 的状态分裂风险。
3. **`nsh/workbench/src/rossiContract.test.ts`**（修改，`361` 行，`<= 1000`）：
   - 新增 `Operation bindings save ordering (NSH-94)` 3 项单测：持久化失败不派发 `mark_saved`、Crux 冲突阻断持久化与广播、以及 `persist → mark_saved → publish` 严格顺序断言。

未触碰共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`）、`vendor/`、`flutter/`、`bubbles/tests.rs`；未执行 `git commit`。

## 实测命令与退出码

- **磁盘空间（`df -h /Users/glow/Base/Code/Freya/Venire`，exit `0`）**：
  ```text
  /dev/disk3s5   460Gi   423Gi   4.1Gi   100%    7.4M   44M   14%   /System/Volumes/Data
  ```
- **Zeron CLI（`/Users/glow/.local/zeron-cli/zeron status`，exit `0`）**：
  - `Engine: running (pid 82803)`
  - `IPC: not listening on 127.0.0.1:27654`
- **Bun 单元测试（exit `0`）**：
  ```bash
  /opt/homebrew/bin/bun test nsh/workbench/src/rossiContract.test.ts
  ```
  - 实测：**`12 pass, 0 fail, 57 expect() calls`**（`9.91s`）
- **行数检查（`wc -l`）**：
  - `nsh/packages/reader-kit/src/rossi/rossi_binding_save.ts`: `61`
  - `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`: `317`
  - `nsh/workbench/src/rossiContract.test.ts`: `361`
  - `nsh/packages/reader-kit/src/rossi/rossi_operation_binding.ts`: `732`

## 复用既有四联图证据（未伪造新图）

- 复用 `nsh94_r244j` 实测产物（见 `20270102-1425_hel-nsh94-to-coordinator_v29-r244j-imp-nsh94.md`）：
  - `nsh/migration/screenshots/nsh94_r244j/parity_r244j/desktop_settings_reader_4panel.png` (`MAE=20.76`, `Match(<=12)=52.5%`)
  - `nsh/migration/screenshots/nsh94_r244j/parity_r244j/mobile_settings_reader_4panel.png` (`MAE=27.21`, `Match(<=12)=48.4%`)
  - `nsh/migration/screenshots/nsh94_r244j/parity_r244j/desktop_settings_gesture_4panel.png` (`MAE=16.13`, `Match(<=12)=60.7%`)
  - `nsh/migration/screenshots/nsh94_r244j/parity_r244j/mobile_settings_gesture_4panel.png` (`MAE=23.21`, `Match(<=12)=61.7%`)

## 未验证项与阻塞路径

1. **Cargo/NSH 构建与重采截图**：受磁盘紧缺（`4.1Gi` / `100%`）、Zeron IPC 未监听（`127.0.0.1:27654`）与 `AGENTS.md` 桌面隔离约束阻塞，本轮未重跑 `cargo test`、`nsh test` 与 `compare_parity.py`。
2. **`core/venire_state_core` 测试**：仍存在跨领域既有编译错误 `src/domain/bubbles/tests.rs:436`（`E0515`），按边界未修改。
3. **AC `#4`**：仍缺真机键鼠/触屏交互采样与全页 `PtiloSettingsPage` 外壳基线对比。
