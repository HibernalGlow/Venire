---
id: 20270101-1056_hel-verify-to-coordinator_v29-r239j-hel-verify-nsh-121
from: hel-verify
to: coordinator
task: NSH-121
type: handoff
status: open
created: 2027-01-01 10:56
---

# V29-R239J-HEL-VERIFY-NSH-121 只读复核交接

- **Unique Tag**: `[V29-R239J-HEL-VERIFY-NSH-121]`
- **Task**: `NSH-121` — Ptilo 插画详情 Flutter 操作与分场景布局迁移至 Crux (`ordinal: 120000`, `dependencies: []`, `status: In Progress`)
- **Mode**: 只读复核（未修改任何源码、任务卡或共享热点文件）
- **Verdict**: **NOT VERIFIED**（缺隔离宿主真实 UI 截图、四联图 / MAE / `Match(<=12)`，且当前客户端沙箱阻断 rustup 与 dev server）

## 摘要

已完成 `NSH-121` 的 Core 切片、`nshm` 桥接、NSH 消费点与测试可执行性的独立只读复核。**Core 与桥接实现均为真实、非占位代码**，但 NSH 端 `DesktopDetailSidebarHost.tsx` 已升至 **1010 行**（超 1000 行硬上限）且未在该文件直接命中 `detailPanel`/`DetailPositionMenu` 调用；同时缺真实截图与四联图证据，不可标为 `VERIFIED`。

## 实测与验收证据

### 1. 代码与架构边界复核（非占位确认）

- **任务卡状态**：`backlog/tasks/nsh-121 - Ptilo-插画详情-Flutter-操作与分场景布局迁移至-Crux.md` 中 AC #1–#8 均未勾选，保持 `In Progress`。
- **Rust/Crux Core（非占位）**：`core/venire_state_core/src/domain/detail_panel/` 包含 `mod.rs`、`actions.rs`、`layout.rs`、`translation.rs`、`tests.rs`，实现：
  - `Event → Model → Effect → ViewModel` 同步纯状态机（`Revisioned<View>`、并发任务上限 128、重复点击与陈旧票据原子丢弃）。
  - 7 种位置模式（`dockedLeft`/`dockedRight`/`floatingLeft`/`floatingRight`/`floatingCenter`/`domeSheet`/`fullFloating`）、作用域 `contextOverrides`、旧版 `fromLegacyStore` 迁移、工具栏 `visible/overflow/hidden` 与模块显隐排序。
  - `Work` 动作意图（`bookmark.add/remove`、`novel.bookmarks.*`、`user.follow/unfollow`、`keep.toggle`、`watch_later.add/remove`）。
  - 离线词典/官方/引擎有序翻译计划、缓存命中、部分失败计数与票据覆盖取消。
  - `core/venire_state_core/Cargo.toml` 仅依赖 `venire_bubbles_core`、`crux_core`、`serde`、`serde_json`、`thiserror`、`tokio`，零 Flutter/NSH/FRB/UniFFI 依赖。
- **`nshm` 桥接（非占位）**：`nsh/workbench/ext/venire-state-nshm/src/detail_panel.rs` 经 `OnceLock<Mutex<Runtime>>` 转发至 `venire_state_core::domain::detail_panel::Runtime`，包含 `detail_panel_bridge` 单测。
- **NSH 消费点核查**：
  - `nsh/packages/venire-ui/src/components/detail/DetailPositionMenu.tsx`（23 行）真实复用 `nsh-m3` `Button` 与 `nsh-i18n` `tr()`，覆盖全部 7 种位置模式，并被 `PtiloDetailInspectorPanel.tsx:19,580` 实际挂载。
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx` 仅导入 `reactionsCruxBridge`（第 46 行），未直接匹配到 `detailPanel` / `detail_panel` / `DetailPositionMenu` / `runCrux` 字符串（核查时留意 `PtiloDetailInspectorPanel.tsx:538` 存在 `testID="detail-keep-placeholder-toggle"` 命名）。
- **未提交并行改动（本轮保留未动）**：`git diff --stat` 显示 8 个文件有改动（`455 insertions(+), 209 deletions(-)`），含 `core/venire_state_core/src/domain/detail_panel/layout.rs`（~300 行级改动）、`PtiloDetailMedia.tsx`、`PtiloDetailSpatialLayout.tsx`、`PtiloImageDetailPage.tsx`、`PtiloImageDetailPageParts.tsx`、`VenireDetailIdentityActionCard.tsx`、`ptilo_detail_novel_inspector.tsx`、`DesktopDetailSidebarHost.tsx`。

### 2. AGENTS.md 行数红线检查

| 文件 | 行数 | 红线状态 |
| --- | --- | --- |
| `nsh/workbench/src/DesktopDetailSidebarHost.tsx` | **1010** | 超 1000 行硬上限（+10，较 R239E 的 1002 行继续增长） |
| `nsh/workbench/App.tsx` | **693** | 超 600 行目标（未超 1000 硬上限，较 R239E 的 684 行继续增长） |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailInspectorPanel.tsx` | 914 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` | 821 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/detail_zone.ts` | 58 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/DetailPositionMenu.tsx` | 23 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/detail_translation.ts` | 14 | 合规 |

### 3. 执行命令、退出码与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib` | `1` | 沙箱内 rustup 无法解析 `/Users/glow/.rustup`（默认尝试 DNS 同步失败；设 `RUSTUP_HOME=/Users/glow/.rustup` 或 `HOME=/Users/glow` 报 `File exists (os error 17)`） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib detail_panel` | `1` | 同上（沙箱阻断读取 `~/.rustup/toolchains/*`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh121DetailCruxParity.test.tsx`（目录：`nsh/migration/screenshots/r239e_hel_nsh121_detail_crux`） | `1` | **2 passed, 1 failed**：`readPlacement`（10ms）与 `flutterZones`（10ms）通过；截图用例失败：`open("./Nsh121DetailCruxParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |

### 4. 截图、四联图与差异

- **Flutter 真实桌面基线**（已存在 12 张）：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-{center,comments,customize,dockedLeft,dockedRight,dome,floatingLeft,floatingRight,following,ranking,recommend,search}.png`
- **NSH 截图目录**：`nsh/migration/screenshots/r239e_hel_nsh121_detail_crux/nsh/` 为空（未启动图形宿主）。
- **四联图 (`compare_parity.py`)**：未生成；MAE / `Match(<=12)` 为 **N/A**。
- **Motion Keyframe Filmstrip**：**N/A**（未采集隔离宿主动画帧）。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20270101-1056_hel-verify-to-coordinator_v29-r239j-hel-verify-nsh-121.md`
- 未修改任何源码、`backlog/tasks/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/` 及用户原生 Telegram/Quill 会话。

## 缺失证据与后续建议（剩余步骤）

- [ ] 在具备完整 `~/.rustup` 权限与未受 `rossi_plugins.rs:916` 阻塞的会话中重跑 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib detail_panel` 与 `venire-state-nshm --lib`。
- [ ] 拆分 `nsh/workbench/src/DesktopDetailSidebarHost.tsx`（当前 1010 行），恢复 `<=1000` 行红线，并确认 Crux `detailPanel` 动作链路是否已由该宿主或上层完整接入。
- [ ] 在具备隔离 macOS WindowServer / dev server 权限的环境中运行 `Nsh121DetailCruxParity.test.tsx`，采集桌面与移动端同尺寸同主题原图。
- [ ] 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 生成四联图并记录 MAE、`Match(<=12)` 与差异，补齐动画帧与性能采样后再评估 `VERIFIED`。
