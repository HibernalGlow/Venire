---
id: 20270101-1904_hel-to-coordinator_v29-r243m-nsh46-readonly-inventory
from: v29-r243m-hel-verify-nsh46
to: coordinator
task: NSH-46
type: readonly-static-inventory
status: inventory-complete-not-verified
created: 2027-01-01 19:04
---

# V29-R243M-HEL-VERIFY-NSH46 — 小说阅读器 Rust Core 接入（NSH-46）只读静态盘点

- **唯一标记**：`V29-R243M-HEL-VERIFY-NSH46`
- **任务卡**：`backlog/tasks/nsh-46 - 小说阅读器-Rust-Core-接入-NSH-Rust-分页与解析-宿主字体测量-兼容-Flutter.md`
  - `id`: `NSH-46` | `status`: `To Do` | `priority`: `medium` | `dependencies`: `[NSH-43, NSH-44]`
  - 关联 PoC 卡：`backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`（`status`: `To Do` | `priority`: `high` | `dependencies`: `[NSH-43]`）
- **盘点约束执行**：严格只读静态盘点；**未修改任何源码/任务卡/共享热点文件**（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`）；**未执行任何 Cargo / `nsh` 构建或截图采样**（实测根分区可用磁盘 `4.8Gi`，低于 `5Gi` 红线）；**未触碰 Telegram 会话或系统设置**。
- **验证状态**：`NOT VERIFIED`（本轮按约束跳过构建/单测/截图采样；且缺少 Flutter 同构 `NovelReaderView` 基线与 `nsh/workbench` 离线 `ort-sys` 链接配置，维持 `NSH-46` 为 `To Do`）。

## 1. 本轮只读环境检查

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `df -h / /Users/glow/Base/Code/Freya/Venire && /Users/glow/.local/zeron-cli/zeron status` | `0` | `/` 可用 **`4.8Gi`**（460Gi 总量，Used 13Gi，Capacity 73%）；`df` 对 Venire 目录报沙箱 `Operation not permitted`（已随后关联文件夹） |
| 2 | `git status --short core/venire_novel_core nsh/workbench/ext/venire-novel-nshm nsh/packages/reader-kit/src/novel_font_adapter.ts nsh/workbench/src/flutter_parity/venire_novel_reader` | `0` | 空输出（所查路径无本轮未提交改动） |
| 3 | `wc -l` 关键源码行数核对 | `0` | 共 22 个文件 / `7025` 行（详见第 2 节） |

## 2. 规范真源与各层现状盘点（只读源码依据）

### 2.1 规范文档（OpenSpec 已迁入 `backlog/docs/specs/`）

- 原 `openspec/` 根目录已不存在，13 份长期规范已迁入 `backlog/docs/specs/`（`doc-1`..`doc-13`）。
- 与阅读器直接相关的规范：
  - `docs/adr/0025-novel-reader-rust-core-and-fushi-replacement.md`（ADR-0025）：确立 `core/venire_novel_core` 单一真源、UTF-16 码元偏移、`layout` 增量宿主测量协议、Flutter FRB 兼容与 `novelReader.engine = legacy | rust` 切换策略。
  - `backlog/docs/specs/ptilo-reader-auto-save.md`（`doc-10`）：要求 Reader 成功接管后按站点 source ID 自动保存、优先读取已下载本地文件、未完成任务可在下载中心恢复管理。
  - 注：`backlog/docs/specs/` 中**尚无**独立的 `novel-reader` / `reader-pagination` 长期 spec 文件，小说阅读器权威架构仍以 ADR-0025 与任务卡 `NSH-46` / `NSH-60` 为准。

### 2.2 源码层对照表（含实测行数）

| 层级 | 文件路径 | 行数 | 现状结论 |
| --- | --- | ---: | --- |
| **Rust 纯 Core** | `core/venire_novel_core/Cargo.toml` | — | `crate-type = ["rlib"]`，仅依赖 `regex`、`serde`、`serde_json`（dev: `insta`）；**无 `[features]` 段、无 `frb` feature** |
| **Rust 纯 Core** | `core/venire_novel_core/src/lib.rs` | 25 | 导出 `anchor`、`document`、`layout`、`marks`、`model`、`parse`、`prefs`、`search`；**未导出 `frb_api` / `frb_generated`** |
| **Rust 纯 Core** | `core/venire_novel_core/src/layout.rs` | 290 | 完整实现 `MeasureRequest`、`MeasureResult`、`Measurer`、`LayoutCache`、`fnv1a`、`document_hash`、`paginate`（孤行/`[newpage]`/图片整页）、`page_index_of`、`HostResults` |
| **Rust 纯 Core** | 其余模块（`anchor.rs` 55、`document.rs` 149、`marks.rs` 28、`model.rs` 84、`parse.rs` 290、`prefs.rs` 116、`search.rs` 160、`layout_tests.rs` 159、`tests.rs` 209） | 1250 | 全模块均在 `<= 300` 行内，UTF-16 偏移封装完备 |
| **Crux 状态切片** | `core/venire_state_core/src/domain/novel_progress.rs` | — | 已定义 `NovelProgressEvent`（`UpdateProgress` / `MarkFinished` / `ResetProgress`）、`NovelProgressEntry`、`NovelProgressView`、`NovelProgressState`（含 `total_chars: Option<u64>`、`clamp(0.0, 1.0)`、非有限值校验） |
| **NSH Native Module** | `nsh/workbench/ext/venire-novel-nshm/Cargo.toml` | — | 独立 `[workspace]`，依赖 `nsh-core = "0.12.0"` 与 `venire_novel_core`（`default-features = false`） |
| **NSH Native Module** | `nsh/workbench/ext/venire-novel-nshm/src/lib.rs` | 731 | `NovelFacade` 已暴露 12 个方法：`parse`、`open_document`、`close_document`、`compute_style_key`、`request_measurements`、`commit_measurements_and_paginate`、`anchor_at`、`anchor_resolve`、`search`、`speech_from`、`jump_to_page`、`paginate`、`set_progress`、`get_progress`、`set_document_progress`（实计 15 个 `pub fn`/`pub async fn`） |
| **NSH Native Module** | `nsh/workbench/ext/venire-novel-nshm/src/tests_nsh60.rs` | 552 | 覆盖打开/关闭、style_key、增量测量与零漂移锚点、Crux 事件投影等（前序 r241b 实测 6/6 pass，本轮未重跑） |
| **TS 适配层（reader-kit）** | `nsh/packages/reader-kit/src/novel_font_adapter.ts` | 299 | 仅定义结构端口 `NovelFacadePort`、`NovelFontMeasurer` 回调签名、`runNovelFontPaginationCycle`、`syncNovelAnchorProgress`；**无真实宿主字体测量器实现**，且 `reader-kit/src/reader/` 未调用它 |
| **TS 适配层（workbench）** | `nsh/workbench/src/novelFacadeAdapter.ts` | 584 | 提供 `decodeNovelReply`、`assertStyleKeyHex`、`assertNonEmptyResultsJson`、`wrapCamelCaseNovelFacade`、`runNovelPoCSession`（覆盖 `NSH-60` Wave-2 PoC 闭环），但未接入阅读器 UI |
| **NSH 简化阅读器** | `nsh/packages/reader-kit/src/reader/ptilo_novel_reader_view.tsx` | 216 | 回退阅读器直接在 TSX 中 `raw.split(/\n+/)` 分段、用 `chapterIndex` 切章，**未接入 Rust Core / `novel_font_adapter.ts`** |
| **NSH 1:1 复刻阅读器** | `nsh/workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx` | 772 | 保留了 `NovelReaderController`（支持可选 `backend?: NovelReaderNativeBackend`）但 **`NovelReaderView` 未实例化该控制器**；视图层仍在 TSX 内执行 `parseNovelContentBlocks`（正则解析）、`paginateNovelBlocks`（硬编码 `1100` 字符/`14` 块分页）、`searchNovelFallback`（200 条上限、无危险正则拒绝），进度回调仍只传旧 `onProgressChanged(page, totalPages)` |
| **NSH 1:1 复刻 Chrome** | `nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx` | 605 | r241b 已修复 3 处 `theme().colors()` 误作函数调用崩溃（当前第 390/392/459 行已确认为 `theme().colors.onSecondaryContainer`），但搜索面板仍接 TS fallback |
| **Flutter 原版对照** | `flutter/packages/venire_novel_reader/lib/src/rust_novel_native.dart` + `novel_reader_controller.dart` + `lib/src/rust/` | — | Flutter 侧已存在 `lib/src/rust/{frb_api,frb_generated,frb_generated.io,frb_generated.web}.dart`（2026-12-16 生成）；探测顺序已含 `nsh/workbench/target/{release,debug}/libvenire_novel_core.dylib` |

## 3. 架构边界与关键缺口（含前序交接勘误）

### 3.1 下沉边界核对

| 能力域 | 铁律归属 | 当前实际落点 | 状态 |
| --- | --- | --- | --- |
| 小说解析 / Pixiv 标记 / 章节识别 | Rust `venire_novel_core::parse` | Rust 已实现；但 NSH `controller_and_view.tsx` 仍走 TS 正则 `parseNovelContentBlocks` | **缺口（未接线）** |
| 正文/正则搜索（危险正则拒绝、5000 命中截断） | Rust `venire_novel_core::search` | Rust + `nshm::search` 已实现；但 NSH `NovelReaderView` 仍调 `searchNovelFallback` | **缺口（未接线）** |
| 分页决策 / 孤行 / 图片整页 / `[newpage]` | Rust `venire_novel_core::layout` | Rust + `nshm` 三阶段协议已实现；但 NSH `NovelReaderView` 仍调 TS `paginateNovelBlocks` | **缺口（未接线）** |
| 真实字体宽度/换行/行高测量 | NSH 宿主测量器 → 回传 Rust | 仅定义 `NovelFontMeasurer` TS 类型签名，**缺少生产级 NSH 宿主测量实现** | **核心缺口** |
| UTF-16 锚点 & 进度持久化 | Rust `Anchor` + Crux `NovelProgressState` | `nshm::set_document_progress` 已输出 `crux_event` JSON；**尚未真实派发进 `venire-state-nshm` / Crux 运行时**，且 `NovelReaderView` 仍回传 `(page, totalPages)` | **缺口（未闭环）** |
| 进度条插图标记 / TTS 句级切分 | Rust `image_markers` / `speech_from` | `nshm` 已实现；NSH UI 仍由 TS 扫描 `blocks` 与正则切句 | **缺口（未接线）** |
| Flutter FRB 兼容 | `core/venire_novel_core` (`frb` feature) | **勘误**：`20261231-r229_hel-nsh46-audit.md` 误称 `core/venire_novel_core` 已含 `#[cfg(feature = "frb")]`；实查 `Cargo.toml` 无 `[features]` 段、`src/lib.rs` 无 `frb_api`/`frb_generated` 导出（Dart 侧生成文件停留在 2026-12-16） | **重大发现（须补齐或确认）** |

### 3.2 其余非代码阻塞

1. **工具链版本漂移**：仓库内 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `venire-novel-nshm` 依赖 `nsh-core = "0.12.0"`（需 `/Users/glow/.nsh/bin/nsh` `0.12.0`）。
2. **离线链接阻塞**：前序 r241b 记录 `nsh/workbench` 离线 `nsh test` 链接 `nsh-app-nsh-m3-4aa20876-describe` 时因 `ort-sys` 缺少 `ORT_LIB_PATH` 报错，导致 `Nsh46LayoutBounds.test.ts`、`NovelFontPaginationEdge.test.ts`、`NovelFacadeAdapter.test.ts`、`NovelFontAdapter.test.tsx`、`NovelNshmPoc.test.tsx` 未能通过 `nsh test`。
3. **Flutter 同构基线缺失**：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 仅存在 `library-novels.png` 与 `shaft-longNovel.png`（小说列表/榜页），**无真实 Flutter `NovelReaderView` 正文阅读器桌面/移动端基线图**。

## 4. 截图与四联图状态

- **本轮未执行截图采样或 `compare_parity.py`**（磁盘 `4.8Gi < 5Gi` 红线 + 只读盘点约束）。
- 已有历史 NSH 截图（来自 r241b，本轮未复拍）：
  - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png`
  - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_light.png`
- **`MAE` / `Match(<=12)`**：不适用（缺同构 Flutter `NovelReaderView` 基线，严禁跨页面/跨尺寸混比）。

## 5. 可派发任务清单（按依赖顺序）

1. **[P0 · 磁盘/工具链解阻]** 释放磁盘至 `>= 10Gi`；统一 `nsh` 测试入口到 `0.12.0`，并决定为 `nsh/workbench` 补 `ORT_LIB_PATH` 或拆分零 `ort` 的测试 harness（让 5 个 NSH-46/NSH-60 单测可跑通）。
2. **[P0 · 实现真实 NSH 宿主字体测量器]** 在 `nsh/packages/reader-kit/src/` 或 `nsh/workbench/ext/venire-novel-nshm` 旁实现生产级 `NovelFontMeasurer`（调用真实字体/排版引擎测量 `line_breaks`、`line_heights`、`height`），替换仅有的类型签名/测试假测量器。
3. **[P1 · 阅读器 UI 全面接入 Rust Core & Crux]**
   - 将 `nsh/workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx` 与 `nsh/packages/reader-kit/src/reader/ptilo_novel_reader_view.tsx` 的解析、分页、搜索、TTS 切句、锚点解析全部切换至 `venire-novel-nshm`（经 `novelFacadeAdapter.ts` / `novel_font_adapter.ts`）。
   - 删除或隔离 TSX 中平行的 `parseNovelContentBlocks`、`paginateNovelBlocks`、`searchNovelFallback` 正则与硬编码分页逻辑。
   - 把 `set_document_progress` 返回的 `crux_event` 实际派发到 `venire-state-nshm`（`NovelProgressEvent::UpdateProgress`），保留 `onProgressChanged` 仅作兼容只读投影。
4. **[P1 · 核对并修复 Flutter FRB 兼容缺口]** 确认 `core/venire_novel_core` 缺失 `frb` feature 与 `src/frb_api.rs` 的原因（是否在其他分支/提交），确保 Flutter `venire_novel_reader` 兼容编译无回归（NSH-46 AC #3）。
5. **[P2 · 补齐同构基线与四联图门禁]** 在真实 `vendor/ptilo` 采集 `NovelReaderView` 正文阅读器桌面（`1920×1209`）与移动（`585×1209`）明暗双主题基线；随后跑 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录实测 `MAE` / `Match(<=12)`，通过后再更新 `NSH-46` 状态。
