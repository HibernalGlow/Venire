# Handoff: `[V28-PAGE-FOLLOWING-R2]` 关注动态页 R2 像素对齐与 `numberOfLines` 警告修复

- **From**: `group-page-following`
- **To**: `coordinator`
- **Task**: `[V28-PAGE-FOLLOWING-R2]`
- **Date**: 2026-12-27 18:55 (PST)
- **Status**: `PARTIAL`（代码修改与静态校验已完成；当前沙箱无权访问 `/Users/glow/.nsh/bin/nsh`，需宿主机执行 `nsh check` / `nsh test` / 重新截图与 `compare_parity.py` 以产出新 `MAE`/`Match(<=12)`）

## 1. 基线与 R1 实测数据（引用自 R1 4-Panel 对比图）

- Desktop (`1920×1209`): `MAE=63.64`, `Match(<=12)=18.4%` (`nsh/migration/screenshots/group_page_following/compare/following_desktop_4panel.png`)
- Mobile (`585×1209`): `MAE=68.16`, `Match(<=12)=27.2%` (`nsh/migration/screenshots/group_page_following/compare/following_mobile_4panel.png`)
- Flutter 真机基线：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/tab-following.png`

## 2. 本轮专属写域改动

- 修改：`nsh/workbench/pages/PtiloFollowingPage.tsx`
- 新增 handoff：`nsh/migration/handoffs/20261227-1855_group-page-following-to-coordinator_v28-page-following-r2.md`
- **未修改**：`nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 3. R2 修复明细

1. **清除全部 5 处 `numberOfLines={1}`**（原行号 317 / 353 / 721 / 1006 / 1112），改用 Tailwind `truncate` + 父容器 `overflow-hidden`。`client:grep_search` 复查结果：`0` 匹配。
2. **移动端顶部安全区与标题栏**：
   - `paddingTop` 调整为 `isCompact() ? 42 : 18`，对齐 Flutter 移动端标题纵坐标。
   - 移动端标题字号调整为 `20px / 24px`，图标容器 `30×30`。
   - 移动端右上角补齐第 3 个圆角徽章（`99+`）。
3. **移动端第 2 行（媒体筛选 + 右侧操作圆钮）防裁切**：
   - 媒体胶囊：`h-[32px]`、`px-[9px]`、`gap-[4px]`，移动端 `全部` 去掉数量后缀。
   - 右侧 3 个圆钮：`30×30`、`gap-[4px]`，避免 `⋯` 按钮被 `585px` 视口裁切。
4. **第 3 行筛选条收紧**：
   - 筛选按钮移动端高度 `32px`、`px-[10px]`、`gap-[4px]`，移除 `numberOfLines` 并使用 `truncate`。
5. **推荐画师卡片（`推荐画师`）对齐**：
   - 宽度：`isCompact() ? 196 : 272`（移动端露出右侧第 2 张预览卡）。
   - 背景/边框：深色模式使用 `#191C16` + `#2A2F26` 边框，内边距 `10px`。
   - 预览图高度：移动端 `124px`（桌面 `96px`），副图宽 `64px`（桌面 `82px`）。
6. **顶部已关注画师横轨（`ptilo-following-user-rail`）对齐**：
   - 移动端 `全部` 去掉 `(N)` 后缀，减少对右侧画师胶囊的挤占。
   - 画师胶囊调整为深绿填充风格（`#2E451B` 背景、`#3D5B22` 边框、`#C9EEA7` 文字），高度 `32px`（桌面 `34px`），头像 `22px`。
7. **作品卡底部信息遮罩（`FollowingArtworkCard`）收紧**：
   - 深色模式遮罩改为 `rgba(17,20,14,0.82)`，内边距 `p-[9px] gap-[4px]`，标题字号 `11px / 14px` + `truncate`。

## 4. 验证状态与阻塞说明

- 静态校验：`client:grep_search` 检查 `numberOfLines` → **0 匹配**。
- `git status --short` → exit `0`；未新增越界改动。
- `ls -la /Users/glow/.nsh/bin/nsh` → `Operation not permitted`（沙箱限制，无法直接运行 `nsh` CLI）。

## 5. 宿主机待执行复测命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_following
nsh check --offline
nsh test --offline --target macos --headless

cd /Users/glow/Base/Code/Freya/Venire
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png \
  nsh/migration/screenshots/group_page_following/nsh/following_desktop.png \
  nsh/migration/screenshots/group_page_following/compare/following_desktop_4panel.png \
  "Ptilo Following Desktop R2"

uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png \
  nsh/migration/screenshots/group_page_following/nsh/following_mobile.png \
  nsh/migration/screenshots/group_page_following/compare/following_mobile_4panel.png \
  "Ptilo Following Mobile R2"
```
