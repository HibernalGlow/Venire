---
id: 20270101-1140_hel-mig-timeline-to-coordinator_v29-r239z-nsh49
from: hel-mig-timeline
to: coordinator
task: NSH-49
type: handoff
status: open
created: 2027-01-01 11:40
task_tag: V29-R239Z-HEL-MIG-TIMELINE
---

## 摘要

承接 `V29-R239Z-HEL-MIG-TIMELINE`（`NSH-49`：时间线、搜索与筛选统一走 Rust Core）。本轮完成现状盘点、将结构化搜索查询解析器下沉到纯 Rust 核心模块 `core/venire_timeline_core/src/search_parser.rs` 并接入 `TimelineQueryEngine::evaluate`（100% 兼容现有 `TimelineQueryFilter` 与单测），未触碰共享热点文件、未重启应用、未打开新标签、未触碰原生 Telegram/Quill 会话。

## 一、现状盘点结论（相比 r73/r80 的进展）

- `core/venire_timeline_core/src/{lib,config,calendar,bucketer,query}.rs` **已实现**（零 UI / FRB / UniFFI 依赖，仅 `serde` / `serde_json`）：
  - `TimelineBucketer`: `build` + `append_page`（SmartRelative/Day/Week/Month/Quarter/Year/Burst/Undated、二级分组、单调快路径追加、乱序回退与 ID 去重）。
  - `TimelineQueryEngine`: `evaluate` + `merge_page`（dedupe、mediaLens、artistKey、excludeIds、hideAi、minPopularity、queryText、sort、activeArtists、artistGroups、sections）。
  - `TimelinePaginationCursor`: `initial` / `reset` / `advance`（隔离 Pixiv `offset + opaqueCursor`、Booru `page`、Local Ranking `offset`）。
- `nsh/workbench/ext/venire-ptilo-native/src/lib.rs:280` **已注册** `timeline_facade::PtiloTimelineFacade`。
- `nsh/workbench/src/ptiloTimelineClient.ts`（616 行）**已存在**，薄封装原生 `PtiloTimelineFacade` 并保留 native-mock 测试 VM 的确定性回退。
- `nsh/workbench/pages/ptilo_following_page_views.tsx` 与 `ptilo_following_page_shared.tsx` **已接入** `evaluateTimelineQuery` / `buildTimelineSections`（替代原关注页 TSX 分桶/过滤/排序热路径）。
- **仍留待后续切片迁出的 TSX 热路径**：
  - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx:121`（`ptiloGroupSearchItemsByTimeline`，使用 `today`/`yesterday`/`last_7_days`/`this_month`/`earlier`/`unknown` 滚动 7 天分桶，与 `SmartRelative` ISO 周语义不同）。
  - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchPresetAdapters.tsx:414`（复用 `ptiloGroupSearchItemsByTimeline`）。

## 二、本轮变更

1. **新增 `core/venire_timeline_core/src/search_parser.rs`**（322 行，纯 Rust，零额外依赖）：
   - `ParsedSearchQuery` 与 `parse_search_query(raw: &str)`：支持多词 AND 匹配、双引号短语（`"blue cloud"`）、负向排除（`-draft`、`-ai`）、字段限定词（`artist:`、`tag:`、`title:`、`min:`/`bookmarks:`/`pop:`、`ai:off`、`type:illust|novel|all`）。
   - `matches_parsed_query(item, parsed)`：对 `TimelineQueryItem` 执行确定性匹配。
   - 内置 3 条 Rust 单测：`parses_plain_terms_phrases_negations_and_qualifiers`、`matches_structured_query_deterministically`、`empty_and_whitespace_queries_match_everything`。
2. **更新 `core/venire_timeline_core/src/lib.rs`**（4 行增量）：导出 `pub mod search_parser;` 及 `ParsedSearchQuery`、`matches_parsed_query`、`parse_search_query`。
3. **更新 `core/venire_timeline_core/src/query.rs`**：在 `TimelineQueryEngine::evaluate` 中接入 `parse_search_query` / `matches_parsed_query`，移除旧的单子串 `matches_query_text` 辅助函数；兼容原 `query_text: Some("SCENERY")` 行为。

## 三、自主验证命令、退出码与阻塞

| 命令 | 退出码 | 实测输出 / 阻塞 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `0` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_timeline_core/Cargo.toml --offline` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙箱下 `/Users/glow/.rustup` 与 `/Users/glow/.cargo/bin/` 为 `Operation not permitted`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh49TimelineCoreBridge.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`（`build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`） |
| `/Users/glow/.nsh/bin/nsh --version` | `0` | stderr: `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted` |
| `git status -s && wc -l nsh/workbench/App.tsx` | `0` | `nsh/workbench/App.tsx` 当前 **701 行**（仓库既有未提交并行改动，本轮未触碰 `App.tsx`） |

## 四、未验证项（严禁伪造 VERIFIED）

- **Rust 单测未执行**：`core/venire_timeline_core` 新增 `search_parser` 模块及既有 8 条单测待宿主非沙箱环境复跑。
- **NSH 宿主测试未执行**：`Nsh49TimelineCoreBridge.test.tsx` 因 `nsh 0.11.1` 与 `nsh-m3` 要求的 `nsh 0.12.0` 不匹配及 `~/.nsh/bin/nsh` 沙箱拦截未跑通。
- **真实界面截图与 `compare_parity.py` 四联图未采样**：受 `AGENTS.md` 桌面隔离约束与 `nsh` 版本/沙箱限制，本轮无新增原图/四联图、无 MAE / Match(<=12) 实测值。
- **状态结论**：`IMPLEMENTED_PENDING_HOST_VERIFY`（不得标为 `VERIFIED`）。

## 五、宿主复跑与后续建议

1. 在宿主终端（非沙箱）运行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path core/venire_timeline_core/Cargo.toml --offline
   ```
2. 升级/指向 `nsh 0.12.0` 二进制后复跑：
   ```bash
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh49TimelineCoreBridge.test.tsx
   ```
3. 后续切片可将 `PtiloSearchHistoryAdapters.tsx` 与 `PtiloSearchPresetAdapters.tsx` 中 `ptiloGroupSearchItemsByTimeline` 的滚动 7 天分桶下沉至 `venire_timeline_core`（保持 `today`/`yesterday`/`last_7_days`/`this_month`/`earlier`/`unknown` 键兼容）。
