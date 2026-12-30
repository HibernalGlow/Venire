---
id: 20261230-r213d_hel-nsh77-topbar-actions
from: r213d_hel
to: coordinator
task: NSH-77
type: handoff
status: open
created: 2026-12-30 05:33
---

# V29-R213D-HEL-NSH77-TOPBAR-ACTIONS 回执

- **状态**: `CODE_READY / SANDBOX_BLOCKED`（已完成跨页顶栏动作按钮审计与 `PtiloTopBarParts.tsx` 剩余 `outlined` 按钮统一修复；因沙箱环境限制，`nsh check --offline`、`nsh test` 与 macOS 新截图未能在本轮落盘通过，**不标 `VERIFIED`**）。
- **关联任务卡**: `backlog/tasks/nsh-77 - 视觉对照修复-跨页顶栏动作按钮与空间控件形态统一.md`（ordinal `77000`，status `To Do`，dependencies `[]`）

## 摘要

逐一核对了 `NSH-77` 涉及的三页顶栏与共享顶栏原语，并对比了 Flutter 原版 `tab-following.png`、`tab-search.png` 与近期 `group_recommend_shell_real` 四联图：
1. **共享顶栏原语修复（本轮新增改动）**：`nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx` 中 `PtiloConnectedActionGroup` 的 3 处动作/溢出按钮仍残留 `variant={... ? "tonal" : "outlined"}`；已统一改为 `variant={... ? "filled" : "tonal"}`（选中态前景色 `palette().onPrimary`，静息态 `palette().onSurfaceVariant`），复用 `nsh-m3 0.3.3` `Button` / `IconButton` / `ButtonGroup`。
2. **推荐页 `RecommendHeaderBar`**（`nsh/workbench/pages/ptilo_recommend_page_sections.tsx`，577 行）：已处于目标态（`ButtonGroup variant="connected" size={controlSize()} spacing={2}`，桌面 `36px` / 紧凑 `34px`，6 个动作按钮与紧凑态 `推荐历史` 均为 `filled`/`onPrimary` ↔ `tonal`/`text`，零 `outlined`）。
3. **关注动态页 `FollowingHeaderBar`**（`nsh/workbench/pages/ptilo_following_page_header.tsx`，292 行）：刻意保持未改，避免破坏 `Nsh79FollowingBar.test.ts`（该测试明确断言 `FollowingHeaderBar` 不含 `ButtonGroup`、保持 `34`/`32` 高度与 `8`/`6` 间距、零 `outlined`）。
4. **搜索页头 `Tree__SearchHeader__buildSearchHeader`**（`nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_header.tsx`，98 行）：零 `outlined`，`trailingActions` 容器保持独立 `gap: 6`。

## 实测命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`（`custom_local_mcp__zeron:run_command` 返回 `401 Unauthorized`）。
2. `cd nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline Nsh77TopbarUnify.test.ts` → exit `1`
   - 沙箱 `$HOME` 指向 `/Users/glow/.gemini/users/user1`，报 `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` 及 rustup DNS 无法解析。
3. `cd nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` → exit `1`
   - 同上 `cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`。
4. 显式传入 `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 复跑上述两条命令 → exit `1`
   - 报 `error File exists (os error 17)`（未触碰 `.nsh/` 目录）。
5. `cd nsh/migration/screenshots/group_c_topbar_real && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos RealTopBarShim.test.tsx` → exit `1`
   - `open("./RealTopBarShim.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（与 `r213` 结论一致，沙箱限制本地 dev server / macOS XPC 服务）。

## 原图与四联图核查

- **Flutter 原版基线**（均存在且已查看）：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png`（`1920×1209`，2,074,372 bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（`1920×1209`，281,246 bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`（`1920×1209`，2,317,522 bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png`（568,575 bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`（136,971 bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png`（642,704 bytes）
- **既有 NSH 四联图（修复 `PtiloTopBarParts.tsx` 前已存在）**：
  - `nsh/migration/screenshots/group_recommend_shell_real/compare/recommend_desktop_dark_4panel.png`（`7268×1265`，既有回执记录 `MAE = 56.10` / `Match(<=12px) = 27.1%`；顶栏 6 按钮组已呈现无硬描边 tonal connected 形态）
  - `nsh/migration/screenshots/group_recommend_shell_real/compare/recommend_mobile_dark_4panel.png`（`2400×1265`，既有回执记录 `MAE = 66.10` / `Match(<=12px) = 27.2%`）
  - **本轮修改后的新 NSH 截图与四联图**：待宿主机执行下方命令重新采集。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx`（395 行 `<= 1000`）
  - 第 223、234、253、304、314 行：将 `PtiloConnectedActionGroup` 的 `Button` / `IconButton` / overflow `IconButton` 由 `isSel() ? "tonal" : "outlined"`（前景色 `onSecondaryContainer` / `onSurfaceVariant`）统一改为 `isSel() ? "filled" : "tonal"`（前景色 `onPrimary` / `onSurfaceVariant`）。
- `nsh/migration/handoffs/20261230-r213d_hel-nsh77-topbar-actions.md`（本文件）

## 边界与行数核对

- `nsh/workbench/App.tsx`：496 行（`<= 600`，未修改）。
- `nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx`：395 行（`<= 1000`）。
- `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`：577 行（未修改）。
- `nsh/workbench/pages/ptilo_following_page_header.tsx`：292 行（未修改）。
- `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_header.tsx`：98 行（未修改）。
- 未触碰：`vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`；未执行 `git add` 或提交。

## 剩余风险与宿主机复跑命令

- **跨页 2px 尺寸口径**：当前 `RecommendHeaderBar` 与 `PtiloTopBar` 桌面端为 `36px`，`FollowingHeaderBar` 桌面端为 `34px`（与 `Nsh79FollowingBar.test.ts` 绑定）；关单前需确认是否接受该 2px 差异，或协调同步更新 `NSH-79` 与 `Nsh79FollowingBar.test.ts`。
- **共享 `PtiloTopBarParts.tsx` 需补实机截图与单测验证**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts RecommendShowcase.test.tsx

  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos RealTopBarShim.test.tsx RealTopBarMobileShim.test.tsx

  uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png" \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_mobile_585x1209.png" \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/topbar_mobile_4panel.png" \
    "RealTopBarMobileShim (585x1209 dark) vs flutter_latest/ptilo/mobile/tab-discover.png"
  ```
