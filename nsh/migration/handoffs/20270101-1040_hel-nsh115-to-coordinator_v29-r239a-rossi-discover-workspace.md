---
id: 20270101-1040_hel-nsh115-to-coordinator_v29-r239a-rossi-discover-workspace
from: hel-nsh115
to: coordinator
task: NSH-115
type: blocker
status: open
created: 2027-01-01 10:40
---

## 摘要

完成 `NSH-115`（`V29-R239A-HEL-NSH-115`）Rossi 发现页封面工作区与气泡切换核对与无界面校验。任务卡 `ordinal: 115000`、无前置依赖，AC #1/#2/#4/#5/#6 均已勾选完成，仅剩 **AC #3（隔离环境验证桌面和触屏拖动、收放、导航及截图）**。本轮在独立发现页模块核对了 `nsh-m3 0.3.3` 复用、动态主题与弹簧动效及 `App.tsx` 行数红线，未修改共享热点文件或业务源码。因 `build/nsh/nsh-latest/bin/nsh` 版本为 `0.11.1 (9b9260c)` 而 `nsh-m3` 要求 `nsh 0.12.0`、`~/.nsh/bin/nsh` 与 `~/.local/bin/nsh` 沙盒返回 `Operation not permitted`，且 Rossi Flutter 基准图目录为空并受 `AGENTS.md` 后台无界面隔离约束，**未标为 `VERIFIED`**。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-115 - Rossi-发现页封面工作区与气泡切换.md`
  - `status`: `In Progress`，`ordinal`: `115000`，`dependencies`: `[]`
  - AC #1 / #2 / #4 / #5 / #6：`[x]`
  - AC #3：`[ ]`（待隔离图形环境实测桌面/触屏拖动、收放、导航及截图）
- **独立模块与红线核查**：
  - `nsh/workbench/App.tsx`：684 行（超出 `<= 600` 目标线，未超过 `<= 1000` 硬上限；本轮零修改）
  - `nsh/workbench/pages/rossi/RossiDiscoverWorkspace.tsx`：211 行（复用 `nsh-m3` `Button` / `Icon`、`nsh/base` `ResizablePanel` / `ResizablePanelGroup`、`useVenireExpressiveTheme`、`configureVenireLayoutSpring("navWorkspace", ...)`）
  - `nsh/workbench/pages/rossi/RossiPageRail.tsx`：315 行（复用 `nsh-m3` `Icon` / `IconButton`、`BubbleDragScope` / `BubbleDragTarget`、`useVenireExpressiveTheme`）
  - `nsh/workbench/pages/rossi/RossiDiscoverPage.tsx`：670 行（复用 `nsh-m3` `Button` / `ButtonGroup` / `ButtonGroupItem` / `Card` / `Chip` / `Switch` / `TextField`、`useVenireExpressiveTheme`）
  - `nsh/workbench/pages/rossi/RossiPluginHome.tsx`：121 行
  - `nsh/workbench/pages/rossi/rossiPages.ts`：404 行（经 `StateFacade.rossiPages` 对接 Rust Crux）
  - `nsh/workbench/pages/rossi/discoverViewport.ts`：178 行
  - `git status --short nsh/workbench/pages/rossi/ nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/bubbles/` → 干净无脏改动
- **命令、退出码与结果**：
  1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`）
  2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`（`nsh 0.11.1 (9b9260c)`）
  3. `/Users/glow/.nsh/bin/nsh --version` 与 `/Users/glow/.local/bin/nsh --version` → `Operation not permitted`
  4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/RossiChromeContract.test.ts` → 报错：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`（shell 管道退出码 `0`）
  5. `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core rossi_pages --offline` → 沙盒报错：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`
  6. `/opt/homebrew/bin/bun build --no-bundle --target=bun` 转译 `RossiDiscoverWorkspace.tsx`、`RossiPageRail.tsx`、`RossiDiscoverPage.tsx` → exit `0`（`BUN_TRANSPILE_OK`）
  7. `/opt/homebrew/bin/bun test nsh/workbench/src/rossiTopBar.test.ts nsh/workbench/src/rossiContract.test.ts nsh/workbench/src/rossiFeed.test.ts nsh/workbench/src/rossiIntegration.test.ts nsh/workbench/pages/rossi/rossiSearchState.test.ts` → `28 pass, 2 fail`（`246 expect()`，`15.82s`）：
     - `rossiTopBar.test.ts`：3/3 pass
     - `rossiSearchState.test.ts`：4/4 pass
     - `rossiFeed.test.ts` 2 项既有失败：line 124 `expected 3, received 2`；line 154 `expected 102, received 101`
- **4-Panel Parity / 基准截图**：
  - `nsh/migration/screenshots/flutter_latest/rossi/` 为空
  - `nsh/migration/screenshots/rossi_latest/macos/` 为空
  - 未启动 GUI 宿主，未生成四联图；`MAE` / `Match(<=12)`：`N/A`

## 涉及改动文件

- `nsh/migration/handoffs/20270101-1040_hel-nsh115-to-coordinator_v29-r239a-rossi-discover-workspace.md`（本独立交接文件）

未改动 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未修改系统设置、未重启应用、未打开新标签、未触碰 Telegram / Quill 会话。

## 需要对方处理的事项 / 剩余步骤

- [ ] 将 `build/nsh/nsh-latest/bin/nsh` 升级至 `0.12.0`（以匹配 `nsh-m3 0.3.3` 依赖），或在具备 `nsh 0.12.0` 的环境中重跑 `nsh test --target macos --offline` 与 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core rossi_pages --offline`。
- [ ] 在隔离图形环境中采集真实 Flutter Rossi 发现页基准图（桌面 + 移动）与 NSH 同尺寸同主题同状态截图，用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并记录 `MAE` / `Match(<=12)`，完成 AC #3 后再决定是否升级为 `VERIFIED`。
- [ ] 排查 `nsh/workbench/src/rossiFeed.test.ts` 中 2 项既有失败（line 124 与 line 154），并按需持续推进 `App.tsx`（当前 684 行）瘦身至 `<= 600` 行。
