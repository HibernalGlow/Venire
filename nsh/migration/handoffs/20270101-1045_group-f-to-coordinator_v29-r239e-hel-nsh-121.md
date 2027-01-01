# V29-R239E-HEL-NSH-121 Handoff

- **From**: `@group-f` (`hel`)
- **To**: `coordinator`
- **Date**: 2027-01-01 10:45 (America/Los_Angeles)
- **Task**: `NSH-121` — Ptilo 插画详情 Flutter 操作与分场景布局迁移至 Crux (`ordinal: 120000`, `dependencies: []`, `status: In Progress`)
- **Unique Tag**: `[V29-R239E-HEL-NSH-121]`
- **Verdict**: **NOT VERIFIED**（缺隔离宿主真实截图与四联图/MAE/Match；`core/venire_state_core` 受并行文件 `rossi_plugins.rs:916` `E0596` 阻塞未全量通过 `--lib` 测试）

## 1. 任务卡与源码边界核对

- 任务卡：`backlog/tasks/nsh-121 - Ptilo-插画详情-Flutter-操作与分场景布局迁移至-Crux.md`
  - AC #1–#8 均未勾选（保留原状，未越权标为 `VERIFIED`）。
  - 工作区现有未提交改动（已保留，未覆盖）：
    - `backlog/tasks/nsh-121 - Ptilo-插画详情-Flutter-操作与分场景布局迁移至-Crux.md`
    - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`（含 `runCruxDownload` 改动）
    - `nsh/workbench/src/devReload.tsx`、`tools/nsh/dev_reload.test.ts`（非本任务范围）
- 架构与分层核对：
  - **Rust/Crux 核心切片**：`core/venire_state_core/src/domain/detail_panel/`（`mod.rs`、`actions.rs`、`layout.rs`、`translation.rs`、`tests.rs`），`Cargo.toml` 确认零 Flutter/NSH/FRB/UniFFI 依赖。
  - **NSH `nshm` 桥接**：`nsh/workbench/ext/venire-state-nshm/src/lib.rs` 暴露 `StateFacade::detail_panel`，实现与单测位于 `src/detail_panel.rs`。
  - **TSX 薄适配层与 UI 组件**：
    - `nsh/packages/venire-ui/src/components/detail/DetailPositionMenu.tsx`（23 行，复用 `nsh-m3` `Button` 与 `nsh-i18n` `tr()`，支持全部 7 种位置模式）。
    - `nsh/packages/venire-ui/src/components/detail/detail_zone.ts`（`readPlacement`、`flutterZones` 兼容转换）。
    - `nsh/packages/venire-ui/src/components/detail/detail_translation.ts`（翻译契约类型）。
    - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（818 行）、`PtiloDetailInspectorPanel.tsx`（914 行）。
- **行数红线发现（未擅自改写他人并行文件）**：
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx` 当前 **1002 行**（超出 `AGENTS.md` 1000 行硬上限 2 行，源于工作区未提交的 `runCruxDownload` 改动，建议后续拆出薄 helper）。
  - `nsh/workbench/App.tsx` 当前 **684 行**（超出 600 行目标，属 coordinator 热点文件，未修改）。
- 未触碰热点文件：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、用户原生 Telegram/Quill 会话。

## 2. 本轮新增独立验证产物

隔离目录：`nsh/migration/screenshots/r239e_hel_nsh121_detail_crux/`
- `nsh.json`（零依赖 shim 模板，自 `group_detail_nsh67_r225` 复制）
- `App.tsx`
- `Nsh121DetailCruxParity.tsx`（挂载真实 `DetailPositionMenu`、`readPlacement` 与 `VenireExpressiveThemeProvider`，覆盖 7 种布局模式切换）
- `Nsh121DetailCruxParity.test.tsx`（`readPlacement` 7 模式与宽度 clamp 断言、`flutterZones` 工具项可见/溢出映射断言、桌面 960×604 与移动端 292×604 截图用例）
- `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-state-nshm.mock.ts`、`venire-reader.mock.tsx`

## 3. 命令、退出码与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `0` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib` | `0` | **19 passed, 0 failed**（含 `detail_panel::detail_panel_bridge ... ok`，耗时 0.04s） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib` | `101` | 编译失败（非 NSH-121 文件）：`src/domain/rossi_plugins.rs:916:17: error[E0596]: cannot borrow cmd_noop as mutable, as it is not declared as mutable` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh121DetailCruxParity.test.tsx` (in `nsh/migration/screenshots/r239e_hel_nsh121_detail_crux`) | `1` | **2 passed, 1 failed**：`readPlacement` 与 `flutterZones` 单测通过；截图用例因沙箱无 dev server 权限报错 `cannot start a dev server: Operation not permitted (os error 1)` |

## 4. 截图与四联图状态

- **已有 Flutter 真实桌面基线**（`nsh/migration/screenshots/flutter_latest/ptilo/desktop/`）：`detail-center.png`、`detail-comments.png`、`detail-customize.png`、`detail-dockedLeft.png`、`detail-dockedRight.png`、`detail-dome.png`、`detail-floatingLeft.png`、`detail-floatingRight.png`、`detail-following.png`、`detail-ranking.png`、`detail-recommend.png`、`detail-search.png`。
- **NSH 本轮截图**：`nsh/migration/screenshots/r239e_hel_nsh121_detail_crux/nsh/` 为空（未启动图形宿主，遵守 `AGENTS.md` 后台无界面隔离约束）。
- **四联图 (`compare_parity.py`)**：本轮未生成；MAE / `Match(<=12)` 为 **N/A**。

## 5. 阻塞项与剩余步骤

1. 由 `rossi_plugins` 所属任务修复 `core/venire_state_core/src/domain/rossi_plugins.rs:908`（`let mut cmd_noop`），随后重跑 `venire_state_core` `--lib` 单测（含 `detail_panel::tests`）。
2. 将 `nsh/workbench/src/DesktopDetailSidebarHost.tsx`（当前 1002 行）中的 `runCruxDownload` / Crux 动作封装抽离到独立 helper，恢复 `<=1000` 行红线。
3. 在具备隔离 macOS WindowServer / XPC 权限的环境（或已注入 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 的 Zeron session）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r239e_hel_nsh121_detail_crux
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh121DetailCruxParity.test.tsx
   ```
4. 用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 生成四联图并记录 MAE / `Match(<=12)`，确认达标及交互/动画帧/性能采样齐备后再勾选 AC #8 并标为 `VERIFIED`。
