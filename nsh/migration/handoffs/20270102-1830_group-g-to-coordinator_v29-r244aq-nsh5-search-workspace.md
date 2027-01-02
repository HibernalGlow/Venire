# Handoff: V29-R244AQ · NSH-5 PtiloSearchWorkspace 对齐最新实机图重构（PARTIAL）

- **From**: `@group-g` (Gemini App)
- **To**: `coordinator`
- **Task ID**: `NSH-5` (`[V29-R244AQ-HEL-IMP-NSH5]`)
- **Status**: `PARTIAL`（UI 代码改动、截图采样与四联图实测已完成；Cargo 单测受 `/Volumes/VenireBuild` 权限阻塞未伪造 `VERIFIED`）
- **Date**: `2027-01-02`

## 1. 实际代码变更

1. **Rust Core 领域切片下沉** (`core/venire_state_core/src/domain/search_workspace.rs`):
   - 新增 8 图源可见性三态策略：`CANONICAL_SEARCH_SOURCE_IDS`（`pixiv`, `all_prisma`, `pawchive`, `kemono`, `coomer`, `danbooru`, `gelbooru`, `e621`）、`SourceVisibilityMode`（`Auto | ForceShow | ForceHide`）与 `resolve_source_visibility`。
   - 扩展 `SearchFilterState`（全部带 `#[serde(default)]` 向后兼容）：`aspect_mode`、`resolution_tier`、`work_type`、`date_range_preset`、`start_date`、`end_date`、`hide_bookmarked`、`hide_violation`。
   - 新增纯 Rust 方法 `date_filter_disables_popular()`、`effective_query_preview()`，并在 `query()` 分发器暴露 `visibility_sources`、`effective_query_preview` 两个 JSON op，补齐对应单元测试 `visibility_and_extended_filter_preview_match_spec`。
2. **TSX Core 适配层** (`nsh/workbench/search/searchWorkspaceCore.ts`):
   - 新增 `listVisibilitySourcesCore()` 与 `effectiveQueryPreviewCore()`。
3. **8 图源可见性配置弹窗**（新增 `nsh/workbench/search/SearchSourceVisibilityDialog.tsx`）：
   - 按 `flutter_latest/ptilo/desktop/search-visibility.png` 复刻标题 `图源搜索入口与历史可见性`、右上角关闭按钮、全部 8 图源三态分段控制（`自动跟随工作空间` / `强制显示` / `强制隐藏`）及底部 `关闭` 按钮，复用 `nsh-m3@0.3.3` `Dialog`/`Button` 与动态 M3E 语义 token。
4. **双列搜索筛选弹窗**（重构 `nsh/workbench/search/SearchFilterDialog.tsx`）：
   - 按 `flutter_latest/ptilo/desktop/search-filter.png` 升级为桌面双列 / 移动单列布局：
     - 顶栏：`搜索筛选` + `已开 N 项` 徽章 + 关闭按钮。
     - 左列：`排序方式`（6 项 + 日期筛选禁用提示条）、`users入り 热度门槛` + `收藏数区间`、`投稿时间`。
     - 右列：`画幅与清晰度`、`作品类别`、`内容分级与 AI`、`过滤已收藏作品` / `屏蔽疑似违规作品` 开关行。
     - 底栏：`最终检索词` 实时预览条 + `关闭` / `应用并搜索`。
5. **主视图接线与超限控制**:
   - 新增 `nsh/workbench/search/SearchBoardOverlays.tsx` 封装双弹窗。
   - 更新 `nsh/workbench/PtiloSearchBoardView.tsx`（保持 `<= 1000` 行）：接入 `visibilityOpen`、`sourceVisibility` 与 `SearchBoardOverlays`，点击 `图源` 胶囊打开可见性弹窗。
6. **顶栏对齐与移动端溢出修复** (`nsh/workbench/src/PtiloSearchBoardSections.tsx`):
   - 对齐 `tab-search.png` 顶栏右侧操作区：`[文A | ▾]` + `[👤 | 🎛️ | ⊞ | ⋯]` 超椭圆 Connected Group。
   - 移动端（`compact=true`）收紧胶囊尺寸至 `26px` / `outerRadius=13`，修复 `293px` 宽度的横向裁切。
7. **截图 Harness Mock 修复** (`nsh/migration/screenshots/group_g_search_real/venire-state-nshm.mock.ts`):
   - 补齐 `widgetBoard` 返回的 `json` 字段以及 `narrow`（2 列）/`wide`（4 列）槽位投影，彻底消除截图中的 `小组件布局同步失败 · Invalid widget board export` 报错横幅。

## 2. 执行命令与实测结果（Paseo 专属终端 `verify-nsh5`）

> 说明：Zeron CLI 在非 Zeron Agent 会话中报 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`，已按铁律切换至独立 Paseo 工作区 `V29-R244AQ NSH-5 Search Workspace Verify`（终端 `verify-nsh5`）完成全部可跑验证。

| 验证命令 | 退出码 | 实测结果 |
| :--- | :---: | :--- |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core search_workspace --manifest-path core/venire_state_core/Cargo.toml` | `101` | 阻塞：`nsh/workbench/target -> /Volumes/VenireBuild/workbench-target`，`/Volumes/VenireBuild` 在终端报 `Permission denied` / `Not a directory (os error 20)`；`df -h /` 显示根分区仅剩 `14Gi`（97% 已用） |
| `nsh test --target macos --offline SearchSuiteDesktop.test.tsx` | `0` | `1 passed, 0 failed (2.2s)` |
| `nsh test --target macos --offline SearchSuiteMobile.test.tsx`（第 1 轮） | `0` | `1 passed, 0 failed (2.0s)` |
| `nsh test --target macos --offline SearchSuiteMobile.test.tsx`（第 2 轮，顶栏紧凑修复后） | `0` | `1 passed, 0 failed (4.7s)` |
| `compare_parity.py` Desktop Dark | `0` | `MAE=23.74, Match(<=12)=42.9%` |
| `compare_parity.py` Mobile Dark（第 1 轮） | `0` | `MAE=29.99, Match(<=12)=40.4%` |
| `compare_parity.py` Mobile Dark（第 2 轮） | `0` | `MAE=30.03, Match(<=12)=40.1%` |

## 3. 截图与四联图产物路径

- Flutter 基线：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-filter.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-visibility.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-edit.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-local.png`
- 本轮 NSH 实拍截图：
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_desktop_dark.png`
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_mobile_dark.png`
- 本轮四联对照图：
  - `nsh/migration/screenshots/group_g_search_real/compare_r244aq/desktop_dark_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare_r244aq/mobile_dark_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare_r244aq/mobile_dark_4panel_iter2.png`

## 4. 差异说明与未完成项（如实保持 PARTIAL）

1. **Cargo 单测阻塞**：`/Volumes/VenireBuild` 当前权限/挂载不可访问（`os error 20` / `Permission denied`），恢复外置盘权限后即可执行上述 `cargo test` 命令完成验证；未向内部 SSD 写入临时 target 以免加剧 `14Gi` 剩余空间压力。
2. **四联图 MAE 偏差主因**：独立 harness `SearchSuiteDesktop` 不包含左侧导航栏（`64px`）与右侧常驻详情分栏（空态面板），且使用 2 条 mock 预设/历史，与真实全屏 Flutter 基线存在固定外框与数据条数差异；视觉上 `Invalid widget board export` 报错已清除，顶栏双段/四联超椭圆胶囊与看板结构已对齐。
3. **待补全状态截图**：后续需补采 `search-filter`、`search-visibility`、`search-edit`、`search-local` 交互弹窗与本地榜子模式的新鲜四联对照图。
