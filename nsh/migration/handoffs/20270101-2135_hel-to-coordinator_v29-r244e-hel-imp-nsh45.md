---
id: 20270101-2135_hel-to-coordinator_v29-r244e-hel-imp-nsh45
from: hel-r244e
to: coordinator
task: NSH-45
type: handoff
status: open
created: 2027-01-01 21:35
---

# 【V29-R244E-HEL-IMP-NSH45】工作区气泡批量关闭与唤醒提示下沉闭环及实测记录

- **Status**: `PARTIAL`（**已落地实际多文件代码改动与针对性单测，但受限于当前沙箱无法访问 `/Users/glow/.rustup` 与 Zeron CLI，Rust/NSH 单测编译执行未完成，且既有基线四联图未达 95% 门禁，严禁标为 `VERIFIED`**）
- **Task Card**: `backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`
- **Disk Check (`df -h / /Users/glow`)**:
  - `/` (`/dev/disk3s1s1`): `460Gi size, 13Gi used, 18Gi avail, 42%`
  - `/System/Volumes/Data` (`/dev/disk3s5`): `460Gi size, 412Gi used, 18Gi avail, 96%`
- **Constraints Check**:
  - 未修改任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/nsh.json`、`nsh/workbench/App.tsx`）。
  - 未修改系统设置、未重启应用、未打开新标签、未触碰 Telegram / 远程浏览器 / Quill 会话、未执行 `git commit`。
  - 所有产物独立存放（`nsh/migration/screenshots/parity_r244e_nsh45/` 与本独立 handoff）。

## 1. 本轮实际代码改动（对齐 `r243m` P1 契约缺口）

对照 `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:677-733` 与 `r243m` 盘点的 P1 缺口，完成批量关闭与 `lastWakeupMessage` 契约在纯 Rust 核心 → Crux 状态切片 → NSH 薄适配层的多文件闭环：

1. **`core/venire_bubbles_core/src/engine.rs`**（1089 → 新增方法与单测）
   - 新增与 Flutter `WorkspaceBubbleController` 对齐的 6 个批量关闭方法（复用 `dismiss_workspace` 保持焦点回退、LRU 休眠重算与单气泡窗口模式策略一致）：
     - `dismiss_workspaces(&mut self, workspace_ids: &[String], memory_snapshot: Option<WorkspaceMemorySnapshot>) -> usize`
     - `dismiss_other_workspaces(&mut self, keep_workspace_id: &str, memory_snapshot: Option<WorkspaceMemorySnapshot>) -> usize`
     - `dismiss_workspaces_before(&mut self, workspace_id: &str, memory_snapshot: Option<WorkspaceMemorySnapshot>) -> usize`
     - `dismiss_workspaces_after(&mut self, workspace_id: &str, memory_snapshot: Option<WorkspaceMemorySnapshot>) -> usize`
     - `dismiss_dormant_workspaces(&mut self, keep_workspace_id: Option<&str>, memory_snapshot: Option<WorkspaceMemorySnapshot>) -> usize`
     - `dismiss_all_workspaces(&mut self) -> usize`
   - 新增零拷贝只读访问器 `pub fn last_wakeup_message(&self) -> Option<&str>`（供 Crux `BubbleView` 投影使用，避免克隆整个 `workspaces`）。
   - 新增 `#[cfg(test)] mod batch_dismiss_tests`（2 个针对性单测：`batch_dismiss_methods_and_wakeup_getter_work`、`dismiss_dormant_workspaces_respects_keep_id`）。

2. **`core/venire_state_core/src/domain/bubbles/mod.rs`**（`+58` 行）
   - `BubbleEvent` 新增：`DismissWorkspaces`、`DismissOtherWorkspaces`、`DismissWorkspacesBefore`、`DismissWorkspacesAfter`、`DismissDormantWorkspaces`、`ConsumeWakeupMessage`。
   - `BubbleView` 新增字段：`pub last_wakeup_message: Option<String>`。
   - `BubbleState::validate` 校验批量关闭锚点存在性与非空标识符（非法输入不推进 revision、不落盘）。
   - `BubbleState::apply` 分发至 `BubbleEngine` 对应方法；清空后自动将 `bar_state` 置为 `Collapsed`；`ConsumeWakeupMessage` 不改变持久化快照，避免无效写盘。

3. **`core/venire_state_core/src/domain/bubbles/tests.rs`**（`+100` 行）
   - 新增 2 个针对性 Crux 单测：
     - `batch_dismiss_variants_match_flutter_semantics_and_collapse_when_empty`
     - `wakeup_message_projects_on_dormant_restore_and_consumes_without_persisting`

4. **`nsh/workbench/src/appBubblesController.ts`**（218 → 226 行，薄投影层零平行状态）
   - `Projection` 补充 `readonly lastWakeupMessage?: string | null;`。
   - 暴露薄委托方法：`dismissWorkspaces`、`dismissOther`、`dismissBefore`、`dismissAfter`、`dismissDormant`、`lastWakeupMessage`、`consumeWakeupMessage`。

## 2. 本轮实跑命令、退出码与阻塞证据

- **核心边界校验**：
  - `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` → 退出码 **`0`**
  - 输出：`PASS: NSH-43 boundary contract verified across 16 core/ crates`
- **NSH CLI 版本检查**：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（与 `nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` 的 `nsh-core = "0.12.0"` 存在版本错配）。
- **四联图对比（`compare_parity.py`，独立目录 `nsh/migration/screenshots/parity_r244e_nsh45/`）**：
  - Dark 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_dark.png nsh/migration/screenshots/parity_r244e_nsh45/bubbles_dark_4panel.png "NSH-45 Bubbles Dark (r244e)"` → 退出码 **`0`**
    - 实测：**`MAE=8.79, Match(<=12)=93.0%`**（低于 `95.0%` 门禁）
  - Light 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_light.png nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_light.png nsh/migration/screenshots/parity_r244e_nsh45/bubbles_light_4panel.png "NSH-45 Bubbles Light (r244e)"` → 退出码 **`0`**
    - 实测：**`MAE=59.87, Match(<=12)=0.7%`**（既有浅色裁剪基线存在明显主题/亮度错配，低于 `95.0%` 门禁）
- **明确阻塞项（未跳过、如实列出）**：
  - `/Users/glow/.local/zeron-cli/zeron`：`Operation not permitted`（本会话仅关联了 `/Users/glow/Base/Code/Freya/Venire`）。
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_bubbles_core/Cargo.toml` 与 `nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`：退出码 **`1`**，原因：`rustup` 指向 `/Users/glow/.gemini/users/user1/.rustup` 并尝试联网同步 `stable-aarch64-apple-darwin`（DNS 受限：`nodename nor servname provided, or not known`）；显式指定 `RUSTUP_HOME=/Users/glow/.rustup` 返回 `Operation not permitted` / `os error 17`。
  - 因上述原因，本轮新增 Rust 单测与 `nsh test --target macos --offline` 尚未在本沙箱内完成编译执行；未伪造通过结果。

## 3. 变更与产物路径清单

- `core/venire_bubbles_core/src/engine.rs`
- `core/venire_state_core/src/domain/bubbles/mod.rs`
- `core/venire_state_core/src/domain/bubbles/tests.rs`
- `nsh/workbench/src/appBubblesController.ts`
- `nsh/migration/screenshots/parity_r244e_nsh45/bubbles_dark_4panel.png`
- `nsh/migration/screenshots/parity_r244e_nsh45/bubbles_light_4panel.png`
- `nsh/migration/handoffs/20270101-2135_hel-to-coordinator_v29-r244e-hel-imp-nsh45.md`

## 4. 下一步待办（供 `coordinator` / 具备完整工具链的宿主执行）

1. 在可访问 `~/.rustup` / `~/.cargo` 的宿主终端复跑：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_bubbles_core/Cargo.toml`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`
2. 同步 `build/nsh/nsh-latest/bin/nsh` 至 `0.12.0` 后复跑 `BubblesFacadeContract.test.ts`、`src/appBubblesController.test.ts`、`BubblesShowcase.test.tsx`。
3. 重新采集桌面/移动端、亮色/暗色同时间真实 Flutter vs NSH 截图并复跑 `compare_parity.py`，达成 `Match(<=12) >= 95%` 后再更新账本为 `VERIFIED`。
4. 仍待 `coordinator` 统筹的既有缺口：`nsh/workbench/App.tsx`（>600 行）拆分、`BubbleDrag.tsx` `dismissing` 退场缩放与 `venire.DESIGN` 对齐、Flutter `cdylib` 链接路径确认。
