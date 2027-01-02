---
id: 20270102-0120_hel-imp-nsh49-to-coordinator_v29-r244ag-hel-imp-nsh49
from: hel-imp-nsh49
to: coordinator
task: NSH-49
type: handoff
status: open
created: 2027-01-02 01:20
task_tag: V29-R244AG-HEL-IMP-NSH49
---

## 摘要

承接 `V29-R244AG-HEL-IMP-NSH49`（`NSH-49`：时间线、搜索与筛选统一走 Rust Core）。本轮将上一轮交接（`20270101-1140_hel-mig-timeline-to-coordinator_v29-r239z-nsh49.md`）中遗留的滚动 7 天搜索时间线分桶热路径下沉至纯 Rust 核心模块 `core/venire_timeline_core/src/search_timeline.rs`，暴露 `PtiloTimelineFacade::group_search_timeline` 与 `ptiloTimelineClient.ts#groupSearchTimeline`，并以解耦委托器（`registerSearchTimelineRustGrouper`）接入 `PtiloSearchHistoryAdapters.tsx`（`PtiloSearchPresetAdapters.tsx` 自动复用）；同时通过专用 Paseo 终端完成宿主环境 `venire_timeline_core` 全量单测（**13 passed, 0 failed**）并定位了 macOS 全宿主 `nsh 0.12.0` 测试的真实离线链接阻塞（`ort-sys` `_OrtGetApiBase`），用 `compare_parity.py` 产出桌面与移动端四联对照图并记录实测 MAE / Match(<=12)。

**状态结论**：`IMPLEMENTED_PARTIALLY_VERIFIED`（不得标为 `VERIFIED`）。

## 一、代码变更清单

1. **新增 `core/venire_timeline_core/src/search_timeline.rs`（176 行）**：
   - 纯 Rust、零额外依赖实现 `SearchTimelineEntryInput`、`SearchTimelineBucket`、`group_search_timeline(items, now_ms, tz_offset_seconds)`。
   - 精确复刻 `vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart#ptiloGroupSearchItemsByTimeline` 滚动 7 天分桶语义与输出顺序：`today`（今天）、`yesterday`（昨天）、`last_7_days`（近 7 天）、`this_month`（本月）、`earlier`（更早）、`unknown`（未记录时间）。
   - 内置 2 条单测：`groups_all_six_rolling_buckets_and_preserves_order`、`handles_empty_input_and_timezone_day_boundary`。
2. **更新 `core/venire_timeline_core/src/lib.rs`**：
   - 导出 `pub mod search_timeline;` 及 `SearchTimelineBucket`、`SearchTimelineEntryInput`、`group_search_timeline`。
3. **更新 `nsh/workbench/ext/venire-ptilo-native/src/timeline_facade.rs`（380 行）**：
   - 新增 `group_search_timeline_impl` 与 `#[module]` 方法 `PtiloTimelineFacade::group_search_timeline(items_json, now_ms, tz_offset_seconds)`。
   - 新增 Rust 单测 `group_search_timeline_round_trips_rolling_buckets`。
4. **更新 `nsh/workbench/src/ptiloTimelineClient.ts`**：
   - 新增 `SearchTimelineEntryInput`、`SearchTimelineBucket`、`NativeTimelineFacadeLike.groupSearchTimeline` 及薄封装 `groupSearchTimeline(...)`。
5. **更新 `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx`**：
   - 新增 `SearchTimelineRustEntry`、`SearchTimelineRustBucket`、`SearchTimelineRustGrouper` 与 `registerSearchTimelineRustGrouper(...)`（延续 `PtiloLocalRankingRpcAdapter.ts` 解耦模式，`venire-ui` 不直接依赖 `venire-ptilo-native`）。
   - `ptiloGroupSearchItemsByTimeline` 在宿主注册 Rust 委托器后优先走 `venire_timeline_core` 执行排序与分桶，`PtiloSearchPresetAdapters.tsx` 自动复用。
6. **更新 `nsh/workbench/Nsh49TimelineCoreProbe.tsx` 与 `nsh/workbench/Nsh49TimelineCoreBridge.test.tsx`**：
   - 探针与契约测试新增 `search_buckets=today,yesterday,last_7_days,this_month,earlier,unknown` 断言。

未触碰共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`），未执行 `git commit`，未重启应用，未打开新标签，未触碰原生 Telegram/Quill 会话。

## 二、自主验证命令、退出码与实测结果

| 命令 / 环境 | 退出码 | 实测结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`（已按规则切换专用 Paseo 终端执行） |
| `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/dev/disk3s5` 可用 `20Gi`（96% 已用） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_timeline_core/Cargo.toml --offline`（Paseo `nsh49-verify`） | `0` | **13 passed; 0 failed; 0 ignored; finished in 0.00s**（含 `search_parser` 3 条、`search_timeline` 2 条、`query` 2 条、`lib` 6 条） |
| `/Users/glow/.nsh/bin/nsh --version` 与 `build/nsh/nsh-latest/bin/nsh --version`（Paseo `nsh49-verify`） | `0` | `~/.nsh/bin/nsh` 为 **`nsh 0.12.0 (7b4d3a7)`**；`build/nsh/nsh-latest/bin/nsh` 为 **`nsh 0.11.1 (9b9260c)`** |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh49TimelineCoreBridge.test.tsx`（Paseo `nsh49-verify`） | `1` | 阻塞于 `nsh-app-nsh-m3-4aa20876-describe` 链接阶段：`ort-sys` 离线未配置 `libonnxruntime` / `ORT_LIB_PATH`，报 `Undefined symbols for architecture arm64: "_OrtGetApiBase"` |
| `python3 nsh/migration/tools/compare_parity.py .../flutter_latest/ptilo/desktop/tab-search.png .../r240z2_nsh49/nsh/search_desktop.png .../r244ag_nsh49/compare/search_desktop_4panel.png "NSH-49 Search Desktop (r244ag)"` | `0` | **`MAE=20.70, Match(<=12)=49.3%`** |
| `python3 nsh/migration/tools/compare_parity.py .../flutter_latest/ptilo/mobile/tab-search.png .../r240z2_nsh49/nsh/search_mobile.png .../r244ag_nsh49/compare/search_mobile_4panel.png "NSH-49 Search Mobile (r244ag)"` | `0` | **`MAE=25.74, Match(<=12)=42.5%`** |

注：`uv run --no-project --with pillow` 在沙箱无 DNS 下退出码 `2`（`Failed to fetch: https://pypi.org/simple/pillow/`），已直接使用本地托管 `python3`（内置 Pillow）成功运行 `compare_parity.py`（退出码 `0`）。

## 三、截图与四联图路径

- 桌面原版基准：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`
- 桌面 NSH 渲染：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r240z2_nsh49/nsh/search_desktop.png`
- 桌面四联对照图：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r244ag_nsh49/compare/search_desktop_4panel.png`（`MAE=20.70, Match(<=12)=49.3%`）
- 移动端原版基准：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`
- 移动端 NSH 渲染：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r240z2_nsh49/nsh/search_mobile.png`
- 移动端四联对照图：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r244ag_nsh49/compare/search_mobile_4panel.png`（`MAE=25.74, Match(<=12)=42.5%`）

### 实测视觉差异（逐项核查四联图）

1. **桌面与移动端共有错误条**：NSH 顶部站点筛选行下方出现红色提示 `小组件布局同步失败 · Invalid widget board export`，原版 Flutter 无此错误条，导致下方 `搜索预设`、`搜索历史与置顶` 卡片整体下移。
2. **数据量与卡片高度差异**：原版 Flutter 实时展示了完整的分类预设标签与历史记录芯片（含 `收藏标签`、`热门标签` 等完整分组），而 NSH 当前采样态仅呈现少量条目（`Pixiv 暂无搜索历史。` / `暂无标签`），直接拉低了像素级 `Match(<=12)`。
3. **顶栏图标簇差异**：桌面与移动端右上角/顶栏工具图标数量与间距仍与原版 Flutter 存在偏移。

## 四、剩余阻塞与后续步骤

1. **解决 `ort-sys` 离线链接阻塞**：在 macOS 宿主构建环境配置 `ORT_LIB_PATH` / `libonnxruntime` 或在 `nsh-app-nsh-m3` 描述二进制中隔离 `ort-sys` 依赖后，复跑：
   ```bash
   /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh49TimelineCoreBridge.test.tsx
   ```
2. **同步补跑 `venire-ptilo-native` 单测**：在宿主终端验证 `timeline_facade.rs` 新增的 `group_search_timeline_round_trips_rolling_buckets`。
3. **修复 `Invalid widget board export` 并对齐实时搜索数据态**后，重新采样 NSH 桌面/移动端截图并用 `compare_parity.py` 迭代至 `Match(<=12) >= 95%`。
4. **宿主入口接线**：由 `coordinator` 或对应页面组在 `nsh/workbench` 启动/搜索页初始化处调用 `registerSearchTimelineRustGrouper(groupSearchTimeline)`，使运行期搜索历史与预设卡片默认走 Rust Core。
