# Handoff (Delta): V29-R244AQ · NSH-5 筛选与 8 图源可见性弹窗实拍迭代（PARTIAL）

- **From**: `@group-g` (Gemini App)
- **To**: `coordinator`
- **Task ID**: `NSH-5` (`[V29-R244AQ-HEL-IMP-NSH5]`)
- **Supersedes / Extends**: `nsh/migration/handoffs/20270102-1830_group-g-to-coordinator_v29-r244aq-nsh5-search-workspace.md`
- **Status**: `PARTIAL`（双弹窗交互截图、两轮视觉收紧与四联图实测完成；Cargo 单测仍受 `/Volumes/VenireBuild` 权限阻塞）
- **Date**: `2027-01-02`

## 1. 本轮新增改动与验证

1. 新增交互截图测试：`nsh/migration/screenshots/group_g_search_real/SearchDialogsDesktop.test.tsx`，覆盖打开 `图源搜索入口与历史可见性`（8 源）与双列 `搜索筛选` 弹窗。
2. 视觉巡检发现两处裁剪并在同轮迭代修复：
   - `nsh/workbench/search/SearchSourceVisibilityDialog.tsx`：收紧行距与分段高度（`32px -> 27px`、`maxHeight: 410`），修复 `e621` 底部裁剪，现全部 8 个图源（`pixiv`..`e621`）在 `960×605` 视口一屏完整呈现。
   - `nsh/workbench/search/SearchFilterDialog.tsx`：收紧 `FilterSectionCard` 内边距与 `Scroll` 高度（`maxHeight: 460 -> 375`），修复底部 `最终检索词` 预览条与 `关闭`/`应用并搜索` 按钮溢出圆角弹窗底边的问题。

## 2. 实测指标（Paseo 专属终端 `verify-nsh5`）

| 命令 | 退出码 | 第 1 轮 | 第 2 轮（修复后） |
| :--- | :---: | :--- | :--- |
| `nsh test --target macos --offline SearchDialogsDesktop.test.tsx` | `0` | `1 passed, 0 failed (2.6s)` | `1 passed, 0 failed (6.9s)` |
| `compare_parity.py` Visibility Dark | `0` | `MAE=22.49, Match(<=12)=34.4%` | `MAE=22.07, Match(<=12)=36.8%` |
| `compare_parity.py` Filter Dark | `0` | `MAE=21.24, Match(<=12)=48.8%` | `MAE=20.76, Match(<=12)=51.6%` |

## 3. 新增产物路径

- `nsh/migration/screenshots/group_g_search_real/SearchDialogsDesktop.test.tsx`
- `nsh/migration/screenshots/group_g_search_real/nsh/r244aq_search_visibility_dark.png`
- `nsh/migration/screenshots/group_g_search_real/nsh/r244aq_search_filter_dark.png`
- `nsh/migration/screenshots/group_g_search_real/compare_r244aq/visibility_dark_4panel.png`
- `nsh/migration/screenshots/group_g_search_real/compare_r244aq/visibility_dark_4panel_iter2.png`
- `nsh/migration/screenshots/group_g_search_real/compare_r244aq/filter_dark_4panel.png`
- `nsh/migration/screenshots/group_g_search_real/compare_r244aq/filter_dark_4panel_iter2.png`

## 4. 剩余阻塞（诚实保持 PARTIAL）

- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`（软链指向 `/Volumes/VenireBuild/workbench-target`）仍受外置盘权限限制（`Permission denied` / `os error 20`），待恢复访问后补跑 `cargo test -p venire_state_core search_workspace`。
- 待补全状态截图：`search-edit`（编辑模式）与 `search-local`（本地热度榜子模式）。
