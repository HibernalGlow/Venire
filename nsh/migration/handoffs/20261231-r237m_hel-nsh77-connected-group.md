---
id: 20261231-r237m_hel-nsh77-connected-group
from: r237m_hel
to: coordinator
task: NSH-77
type: handoff
status: open
created: 2026-12-31 09:10
---

# V29-R237M-HEL-NSH-77 回执

- **状态**: `CODE_READY / SANDBOX_BLOCKED`（已按用户指示将 `ptilo_following_page_header.tsx` 中原本误用普通独立 M3 按钮 / 手写胶囊的控件全部替换为 `nsh-m3` `ButtonGroup variant="connected"`；因沙箱内 `nsh check` / `nsh test` 仍报 `error File exists (os error 17)` 且 `zeron` IPC 未监听，未能跑通实测单测与新截图对比，**不标 `VERIFIED`**）。
- **关联任务卡**: `backlog/tasks/nsh-77 - 视觉对照修复-跨页顶栏动作按钮与空间控件形态统一.md`（ordinal `77000`，status `To Do`，dependencies `[]`）

## 1. 对照原版 Flutter 基线的差异定位

1. `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png`（`1920×1209`）与 `mobile/tab-following.png`（`585×1209`）：
   - 媒体透镜组 `[全部 60 | 🎨 | 📖]` 为 **connected tonal `ButtonGroup`**（选中态 `primaryContainer` 展开含计数，未选中态折叠为图标）。
   - 右侧动作区 `[▶ | ↻ | ⋯]` 为 **connected tonal `ButtonGroup`**（无硬描边）。
   - 移动端右上角在独立头像右侧，`[⚙ | 99+]` 为 **connected tonal `ButtonGroup`**。
2. `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`（`1920×1209`）与既有 `group_recommend_shell_real/nsh/recommend_desktop_dark.png`：
   - `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`（578 行）的 `tabOptions()` 与 `actionGroup()` **已使用** `<ButtonGroup variant="connected" size={controlSize()} spacing={2}>`，零 `outlined` 按钮（文件内 `variant="outlined"` 仅为 `RecommendInlinePanels` 中的 `<Card>`）。本轮未改动该文件。
3. 此前 `nsh/workbench/pages/ptilo_following_page_header.tsx` 因迁就旧版 `Nsh79FollowingBar.test.ts` 的 `expect(src).not.toContain("ButtonGroup")` 断言，仍停留在手写 `<View role="button">` 圆形胶囊和独立 `<IconButton>`。

## 2. 本轮源码变更（严格限定在认领边界）

- **`nsh/workbench/pages/ptilo_following_page_header.tsx`**（295 行，零 `outlined`）：
  1. `renderMediaLensPills()`：替换为 `<ButtonGroup testID="following-lens-group" variant="connected" size={controlHeight()} spacing={2}>` + 3 个 `<ButtonGroupItem>`（`following-lens-all` / `following-lens-illust` / `following-lens-novel`）；选中态展开显示标题与计数，未选中态折叠为图标。
  2. `renderHeaderActions()`：将 `following-quick-review-btn`、`following-refresh-btn`、`following-more-btn` 全部收编进 `<ButtonGroup testID="following-action-group" variant="connected" size={controlHeight()} spacing={2}>`，统一 `variant="tonal"`，同时保留 `DATA_STATUS_META` 状态徽章与 `isRefreshing()` 的 `loading` / `accessibilityState`。
  3. 移动端右上角：保留 `<Avatar>` 独立圆形形态；当 `headerBadgeText()` 存在时，将设置按钮与未读徽章收编进 `<ButtonGroup testID="following-compact-action-group" variant="connected" size={controlHeight()} spacing={2}>`。

## 3. 实测命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`
2. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` → exit `1`
   - `error File exists (os error 17)`
3. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh77TopbarUnify.test.ts` → exit `1`
   - `error File exists (os error 17)`
4. `wc -l nsh/workbench/App.tsx nsh/workbench/pages/ptilo_recommend_page_sections.tsx nsh/workbench/pages/ptilo_following_page_header.tsx && grep -n "ButtonGroup\|outlined" nsh/workbench/pages/ptilo_following_page_header.tsx` → exit `0`
   - `App.tsx`: 555 行（`<= 600`，未修改）
   - `ptilo_recommend_page_sections.tsx`: 578 行（未修改）
   - `ptilo_following_page_header.tsx`: 295 行，全部命中 `ButtonGroup`/`ButtonGroupItem`，零 `outlined`。

## 4. 变更 / 交接文件路径与未触碰边界

- **修改**: `nsh/workbench/pages/ptilo_following_page_header.tsx`
- **新增交接**: `nsh/migration/handoffs/20261231-r237m_hel-nsh77-connected-group.md`
- **未修改**: `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、`nsh/workbench/Nsh79FollowingBar.test.ts`（注：该测试第 99 行仍含与 Flutter 原版及用户要求冲突的 `expect(src).not.toContain("ButtonGroup")`，需在宿主机同步更新）。

## 5. 宿主机剩余验证步骤

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
  Nsh77TopbarUnify.test.ts RecommendShowcase.test.tsx
```

并在宿主机补采 `tab-following` / `tab-recommend` 同尺寸（桌面 `1920×1209`、移动 `585×1209`）同主题同状态新截图后运行：

```bash
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  <flutter_png> <nsh_png> <out_4panel_png> "<title>"
```

唯一标记：`[V29-R237M-HEL-NSH-77]`
