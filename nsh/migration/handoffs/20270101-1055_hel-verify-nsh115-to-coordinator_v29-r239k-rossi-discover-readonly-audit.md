---
id: 20270101-1055_hel-verify-nsh115-to-coordinator_v29-r239k-rossi-discover-readonly-audit
from: hel-verify-nsh115
to: coordinator
task: NSH-115
type: verification-audit
status: open
created: 2027-01-01 10:55
---

## 摘要

只读复核 `NSH-115`（`[V29-R239K-HEL-VERIFY-NSH-115]`，Rossi 发现页封面工作区与气泡切换）。任务卡 `ordinal: 115000`、`status: In Progress`、无前置依赖，AC #1/#2/#4/#5/#6 已勾选，仅 **AC #3（隔离环境验证桌面和触屏拖动、收放、导航及截图）** 未勾选。

代码审计确认**封面工作区与气泡切换为真实 UI 实现（非占位）**，完整接入了 `nsh-m3` 组件、`useVenireExpressiveTheme` 主题、`configureVenireLayoutSpring("navWorkspace", ...)` 动效与 Rust Crux（`StateFacade.rossiPages`）。**但本轮仍存在 4 项阻塞/缺失证据，不得宣称 `VERIFIED`**：
1. **工具链版本错配**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，无法执行 `nsh test --target macos --offline`（报错 `nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`）；`~/.nsh/bin/nsh` 与 `~/.local/bin/nsh` 在当前沙盒返回 `Operation not permitted`。
2. **`nsh-m3` 锁版本漂移**：`AGENTS.md` 基线要求 `nsh-m3 0.3.3`，但当前 `nsh/workbench/nsh.lock` 实际锁定 `"version": "0.4.3"`（`git+https://github.com/H2Sxxa/nsh-m3?rev=main`，commit `7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`）；`.nsh/types/nsh-m3/icons.d.ts` 指向 `7ded0adf...`，而 `.nsh/test/.nsh/types/nsh-m3/icons.d.ts` 仍指向 `0.3.3`。
3. **无真实截图基准与四联图**：`nsh/migration/screenshots/flutter_latest/rossi/` 与 `nsh/migration/screenshots/rossi_latest/macos/` 均为空；受 `AGENTS.md` 后台无界面隔离约束未启动 GUI 宿主，未产出四联图（`MAE` / `Match(<=12)` = `N/A`）。
4. **Bun 回归测试仍有 2 项既有失败**，且沙盒内 `cargo test` 受 `/Users/glow/.rustup` 权限/创建目录限制无法直接运行。

本轮全程只读，**未改动任何源码、任务卡或共享热点文件**，仅追加本独立交接文件。

## 真实 UI 实现与 `nsh-m3` 主题/动效核查

| 文件 | 核查结论 | 关键证据 |
| :--- | :--- | :--- |
| `nsh/workbench/pages/rossi/RossiDiscoverWorkspace.tsx` | 真实实现（非占位） | 复用 `nsh-m3`（`Button`、`Icon`）、`nsh/base`（`ResizablePanel`、`ResizablePanelGroup`）、`SystemMaterial()`、`useVenireExpressiveTheme()`；展开/收起调用 `configureVenireLayoutSpring("navWorkspace", tier, systemReducedMotion)`；保活面板经 `StateFacade.rossiPages` 托管；支持 `detachedOnly` 气泡宿主与 `emptyReader` 回退视图 |
| `nsh/workbench/pages/rossi/RossiPageRail.tsx` | 真实实现（非占位） | 复用 `nsh-m3`（`Icon`、`IconButton`）、`RossiPageAvatar`、`BubbleDragScope` / `BubbleDragTarget`、`ContextMenu`（detach/toggle/closeOthers/close）；支持四边（`left`/`right`/`top`/`bottom`）、圆形/卡片展开态、拖放排序与键盘导航（Arrow/Shift+Arrow/Delete） |
| `nsh/workbench/pages/rossi/RossiDiscoverPage.tsx` | 真实实现（非占位） | 复用 `nsh-m3`（`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Switch`、`TextField`）、`VenireGlyph`、`PtiloFeedDensityPopover`、`TopBarConfiguredActions`、`TopBarInlineSearchSlot`；接入 `SystemMaterial().content(c().surface)` 与 `createRecommendLayout` |
| `nsh/workbench/pages/rossi/RossiPluginHome.tsx` | 真实实现（非占位） | 复用 `nsh-m3`（`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Icon`）、`useVenireExpressiveTheme()`；支持插件快捷入口、动态 bundle 拉取、聚合搜索与自定义顶栏 |
| `nsh/workbench/pages/rossi/rossiPages.ts` | 真实实现（Crux 驱动） | 通过 `StateFacade.rossiPages`（Rust JSON RPC）驱动顺序、选中、关闭回退、气泡分离/停靠、检查点（`checkpoint`）与 Reader 会话 |
| `nsh/workbench/App.tsx` | 行数超目标未超硬上限 | 当前实测 `696` 行（目标 `<= 600`，硬上限 `<= 1000`；较 `10:40` 交接时的 `684` 行增加 `12` 行，工作区已有其他并行改动 `M`） |

**工作区既有脏改动**（本轮未触碰）：
- `M nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherStage.tsx`
- `M nsh/workbench/App.tsx`
- `M nsh/workbench/pages/rossi/RossiDiscoverWorkspace.tsx`（仅新增 `SystemMaterial()` 接入，`+5/-2`）
- `M nsh/workbench/pages/rossi/RossiDiscoverPage.tsx`（仅新增 `SystemMaterial()` 接入，`+3/-1`）
- 以及 `RossiBookshelfPage.tsx`、`RossiPluginForm.tsx`、`RossiPluginsPage.tsx`、`RossiSearchPage.tsx`、`RossiSettingsPanels.tsx`、`RossiUpdatesPage.tsx`

## 命令、退出码与验证结果

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`
2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`
   - `nsh 0.11.1 (9b9260c)`
3. `/Users/glow/.nsh/bin/nsh --version`、`/Users/glow/.local/bin/nsh --version` → exit `126`
   - `Operation not permitted`
4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/RossiChromeContract.test.ts` → `EXIT=1`
   - `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
5. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core rossi_pages --offline` → `EXIT=1`
   - 默认环境尝试访问 `/Users/glow/.gemini/users/user1/.rustup` 报 DNS 失败；显式设置 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 后报 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`
6. `/opt/homebrew/bin/bun build --no-bundle --target=bun RossiDiscoverWorkspace.tsx RossiPageRail.tsx RossiDiscoverPage.tsx --outdir /tmp/nsh115_check_transpile` → `EXIT=0`
   - `RossiDiscoverWorkspace.js` (17.0 KB), `RossiPageRail.js` (22.39 KB), `RossiDiscoverPage.js` (35.16 KB)
7. `/opt/homebrew/bin/bun test nsh/workbench/src/rossiTopBar.test.ts nsh/workbench/src/rossiContract.test.ts nsh/workbench/src/rossiFeed.test.ts nsh/workbench/src/rossiIntegration.test.ts nsh/workbench/pages/rossi/rossiSearchState.test.ts` → `EXIT=1`（`28 pass, 2 fail`, `246 expect()`, `46.40s`）
   - `rossiFeed.test.ts:124`：`expect(calls).toBe(3)` → 收到 `2`
   - `rossiFeed.test.ts:154`：`expect(calls).toBe(102)` → 收到 `101`
   - 其余测试文件全部通过（含 `rossiTopBar.test.ts` 3/3、`rossiSearchState.test.ts` 4/4、`rossiContract.test.ts` 与 `rossiIntegration.test.ts`）
8. 截图目录检查：
   - `nsh/migration/screenshots/flutter_latest/rossi/`：空
   - `nsh/migration/screenshots/rossi_latest/macos/`：空
   - 四联图路径：未生成；`MAE` / `Match(<=12)`：`N/A`

## 缺失证据与回退/补齐路径

- [ ] **对齐 `nsh` CLI 与 `nsh-m3` 版本**：在可访问 `nsh 0.12.0` 的环境中重跑 `nsh test --target macos --offline`（并确认是否需要把 `nsh/workbench/nsh.lock` 的 `nsh-m3 0.4.3` 显式回退/锁定回 `AGENTS.md` 基线 `0.3.3`，或更新 `AGENTS.md`/决策文档）。
- [ ] **补跑 Rust 测试**：在具备正常 `RUSTUP_HOME` 权限的终端执行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core rossi_pages --offline`。
- [ ] **修复 `rossiFeed.test.ts` 既有 2 项失败**：line 124（预期 3 实得 2）与 line 154（预期 102 实得 101）。
- [ ] **补齐 AC #3 隔离环境截图与四联图**：在隔离图形环境采集真实 Flutter Rossi 发现页（桌面 + 移动）与 NSH 同尺寸同主题同状态截图，运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 记录 `MAE` 与 `Match(<=12)`。
- [ ] **收敛 `App.tsx` 行数**：当前 `696` 行，后续由认领方继续拆分至 `<= 600` 行目标线。

## 涉及改动文件

- `nsh/migration/handoffs/20270101-1055_hel-verify-nsh115-to-coordinator_v29-r239k-rossi-discover-readonly-audit.md`（仅新增本独立交接文件）

未改动任何源码、`backlog/tasks/nsh-115*.md`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未修改系统设置、未重启应用、未打开新标签、未触碰 Telegram / Quill 会话。
