# [V29-R240Z2-HEL-FEAT-NSH49] NSH-49 时间线搜索筛选 Rust 化 · 验证与交接报告

- **任务卡**: `backlog/tasks/nsh-49 - 时间线-搜索与筛选统一走-Rust-Core-venire_timeline_core-与分页游标.md`
- **From**: `hel-feat-nsh49`
- **To**: `coordinator`
- **时间**: `2027-01-02 06:38` (local)
- **分支 / 工作目录**: `feat/nsh-ui-migration` @ `/Users/glow/Base/Code/Freya/Venire`
- **状态**: **IN PROGRESS / NOT VERIFIED**（Rust 核心单测与 Search 双端截图四联图已完成；`nsh/workbench` 桥接测试受离线 `ort-sys` 链接阻塞，Following 双端 harness 渲染为空，且 Search 双端与真实 Flutter 基线 `Match(<=12)` 尚未达 95%）

## 1. 环境与执行路径

- **磁盘空间 (`df -h / /Users/glow`)**: exit `0` — `/dev/disk3s5` 460Gi 总量，420Gi 已用，**13Gi 可用**（97%）。
- **Zeron 状态**: `/Users/glow/.local/zeron-cli/zeron status` exit `0`（`Mode: synced`, `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`）；`zeron tool list` 返回 `HTTP 403: bearer token belongs to a different agent process`。
- **Paseo 独立验证终端**: 会话 `V29-R240Z2 NSH-49 时间线搜索筛选 Rust 化` / 终端标签 `nsh49-verify`（所有 Cargo、NSH 与 `compare_parity.py` 命令均在此终端执行）。
- **NSH 版本**:
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（与 `nsh-m3` 要求 `0.12.0` 不匹配）
  - `/Users/glow/.nsh/bin/nsh --version` → `nsh 0.12.0 (7b4d3a7)`（本轮实测使用）

## 2. 命令与退出码实测汇总

| 步骤 | 命令 | 退出码 | 实测结果 |
|---|---|---|---|
| Rust 核心单测 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_timeline_core/Cargo.toml --offline` | `0` | **11 passed; 0 failed; 0 ignored; 0 filtered out; 0 doc-tests**（耗时 42.32s） |
| NSH 桥接测试 | `cd nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh49TimelineCoreBridge.test.tsx` | `1` | 编译阶段失败：`ort-sys` 在 `--offline` 模式下无法链接 `libonnxruntime`（缺少 `ORT_LIB_PATH` / `pkg-config` 配置，未下载预编译二进制） |
| 隔离截图采样 | `cd nsh/migration/screenshots/r240z2_nsh49 && /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh49Parity.test.tsx` | `1` | **2 passed, 2 failed**：Search desktop & mobile 成功输出 PNG；Following desktop & mobile 断言 `expected "" to contain "佐藤空气"` |
| 搜索桌面四联图 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png nsh/migration/screenshots/r240z2_nsh49/nsh/search_desktop.png nsh/migration/screenshots/r240z2_nsh49/compare/search_desktop_4panel.png "NSH-49 Search Desktop (Flutter vs NSH)"` | `0` | `MAE=23.06, Match(<=12)=42.8%` |
| 搜索移动四联图 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png nsh/migration/screenshots/r240z2_nsh49/nsh/search_mobile.png nsh/migration/screenshots/r240z2_nsh49/compare/search_mobile_4panel.png "NSH-49 Search Mobile (Flutter vs NSH)"` | `0` | `MAE=25.74, Match(<=12)=42.5%` |

### Rust 核心通过的 11 项单测

1. `search_parser::tests::empty_and_whitespace_queries_match_everything`
2. `search_parser::tests::matches_structured_query_deterministically`
3. `search_parser::tests::parses_plain_terms_phrases_negations_and_qualifiers`
4. `query::tests::evaluates_filters_sorting_and_buckets_deterministically`
5. `query::tests::merges_overlapping_cursor_pages_and_advances_pixiv_booru_and_local_cursors`
6. `tests::iso8601_and_timezone_day_boundary`
7. `tests::presets_round_trip_and_scope_normalization`
8. `tests::scope_configs_persist_and_clamp_per_destination`
9. `tests::burst_clustering_and_popularity_sort`
10. `tests::incremental_append_page_merges_tail_artist_subgroup_and_handles_out_of_order`
11. `tests::smart_relative_and_undated_buckets`

## 3. 截图与四联对照图路径

- **Flutter 原版基线**:
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` (`1920×1209` RGBA)
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` (`585×1209` RGBA)
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` (`1920×1209` RGBA)
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png` (`585×1209` RGBA)
- **NSH 实采原图（隔离目录 `r240z2_nsh49`，未覆盖 `r234_neon_nsh49`）**:
  - `nsh/migration/screenshots/r240z2_nsh49/nsh/search_desktop.png` (312,943 bytes)
  - `nsh/migration/screenshots/r240z2_nsh49/nsh/search_mobile.png` (226,894 bytes)
- **四联对照图（Flutter | NSH | 50% 叠图 | 4× 差异）**:
  - `nsh/migration/screenshots/r240z2_nsh49/compare/search_desktop_4panel.png` (`MAE=23.06`, `Match(<=12)=42.8%`)
  - `nsh/migration/screenshots/r240z2_nsh49/compare/search_mobile_4panel.png` (`MAE=25.74`, `Match(<=12)=42.5%`)

## 4. 视觉差异分析与剩余工作

1. **Search 视觉差异（已肉眼查看四联图）**:
   - **色彩与容器风格一致**: `ptiloSage` 深色主题下橄榄绿搜索框、青灰「搜索历史与置顶」卡片、圆角 pill 与文字层级与 Flutter 原版匹配。
   - **主要差异来源**:
     - NSH 截图顶部出现 `小组件布局同步失败: Invalid widget board export` 错误提示条（隔离 mock `StateFacade`/`PtiloBackend` 未返回合法 widget board export JSON）。
     - Flutter 桌面基线包含左侧导航栏与右侧「尚未选择作品」预览栏，且有 `~/.freya` 真实预设、历史、收藏与热门标签数据；NSH 隔离 harness 无外框侧边栏，且历史/收藏/热门标签显示为空态。
     - 基线分辨率为桌面 `1920×1209` / 移动 `585×1209`，隔离 harness 为桌面 `1280×806` / 移动 `430×889`，经 `compare_parity.py` 缩放比对。
2. **Following 隔离 harness 渲染空屏**:
   - `Nsh49FollowingDesktopParity.tsx` 与 `Nsh49FollowingMobileParity.tsx` 在补齐 `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-state-nshm.mock.ts`、`venire-reader.mock.ts` 及 `PtiloTimelineFacade` mock 后编译通过，但运行时 `win.texts()` 返回空字符串 `""`，待排查 `PtiloFollowingPage` 内部运行时异常或挂载依赖。
3. **NSH 桥接测试离线阻塞**:
   - `nsh/workbench/Nsh49TimelineCoreBridge.test.tsx` 在 `--offline` 下因工作区依赖 `venire-reader` -> `ort-sys` 无法链接 `libonnxruntime` 而失败（需在宿主机配置 `ORT_LIB_PATH` 或在线允许下载 ONNX Runtime 预编译库后复跑）。
4. **遗留 TSX 热路径（来自 R239Z，未在本轮越界改动共享组件）**:
   - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx` (`ptiloGroupSearchItemsByTimeline`, lines 121–174) 与 `PtiloSearchPresetAdapters.tsx:414` 仍使用滚动 7 天 bucket key（`today`/`yesterday`/`last_7_days`/`this_month`/`earlier`/`unknown`），可下沉到 `core/venire_timeline_core`。

## 5. 变更范围与隔离声明

- **新增隔离验证目录**: `nsh/migration/screenshots/r240z2_nsh49/`（复制自 `r234_neon_nsh49`，仅在该隔离目录内补齐 shim/mock 导出并产出截图与四联图）
- **新增独立交接文件**: `nsh/migration/handoffs/20270102-0638_hel-feat-nsh49-to-coordinator_v29-r240z2-hel-feat-nsh49.md`
- **未改动**: `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、`r234_neon_nsh49/`，未执行 `git commit`，未触碰 Telegram/远程浏览器/Quill 会话。
