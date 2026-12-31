---
id: 20261231-0958_group-g-to-coordinator_v29-r238d-hel-nsh5
from: group-g
to: coordinator
task: NSH-5
marker: V29-R238D-HEL-NSH-5
type: handoff
status: open
created: 2026-12-31 09:58
---

## 摘要

执行 `V29-R238D-HEL-NSH-5`（任务卡 `backlog/tasks/nsh-5 - Group-G-PtiloSearchWorkspace-解除-zephyr-Rust-hook-阻塞并补齐整页基线.md`，`ordinal: 5000`，`milestone: m-0`，`dependencies: []`，`status: In Progress`，`assignee: ['@group-g']`）。已完成 6 张桌面 + 4 张移动 `flutter_latest/ptilo/` search 实机基线图与现有代码的逐项核对、`search_workspace/` 目录健康度审计、本组组件目录最小增量对齐（`ptilo_search_super_board.tsx` 看板编辑文案对齐最新实机图），并在独立目录 `compare/v29_r238d/` 产出本轮暗色桌面/移动四联图。因沙盒阻塞 `nsh test` 与 dev server 启动，以及 `flutter_latest/ptilo/` 缺浅色 search 基线图，**本任务严格保持 `PARTIAL / BLOCKED`（不得标为 `VERIFIED`）**。

## 实测与验收证据

- **关联文件夹与 Zeron 状态**：
  - 已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（全部 `NEWLY_CONNECTED`）。
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`）。
  - `zeron tool call run_command --stdin` → `exit_code: 1`（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`）。
- **代码健康度审计（`nsh/packages/venire-ui/src/components/search_workspace/`）**：
  - 共 58 个 TS/TSX 文件，**0 个超过 1000 行**，**30 个文件已复用 `nsh-m3`（锁定 0.3.3）**，**生产代码 0 处硬编码 Hex**（仅 `PtiloSearchSmartRouter.test.ts` 含 16 处测试夹具 Hex）。
  - `nsh/workbench/App.tsx` 为 `555` 行（`<= 600`），`PtiloSearchBoardView.tsx` 为 `738` 行，均未改动。
- **5 组实机图功能对齐现状盘点**：
  1. `tab-search.png` / `mobile/tab-search.png`（看板）：已覆盖 `搜索小组件看板`、`定制布局`、`搜索预设`、`搜索历史与置顶`、`尚未选择作品`（后三者在 `PtiloSearchBoardSections.tsx`）；`ptilo_search_super_board.tsx` 本轮已将编辑态/常态按钮文案对齐为 `完成编辑` / `定制布局`。
  2. `search-edit.png`（编辑模式）：`ptilo_search_super_board.tsx` 含 `恢复默认` + `完成编辑` / `定制布局`；`PtiloSearchBoardView.tsx` 顶层尚未接入 `恢复默认` / `完成编辑` 及各卡片悬浮编辑条。
  3. `search-filter.png`（双列筛选弹窗）：`SearchFilterDialog.tsx` 已复用 `nsh-m3`（`Dialog`/`Button`/`Chip`）并包含 `users入り`，但仍为单列简化版（缺 `投稿时间`、`过滤已收藏作品`、`屏蔽疑似违规作品`、`最终检索词` 预览条）。
  4. `search-local.png`（本地热度榜）：`search_workspace/` 已有 `ptilo_local_ranking_preset_*` 原语，但 `PtiloSearchBoardView.tsx` 顶层尚未接入 `立即更新`、`榜内搜索`、`#1` 英雄卡。
  5. `search-visibility.png`（8 图源三态可见性弹窗）：`search_workspace/` 已有 `ptilo_search_source_scope_sheet.tsx` / `PtiloSearchSourceScopeSheetAdapter.tsx`，但尚缺 `图源搜索入口与历史可见性` 8 图源（`pixiv`/`all_prisma`/`pawchive`/`kemono`/`coomer`/`danbooru`/`gelbooru`/`e621`）三态分段（`自动跟随工作空间` / `强制显示` / `强制隐藏`）配置弹窗。
- **4-Panel Parity（`nsh/migration/screenshots/group_g_search_real/compare/v29_r238d/`，隔离输出）**：
  - 使用本地托管 `python3`（Pillow `13.0.0`，环境无 `uv`）运行 `nsh/migration/tools/compare_parity.py` → `exit_code: 0`。
  - 桌面暗色：`flutter_latest/ptilo/desktop/tab-search.png` (`1920×1209`) vs `nsh_latest/assembled_demo_search_desktop_dark.png` (`2360×1520`) → `compare/v29_r238d/desktop_dark_4panel.png` | **`MAE=17.36`**, **`Match(<=12)=56.5%`**（非同原生尺寸，NSH 原图为 12-27 旧版快照）。
  - 移动暗色：`flutter_latest/ptilo/mobile/tab-search.png` (`585×1209`) vs `nsh_latest/assembled_demo_search_mobile_dark.png` (`780×1548`) → `compare/v29_r238d/mobile_dark_4panel.png` | **`MAE=17.65`**, **`Match(<=12)=68.8%`**（非同原生尺寸）。
  - 浅色桌面/移动：基线缺失，未产出（严禁跨主题混比）。
- **测试命令与结果**：
  - `cd nsh/workbench && CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline Nsh56SearchDialectContract.test.ts` → `exit_code: 1`（`error run cargo metadata: No such file or directory (os error 2)`）。
  - `cd nsh/migration/screenshots/group_g_search_real && CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline SearchSuiteDesktop.test.tsx` → `exit_code: 1`（`open("./SearchSuiteDesktop.tsx"): cannot start a dev server: Operation not permitted (os error 1)`）。
- **Motion Keyframe Filmstrip**：既有 `nsh/migration/screenshots/nsh_latest/motion_search/t000..t300.png` 存在，本轮未重采。

## 涉及改动文件

- 修改：`nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_super_board.tsx`（仅第 229 行：`完成` / `编辑看板` → `完成编辑` / `定制布局`）
- 新增：`nsh/migration/screenshots/group_g_search_real/compare/v29_r238d/desktop_dark_4panel.png`
- 新增：`nsh/migration/screenshots/group_g_search_real/compare/v29_r238d/mobile_dark_4panel.png`
- 新增：`nsh/migration/handoffs/20261231-0958_group-g-to-coordinator_v29-r238d-hel-nsh5.md`

**未触碰**：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`（555 行）、`nsh/workbench/PtiloSearchBoardView.tsx`、`vendor/`、`flutter/`；未执行 `git commit`。

## 需要对方处理的事项 / 剩余解阻步骤

- [ ] 在具备 macOS GUI WindowServer 权限且 `cargo` 可用的宿主终端（或有效 Zeron agent 会话）运行：
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh56SearchDialectContract.test.ts`
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx`
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteMobile.test.tsx`
- [ ] 从真实 `vendor/ptilo` 补采浅色桌面/移动搜索页基线图（`1920×1209` / `585×1209`）。
- [ ] 后续迭代在 `search_workspace/` 与 `PtiloSearchBoardView.tsx`（解除并行占用后）补齐双列筛选弹窗、本地热度榜子模式、8 图源三态可见性弹窗，再重新以同原生尺寸采集并验证 `Match(<=12) >= 95%`。
