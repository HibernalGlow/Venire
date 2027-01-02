# [V29-R244AQ-HEL-IMP-NSH5] Group G — Edit & Local Ranking Parity Check (Delta Handoff)

- **From**: `@group-g`
- **To**: `coordinator`
- **Date**: 2027-01-02
- **Task**: `NSH-5` (`V29-R244AQ-HEL-IMP-NSH5`)
- **Status**: `PARTIAL`（UI 截图与四联图全状态闭环已跑通；`cargo test` 仍受 `/Volumes/VenireBuild` 权限阻塞）

## Verified Commands & Exit Codes (Paseo terminal `verify-nsh5`)

1. `SearchEditAndLocalDesktop.test.tsx` (`nsh test --target macos --offline`)
   - Exit code: `0` (`1 passed, 0 failed`, `3.0s`)
2. `compare_parity.py` Edit Dark
   - Command: `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-edit.png nsh/migration/screenshots/group_g_search_real/nsh/r244aq_search_edit_dark.png nsh/migration/screenshots/group_g_search_real/compare_r244aq/edit_dark_4panel.png "NSH-5 R244AQ Edit Dark"`
   - Exit code: `0`
   - Result: `MAE=25.41, Match(<=12)=40.0%`
3. `compare_parity.py` Local Dark
   - Command: `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-local.png nsh/migration/screenshots/group_g_search_real/nsh/r244aq_search_local_dark.png nsh/migration/screenshots/group_g_search_real/compare_r244aq/local_dark_4panel.png "NSH-5 R244AQ Local Dark"`
   - Exit code: `0`
   - Result: `MAE=65.56, Match(<=12)=43.4%`

## Visual Inspection Findings

- **Edit Dark** (`r244aq_search_edit_dark.png`, `edit_dark_4panel.png`)
  - 看板编辑态顶部工具栏（`随机换形` / `重置` / `完成布局`）与各卡片（`搜索框 4×2`、`搜索预设 2×1`、`搜索历史与置顶 2×1`、`收藏标签 4×1`）结构已对齐 Flutter。
  - **待跟进 UI 缺陷（共享小组件看板层）**：`搜索框` 与 `搜索预设` 卡片的编辑控制条（标题/`外观`/大小/图标）在左侧与卡片内容重叠，左下角移动手柄（绿色圆形 `✥`）也轻微压住首个标签/芯片；`搜索历史与置顶` 与 `收藏标签` 的右侧编辑控制条位置正常。该编辑覆盖层不在 `nsh/workbench/search/` 或 `search_workspace/` 下，需在对应看板公共组件中统一调整定位并留出安全边距。
  - **基线差异说明**：Flutter 基线右侧保留了 `尚未选择作品` 详情分栏，当前独立测试为单栏全宽渲染，是拉低 `Match(<=12)` 的主要结构因素。
- **Local Dark** (`r244aq_search_local_dark.png`, `local_dark_4panel.png`)
  - 顶栏（`风景精选`、`Pixiv · 128 篇`、`立即更新`、`⋯`）、榜内筛选条（`榜内搜索`、`收藏 ↓`、`全部时间`、筛选按钮）以及空态卡片（`当前本地预设暂无作品` + `立即更新` / `刷新`）排版清晰、无裁剪与溢出。
  - **MAE 偏高原因**：Flutter `search-local.png` 含实机高对比度 `#1` 作品大图与右侧 `尚未选择作品` 详情分栏；当前 mock 本地预设为空态，导致画面中部大面积像素差（`MAE=65.56`）。后续可在测试 mock 中注入本地榜示例作品卡片以复核有图态对齐度。

## Artifacts Produced

- `nsh/migration/screenshots/group_g_search_real/SearchEditAndLocalDesktop.test.tsx`
- `nsh/migration/screenshots/group_g_search_real/nsh/r244aq_search_edit_dark.png`
- `nsh/migration/screenshots/group_g_search_real/nsh/r244aq_search_local_dark.png`
- `nsh/migration/screenshots/group_g_search_real/compare_r244aq/edit_dark_4panel.png`
- `nsh/migration/screenshots/group_g_search_real/compare_r244aq/local_dark_4panel.png`
- `nsh/migration/handoffs/20270102-1855_group-g-to-coordinator_v29-r244aq-nsh5-edit-local.md`

## Consolidated Parity Summary (All 6 States)

| State | 4-Panel Composite | MAE | Match(<=12) |
| --- | --- | ---: | ---: |
| Desktop Dark | `compare_r244aq/desktop_dark_4panel.png` | 23.74 | 42.9% |
| Mobile Dark (iter2) | `compare_r244aq/mobile_dark_4panel_iter2.png` | 30.03 | 40.1% |
| Visibility Dark (iter2) | `compare_r244aq/visibility_dark_4panel_iter2.png` | 22.07 | 36.8% |
| Filter Dark (iter2) | `compare_r244aq/filter_dark_4panel_iter2.png` | 20.76 | 51.6% |
| Edit Dark | `compare_r244aq/edit_dark_4panel.png` | 25.41 | 40.0% |
| Local Dark | `compare_r244aq/local_dark_4panel.png` | 65.56 | 43.4% |

## Remaining Blocker

- `cargo test -p venire_state_core search_workspace --manifest-path core/venire_state_core/Cargo.toml` 仍因 `nsh/workbench/target -> /Volumes/VenireBuild/workbench-target` 在 Paseo 中报 `Permission denied` / `Not a directory (os error 20)` 而退出 `101`；本机内置盘仅余约 `14Gi`，未擅自切换至内部 SSD 构建。待挂载/授权 `/Volumes/VenireBuild` 后补跑 `cargo test` 即可完成 Rust 核心验证闭环。
