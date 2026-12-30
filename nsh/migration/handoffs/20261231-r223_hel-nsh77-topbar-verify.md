---
id: 20261231-r223_hel-nsh77-topbar-verify
from: r223_hel
to: coordinator
task: NSH-77
type: handoff
status: open
created: 2026-12-31 03:13
---

# V29-R223-HEL-NSH77 回执

- **状态**: `CODE_READY / SANDBOX_BLOCKED`（跨页顶栏动作按钮与空间控件统一代码已到位并通过静态与原图核对；因 `glow-air` 运行环境阻塞，本轮未能产出新的 `nsh test` 全绿日志与修复后新四联图，**不标 `VERIFIED`**）。
- **关联任务卡**: `backlog/tasks/nsh-77 - 视觉对照修复-跨页顶栏动作按钮与空间控件形态统一.md`（ordinal `77000`，status `To Do`，dependencies `[]`）

## 1. 核对结论（Flutter 原版 vs 当前 NSH 源码）

1. **Flutter 原版基线**（本轮已直接视觉查阅原图）：
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`（`1920×1209`）：右上为 6 按钮 connected tonal 圆角矩形组（`≡` / `18+` / `刷新` / `筛选` / `搜索` / `⋮`），无硬 `1px` 描边。
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png`（`1920×1209`）：右上为 3 按钮 connected tonal 圆角矩形组（播放 / 刷新 / 更多），无硬描边；左侧为 `[全部 60]` 选中胶囊 + `[画师]` / `[小说]`。
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（`1920×1209`）：右上为两组 tonal connected 按钮簇（`[文A | v]` + `[画师 | 筛选 | 网格 | 更多]`），无硬描边。
2. **NSH 代码统一核对（本轮静态扫描零 `outlined` 按钮回归）**：
   - `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`（355 行）：`barHeight` 桌面 `36px` / 移动 `32px`，`tabHeight` 桌面 `38px` / 移动 `34px`，零 `outlined`。
   - `nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx`（395 行）：`PtiloConnectedActionGroup` 已统一为 `variant={isSel() ? "filled" : "tonal"}`（前景色 `palette().onPrimary` / `palette().onSurfaceVariant`），复用 `nsh-m3 0.3.3` `Button` / `IconButton` / `ButtonGroup`，零 `outlined`。
   - `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`（577 行）：`RecommendHeaderBar` 使用 `ButtonGroup variant="connected" size={controlSize()} spacing={2}`（桌面 `36px` / 紧凑 `34px`），全部动作按钮为 `filled`/`onPrimary` ↔ `tonal`/`text`，零 `outlined` 按钮（文件内 3 处 `variant="outlined"` 均为 `RecommendInlinePanels` 中第 365、395、461 行的 `<Card>` 容器，不影响顶栏动作按钮）。
   - `nsh/workbench/pages/ptilo_following_page_header.tsx`（292 行）：保持 `DESKTOP_CONTROL_HEIGHT = 34` / `COMPACT_CONTROL_HEIGHT = 32` 与 tonal 胶囊样式，零 `outlined`（刻意未改，保留与 `Nsh79FollowingBar.test.ts` 的契约一致）。
   - `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_header.tsx`（98 行）：零 `outlined`，`trailingActions` 容器保持 `gap: 6`。

## 2. 既有原图与四联图核查

- **Flutter 原版**：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`
- **既有 NSH 四联图（`PtiloTopBarParts.tsx` 修复前生成，本轮已查看）**：
  - `nsh/migration/screenshots/group_recommend_shell_real/compare/recommend_desktop_dark_4panel.png`（`7268×1265`；前序回执记录 `MAE = 56.10` / `Match(<=12px) = 27.1%`；顶栏 6 按钮组已呈现无硬描边 tonal connected 形态）。
- **本轮新增截图与四联图**：未生成（受下方沙箱/IPC 阻塞，需宿主机复跑）。

## 3. 实测命令、退出码与阻塞

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`。
2. `custom_local_mcp__zeron:run_command`（`nsh check --offline && nsh test --offline Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts RecommendShowcase.test.tsx`，`timeout_secs: 180`）→ `CLIENT_TIMEOUT`。
3. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts RecommendShowcase.test.tsx` → exit `1`
   - 默认环境报 `error run cargo metadata: No such file or directory (os error 2)`。
   - 显式传入 `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 后报 `error File exists (os error 17)`。
4. `ls -la /Users/glow/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` → `Operation not permitted`；`nsh --version` → `nsh 0.11.1 (9b9260c)`。
5. `grep -rn 'outlined'` 与 `wc -l` 静态审计（5 个顶栏/页头源码文件）→ exit `0`（零 `outlined` 按钮，全部文件 `<= 577` 行）。

## 4. 变更与边界核对

- **新增文件**：`nsh/migration/handoffs/20261231-r223_hel-nsh77-topbar-verify.md`（本文件，只追加）。
- **未修改**：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`、`vendor/`、任何既有交接文件；未提交未授权改动，未重启应用或打开新标签。

## 5. 宿主机剩余验证命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline \
  Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts RecommendShowcase.test.tsx

cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
  RealTopBarShim.test.tsx RealTopBarMobileShim.test.tsx

uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png \
  /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_mobile_585x1209.png \
  /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/topbar_mobile_4panel_r223.png \
  "RealTopBarMobileShim (r223) vs flutter_latest/ptilo/mobile/tab-discover.png"
```
