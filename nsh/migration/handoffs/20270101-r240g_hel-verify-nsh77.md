---
id: 20270101-r240g_hel-verify-nsh77
from: r240g_hel
to: coordinator
task: NSH-77
type: handoff
status: open
created: 2027-01-01 12:45
---

# V29-R240G-HEL-VERIFY-NSH77 回执

- **状态**: `PARTIAL_VERIFIED / UPSTREAM_RUST_BLOCKED`（已在 `glow-air` 独立 Paseo 会话 `V29-R240G NSH-77 Topbar Verify`（终端 `nsh77-verify`）使用 **`nsh 0.12.0 (7b4d3a7)`** 实测跑通独立顶栏 screenshot harness `RealTopBarShim.test.tsx` + `RealTopBarMobileShim.test.tsx` **2/2 passed (exit 0)** 并产出全新 R240G 真实截图与四联图；主工程 `nsh/workbench` 的 `nsh check --offline` 与 `Nsh77TopbarUnify.test.ts` / `Nsh79FollowingBar.test.ts` 因上游并行改动导致 `core/venire_state_core` 存在 2 处 Rust 编译错误而阻塞（exit 1），**不标 `VERIFIED`**）。
- **关联任务卡**: `backlog/tasks/nsh-77 - 视觉对照修复-跨页顶栏动作按钮与空间控件形态统一.md`（ordinal `77000`，status `To Do`，dependencies `[]`）

## 1. 环境与工具链关键发现

1. **磁盘空间**（`df -h / /Users/glow`）：`460Gi` 总量，**`35Gi` 可用**（使用率 `92%`，无 `no space left on device`）。
2. **`zeron` 状态**（`/Users/glow/.local/zeron-cli/zeron status` → exit `0`）：`Engine: running (pid 69143)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`。
3. **`nsh` 版本差异**（关键排障）：
   - `build/nsh/nsh-latest/bin/nsh` 为旧版 **`nsh 0.11.1 (9b9260c)`**，运行 `nsh check --offline` 直接报 `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`。
   - `/Users/glow/.nsh/bin/nsh` 为 **`nsh 0.12.0 (7b4d3a7)`**（沙箱内直跑受 `~/.rustup` 权限限制报 `os error 17`，已按规程在独立 Paseo 终端中无沙箱直跑）。

## 2. Flutter 原版基线 vs NSH 源码逐项核对

1. **Flutter 原版桌面基线**（本轮已直接视觉查阅原图）：
   - `tab-recommend.png`（`1920×1209`）：左上 `[✦ | 🏷]` connected tonal 组 + 右上 6 按钮 connected tonal 圆角矩形组（`≡` / `18+` / 刷新 / 筛选 / 搜索 / `⋮`），无硬 `1px` 描边。
   - `tab-following.png`（`1920×1209`）：左上 `[全部 60 | 🎨 | 📖]` connected tonal 组（选中态展开带计数）+ 右上 3 按钮 connected tonal 组（播放 / 刷新 / 更多），无硬描边。
   - `tab-search.png`（`1920×1209`）：左上 `[🔍 | ≡]` + 右上两组 connected tonal 按钮簇（`[文A | v]` + `[画师 | 筛选 | 网格 | 更多]`），无硬描边。
2. **NSH 源码当前状态**（静态核对零 `outlined` 按钮）：
   - `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`：`controlSize = 36`（compact `34`），`ButtonGroup variant="connected" size={controlSize()} spacing={2}` + `TopBarConfiguredActions`（底层复用 `VenireSuperellipseConnectedGroup`）。
   - `nsh/workbench/pages/ptilo_following_page_header.tsx`：`DESKTOP_CONTROL_HEIGHT = 34` / `COMPACT_CONTROL_HEIGHT = 32`，`CONNECTED_GROUP_SPACING = 2`，已使用 `ButtonGroup variant="connected"`（`following-lens-group`）与 `TopBarConfiguredActions`（`following-action-group` / `following-compact-action-group`）。
   - `nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx`：`PtiloConnectedActionGroup` 统一使用 `nsh-m3` `ButtonGroup variant="connected" spacing={2}`、`variant={isSel() ? "filled" : "tonal"}`、前景色 `onPrimary` / `onSurfaceVariant`，零 `outlined`。
   - `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_header.tsx`：`trailingActions` 容器保持 `gap: 6`，零 `outlined`。
3. **本轮新发现的视觉差异/问题（待跟进）**:
   - **Light Mode 右侧动作组背景滞留深色**：在本轮新采的 `real_topbar_shim_light.png`（`1920×440`）中，中部 tab 组已正确切换为浅色 tonal，但右侧 5 按钮 connected 动作组（`[信息流 | 搜索 | 刷新 | ✦ | ✦]`）仍渲染为深色底（`RealTopBarShim` / `nsh-m3.shim.tsx` 或 `PtiloTopBarParts.tsx` 浅色 token 未联动刷新）。
   - **测试契约滞后**：`nsh/workbench/Nsh79FollowingBar.test.ts` 第 99 行仍保留 `expect(src).not.toContain("ButtonGroup")`，与 R237M 后 `ptilo_following_page_header.tsx` 已切回 `ButtonGroup variant="connected"` 冲突（需随 `venire_state_core` 修复后同步更新）。

## 3. 实测命令、退出码与产物路径

1. **Paseo 独立工作区 `nsh/workbench` 检查与单测（失败，上游 Rust 编译阻塞）**:
   - 命令: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh check --offline`
   - 退出码: **`1`**（`✓ Checked venire-breeze-native (9m 1s)`，随后 `venire_state_core` 编译失败）
   - 命令: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts`
   - 退出码: **`1`**
   - 精确阻塞报错（未跨边界修改 `core/venire_state_core`）:
     - `error[E0428]: the name 'native_primitives' is defined multiple times` (`core/venire_state_core/src/domain/mod.rs:45-46`)
     - `error: variant field name 'kind' conflicts with internal tag` (`core/venire_state_core/src/domain/native_primitives.rs:226`)

2. **Paseo 独立工作区 `group_c_topbar_real` 截图 harness（全部通过）**:
   - 命令: `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline RealTopBarShim.test.tsx RealTopBarMobileShim.test.tsx`
   - 退出码: **`0`**（`✓ 2 tests: 2 passed, 0 failed (2.1s)`）
   - 新采原图:
     - `nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_shim_dark.png`（`1920×440`，dark）
     - `nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_shim_light.png`（`1920×440`，light — 检出右侧动作组未随浅色模式切换背景）
     - `nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_mobile_585x1209.png`（`1170×2418`，mobile dark，两行均已呈无硬描边 tonal connected 组）

3. **R240G 四联图对比（`uv run --no-project --with pillow python`）**:
   - 命令: `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_mobile_585x1209.png nsh/migration/screenshots/group_c_topbar_real/compare/r240g_topbar_mobile_4panel.png "V29-R240G NSH-77 RealTopBarMobileShim (585x1209 dark) vs flutter_latest/ptilo/mobile/tab-discover.png"`
   - 退出码: **`0`**
   - 实测指标: **`MAE=80.21, Match(<=12)=31.4%`**（注：整页 MAE 受 shim 下半区纯黑空白背景与原版推荐流内容差异拉高；顶栏区域本身已呈一致的无描边 tonal connected 形态）
   - 产物路径: `nsh/migration/screenshots/group_c_topbar_real/compare/r240g_topbar_mobile_4panel.png`

## 4. 变更边界与剩余阻塞

- **新增交接**: `nsh/migration/handoffs/20270101-r240g_hel-verify-nsh77.md`（只追加）
- **刷新截图/对比产物**:
  - `nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_shim_dark.png`
  - `nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_shim_light.png`
  - `nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_mobile_585x1209.png`
  - `nsh/migration/screenshots/group_c_topbar_real/compare/r240g_topbar_mobile_4panel.png`
- **未修改**: `App.tsx`、`core/venire_state_core/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`、`vendor/` 及任何既有交接。
- **剩余阻塞（解除后即可复跑收口）**:
  1. 修复 `core/venire_state_core/src/domain/mod.rs:45-46` 重复模块声明与 `native_primitives.rs:226` `serde(tag = "kind")` 冲突；
  2. 同步更新 `Nsh79FollowingBar.test.ts` 第 99 行旧断言后重跑 `Nsh77TopbarUnify.test.ts` / `Nsh79FollowingBar.test.ts`；
  3. 修复 `real_topbar_shim_light.png` 右侧动作组浅色模式底色未联动问题并补采同状态桌面整页对比。

唯一标记：`[V29-R240G-HEL-VERIFY-NSH77]`
