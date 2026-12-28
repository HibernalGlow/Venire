---
id: 20261228-1056_group-page-me-to-coordinator_v28-page-me-r2
from: group-page-me
to: coordinator
task: V28-PAGE-ME-R2 (related: NSH-9)
type: handoff
status: open
created: 2026-12-28 10:56
---

## 摘要

已完成 `V28-PAGE-ME-R2` 目视差异诊断与精准像素比例校准（改动仅限 `nsh/workbench/pages/PtiloMePage.tsx` 与 `nsh/migration/screenshots/group_page_me/App.tsx`）。根据 R1 四联图采样到的 Flutter `@2x` 真实逻辑坐标与色值，桌面与移动端整体 `~1.25×` 过宽/过高漂移已修正，R1 被裁切掉的桌面底部行（`CCさくらさん`、`目录/刷新/队列`、`最常使用设置`、`Dock 与导航 · 收起`）及移动端截断文字（`推荐历史`、`@user_hzas2448`）均已在 headless `960×604.5pt` 视口内完整呈现。因沙箱内 `nsh-macos-host` 无法连接 WindowServer（`com.apple.hiservices-xpcservice: Connection Invalid`），R2 实图重采与新 `compare_parity.py` 数值待宿主桌面终端执行，当前状态保持 **`PARTIAL`**。

## R1 四联图诊断与 R2 修正清单

- **R1 基线数值**（输入四联图）：
  - 桌面：`nsh/migration/screenshots/group_page_me/compare/tab-me-desktop_4panel.png`（`MAE=37.82, Match(<=12)=37.3%`）
  - 移动：`nsh/migration/screenshots/group_page_me/compare/tab-me-mobile_4panel.png`（`MAE=44.43, Match(<=12)=44.0%`）
- **根因诊断（目视 + `tab-me.png` 像素采样）**：
  1. **桌面 X 轴未留出左侧栏**：Flutter `tab-me.png` 左侧 rail 为 `0..59pt`（`#1e211a`），内容区自 `x=89pt` 开始（`#11140e` 背景）；R1 `PtiloMePage` 横跨全宽 `0..960pt` 导致与 Flutter 完全错位。
  2. **整体纵向高度偏大 ~25%**：Flutter 桌面 `hero=106pt`（`y=45..151`）、`directEntries=45pt`（`y=161..206`）、`library=204pt`、`downloads=117pt`（`y=441..558`）；R1 偏高导致底部 `最常使用设置` 与 `Dock 与导航 · 收起` 全部掉出 `604.5pt` 视口。
  3. **移动端同样偏大导致纵向漂移与省略号截断**：Flutter 移动 `hero` 磁贴 `43pt`、直达入口 `42pt`、行距 `6pt`；R1 `58pt` / `56pt` 导致 `推荐...` 截断且底部大幅下移。
  4. **边框与额外占位卡片**：Flutter 卡片描边为 `#262921`；R1 `MeLibraryWidget` 因传入默认 `onOpenLibrary` 多出一列 `全部\n收藏` 挤压 4 张预览卡。
- **R2 已落地修正**：
  - `nsh/workbench/pages/PtiloMePage.tsx`：
    - 桌面端校准为 `maxWidth: 880`、`paddingTop: 12`、`gap: 8`、标题 `24pt`、Hero `106pt`、直达条 `45pt`、看板头 `24pt`、左列 `MeLibraryWidget(204)` + `MeDownloadsWidget(117)`、右列 `Stats/Artists(126)` + `Appearance(80)` + `Frequent/Dock(118)`，总高 `~583pt <= 604.5pt`；
    - 移动端校准为 `paddingHorizontal: 10`、`paddingTop: 34`、`gap: 6`、Hero 磁贴 `43pt`（字号 `10.5px`、徽章 `24px`，消除 `推荐...` 截断）、直达入口 `42pt`（`22px` 图标、`10.5px/9.5px` 字号）；
    - 深色模式快捷磁贴描边对齐 `#262921`；仅在显式传入 `onNavigateTab` 时传给 `MeLibraryWidget` 的 `onOpenLibrary`，避免无回调时出现多余 `全部\n收藏` 挤压列。
  - `nsh/migration/screenshots/group_page_me/App.tsx`：桌面端增加 `59pt` 左侧 `#1e211a` rail 占位及 `paddingLeft: 28 / paddingRight: 18` 对齐内容区 X 轴（不污染 `PtiloMePage.tsx` 本身，方便直接接入 `App.tsx`）。

## 实测与验收证据

- `nsh check --offline`（在 `group_page_me/`）→ **`exit 0`**（`✓ No type errors in .`）。
- `nsh test --offline`（pure headless）→ **`exit 1`**（`2 tests: 1 passed, 1 failed`；`headless interactions` **PASS** 101ms，且 `on screen:` 已包含完整底部行：`"CCさくらさん"`, `"已完成"`, `"完成 1"`, `"目录"`, `"刷新"`, `"队列"`, `"在主题设置中可跟随系统配色"`, `"最常使用设置"`, `"画框信息栏与质感"`, `"Dock 与导航 · 收起"`, `"始终显示"`, `"仅选中"`, `"纯图标"`）。
- `nsh test --offline --target macos --headless`（无网络）→ **`exit 1`**（`open("./App.tsx"): cannot start a dev server: Operation not permitted (os error 1)`）。
- `nsh test --offline --target macos --headless`（放开网络）→ **`exit 1`**（60s 超时，`nsh-macos-host` 报 `Connection Invalid error for service com.apple.hiservices-xpcservice.`，已终止进程）。
- **待重跑宿主命令（R2 实图与四联图）**：
  ```sh
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_me
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless
  uv run --no-project --with pillow python ../../tools/compare_parity.py \
    ../flutter_latest/ptilo/desktop/tab-me.png nsh/tab-me-desktop.png \
    compare/tab-me-desktop_4panel.png "Me Desktop R2"
  uv run --no-project --with pillow python ../../tools/compare_parity.py \
    ../flutter_latest/ptilo/mobile/tab-me.png nsh/tab-me-mobile.png \
    compare/tab-me-mobile_4panel.png "Me Mobile R2"
  ```

## 涉及改动文件

- `nsh/workbench/pages/PtiloMePage.tsx`（R2 像素比例与字号间距校准）
- `nsh/migration/screenshots/group_page_me/App.tsx`（桌面端 `59pt` rail + `28pt` inset 对齐）
- `nsh/migration/handoffs/20261228-1056_group-page-me-to-coordinator_v28-page-me-r2.md`（本文件）

未修改：`nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
