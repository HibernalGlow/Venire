# Handoff: `[V28-PAGE-LIBRARY-N1]` Ptilo 收藏 / 书库独立页面 NSH 0.11 还原（r3 实测验证）

- **From**: `group-page-library`
- **To**: `coordinator`
- **Status**: `PARTIAL`（结构与交互全量通过，桌面 5 列与移动端 Row 2 重叠均已修复；因使用占位插画 `art_0..5.jpg` 且独立 harness 缺少宿主左侧导航栏，`Match(<=12)` 尚未达 `>=95%`，故如实保持 `PARTIAL`）
- **Date**: 2026-12-27

## 1. 改动文件（严格在专属写域内）
- `nsh/workbench/pages/PtiloLibraryPage.tsx`（新建并完成 r2 桌面 5 列断点、r3 移动端 Row 2 标题与 5 按钮 Connected Group 防重叠修复）
- `nsh/migration/screenshots/group_page_library/LibraryPage.test.tsx`（截图输出更新为 `nsh/library_desktop_r3.png`、`nsh/library_mobile_r3.png`）
- `nsh/migration/handoffs/20261228-1055_group-page-library-to-coordinator_library-page-r3-parity.md`（本文件，只追加）

**禁改边界核验**：未修改 `nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 2. 执行命令与退出码
1. `nsh check --offline`（`cwd: nsh/migration/screenshots/group_page_library`）
   - exitCode: `0`（`✓ No type errors in .`）
2. Zeron MCP `run_command` on `glow-air`：
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless`
   - exitCode: `0`（`✓ 2 tests: 2 passed, 0 failed (4.1s)`，总耗时 `5854ms`）
3. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`
   - Desktop r3: exitCode `0` -> `MAE=72.46, Match(<=12)=23.2%`
   - Mobile r3: exitCode `0` -> `MAE=61.62, Match(<=12)=33.1%`

## 3. 原图、NSH 截图与四联图路径
- Flutter 桌面基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png`（`1920×1209`）
- Flutter 移动基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-library.png`（`585×1209`）
- NSH r3 桌面截图：`nsh/migration/screenshots/group_page_library/nsh/library_desktop_r3.png`
- NSH r3 移动截图：`nsh/migration/screenshots/group_page_library/nsh/library_mobile_r3.png`
- 四联对比图 r3：
  - `nsh/migration/screenshots/group_page_library/compare/library_desktop_4panel_r3.png`
  - `nsh/migration/screenshots/group_page_library/compare/library_mobile_4panel_r3.png`

## 4. 轮次对比
| 轮次 | Desktop MAE | Desktop Match(<=12) | Mobile MAE | Mobile Match(<=12) | 主要变更 |
|------|-------------|---------------------|------------|--------------------|----------|
| r1   | 72.32       | 22.6%               | 59.06      | 32.7%              | 初版全结构还原与首次 Zeron 截图 |
| r2   | 72.46       | 23.2%               | 62.71      | 32.8%              | 桌面端断点修正为 5 列瀑布流 |
| r3   | 72.46       | 23.2%               | 61.62      | 33.1%              | 移动端 Row 2 缩小 Connected Group (`26dp`) 与标题字号 (`14px`)，彻底消除重叠 |

## 5. 已还原区块与未完缺口
- **已还原并经测试验证**：
  - 5 大子分区切换：收藏镜像 / 策展夹 / Keep 暂存 / 历史记录 / 本地缓存（含 Connected Button Group）
  - 公开收藏 / 私密收藏切换（`lib-restrict-public` / `lib-restrict-private`）
  - 镜像控制卡片（校准状态、同步时间、搜索、排序、筛选、本地/在线切换、刷新）
  - 标签筛选栏（折叠展开与高频标签计数）
  - 整理与批量操作工具条（多选态、全选/反选、移入策展夹、加入 Keep、取消收藏）
  - 书签瀑布流网格（桌面 5 列 / 移动 2 列）与卡片徽章、底部渐变信息条
  - 历史记录时间筛选条（全部时间 / 今天 / 昨天 / 近 7 天 / 更早）及视图切换
  - 站点标签面板（收藏标签 / 屏蔽黑名单 / 白名单放行、正则开关与增删）
- **未完缺口 / 保持 PARTIAL 原因**：
  - 截图 fixtures 使用本地占位图 `art_0..5.jpg`，与 Flutter 真实账号作品内容差异主导了 `MAE`（61~72）
  - 独立 harness 未挂载真实 `App.tsx` 宿主壳层（左侧导航栏、顶部系统头像/图标状态），存在像素级偏移
  - 待后续 `coordinator` 将 `PtiloLibraryPage` 接入 `nsh/workbench/App.tsx` 并挂载真实数据源后，可进一步做真实作品端到端对齐
  - 未做动效 Keyframe Filmstrip 采集
