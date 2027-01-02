# [V29-R242A-HEL-FEAT-NSH49] NSH-49 时间线、搜索与筛选 Rust Core 验证与交接报告

- **任务卡**: `backlog/tasks/nsh-49 - 时间线-搜索与筛选统一走-Rust-Core-venire_timeline_core-与分页游标.md`
- **From**: `hel-feat-nsh49`
- **To**: `coordinator`
- **时间**: `2027-01-01 17:29` (PST)
- **分支 / 工作目录**: `feat/nsh-ui-migration` @ `/Users/glow/Base/Code/Freya/Venire`
- **状态**: **IN PROGRESS / NOT VERIFIED**（Rust `venire_timeline_core` 11 项单测与 `venire-ptilo-native` `timeline_facade` 2 项单测全部通过；隔离目录 `r242a_hel_nsh49` 已修复 WidgetBoard mock 消除 Search 顶部错误条并提升桌面匹配度至 `48.6%`；但 Following 双端 harness 仍渲染为空屏，Search 双端 `Match(<=12)` 未达 `95%`，且 `nsh/workbench` 全量桥接测试受离线环境限制）

## 1. 环境与执行路径

- **磁盘空间 (`df -h / /Users/glow/Base/Code/Freya/Venire`)**: exit `0` — `/dev/disk3s5` 总量 `460Gi`，已用 `423Gi`，可用 **`7.9Gi`（99%）**（本轮全程未触碰 `no space left on device`）。
- **Zeron 状态**: `/Users/glow/.local/zeron-cli/zeron status` exit `0`（`Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654`）。
- **Paseo 独立验证终端**: 工作区 `V29-R242A NSH-49 时间线搜索筛选 Crux 下沉核验` / 终端标签 `nsh49-r242a`（所有 Cargo、`nsh test` 命令均在此无沙箱终端执行）。
- **NSH 版本**:
  - `build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（与 `nsh-m3` 要求 `0.12.0` 不兼容）
  - `/Users/glow/.nsh/bin/nsh --version` → `nsh 0.12.0 (7b4d3a7)`（本轮实测使用）

## 2. 本轮变更（仅隔离目录与交接文件）

- 新增隔离截图验证目录 `nsh/migration/screenshots/r242a_hel_nsh49/`（复制自 `r240z2_nsh49`，未覆盖 `r240z2_nsh49` 与 `r234_neon_nsh49`）：
  - 更新 `nsh/migration/screenshots/r242a_hel_nsh49/venire-state-nshm.mock.ts`：补全 `StateFacade` 的 `dispatch` / `subscribe` / `subscribeDelta` / `getDomain` / `getViewModel` / `execute` / `rossiQuery` / `widgetBoard`，并在 `widgetBoard` 内按 `narrow`(2列)/`wide`(4列) 正确返回 `packLinear` 几何 rect 与内置 `DEFAULT_SEARCH_WIDGET_PLACEMENTS` / `DEFAULT_FOLLOWING_WIDGET_PLACEMENTS`。
  - 更新 `nsh/migration/screenshots/r242a_hel_nsh49/venire-ptilo-native.mock.ts`：补齐 `sync.widget_boards.export` / `sync.widget_boards.import`、`dispatchJsonSync`、`cache*` 与 `search.trending.list` mock 返回，消除 Search 页面顶部 `小组件布局同步失败: Invalid widget board export` 错误提示条。
- 新增独立交接文件：`nsh/migration/handoffs/20270101-1729_hel-feat-nsh49-to-coordinator_v29-r242a-hel-feat-nsh49.md`（本文件）。

## 3. 实测命令、退出码与结果

| 步骤 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| Rust 核心单测 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_timeline_core/Cargo.toml` | `0` | **11 passed; 0 failed; 0 ignored; 0 filtered out**（耗时 8.87s 构建 / 0.00s 执行） |
| Rust Native 桥接单测 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml timeline_facade` | `0` | **2 passed; 0 failed; 34 filtered out**（耗时 3m 12s 构建 / 0.00s 执行） |
| 隔离截图采样 | `cd nsh/migration/screenshots/r242a_hel_nsh49 && /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh49Parity.test.tsx` | `1` | **2 passed, 2 failed**：Search desktop/mobile 通过且无错误提示条；Following desktop/mobile 仍返回空文本 `""` |
| 搜索桌面四联图 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png nsh/migration/screenshots/r242a_hel_nsh49/nsh/search_desktop.png nsh/migration/screenshots/r242a_hel_nsh49/compare/search_desktop_4panel.png "NSH-49 Search Desktop (Flutter vs NSH R242A)"` | `0` | **`MAE=21.17, Match(<=12)=48.6%`**（较 R240Z2 `MAE=23.06, Match=42.8%` 提升 +5.8pp） |
| 搜索移动四联图 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png nsh/migration/screenshots/r242a_hel_nsh49/nsh/search_mobile.png nsh/migration/screenshots/r242a_hel_nsh49/compare/search_mobile_4panel.png "NSH-49 Search Mobile (Flutter vs NSH R242A)"` | `0` | **`MAE=25.82, Match(<=12)=42.4%`** |

### 通过的 13 项 Rust 单元测试

- `venire_timeline_core` (11):
  - `search_parser::tests::empty_and_whitespace_queries_match_everything`
  - `search_parser::tests::matches_structured_query_deterministically`
  - `search_parser::tests::parses_plain_terms_phrases_negations_and_qualifiers`
  - `query::tests::evaluates_filters_sorting_and_buckets_deterministically`
  - `query::tests::merges_overlapping_cursor_pages_and_advances_pixiv_booru_and_local_cursors`
  - `tests::burst_clustering_and_popularity_sort`
  - `tests::incremental_append_page_merges_tail_artist_subgroup_and_handles_out_of_order`
  - `tests::iso8601_and_timezone_day_boundary`
  - `tests::presets_round_trip_and_scope_normalization`
  - `tests::scope_configs_persist_and_clamp_per_destination`
  - `tests::smart_relative_and_undated_buckets`
- `venire-ptilo-native::timeline_facade` (2):
  - `timeline_facade::tests::evaluate_query_and_merge_page_round_trip_through_json_envelope`
  - `timeline_facade::tests::scope_capabilities_and_invalid_json_are_handled_safely`

## 4. 截图与四联对照图路径

- **Flutter 原版基线**:
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`
- **NSH 实采原图（R242A 隔离目录）**:
  - `nsh/migration/screenshots/r242a_hel_nsh49/nsh/search_desktop.png`
  - `nsh/migration/screenshots/r242a_hel_nsh49/nsh/search_mobile.png`
- **四联对照图（Flutter | NSH | 50% 叠图 | 4× 差异）**:
  - `nsh/migration/screenshots/r242a_hel_nsh49/compare/search_desktop_4panel.png` (`MAE=21.17`, `Match(<=12)=48.6%`)
  - `nsh/migration/screenshots/r242a_hel_nsh49/compare/search_mobile_4panel.png` (`MAE=25.82`, `Match(<=12)=42.4%`)

## 5. 视觉差异分析与剩余阻塞

1. **已修复**：Search 桌面与移动端顶部 `小组件布局同步失败: Invalid widget board export` 错误提示条已彻底消除；搜索卡片、预设卡片、历史卡片与右侧「尚未选择作品」预览栏均正常渲染。
2. **Search 剩余差异**：
   - Flutter 桌面基线含左侧导航栏与 `~/.freya` 真实预设/历史/收藏/热门标签数据，而隔离 harness 无外框侧边栏，且历史/收藏/热门标签处于空态（`search.history.list` 与 `search.trending.list` 在 mock 下未被 UI 消费到对应方法名/字段结构）。
3. **Following 渲染空屏**：`Nsh49FollowingDesktopParity.tsx` / `Nsh49FollowingMobileParity.tsx` 在补齐 `StateFacade` mock 后仍返回 `win.texts() == ""`，未抛 JS 异常；需进一步在 `PtiloFollowingPage` 内部排查 `SiteScroll` / `SystemMaterial` / `VenireExpressiveThemeProvider` 挂载条件。
4. **遗留 TSX 热路径（不越界修改共享组件，交由后续波次处理）**：
   - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx` 中的 `ptiloGroupSearchItemsByTimeline` 仍在 TSX 执行滚动 7 天分桶与排序。

## 6. 隔离声明

- 未改动 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、`r240z2_nsh49/`、`r234_neon_nsh49/`；未执行 `git commit`；未触碰 Telegram 对话及其远程浏览器/Quill 会话。
