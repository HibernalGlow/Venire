---
id: 20261231-r237_hel-nsh77-topbar-verify
from: r237_hel
to: coordinator
task: NSH-77
type: handoff
status: open
created: 2026-12-31 07:25
---

# V29-R237-HEL-NSH-77 回执

- **状态**: `CODE_READY / SANDBOX_BLOCKED`（跨页顶栏动作按钮与空间/控件形态统一代码核对通过，零 `outlined` 按钮残留，已使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 独立产出桌面/移动 R237 四联图并重算 MAE/Match；因 `zeron` IPC 未监听与 `nsh` 在当前环境下报 `os error 17` / `os error 2`，本轮未能跑通 `nsh check --offline` / `nsh test --target macos --offline` 新日志与新截图，**不标 `VERIFIED`**）。
- **关联任务卡**: `backlog/tasks/nsh-77 - 视觉对照修复-跨页顶栏动作按钮与空间控件形态统一.md`（ordinal `77000`，status `To Do`，dependencies `[]`）

## 1. 静态核对与视觉基线

1. **Flutter 原版桌面基线（本轮已直接查阅原图）**:
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png`（`1920×1209`）：右上为 3 按钮 connected tonal 圆角矩形组（播放 / 刷新 / 更多），无硬描边。
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（`1920×1209`）：右上为两组 connected tonal 按钮簇（`[文A | v]` + `[画师 | 筛选 | 网格 | 更多]`），无硬描边。
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`（`1920×1209`）：右上为 6 按钮 connected tonal 圆角矩形组（`≡` / `18+` / 刷新 / 筛选 / 搜索 / `⋮`），无硬 `1px` 描边。
2. **NSH 源码审计（本轮实测 `wc -l` + `grep -rn 'outlined'`）**:
   - `nsh/workbench/App.tsx`：555 行（`<= 600`，未修改）。
   - `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`：578 行（顶栏 `RecommendHeaderBar` 使用 `ButtonGroup variant="connected" size={controlSize()} spacing={2}` 与 `filled`/`tonal`，零 `outlined` 按钮；文件内第 366、396、462 行 `variant="outlined"` 均为 `RecommendInlinePanels` 中的 `<Card>`）。
   - `nsh/workbench/pages/ptilo_following_page_header.tsx`：292 行（`DESKTOP_CONTROL_HEIGHT = 34` / `COMPACT_CONTROL_HEIGHT = 32`，tonal 胶囊样式，零 `outlined`）。
   - `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`：355 行（零 `outlined`）。
   - `nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx`：395 行（`PtiloConnectedActionGroup` 使用 `isSel() ? "filled" : "tonal"` 与 `onPrimary` / `onSurfaceVariant`，复用 `nsh-m3 0.3.3` `Button` / `IconButton` / `ButtonGroup`，零 `outlined`）。
   - `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_header.tsx`：98 行（零 `outlined`）。
3. **跨页 2px 尺寸差异记录**: `RecommendHeaderBar` / `PtiloTopBar` 桌面端 `36px`，`FollowingHeaderBar` 桌面端 `34px`（与 `Nsh79FollowingBar.test.ts` 绑定，本轮未强改避免破坏测试契约）。

## 2. 实测命令、退出码与对比指标

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`。
2. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（未覆写 `HOME`）→ exit `1`
   - `error run cargo metadata: No such file or directory (os error 2)`。
3. 显式传入 `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 执行 `nsh check --offline` 与 `nsh test --target macos --offline Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts` → exit `1`
   - `error File exists (os error 17)`。
4. `nsh test --target macos --offline Nsh77TopbarUnify.test.ts`（不覆写 `HOME`，仅传 `RUSTUP_HOME`/`CARGO_HOME`）→ exit `1`
   - `error run cargo metadata: No such file or directory (os error 2)`。
5. **桌面端 R237 四联图**（基于既有 `recommend_desktop_dark.png`，未覆盖原文件）:
   - 命令: `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png nsh/migration/screenshots/group_recommend_shell_real/nsh/recommend_desktop_dark.png nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_desktop_dark_4panel.png "R237 NSH-77 Recommend Desktop (1920x1209 dark) vs flutter_latest/ptilo/desktop/tab-recommend.png"`
   - 退出码: `0`
   - 指标: **`MAE=62.59, Match(<=12)=22.7%`**
   - 产物: `nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_desktop_dark_4panel.png`
6. **移动端 R237 四联图**（基于既有 `recommend_mobile_dark.png`，未覆盖原文件）:
   - 命令: `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png nsh/migration/screenshots/group_recommend_shell_real/nsh/recommend_mobile_dark.png nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_mobile_dark_4panel.png "R237 NSH-77 Recommend Mobile (585x1209 dark) vs flutter_latest/ptilo/mobile/tab-recommend.png"`
   - 退出码: `0`
   - 指标: **`MAE=68.39, Match(<=12)=25.4%`**
   - 产物: `nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_mobile_dark_4panel.png`

> 注：上述四联图使用的 `group_recommend_shell_real/nsh/recommend_*.png` 采自 `2026-12-30 19:51`（`PtiloTopBarParts.tsx` 修复前），且整页 MAE 受推荐流内容差异拉高；需宿主机在解除 `os error 17` / IPC 阻塞后补采同状态新图并复跑单测。

## 3. 变更与边界

- **新增文件（只追加）**:
  - `nsh/migration/handoffs/20261231-r237_hel-nsh77-topbar-verify.md`
  - `nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_desktop_dark_4panel.png`
  - `nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_mobile_dark_4panel.png`
- **未修改**: `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`、`vendor/` 及任何既有交接或基线截图。

## 4. 宿主机剩余验证步骤

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
  Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts RecommendShowcase.test.tsx

cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
  RealTopBarShim.test.tsx RealTopBarMobileShim.test.tsx
```

唯一标记：`[V29-R237-HEL-NSH-77]`
