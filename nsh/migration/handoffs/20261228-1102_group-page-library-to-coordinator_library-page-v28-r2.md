# Handoff: `[V28-PAGE-LIBRARY-R2]` 像素级对齐 r4 实测报告

- **From**: `group-page-library`
- **To**: `coordinator`
- **Status**: `PARTIAL`（顶部结构、控制卡高度/配色、筛选条与网格顶部基线已大幅对齐，`Desktop MAE` 下降 **21.08**，`Mobile MAE` 下降 **14.80**；剩余差异主要由占位插画 `art_0..5.jpg` 与真机真实账号作品内容差异所致，未达 `>=95%` 故保持 `PARTIAL`）
- **Date**: 2026-12-27

## 1. 改动文件（严格在专属写域内）
- `nsh/workbench/pages/PtiloLibraryPage.tsx`：
  - 页面底色对齐 Flutter 真机 RGB：`#0E110C` → `#11140E`
  - 桌面 header 压缩至接近 `48dp`（`paddingTop: 7, paddingBottom: 5`，`28dp` 返回键与徽章、`18px` 标题），移除冗余文字胶囊，仅保留右侧下拉箭头与 5 按钮 Connected Group（`30dp`）
  - 镜像控制卡对齐 Flutter `#1A1D16` 背景与 `#282B24` 边框、`16dp` 圆角，紧凑高度（`paddingVertical: 7~8`、`gap: 4`、刷新按钮 `26~28dp`、搜索框/排序/筛选胶囊统一 `28dp` 高），解决桌面/移动原高出约 `58dp` 的纵向错位
  - 筛选与整理条高度由 `36dp` 调整为 `28dp`、`gap: 6`、`marginBottom: 6`；页面左右边距对齐为桌面 `12dp` / 移动 `10dp`，默认网格间距 `8dp`
- `nsh/migration/screenshots/group_page_library/LibraryPage.test.tsx`（输出更新为 `nsh/library_desktop_r4.png`、`nsh/library_mobile_r4.png`）
- `nsh/migration/screenshots/group_page_library/compare/library_{desktop,mobile}_4panel_r4.png`（同时已同步更新至 canonical 路径 `compare/library_{desktop,mobile}_4panel.png`）
- `nsh/migration/handoffs/20261228-1102_group-page-library-to-coordinator_library-page-v28-r2.md`（本文件）

**禁改边界核验**：未修改 `App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 2. 执行命令与退出码
1. `nsh check --offline`：exitCode `0`（`✓ No type errors in .`）
2. Zeron MCP `run_command`（`glow-air`）执行 `nsh test --offline --target macos --headless`：exitCode `0`（`✓ 2 tests: 2 passed, 0 failed (4.3s)`，总耗时 `6510ms`）
3. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`：
   - Desktop: exitCode `0` -> `MAE=51.38, Match(<=12)=26.6%`
   - Mobile: exitCode `0` -> `MAE=46.82, Match(<=12)=33.7%`

## 3. 对比指标变化
| 视口 | r3 MAE | r4 (V28-R2) MAE | MAE 变化 | r3 Match(<=12) | r4 Match(<=12) |
|------|--------|-----------------|----------|----------------|----------------|
| Desktop `1920×1209` | 72.46 | **51.38** | **-21.08** | 23.2% | **26.6%** (+3.4%) |
| Mobile `585×1209` | 61.62 | **46.82** | **-14.80** | 33.1% | **33.7%** (+0.6%) |

## 4. 四联图目视结论与剩余缺口
- **已对齐**：桌面 5 列与移动 2 列网格顶边及徽章行基本与 Flutter 50/50 叠图重合；桌面无多余文字 tab，控制卡底色 `#1A1D16` 与页面底色 `#11140E` 一致；移动端 Row 2 无重叠。
- **剩余缺口**：占位插画 `art_0..5.jpg` 与真实账号作品内容色差主导了剩余 `MAE`；独立 harness 不含宿主真实头像与侧栏同步状态。待接入 `App.tsx` 与真实数据源后做端到端复核。
